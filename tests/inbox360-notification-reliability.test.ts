import assert from 'node:assert/strict';
import {
  recordInbox360EnquiryNotification,
  type ReceptionistRuntimeEnv
} from '../src/lib/receptionistServerCore';
import { onRequestPost } from '../functions/api/receptionist/enquiry';

const FAKE_PROJECT_URL = 'https://exampleproj.supabase.co';
const FAKE_LEGACY_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
  'eyJyb2xlIjoic2VydmljZV9yb2xlIiwicmVmIjoiZXhhbXBsZXByb2oifQ.' +
  'c2lnbmF0dXJlLXRlc3Qtb25seS1ub3QtYS1yZWFsLWtleQ';
const FAKE_MODERN_SECRET = 'sb_secret_test_opaque_key_only_for_mock_verification';
const FAKE_PUBLISHABLE = 'sb_publishable_test_only_not_privileged';

const SAMPLE_INPUT = {
  referenceCode: 'U360-REC-TEST01',
  serviceRequired: 'Industrial Website',
  detectedLanguage: 'en'
};

function captureConsoleErrors<T>(fn: () => Promise<T>): Promise<{ result: T; logs: string[] }> {
  const original = console.error;
  const logs: string[] = [];
  console.error = (...args: unknown[]) => {
    logs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
  };
  return fn()
    .then((result) => ({ result, logs }))
    .finally(() => {
      console.error = original;
    });
}

async function run() {
  let passed = 0;

  // 1. Legacy JWT service_role auth sends both apikey and Authorization: Bearer
  {
    let seenHeaders: Record<string, string> = {};
    let seenUrl = '';
    const res = await recordInbox360EnquiryNotification(
      SAMPLE_INPUT,
      { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SERVICE_ROLE_KEY: FAKE_LEGACY_JWT },
      (async (url: RequestInfo | URL, init?: RequestInit) => {
        seenUrl = String(url);
        seenHeaders = (init?.headers || {}) as Record<string, string>;
        return new Response('', { status: 201 });
      }) as typeof fetch
    );
    assert.deepEqual(res, { recorded: true, status: 201 });
    assert.equal(seenUrl, `${FAKE_PROJECT_URL}/rest/v1/inbox360_operational_notifications`);
    assert.equal(seenHeaders.apikey, FAKE_LEGACY_JWT);
    assert.equal(seenHeaders.Authorization, `Bearer ${FAKE_LEGACY_JWT}`);
    passed++;
  }

  // 2. Modern opaque sb_secret_ key sends apikey ONLY (no Authorization: Bearer)
  {
    let seenHeaders: Record<string, string> = {};
    const res = await recordInbox360EnquiryNotification(
      SAMPLE_INPUT,
      { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
      (async (_url: RequestInfo | URL, init?: RequestInit) => {
        seenHeaders = (init?.headers || {}) as Record<string, string>;
        return new Response('', { status: 201 });
      }) as typeof fetch
    );
    assert.deepEqual(res, { recorded: true, status: 201 });
    assert.equal(seenHeaders.apikey, FAKE_MODERN_SECRET);
    assert.equal('Authorization' in seenHeaders, false);
    assert.equal('authorization' in seenHeaders, false);
    passed++;
  }

  // 3. Successful notification creation returns accurate recorded: true + correct event_key
  {
    let seenBody: Record<string, unknown> = {};
    const res = await recordInbox360EnquiryNotification(
      SAMPLE_INPUT,
      { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
      (async (_url: RequestInfo | URL, init?: RequestInit) => {
        seenBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
        return new Response('', { status: 201 });
      }) as typeof fetch
    );
    assert.equal(res.recorded, true);
    assert.equal(res.status, 201);
    assert.equal(seenBody.event_key, 'enquiry:U360-REC-TEST01');
    assert.equal(seenBody.category, 'new_qualified_enquiry');
    assert.equal(seenBody.severity, 'info');
    assert.equal(seenBody.title, 'New Qualified Enquiry (U360-REC-TEST01)');
    assert.equal(seenBody.summary, 'Service: Industrial Website (EN)');
    passed++;
  }

  // 4. HTTP 401 is NEVER classified as success & logs safe non-PII diagnostic
  {
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async () =>
          new Response(JSON.stringify({ code: 'PGRST301', message: 'JWT invalid' }), {
            status: 401,
            headers: { 'sb-request-id': 'req-401-test' }
          })) as typeof fetch
      )
    );
    assert.deepEqual(result, {
      recorded: false,
      status: 401,
      code: 'NOTIFICATION_AUTH_FAILED'
    });
    assert.equal(logs.length, 1);
    assert.ok(logs[0].includes('401'));
    assert.ok(logs[0].includes('req-401-test'));
    assert.equal(logs[0].includes(FAKE_MODERN_SECRET), false);
    passed++;
  }

  // 5. HTTP 403 is NEVER classified as success
  {
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async () =>
          new Response(JSON.stringify({ code: '42501', message: 'permission denied' }), {
            status: 403
          })) as typeof fetch
      )
    );
    assert.deepEqual(result, {
      recorded: false,
      status: 403,
      code: 'NOTIFICATION_PERMISSION_DENIED'
    });
    assert.equal(logs.length, 1);
    assert.equal(logs[0].includes(FAKE_MODERN_SECRET), false);
    passed++;
  }

  // 6. HTTP 429 is NEVER classified as success
  {
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async () => new Response('rate limited', { status: 429 })) as typeof fetch
      )
    );
    assert.deepEqual(result, {
      recorded: false,
      status: 429,
      code: 'NOTIFICATION_RATE_LIMITED'
    });
    assert.equal(logs.length, 1);
    passed++;
  }

  // 7. HTTP 500 is NEVER classified as success
  {
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async () => new Response('internal error', { status: 500 })) as typeof fetch
      )
    );
    assert.deepEqual(result, {
      recorded: false,
      status: 500,
      code: 'NOTIFICATION_UPSTREAM_ERROR'
    });
    assert.equal(logs.length, 1);
    passed++;
  }

  // 8. Network timeout (AbortError) returns NOTIFICATION_TIMEOUT safely
  {
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        ((_url: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              const err = new Error('aborted');
              err.name = 'AbortError';
              reject(err);
            });
          })) as typeof fetch,
        25
      )
    );
    assert.deepEqual(result, { recorded: false, code: 'NOTIFICATION_TIMEOUT' });
    assert.equal(logs.length, 1);
    assert.ok(logs[0].includes('NOTIFICATION_TIMEOUT'));
    assert.equal(logs[0].includes(FAKE_MODERN_SECRET), false);
    passed++;
  }

  // 9. End-to-end handler: DB enquiry persists (201) even when notification fails (500)
  {
    const originalFetch = globalThis.fetch;
    let enquiryInserts = 0;
    let notifPosts = 0;
    let seenNotifHeaders: Record<string, string> = {};
    const sensitiveEmail = 'private.qa.person@example.invalid';
    const sensitivePhone = '+919000099999';
    const sensitiveName = 'Confidential Tester Name';

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('challenges.cloudflare.com/turnstile')) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      if (url.includes('/rest/v1/receptionist_enquiries')) {
        enquiryInserts++;
        return new Response(
          JSON.stringify([
            {
              id: '11111111-1111-4111-8111-111111111111',
              reference_code: 'U360-REC-E2E001',
              session_id: 'web-quote_modal',
              source_mode: 'live',
              detected_language: 'en',
              page_url: '/',
              customer_name: sensitiveName,
              business_name: 'Test Co',
              contact_number: sensitivePhone,
              email: sensitiveEmail,
              service_required: 'Industrial Website',
              project_description: 'Mock end-to-end verification',
              budget_range: null,
              expected_timeline: null,
              lead_status: 'new',
              follow_up_required: true,
              follow_up_notes: null,
              follow_up_date: null,
              conversation_history: [],
              created_at: '2026-12-31T06:30:00.000Z',
              updated_at: '2026-12-31T06:30:00.000Z'
            }
          ]),
          { status: 201 }
        );
      }
      if (url.includes('/rest/v1/inbox360_operational_notifications')) {
        notifPosts++;
        seenNotifHeaders = (init?.headers || {}) as Record<string, string>;
        return new Response('upstream boom', { status: 500 });
      }
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    try {
      const env: ReceptionistRuntimeEnv = {
        SUPABASE_URL: FAKE_PROJECT_URL,
        SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET,
        TURNSTILE_SECRET_KEY: 'turnstile-mock-secret'
      };
      const req = new Request('https://www.unikorn360.com/api/receptionist/enquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.10'
        },
        body: JSON.stringify({
          turnstileToken: 'mock-valid-token',
          sessionId: 'web-quote_modal',
          sourceMode: 'live',
          detectedLanguage: 'en',
          pageUrl: '/',
          enquiry: {
            customerName: sensitiveName,
            businessName: 'Test Co',
            contactNumber: sensitivePhone,
            email: sensitiveEmail,
            serviceRequired: 'Industrial Website',
            projectDescription: 'Mock end-to-end verification'
          },
          conversationHistory: []
        })
      });

      const { result: response, logs } = await captureConsoleErrors(() =>
        onRequestPost({ request: req, env })
      );
      const body = (await response.json()) as Record<string, unknown>;

      assert.equal(response.status, 201);
      assert.equal(body.success, true);
      assert.equal(body.storage, 'supabase');
      assert.equal(body.referenceCode, 'U360-REC-E2E001');
      assert.equal(body.notificationRecorded, false);
      assert.equal(enquiryInserts, 1);
      assert.equal(notifPosts, 1);
      assert.equal(seenNotifHeaders.apikey, FAKE_MODERN_SECRET);
      assert.equal('Authorization' in seenNotifHeaders, false);

      // 12. Verify zero credentials or customer PII leaked into logs
      const allLogs = logs.join('\n');
      assert.equal(allLogs.includes(FAKE_MODERN_SECRET), false);
      assert.equal(allLogs.includes('turnstile-mock-secret'), false);
      assert.equal(allLogs.includes(sensitiveEmail), false);
      assert.equal(allLogs.includes(sensitivePhone), false);
      assert.equal(allLogs.includes(sensitiveName), false);
      passed += 2; // scenarios 9 and 12
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  // 10. Verified duplicate notification (HTTP 409 matching exact event_key in body) handled idempotently
  {
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async () =>
          new Response(
            JSON.stringify({
              code: '23505',
              message: 'duplicate key value violates unique constraint "inbox360_operational_notifications_event_key_key"',
              details: 'Key (event_key)=(enquiry:U360-REC-TEST01) already exists.'
            }),
            { status: 409 }
          )) as typeof fetch
      )
    );
    assert.deepEqual(result, {
      recorded: true,
      duplicate: true,
      status: 409,
      code: 'DUPLICATE_EVENT_KEY'
    });
    assert.equal(logs.length, 0);
    passed++;
  }

  // 11. Publishable key accidentally placed in SUPABASE_SECRET_KEY is refused safely
  {
    let fetchCalled = false;
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_PUBLISHABLE },
        (async () => {
          fetchCalled = true;
          return new Response('', { status: 201 });
        }) as typeof fetch
      )
    );
    assert.equal(fetchCalled, false);
    assert.deepEqual(result, { recorded: false, code: 'UNCONFIGURED' });
    assert.equal(logs.length, 1);
    assert.equal(logs[0].includes(FAKE_PUBLISHABLE), false);
    passed++;
  }

  // 13. Verified 409 fallback via GET lookup when PostgREST omits event_key details
  {
    let getLookupCalled = false;
    const { result, logs } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async (input: RequestInfo | URL, init?: RequestInit) => {
          if (init?.method === 'GET' && String(input).includes('event_key=eq.enquiry%3AU360-REC-TEST01')) {
            getLookupCalled = true;
            return new Response(JSON.stringify([{ event_key: 'enquiry:U360-REC-TEST01' }]), {
              status: 200
            });
          }
          return new Response(JSON.stringify({ code: '23505', message: 'duplicate key value' }), {
            status: 409
          });
        }) as typeof fetch
      )
    );
    assert.equal(getLookupCalled, true);
    assert.deepEqual(result, {
      recorded: true,
      duplicate: true,
      status: 409,
      code: 'DUPLICATE_EVENT_KEY'
    });
    assert.equal(logs.length, 0);
    passed++;
  }

  // 14. Unverified / unrelated HTTP 409 MUST NOT be treated as deduplicated success
  {
    const { result: unrelated409, logs: logsA } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async (_input: RequestInfo | URL, init?: RequestInit) => {
          if (init?.method === 'GET') {
            return new Response(JSON.stringify([]), { status: 200 });
          }
          return new Response(
            JSON.stringify({ code: '23505', message: 'duplicate key on unrelated constraint' }),
            { status: 409 }
          );
        }) as typeof fetch
      )
    );
    assert.deepEqual(unrelated409, {
      recorded: false,
      status: 409,
      code: 'NOTIFICATION_CONFLICT_UNVERIFIED'
    });
    assert.equal(logsA.length, 1);
    assert.ok(logsA[0].includes('NOTIFICATION_CONFLICT_UNVERIFIED'));

    const { result: nonUnique409, logs: logsB } = await captureConsoleErrors(() =>
      recordInbox360EnquiryNotification(
        SAMPLE_INPUT,
        { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
        (async () => new Response('conflict', { status: 409 })) as typeof fetch
      )
    );
    assert.deepEqual(nonUnique409, {
      recorded: false,
      status: 409,
      code: 'NOTIFICATION_CONFLICT_UNVERIFIED'
    });
    assert.equal(logsB.length, 1);
    passed++;
  }

  // 15. Representative 430ms production latency succeeds cleanly under 3000ms default timeout
  {
    const start = Date.now();
    const res = await recordInbox360EnquiryNotification(
      SAMPLE_INPUT,
      { SUPABASE_URL: FAKE_PROJECT_URL, SUPABASE_SECRET_KEY: FAKE_MODERN_SECRET },
      (async () => {
        await new Promise((resolve) => setTimeout(resolve, 430));
        return new Response('', { status: 201 });
      }) as typeof fetch
    );
    const elapsed = Date.now() - start;
    assert.deepEqual(res, { recorded: true, status: 201 });
    assert.ok(elapsed >= 400 && elapsed < 2500, `Unexpected latency: ${elapsed}ms`);
    passed++;
  }

  console.log(`ALL INBOX360 NOTIFICATION RELIABILITY TESTS PASSED (${passed}/15)`);
}

run();
