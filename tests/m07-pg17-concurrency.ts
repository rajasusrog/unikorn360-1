import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
// @ts-ignore -- Bun built-in SQL driver used for multi-connection PG 17 verification
import { SQL } from "bun";

const DB_URL = "postgres://postgres:synthetic_pg_pass@127.0.0.1:55432/inbox360_test";
const REPO_ROOT = "C:/Users/rajas/Desktop/GitHub-All-Repositories/rajasusrog/unikorn360-1";
const MIGRATIONS_DIR = path.join(REPO_ROOT, "supabase/migrations");

const MIGRATIONS = [
  "20261028_services_architecture.sql",
  "20261028_location_neutral_update.sql",
  "20261028_reorganize_services_6_divisions.sql",
  "20261028_creator_network_tables.sql",
  "20261029_fix_admin_auth_and_rls.sql",
  "20261030_fix_evaluator_rpc_and_activity_leak.sql",
  "20261031_strict_evaluator_projection_and_notes_privacy.sql",
  "20261102_reconcile_service_catalogue_drafts.sql",
  "20261103_catalogue_reconciliation_review_and_draft_seed.sql",
  "20261104_creator_upload_sessions.sql",
  "20261105_submit_creator_application_rpc.sql",
  "20261106_harden_creator_submission_transaction.sql",
  "20261107_creator_upload_session_protection.sql",
  "20261125_ai_receptionist_enquiries.sql",
  "20261126_ai_receptionist_conversations.sql",
  "20261127_receptionist_session_isolation_hardening.sql",
  "20261217_m04_whatsapp_takeover_hardening.sql",
  "20261217_m06_expenditure_and_notifications.sql",
];

function makeConn() {
  return new SQL({ url: DB_URL, max: 1 });
}

async function main() {
  console.log("=== M07 PRIORITY 1: REAL MULTI-CONNECTION POSTGRESQL 17 CONCURRENCY ===");
  const admin = makeConn();

  // Verify PG 17
  const ver = await admin`SELECT version() AS v, pg_backend_pid() AS pid`;
  console.log("Connected:", ver[0].v);

  // Bootstrap Supabase-compatible schemas/roles
  await admin.unsafe(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
    END $$;
    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE TABLE IF NOT EXISTS auth.users (id UUID PRIMARY KEY, email TEXT);
    CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$
      SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$ LANGUAGE sql STABLE;
    DROP SCHEMA IF EXISTS storage CASCADE;
    CREATE SCHEMA storage;
    CREATE TABLE IF NOT EXISTS storage.buckets (id TEXT PRIMARY KEY, name TEXT, public BOOLEAN DEFAULT false, file_size_limit BIGINT, allowed_mime_types TEXT[]);
    CREATE TABLE IF NOT EXISTS storage.objects (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id TEXT, name TEXT, owner UUID, metadata JSONB);
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  `);

  for (const file of MIGRATIONS) {
    const sqlText = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    await admin.unsafe(sqlText);
  }
  console.log(`PASS 1: Applied all ${MIGRATIONS.length} migrations on PostgreSQL 17.`);

  // Create synthetic WhatsApp conversation
  const convRows = await admin`
    INSERT INTO public.receptionist_conversations (session_id, source_channel, source_mode, customer_identifier)
    VALUES ('rec-wa-919000000001', 'whatsapp', 'live', '919000000001')
    RETURNING id
  `;
  const convId = convRows[0].id;

  // Open 6 genuinely independent TCP connections and verify distinct pg_backend_pid()
  const conns = Array.from({ length: 6 }, () => makeConn());
  const pidRows = await Promise.all(conns.map((c) => c`SELECT pg_backend_pid() AS pid`));
  const pids = pidRows.map((r) => Number(r[0].pid));
  const uniquePids = new Set(pids);
  assert.equal(uniquePids.size, 6, `Expected 6 distinct PostgreSQL backend PIDs, got ${pids.join(",")}`);
  console.log("PASS 2: Verified 6 independent PostgreSQL sessions, PIDs:", pids.join(", "));

  // 3. Concurrent Daily Budget Reservation (daily_budget_paise = 50, each = 34)
  await admin`UPDATE public.inbox360_ai_spend_policy SET ai_enabled = TRUE, daily_budget_paise = 50, monthly_budget_paise = 500, daily_token_limit = 250000 WHERE id = 'default'`;
  const dailyRes = await Promise.all(
    conns.map((c, idx) =>
      c`SELECT allowed, daily_cost_paise FROM public.inbox360_reserve_ai_budget('2026-12-17', ${`daily-${idx}`}, 'whatsapp', ${convId}::uuid, 'gemini-3.5-flash-lite', 1000, 34)`
    )
  );
  const dailyAllowed = dailyRes.filter((r) => r[0].allowed === true).length;
  const dailyBlocked = dailyRes.filter((r) => r[0].allowed === false).length;
  assert.equal(dailyAllowed, 1);
  assert.equal(dailyBlocked, 5);
  console.log(`PASS 3: Concurrent daily budget across 6 PIDs -> allowed=${dailyAllowed}, blocked=${dailyBlocked}`);

  // 4. Concurrent Monthly Budget Reservation (monthly = 70, already reserved 34 -> 36 left; 4x30 -> only 1 allowed)
  await admin`UPDATE public.inbox360_ai_spend_policy SET daily_budget_paise = 5000, monthly_budget_paise = 70 WHERE id = 'default'`;
  const monthlyRes = await Promise.all(
    conns.slice(0, 4).map((c, idx) =>
      c`SELECT allowed FROM public.inbox360_reserve_ai_budget('2026-12-17', ${`monthly-${idx}`}, 'whatsapp', ${convId}::uuid, 'gemini-3.5-flash-lite', 500, 30)`
    )
  );
  assert.equal(monthlyRes.filter((r) => r[0].allowed === true).length, 1);
  assert.equal(monthlyRes.filter((r) => r[0].allowed === false).length, 3);
  console.log("PASS 4: Concurrent monthly budget across 4 PIDs -> allowed=1, blocked=3 (total reserved=64 <= 70).");

  // 5. Token Expenditure Limit Enforcement (limit = 5000, already 1500 used -> 3500 left; 4x2500 -> only 1 allowed)
  await admin`UPDATE public.inbox360_ai_spend_policy SET daily_budget_paise = 50000, monthly_budget_paise = 50000, daily_token_limit = 5000 WHERE id = 'default'`;
  const tokenRes = await Promise.all(
    conns.slice(0, 4).map((c, idx) =>
      c`SELECT allowed FROM public.inbox360_reserve_ai_budget('2026-12-17', ${`token-${idx}`}, 'website', ${convId}::uuid, 'gemini-3.5-flash-lite', 2500, 5)`
    )
  );
  assert.equal(tokenRes.filter((r) => r[0].allowed === true).length, 1);
  assert.equal(tokenRes.filter((r) => r[0].allowed === false).length, 3);
  console.log("PASS 5: Concurrent token limit across 4 PIDs -> allowed=1, blocked=3.");

  // 6. Duplicate Outbound Dispatch Protection (4 PIDs racing to claim 1 pending message)
  const pendingMsg = await admin`
    INSERT INTO public.receptionist_messages (conversation_id, message_id, sender_type, message_content, delivery_status)
    VALUES (${convId}::uuid, 'ast_pg17_claim_1', 'assistant', 'BASIC360 is INR 14,999', 'pending')
    RETURNING id
  `;
  const msgId = pendingMsg[0].id;
  const claimRes = await Promise.all(
    conns.slice(0, 4).map((c, idx) =>
      c`UPDATE public.receptionist_messages SET delivery_status = 'sent', message_id = ${`wamid.out.claim.${idx}`} WHERE id = ${msgId}::uuid AND delivery_status = 'pending' RETURNING id`
    )
  );
  const claimWinners = claimRes.filter((r) => r.length === 1).length;
  assert.equal(claimWinners, 1);
  console.log("PASS 6: Duplicate outbound claim across 4 PIDs -> exactly 1 winner claimed pending message.");

  // 7. Concurrent Human Takeover & Dispatch Authorization (row-lock serialization)
  await conns[0].unsafe("BEGIN");
  await conns[0]`UPDATE public.receptionist_conversations SET human_takeover_active = TRUE, human_takeover_by = 'founder@unikorn360.com' WHERE id = ${convId}::uuid`;
  // Connection 1 attempts FOR UPDATE check while Connection 0 holds lock; must wait and then see TRUE
  const waitPromise = (async () => {
    const row = await conns[1]`SELECT human_takeover_active FROM public.receptionist_conversations WHERE id = ${convId}::uuid FOR UPDATE`;
    return row[0].human_takeover_active;
  })();
  await new Promise((r) => setTimeout(r, 150));
  await conns[0].unsafe("COMMIT");
  const observedTakeover = await waitPromise;
  assert.equal(observedTakeover, true);
  console.log(`PASS 7: Concurrent takeover (PID ${pids[0]}) serialized dispatch check (PID ${pids[1]}) -> observed human_takeover_active=true.`);

  // 8. Ambiguous Provider Reconciliation & Transaction Rollback
  const beforeRollback = await admin`SELECT reserved_cost_paise, estimated_cost_paise FROM public.inbox360_ai_usage_daily WHERE usage_date = '2026-12-17'`;
  // Ambiguous reconcile on daily-0 (34 paise) must move 34 -> estimated_cost_paise without restoring
  const firstDailyWinnerIdx = dailyRes.findIndex((r) => r[0].allowed === true);
  await admin`SELECT public.inbox360_reconcile_ai_usage('2026-12-17', ${`daily-${firstDailyWinnerIdx}`}, 1000, 34, 100, 3, TRUE)`;
  const afterAmbiguous = await admin`SELECT reserved_cost_paise, estimated_cost_paise FROM public.inbox360_ai_usage_daily WHERE usage_date = '2026-12-17'`;
  assert.equal(Number(afterAmbiguous[0].estimated_cost_paise), 34);
  assert.equal(Number(afterAmbiguous[0].reserved_cost_paise), Number(beforeRollback[0].reserved_cost_paise) - 34);

  // Rolled-back reservation must leave ledger & event table untouched
  await conns[2].unsafe("BEGIN");
  const rbRes = await conns[2]`SELECT allowed FROM public.inbox360_reserve_ai_budget('2026-12-17', 'rollback-evt-1', 'whatsapp', ${convId}::uuid, 'gemini-3.5-flash-lite', 100, 10)`;
  assert.equal(rbRes[0].allowed, true);
  await conns[2].unsafe("ROLLBACK");

  const rbEvent = await admin`SELECT count(*)::int AS cnt FROM public.inbox360_ai_usage_events WHERE event_key = 'rollback-evt-1'`;
  const afterRollback = await admin`SELECT reserved_cost_paise FROM public.inbox360_ai_usage_daily WHERE usage_date = '2026-12-17'`;
  assert.equal(rbEvent[0].cnt, 0);
  assert.equal(Number(afterRollback[0].reserved_cost_paise), Number(afterAmbiguous[0].reserved_cost_paise));
  console.log("PASS 8: Ambiguous reconciliation preserved 34 paise; ROLLBACK left ledger & events completely clean.");

  await Promise.all([admin.close(), ...conns.map((c) => c.close())]);
  console.log("ALL M07 MULTI-CONNECTION POSTGRESQL 17 CONCURRENCY TESTS PASSED.");
}

main().catch((err) => {
  console.error("PG17 CONCURRENCY TEST FAILED:", err);
  process.exit(1);
});
