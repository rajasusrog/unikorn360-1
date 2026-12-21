import assert from 'node:assert/strict';
import {
  onRequestPatch,
  onRequestPost
} from '../functions/api/admin/receptionist-conversations.ts';

const ADMIN_UUID = '11111111-1111-4111-8111-111111111111';
const CONV_UUID = '22222222-2222-4222-8222-222222222222';
const EVAL_UUID = '33333333-3333-4333-8333-333333333333';

const BASE_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_123456',
  SUPABASE_SECRET_KEY: 'sb_secret_test_123456',
  RECEPTIONIST_GATEWAY_SECRET: 'gateway_secret_32_bytes_test_000'
};

async function runAdminM05Tests() {
  const originalFetch = globalThis.fetch;
  let currentRole = 'admin';
  let currentEmail = 'founder@unikorn360.com';
  let takeoverActive = false;
  let optedOut = false;
  let lastSavedMsg = null;

  globalThis.fetch = (async (url, init) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) {
      return new Response(
        JSON.stringify({ id: currentRole === 'evaluator' ? EVAL_UUID : ADMIN_UUID, email: currentEmail }),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/creator_admin_users')) {
      return new Response(JSON.stringify([{ role: currentRole }]), { status: 200 });
    }
    if (u.includes('/rest/v1/receptionist_conversations') && init?.method === 'GET') {
      return new Response(
        JSON.stringify([
          {
            id: CONV_UUID,
            session_id: 'rec-wa-109876543210-919876543210',
            source_channel: 'whatsapp',
            source_mode: 'live',
            customer_identifier: 'Arun (+919876543210)',
            detected_language: 'en',
            current_page: '/whatsapp',
            conversation_status: 'active',
            assigned_employee: 'founder@unikorn360.com',
            enquiry_id: null,
            human_takeover_active: takeoverActive,
            opted_out: optedOut,
            created_at: '2026-12-17T00:00:00Z',
            updated_at: '2026-12-17T00:00:00Z',
            last_message_at: new Date().toISOString()
          }
        ]),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/receptionist_conversations') && init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body));
      takeoverActive = Boolean(body.human_takeover_active);
      return new Response(
        JSON.stringify([
          {
            id: CONV_UUID,
            session_id: 'rec-wa-109876543210-919876543210',
            source_channel: 'whatsapp',
            source_mode: 'live',
            customer_identifier: 'Arun (+919876543210)',
            detected_language: 'en',
            current_page: '/whatsapp',
            conversation_status: 'active',
            assigned_employee: null,
            enquiry_id: null,
            human_takeover_active: takeoverActive,
            human_takeover_by: body.human_takeover_by ?? null,
            human_takeover_at: body.human_takeover_at ?? null,
            opted_out: optedOut,
            created_at: '2026-12-17T00:00:00Z',
            updated_at: '2026-12-17T00:00:00Z',
            last_message_at: new Date().toISOString()
          }
        ]),
        { status: 200 }
      );
    }
    if (u.includes('/rest/v1/receptionist_messages') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body));
      lastSavedMsg = { id: 'msg-row-1', ...body, created_at: '2026-12-17T00:00:00Z' };
      return new Response(JSON.stringify([lastSavedMsg]), { status: 201 });
    }
    if (u.includes('/rest/v1/receptionist_messages') && init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body));
      lastSavedMsg = { ...lastSavedMsg, ...body };
      return new Response(JSON.stringify([lastSavedMsg]), { status: 200 });
    }
    if (u.includes('/api/whatsapp/send')) {
      return new Response(
        JSON.stringify({ ok: true, outcome: 'accepted', providerMessageId: 'wamid.manual.1' }),
        { status: 200 }
      );
    }
    throw new Error(`Unexpected fetch: ${u}`);
  }) as typeof fetch;

  try {
    // M05-T01 & M05-T18: Authorized employee can compose & send manual reply with employee attribution
    currentRole = 'admin';
    const replyRes = await onRequestPost({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid_admin_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: CONV_UUID, message: 'Hello Arun, S. Rajkumar here.' })
      }),
      env: BASE_ENV
    });
    assert.equal(replyRes.status, 200);
    const replyData = (await replyRes.json()) as any;
    assert.equal(replyData.deliveryOutcome, 'sent');
    assert.equal(replyData.message.sender_type, 'agent');
    assert.equal(replyData.message.message_metadata.actingEmployee, 'founder@unikorn360.com');
    assert.equal(replyData.message.message_metadata.providerMessageId, 'wamid.manual.1');

    // M05-T02 & M05-T03: Unauthorized / evaluator / unauthenticated cannot send a reply
    const unauthRes = await onRequestPost({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: CONV_UUID, message: 'Blocked' })
      }),
      env: BASE_ENV
    });
    assert.equal(unauthRes.status, 401);

    currentRole = 'evaluator';
    const evalRes = await onRequestPost({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations', {
        method: 'POST',
        headers: { Authorization: 'Bearer eval_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: CONV_UUID, message: 'Blocked' })
      }),
      env: BASE_ENV
    });
    assert.equal(evalRes.status, 403);

    // M05-T17: Authorized AI takeover & resumption
    currentRole = 'admin';
    const pauseRes = await onRequestPatch({
      request: new Request(`https://www.unikorn360.com/api/admin/receptionist-conversations?id=${CONV_UUID}`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer valid_admin_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: CONV_UUID, human_takeover_active: true })
      }),
      env: BASE_ENV
    });
    assert.equal(pauseRes.status, 200);
    const pauseData = (await pauseRes.json()) as any;
    assert.equal(pauseData.conversation.human_takeover_active, true);
    assert.equal(pauseData.conversation.human_takeover_by, 'founder@unikorn360.com');

    const resumeRes = await onRequestPatch({
      request: new Request(`https://www.unikorn360.com/api/admin/receptionist-conversations?id=${CONV_UUID}`, {
        method: 'PATCH',
        headers: { Authorization: 'Bearer valid_admin_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: CONV_UUID, human_takeover_active: false })
      }),
      env: BASE_ENV
    });
    assert.equal(resumeRes.status, 200);
    const resumeData = (await resumeRes.json()) as any;
    assert.equal(resumeData.conversation.human_takeover_active, false);

    // M05-T08 (Admin side): opted_out customer blocks manual reply
    optedOut = true;
    const optRes = await onRequestPost({
      request: new Request('https://www.unikorn360.com/api/admin/receptionist-conversations', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid_admin_tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: CONV_UUID, message: 'Should block' })
      }),
      env: BASE_ENV
    });
    assert.equal(optRes.status, 403);

    console.log('PASS: Admin M05 manual reply, RBAC, takeover/resumption & opt-out checks passed.');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

runAdminM05Tests();
