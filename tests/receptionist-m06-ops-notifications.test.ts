import assert from 'node:assert/strict';
import { onRequestGet, onRequestPatch, onRequestPost } from '../functions/api/admin/receptionist-conversations.ts';
import { onRequestPost as enquiryPost } from '../functions/api/receptionist/enquiry.ts';

const ADMIN_UUID = '11111111-1111-4111-8111-111111111111';
const EVAL_UUID = '33333333-3333-4333-8333-333333333333';
const CONV_UUID = '22222222-2222-4222-8222-222222222222';
const NOTIF_UUID = '44444444-4444-4444-8444-444444444444';

const BASE_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_123456',
  SUPABASE_SECRET_KEY: 'sb_secret_test_123456',
  RECEPTIONIST_GATEWAY_SECRET: 'gateway_secret_32_bytes_test_000'
};

async function runM06AdminTests() {
  const originalFetch = globalThis.fetch;
  let currentRole = 'admin';
  const recordedNotifications = [];

  globalThis.fetch = (async (url, init) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) {
      return new Response(
        JSON.stringify({ id: currentRole === 'evaluator' ? EVAL_UUID : ADMIN_UUID, email: 'founder@unikorn360.com' }),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/creator_admin_users')) {
      return new Response(JSON.stringify([{ role: currentRole }]), { status: 200 });
    }
    if (u.includes('/rest/v1/inbox360_ai_spend_policy')) {
      return new Response(
        JSON.stringify([{ id: 'default', ai_enabled: false, active_model: 'gemini-3.5-flash-lite', daily_budget_paise: 5000, monthly_budget_paise: 50000 }]),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/inbox360_ai_usage_daily')) {
      return new Response(JSON.stringify([{ estimated_cost_paise: 5000, reserved_cost_paise: 0 }]), { status: 200 });
    }
    if (u.includes('/rest/v1/inbox360_operational_notifications') && init?.method === 'GET') {
      return new Response(JSON.stringify(recordedNotifications), { status: 200 });
    }
    if (u.includes('/rest/v1/inbox360_operational_notifications') && init?.method === 'POST') {
      const b = JSON.parse(String(init.body));
      if (recordedNotifications.some((n) => n.event_key === b.event_key)) {
        return new Response(JSON.stringify({ code: '23505' }), { status: 409 });
      }
      recordedNotifications.push({ id: NOTIF_UUID, ...b, acknowledged: false, created_at: '2026-12-17T00:00:00Z' });
      return new Response(JSON.stringify([recordedNotifications[recordedNotifications.length - 1]]), { status: 201 });
    }
    if (u.includes('/rest/v1/inbox360_operational_notifications') && init?.method === 'PATCH') {
      return new Response(null, { status: 204 });
    }
    if (u.includes('/rest/v1/receptionist_enquiries') && init?.method === 'POST') {
      return new Response(
        JSON.stringify([{ id: 'enq-1', reference_code: 'U360-REC-M0601', created_at: '2026-12-17T00:00:00Z' }]),
        { status: 201 }
      );
    }
    if (u.includes('/rest/v1/receptionist_conversations') && init?.method === 'GET') {
      return new Response(
        JSON.stringify([
          {
            id: CONV_UUID,
            session_id: 'rec-wa-109876543210-919876543210',
            source_channel: 'whatsapp',
            source_mode: 'live',
            opted_out: false,
            last_message_at: new Date().toISOString()
          }
        ]),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/receptionist_conversations') && init?.method === 'PATCH') {
      return new Response(
        JSON.stringify([{ id: CONV_UUID, source_channel: 'whatsapp', human_takeover_active: true, human_takeover_by: 'founder@unikorn360.com', human_takeover_at: '2026-12-17T00:00:00Z' }]),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/receptionist_messages') && init?.method === 'POST') {
      return new Response(JSON.stringify([{ id: 'msg-1', ...JSON.parse(String(init.body)) }]), { status: 201 });
    }
    if (u.includes('/rest/v1/receptionist_messages') && init?.method === 'PATCH') {
      return new Response(JSON.stringify([{ id: 'msg-1', ...JSON.parse(String(init.body)) }]), { status: 200 });
    }
    if (u.includes('/api/whatsapp/send')) {
      return new Response(JSON.stringify({ ok: true, providerMessageId: 'wamid.manual.m06' }), { status: 200 });
    }
    return new Response('[]', { status: 200 });
  }) as typeof fetch;

  try {
    // M06-T14: New qualified enquiry produces an authorized notification (zero PII in notification)
    const enqRes = await enquiryPost({
      request: new Request('https://localhost:3000/api/receptionist/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'rec-web-live-m06',
          sourceMode: 'live',
          detectedLanguage: 'en',
          enquiry: {
            customerName: 'Karthik',
            businessName: 'Apex Traders',
            contactNumber: '+91 9876543210',
            email: 'karthik@example.com',
            serviceRequired: 'Website Development',
            projectDescription: 'BASIC360 website needed',
            budgetRange: 'Under ₹25,000',
            expectedTimeline: '1 Month'
          },
          conversationHistory: []
        })
      }),
      env: BASE_ENV
    });
    assert.equal(enqRes.status, 201);
    assert.equal(recordedNotifications.length, 1);
    assert.equal(recordedNotifications[0].category, 'new_qualified_enquiry');
    assert.ok(!recordedNotifications[0].summary.includes('karthik@example.com'));

    // M06-T15: Human handover produces an authorized notification
    const tkRes = await onRequestPatch({
      request: new Request(`https://www.unikorn360.com/api/admin/receptionist-conversations?id=${CONV_UUID}`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer admin_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: CONV_UUID, human_takeover_active: true })
      }),
      env: BASE_ENV
    });
    assert.equal(tkRes.status, 200);
    assert.ok(recordedNotifications.some((n) => n.category === 'human_handover'));

    // M06-T13: Exhausted AI budget (5000/5000 paise) does NOT disable authorized manual replies
    const manualRes = await onRequestPost({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations', {
        method: 'POST',
        headers: { Authorization: 'Bearer admin_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: CONV_UUID, message: 'Manual reply during exhausted AI budget' })
      }),
      env: BASE_ENV
    });
    assert.equal(manualRes.status, 200);

    // M06-T19: Unauthorized / unauthenticated users cannot access operational expenditure or acknowledge alerts
    const unauthOps = await onRequestGet({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations?view=operations'),
      env: BASE_ENV
    });
    assert.equal(unauthOps.status, 401);

    currentRole = 'evaluator';
    const evalAck = await onRequestPatch({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer eval_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ acknowledgeNotificationId: NOTIF_UUID })
      }),
      env: BASE_ENV
    });
    assert.equal(evalAck.status, 403);

    currentRole = 'admin';
    const opsRes = await onRequestGet({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations?view=operations', {
        headers: { Authorization: 'Bearer admin_tok' }
      }),
      env: BASE_ENV
    });
    assert.equal(opsRes.status, 200);
    const opsData = (await opsRes.json()) as any;
    assert.equal(opsData.expenditure.remainingDailyPaise, 0);
    assert.equal(opsData.notifications.length, 2);

    console.log('PASS: Admin M06 expenditure visibility, manual reply independence, RBAC & notifications passed.');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

runM06AdminTests();
