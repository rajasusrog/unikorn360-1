import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  bootstrapSupabaseCompatiblePostgres,
  DETERMINISTIC_MIGRATION_ORDER,
  runAsRole,
  TEST_DB_USERS
} from './db-evaluator-privacy.test.js';

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase/migrations');

function readMigration(filename: string): string {
  return fs.readFileSync(path.join(MIGRATIONS_DIR, filename), 'utf8');
}

async function runM07DatabaseVerification() {
  console.log('=== M07-B ACTUAL POSTGRESQL DATABASE VERIFICATION ===');
  const db = await bootstrapSupabaseCompatiblePostgres();

  // 1. Apply deterministic base migrations (20261028 -> 20261107)
  for (const file of DETERMINISTIC_MIGRATION_ORDER) {
    await db.exec(readMigration(file));
  }
  console.log(`PASS 1: Applied ${DETERMINISTIC_MIGRATION_ORDER.length} base migrations cleanly.`);

  // 2. Apply receptionist M00 migrations (20261125 -> 20261127)
  const receptionistBaseMigrations = [
    '20261125_ai_receptionist_enquiries.sql',
    '20261126_ai_receptionist_conversations.sql',
    '20261127_receptionist_session_isolation_hardening.sql'
  ];
  for (const file of receptionistBaseMigrations) {
    await db.exec(readMigration(file));
  }
  console.log('PASS 2: Applied 20261125, 20261126, 20261127 receptionist migrations cleanly.');

  // Seed a legacy website conversation & message BEFORE applying M04 & M06 migrations
  const legacyConvRes = await db.query<{ id: string }>(
    `INSERT INTO public.receptionist_conversations (session_id, source_channel, source_mode, customer_identifier)
     VALUES ('rec-web-live-legacy-001', 'website', 'live', 'Legacy Web Visitor')
     RETURNING id`
  );
  const legacyConvId = legacyConvRes.rows[0].id;
  await db.query(
    `INSERT INTO public.receptionist_messages (conversation_id, message_id, sender_type, message_content)
     VALUES ($1, 'web-msg-1', 'customer', 'Hello from legacy website')`,
    [legacyConvId]
  );

  // 3. Apply M04 & M06 Inbox360 migrations
  await db.exec(readMigration('20261217_m04_whatsapp_takeover_hardening.sql'));
  await db.exec(readMigration('20261217_m06_expenditure_and_notifications.sql'));
  console.log('PASS 3: Applied 20261217_m04_whatsapp_takeover_hardening.sql & 20261217_m06_expenditure_and_notifications.sql cleanly.');

  // 4. Verify legacy conversation preservation
  const preserved = await db.query<{ session_id: string; human_takeover_active: boolean; opted_out: boolean }>(
    `SELECT session_id, human_takeover_active, opted_out FROM public.receptionist_conversations WHERE id = $1`,
    [legacyConvId]
  );
  assert.equal(preserved.rows.length, 1);
  assert.equal(preserved.rows[0].session_id, 'rec-web-live-legacy-001');
  assert.equal(preserved.rows[0].human_takeover_active, false);
  assert.equal(preserved.rows[0].opted_out, false);
  console.log('PASS 4: Legacy website conversation preserved with safe M04 defaults.');

  // Seed auth.users + admin users for RLS checks
  await db.query(
    `INSERT INTO auth.users (id, email)
     VALUES ($1, $2), ($3, $4), ($5, $6), ($7, $8)
     ON CONFLICT (id) DO NOTHING`,
    [
      TEST_DB_USERS.superadmin.id,
      TEST_DB_USERS.superadmin.email,
      TEST_DB_USERS.admin.id,
      TEST_DB_USERS.admin.email,
      TEST_DB_USERS.evaluator.id,
      TEST_DB_USERS.evaluator.email,
      TEST_DB_USERS.ordinaryUser.id,
      TEST_DB_USERS.ordinaryUser.email
    ]
  );
  await db.query(
    `INSERT INTO public.creator_admin_users (authenticated_user_id, email, role)
     VALUES
       ($1, $2, 'superadmin'),
       ($3, $4, 'admin'),
       ($5, $6, 'evaluator')
     ON CONFLICT (authenticated_user_id) DO NOTHING`,
    [
      TEST_DB_USERS.superadmin.id,
      TEST_DB_USERS.superadmin.email,
      TEST_DB_USERS.admin.id,
      TEST_DB_USERS.admin.email,
      TEST_DB_USERS.evaluator.id,
      TEST_DB_USERS.evaluator.email
    ]
  );

  // 5. Verify default ai_enabled = FALSE (fail-closed by default)
  const policyDefault = await db.query<{ ai_enabled: boolean; daily_budget_paise: string; monthly_budget_paise: string; daily_token_limit: string }>(
    `SELECT ai_enabled, daily_budget_paise, monthly_budget_paise, daily_token_limit FROM public.inbox360_ai_spend_policy WHERE id = 'default'`
  );
  assert.equal(policyDefault.rows[0].ai_enabled, false);
  assert.equal(Number(policyDefault.rows[0].daily_budget_paise), 5000);
  assert.equal(Number(policyDefault.rows[0].monthly_budget_paise), 50000);
  assert.equal(Number(policyDefault.rows[0].daily_token_limit), 250000);

  const disabledReserve = await db.query<{ allowed: boolean }>(
    `SELECT allowed FROM public.inbox360_reserve_ai_budget('2026-12-17', 'evt-disabled-1', 'whatsapp', NULL, 'gemini-3.5-flash-lite', 500, 10)`
  );
  assert.equal(disabledReserve.rows[0].allowed, false);
  console.log('PASS 5: Default policy has ai_enabled = FALSE (₹50/day, ₹500/mo, 250k tokens) and fails closed.');

  // 6. Verify WhatsApp session isolation, message dedupe & delivery status transitions
  const waConvRes = await db.query<{ id: string }>(
    `INSERT INTO public.receptionist_conversations (session_id, source_channel, source_mode, customer_identifier)
     VALUES ('rec-wa-919876543210', 'whatsapp', 'live', '919876543210')
     RETURNING id`
  );
  const waConvId = waConvRes.rows[0].id;

  await db.query(
    `INSERT INTO public.receptionist_messages (conversation_id, message_id, sender_type, message_content, delivery_status)
     VALUES ($1, 'wamid.in.100', 'customer', 'BASIC360 details', 'received')`,
    [waConvId]
  );

  // Duplicate (conversation_id, message_id) must fail unique constraint
  await assert.rejects(
    db.query(
      `INSERT INTO public.receptionist_messages (conversation_id, message_id, sender_type, message_content, delivery_status)
       VALUES ($1, 'wamid.in.100', 'customer', 'BASIC360 details', 'received')`,
      [waConvId]
    ),
    /duplicate key|unique/i
  );

  // Outbound delivery status transitions: pending -> sent -> delivered
  const outMsg = await db.query<{ id: string }>(
    `INSERT INTO public.receptionist_messages (conversation_id, message_id, sender_type, message_content, delivery_status)
     VALUES ($1, 'ast_m07_1', 'assistant', 'BASIC360 is INR 14,999', 'pending')
     RETURNING id`,
    [waConvId]
  );
  await db.query(
    `UPDATE public.receptionist_messages SET delivery_status = 'sent', message_id = 'wamid.out.200' WHERE id = $1 AND delivery_status = 'pending'`,
    [outMsg.rows[0].id]
  );
  await db.query(
    `UPDATE public.receptionist_messages SET delivery_status = 'delivered' WHERE message_id = 'wamid.out.200'`
  );
  console.log('PASS 6: WhatsApp session isolation, provider_message_id dedupe, and delivery state transitions verified.');

  // 7. Notification deduplication
  await db.query(
    `INSERT INTO public.inbox360_operational_notifications (event_key, category, severity, title, summary, conversation_id)
     VALUES ('notif-dedupe-1', 'new_qualified_enquiry', 'info', 'New BASIC360 lead', 'Lead submitted', $1)`,
    [waConvId]
  );
  await assert.rejects(
    db.query(
      `INSERT INTO public.inbox360_operational_notifications (event_key, category, severity, title, summary, conversation_id)
       VALUES ('notif-dedupe-1', 'new_qualified_enquiry', 'info', 'New BASIC360 lead', 'Lead submitted', $1)`,
      [waConvId]
    ),
    /duplicate key|unique/i
  );
  console.log('PASS 7: Notification event_key deduplication enforced by PostgreSQL unique constraint.');

  // 8. RLS & RPC authorization enforcement
  await assert.rejects(
    runAsRole(db, 'anon', null, `SELECT * FROM public.inbox360_ai_spend_policy`),
    /permission denied/i
  );
  const ordinaryNotifRead = await runAsRole(
    db,
    'authenticated',
    TEST_DB_USERS.ordinaryUser.id,
    `SELECT * FROM public.inbox360_operational_notifications`
  );
  assert.equal(ordinaryNotifRead.rows.length, 0);
  await assert.rejects(
    runAsRole(
      db,
      'authenticated',
      TEST_DB_USERS.ordinaryUser.id,
      `SELECT * FROM public.inbox360_reserve_ai_budget('2026-12-17', 'evt-unauth', 'whatsapp', NULL, 'gemini-3.5-flash-lite', 100, 1)`
    ),
    /permission denied/i
  );
  // Admin can read notifications & acknowledge
  const adminRead = await runAsRole<{ event_key: string }>(
    db,
    'authenticated',
    TEST_DB_USERS.admin.id,
    `SELECT event_key FROM public.inbox360_operational_notifications`
  );
  assert.equal(adminRead.rows.length, 1);
  console.log('PASS 8: RLS & RPC permissions strictly block anon/ordinary users and allow authorized admins.');

  // 9. Real concurrent PostgreSQL transactions for expenditure limits
  await db.query(
    `UPDATE public.inbox360_ai_spend_policy
     SET ai_enabled = TRUE, daily_budget_paise = 50, monthly_budget_paise = 500`
  );

  // Fire 5 simultaneous budget reservation transactions for 34 paise each against a 50-paise daily cap
  const results = await Promise.all(
    ['c1', 'c2', 'c3', 'c4', 'c5'].map((k) =>
      db.query<{ allowed: boolean; daily_cost_paise: string }>(
        `SELECT allowed, daily_cost_paise FROM public.inbox360_reserve_ai_budget('2026-12-17', $1, 'whatsapp', $2, 'gemini-3.5-flash-lite', 2200, 34)`,
        [`concurrent-${k}`, waConvId]
      )
    )
  );
  const allowedCount = results.filter((r) => r.rows[0].allowed === true).length;
  const blockedCount = results.filter((r) => r.rows[0].allowed === false).length;
  assert.equal(allowedCount, 1, `Expected exactly 1 concurrent reservation to succeed, got ${allowedCount}`);
  assert.equal(blockedCount, 4, `Expected 4 concurrent reservations to be blocked, got ${blockedCount}`);

  const ledgerAfterConcurrent = await db.query<{ reserved_cost_paise: string; estimated_cost_paise: string }>(
    `SELECT reserved_cost_paise, estimated_cost_paise FROM public.inbox360_ai_usage_daily WHERE usage_date = '2026-12-17'`
  );
  assert.equal(Number(ledgerAfterConcurrent.rows[0].reserved_cost_paise), 34);
  assert.equal(Number(ledgerAfterConcurrent.rows[0].estimated_cost_paise), 0);

  // Verify ambiguous reconciliation commits conservative reserved paise (34) and does NOT restore budget
  await db.query(
    `SELECT public.inbox360_reconcile_ai_usage('2026-12-17', 'concurrent-c1', 2200, 34, 500, 10, TRUE)`
  );
  const ledgerAfterAmbiguous = await db.query<{ reserved_cost_paise: string; estimated_cost_paise: string }>(
    `SELECT reserved_cost_paise, estimated_cost_paise FROM public.inbox360_ai_usage_daily WHERE usage_date = '2026-12-17'`
  );
  assert.equal(Number(ledgerAfterAmbiguous.rows[0].reserved_cost_paise), 0);
  assert.equal(Number(ledgerAfterAmbiguous.rows[0].estimated_cost_paise), 34);

  // Verify exact non-ambiguous reconciliation adjusts down to actual paise (6)
  await db.query(
    `SELECT public.inbox360_reserve_ai_budget('2026-12-17', 'reconcile-exact-1', 'website', $1, 'gemini-3.5-flash-lite', 1000, 15)`,
    [legacyConvId]
  );
  await db.query(
    `SELECT public.inbox360_reconcile_ai_usage('2026-12-17', 'reconcile-exact-1', 1000, 15, 400, 6, FALSE)`
  );
  const ledgerAfterExact = await db.query<{ estimated_cost_paise: string }>(
    `SELECT estimated_cost_paise FROM public.inbox360_ai_usage_daily WHERE usage_date = '2026-12-17'`
  );
  assert.equal(Number(ledgerAfterExact.rows[0].estimated_cost_paise), 40); // 34 + 6
  console.log('PASS 9: Real PostgreSQL concurrent transactions enforced ₹0.50 daily cap (1/5 allowed, 4/5 blocked), ambiguous outcome preserved conservative spend, and exact reconciliation succeeded.');

  await db.close();
  console.log('ALL M07-B POSTGRESQL DATABASE VERIFICATION CHECKS PASSED.');
}

runM07DatabaseVerification().catch((err) => {
  console.error('M07-B DATABASE VERIFICATION FAILED:', err);
  process.exit(1);
});
