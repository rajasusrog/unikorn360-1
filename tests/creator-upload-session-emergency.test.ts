/**
 * UNIKORN360 Creator Network — Emergency Production Repair Regression Suite
 *
 * Covers all 14 required verification scenarios for the P0 Upload Session Failure fix:
 *  1. Modern sb_secret_ key headers (apikey present, Authorization absent) across all REST call sites
 *  2. Legacy service_role JWT compatibility (apikey + Authorization: Bearer)
 *  3. User JWT authentication (/auth/v1/user) & strict refusal to substitute secret keys
 *  4. Wrong Supabase project URL / key pairing detection
 *  5. Missing environment variable handling
 *  6. Missing creator_upload_sessions table (42P01 / PGRST205 / 404)
 *  7. Insufficient database permissions (42501 / 403)
 *  8. Successful upload session insert
 *  9. Failed upload session insert & non-PII diagnostic logging
 * 10. Concurrent ensureUploadSession() deduplication & safe session preservation/reset
 * 11. Signed upload behavior (upload-sign) with sb_secret_ key
 * 12. Application persistence (apply RPC) with sb_secret_ key
 * 13. Admin RBAC (evaluator vs superadmin) with sb_secret_ key
 * 14. Status lookup anti-enumeration privacy + static bundle zero-secret verification
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  buildSupabasePrivilegedHeaders,
  buildSupabasePublicReadHeaders,
  buildSupabaseUserAuthHeaders,
  checkSupabaseProjectAlignment,
  classifySupabaseApiKey
} from '../src/lib/supabaseRestAuth';
import { onRequestPost as uploadSessionPost } from '../functions/api/creators/upload-session';
import { onRequestPost as uploadSignPost } from '../functions/api/creators/upload-sign';
import { onRequestPost as applyPost } from '../functions/api/creators/apply';
import { onRequestPost as statusPost } from '../functions/api/creators/status';
import { onRequestGet as adminCreatorsGet } from '../functions/api/admin/creators/index';
import { onRequestPost as adminSignedDownloadPost } from '../functions/api/admin/creators/signed-download';
import { onRequestGet as catalogPublishedGet } from '../functions/api/catalog/published';
import { onRequestGet as sitemapGet } from '../functions/sitemap.xml';
import {
  insertEnquiryIntoSupabaseRest,
  listEnquiriesFromSupabaseRest,
  verifySupabaseAdminBearerToken
} from '../src/lib/receptionistServerCore';
import { persistConversationMessages } from '../src/lib/receptionistConversationStore';
import {
  __resetSearchIntelligenceRuntimeForTests,
  handleSearchIntelligenceRequest
} from '../src/lib/searchIntelligenceServer';
import { CreatorApiError, creatorService } from '../src/services/creatorService';

const TEST_PROJECT_REF = 'unikornprodref';
const TEST_SUPABASE_URL = `https://${TEST_PROJECT_REF}.supabase.co`;
const TEST_MODERN_SECRET = 'sb_secret_test_opaque_key_998877665544332211';
const TEST_MODERN_PUBLISHABLE = 'sb_publishable_test_opaque_pub_1122334455';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.fakesignature1234567890`;
}

const TEST_LEGACY_SERVICE_JWT = makeFakeJwt({
  role: 'service_role',
  ref: TEST_PROJECT_REF,
  iss: 'supabase'
});

const TEST_WRONG_PROJECT_JWT = makeFakeJwt({
  role: 'service_role',
  ref: 'otherwrongproj',
  iss: 'supabase'
});

const TEST_USER_JWT = makeFakeJwt({
  role: 'authenticated',
  sub: '11111111-1111-4111-8111-111111111111',
  email: 'admin@unikorn360.com'
});

interface RecordedFetch {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
}

function normalizeHeaderRecord(headersInit?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headersInit) return out;
  if (headersInit instanceof Headers) {
    headersInit.forEach((v, k) => {
      out[k.toLowerCase()] = v;
    });
  } else if (Array.isArray(headersInit)) {
    for (const [k, v] of headersInit) {
      out[k.toLowerCase()] = v;
    }
  } else {
    for (const [k, v] of Object.entries(headersInit)) {
      if (v !== undefined) out[k.toLowerCase()] = String(v);
    }
  }
  return out;
}

async function withMockFetch<T>(
  handler: (req: RecordedFetch, index: number) => Response | Promise<Response>,
  fn: (calls: RecordedFetch[]) => Promise<T>
): Promise<T> {
  const originalFetch = globalThis.fetch;
  const calls: RecordedFetch[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const headers = normalizeHeaderRecord(
      init?.headers || (input instanceof Request ? input.headers : undefined)
    );
    const body = typeof init?.body === 'string' ? init.body : undefined;
    const rec: RecordedFetch = { url, method, headers, body };
    calls.push(rec);
    return handler(rec, calls.length - 1);
  }) as typeof fetch;

  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

let passed = 0;
let failed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err: any) {
    failed += 1;
    console.error(`  FAIL  ${name}\n        ${err?.stack || err?.message || err}`);
  }
}

async function main() {
  console.log('\n=== UNIKORN360 Creator Upload Session Emergency Regression Suite ===\n');

  // 1. Modern sb_secret_ key header semantics + full call-site verification
  await runTest('1. sb_secret_ key sends apikey ONLY and omits Authorization: Bearer across all REST call sites', async () => {
    assert.equal(classifySupabaseApiKey(TEST_MODERN_SECRET), 'modern_secret');
    assert.equal(classifySupabaseApiKey(TEST_MODERN_PUBLISHABLE), 'modern_publishable');
    assert.equal(classifySupabaseApiKey(TEST_LEGACY_SERVICE_JWT), 'legacy_jwt');

    const privHeaders = buildSupabasePrivilegedHeaders(TEST_MODERN_SECRET, {
      'Content-Type': 'application/json',
      Authorization: 'Bearer should-be-stripped'
    });
    assert.equal(privHeaders.apikey, TEST_MODERN_SECRET);
    assert.equal(privHeaders.Authorization, undefined);
    assert.equal(privHeaders.authorization, undefined);

    assert.throws(
      () => buildSupabasePrivilegedHeaders(TEST_MODERN_PUBLISHABLE),
      /Publishable key cannot be used/i
    );

    const pubHeaders = buildSupabasePublicReadHeaders({
      url: TEST_SUPABASE_URL,
      publishableKey: TEST_MODERN_PUBLISHABLE,
      privilegedKey: TEST_MODERN_SECRET
    });
    assert.equal(pubHeaders.apikey, TEST_MODERN_PUBLISHABLE);
    assert.equal(pubHeaders.Authorization, undefined);

    const modernEnv = {
      SUPABASE_URL: TEST_SUPABASE_URL,
      SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
      SUPABASE_PUBLISHABLE_KEY: TEST_MODERN_PUBLISHABLE
    };

    // Receptionist insert & list
    await withMockFetch(
      (req) => {
        assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
        assert.equal(req.headers.authorization, undefined, `Unexpected Bearer header on ${req.url}`);
        return new Response(JSON.stringify([{ id: '11111111-1111-4111-8111-111111111111', reference_code: 'U360-REC-123456' }]), {
          status: 201,
          headers: { 'Content-Type': 'application/json' }
        });
      },
      async (calls) => {
        const insertRes = await insertEnquiryIntoSupabaseRest(
          {
            sessionId: 'sess-1',
            sourceMode: 'live',
            detectedLanguage: 'en',
            pageUrl: '/contact',
            enquiry: {
              customerName: 'Aarthi',
              businessName: 'Aarthi Textiles',
              contactNumber: '+91 98848 24360',
              email: 'aarthi@example.com',
              serviceRequired: 'Web Development',
              projectDescription: 'Need a corporate site',
              budgetRange: '₹50,000 - ₹1,00,000',
              expectedTimeline: '1 month'
            },
            conversationHistory: []
          },
          modernEnv
        );
        assert.equal(insertRes.ok, true);
        const listRes = await listEnquiriesFromSupabaseRest(modernEnv);
        assert.equal(listRes.ok, true);
        assert.equal(calls.length, 2);
      }
    );

    // Receptionist conversation store
    await withMockFetch(
      (req) => {
        assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
        assert.equal(req.headers.authorization, undefined, `Unexpected Bearer header on ${req.url}`);
        if (req.method === 'GET') {
          return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        return new Response(
          JSON.stringify([{ id: '22222222-2222-4222-8222-222222222222', session_id: 's1' }]),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );
      },
      async (calls) => {
        const conv = await persistConversationMessages(
          {
            sessionId: 's1',
            sessionToken: 'tok_secret_1234567890',
            sourceChannel: 'website',
            sourceMode: 'live',
            detectedLanguage: 'en',
            currentPage: '/creators',
            messages: [{ messageId: 'm1', senderType: 'customer', messageContent: 'Hello' }]
          },
          modernEnv
        );
        assert.equal(conv.ok, true);
        assert.ok(calls.length >= 2);
      }
    );

    // Search Intelligence server REST helper
    __resetSearchIntelligenceRuntimeForTests();
    const siCalls: RecordedFetch[] = [];
    const siFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const headers = normalizeHeaderRecord(init?.headers);
      siCalls.push({ url, method: init?.method || 'GET', headers });
      assert.equal(headers.apikey, TEST_MODERN_SECRET);
      assert.equal(headers.authorization, undefined, `Search Intelligence sent Bearer with sb_secret_ to ${url}`);
      return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;

    const siRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/overview'),
      modernEnv,
      {
        fetchImpl: siFetch,
        overrideAuth: { user: { id: '11111111-1111-4111-8111-111111111111', email: 'super@unikorn360.com' }, role: 'superadmin' }
      }
    );
    assert.equal(siRes.status, 200);
    assert.ok(siCalls.length > 0, 'Expected Search Intelligence to query Supabase REST');

    // Public catalog & sitemap with sb_publishable_ key (no Authorization header)
    await withMockFetch(
      (req) => {
        assert.equal(req.headers.apikey, TEST_MODERN_PUBLISHABLE);
        assert.equal(req.headers.authorization, undefined, `Public read sent Bearer with sb_publishable_ to ${req.url}`);
        return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      },
      async () => {
        const catRes = await catalogPublishedGet({
          request: new Request('https://www.unikorn360.com/api/catalog/published', {
            headers: { 'cf-connecting-ip': '203.0.113.10' }
          }),
          env: modernEnv
        });
        assert.equal(catRes.status, 200);

        const smRes = await sitemapGet({
          request: new Request('https://www.unikorn360.com/sitemap.xml'),
          env: modernEnv
        });
        assert.equal(smRes.status, 200);
      }
    );
  });

  // 2. Legacy service_role JWT compatibility
  await runTest('2. Legacy service_role JWT preserves apikey + Authorization: Bearer on upload-session', async () => {
    const legacyHeaders = buildSupabasePrivilegedHeaders(TEST_LEGACY_SERVICE_JWT);
    assert.equal(legacyHeaders.apikey, TEST_LEGACY_SERVICE_JWT);
    assert.equal(legacyHeaders.Authorization, `Bearer ${TEST_LEGACY_SERVICE_JWT}`);

    await withMockFetch(
      (req) => {
        assert.equal(req.headers.apikey, TEST_LEGACY_SERVICE_JWT);
        assert.equal(req.headers.authorization, `Bearer ${TEST_LEGACY_SERVICE_JWT}`);
        return new Response(JSON.stringify([]), { status: 201 });
      },
      async (calls) => {
        const res = await uploadSessionPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.20' },
            body: JSON.stringify({})
          }),
          env: {
            SUPABASE_URL: TEST_SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY: TEST_LEGACY_SERVICE_JWT
          }
        });
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, any>;
        assert.equal(body.success, true);
        assert.match(body.uploadSessionId, /^upsess_/);
        assert.equal(calls.length, 1);
      }
    );
  });

  // 3. User JWT authentication & refusal to substitute server keys
  await runTest('3. User JWT auth sends publishable apikey + user Bearer, refuses server key substitution', async () => {
    const cfg = {
      url: TEST_SUPABASE_URL,
      publishableKey: TEST_MODERN_PUBLISHABLE,
      privilegedKey: TEST_MODERN_SECRET
    };
    const userHeaders = buildSupabaseUserAuthHeaders(cfg, TEST_USER_JWT);
    assert.equal(userHeaders.apikey, TEST_MODERN_PUBLISHABLE);
    assert.equal(userHeaders.Authorization, `Bearer ${TEST_USER_JWT}`);

    assert.throws(() => buildSupabaseUserAuthHeaders(cfg, TEST_MODERN_SECRET), /never be substituted/i);
    assert.throws(() => buildSupabaseUserAuthHeaders(cfg, TEST_MODERN_PUBLISHABLE), /never be substituted/i);

    // verifySupabaseAdminBearerToken rejects sb_secret_ passed as user Bearer without calling Supabase
    await withMockFetch(
      () => {
        throw new Error('Should not have called fetch when secret key was supplied as user Bearer');
      },
      async () => {
        const rejected = await verifySupabaseAdminBearerToken(`Bearer ${TEST_MODERN_SECRET}`, {
          SUPABASE_URL: TEST_SUPABASE_URL,
          SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
          SUPABASE_PUBLISHABLE_KEY: TEST_MODERN_PUBLISHABLE
        });
        assert.equal(rejected.ok, false);
        if (!rejected.ok) assert.equal(rejected.status, 401);
      }
    );

    // verifySupabaseAdminBearerToken uses user JWT for /auth/v1/user and sb_secret_ (no Bearer) for role lookup
    await withMockFetch(
      (req) => {
        if (req.url.includes('/auth/v1/user')) {
          assert.equal(req.headers.apikey, TEST_MODERN_PUBLISHABLE);
          assert.equal(req.headers.authorization, `Bearer ${TEST_USER_JWT}`);
          return new Response(
            JSON.stringify({ id: '11111111-1111-4111-8111-111111111111', email: 'admin@unikorn360.com' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (req.url.includes('/rest/v1/creator_admin_users')) {
          assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
          assert.equal(req.headers.authorization, undefined);
          return new Response(JSON.stringify([{ role: 'admin' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return new Response('not found', { status: 404 });
      },
      async () => {
        const verified = await verifySupabaseAdminBearerToken(`Bearer ${TEST_USER_JWT}`, {
          SUPABASE_URL: TEST_SUPABASE_URL,
          SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
          SUPABASE_PUBLISHABLE_KEY: TEST_MODERN_PUBLISHABLE
        });
        assert.equal(verified.ok, true);
        if (verified.ok) assert.equal(verified.role, 'admin');
      }
    );
  });

  // 4. Wrong project URL / key pairing
  await runTest('4. Wrong Supabase project URL / legacy key pairing returns 503 SUPABASE_PROJECT_MISMATCH with correlationId', async () => {
    const alignment = checkSupabaseProjectAlignment(TEST_SUPABASE_URL, TEST_WRONG_PROJECT_JWT);
    assert.equal(alignment.aligned, false);
    assert.equal(alignment.reason, 'SUPABASE_PROJECT_REF_MISMATCH');

    await withMockFetch(
      () => {
        throw new Error('Should not hit network on detected project ref mismatch');
      },
      async () => {
        const res = await uploadSessionPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.40' },
            body: JSON.stringify({})
          }),
          env: {
            SUPABASE_URL: TEST_SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY: TEST_WRONG_PROJECT_JWT
          }
        });
        assert.equal(res.status, 503);
        const body = (await res.json()) as Record<string, any>;
        assert.equal(body.code, 'SUPABASE_PROJECT_MISMATCH');
        assert.ok(typeof body.correlationId === 'string' && body.correlationId.startsWith('u360_'));
      }
    );
  });

  // 5. Missing environment variables
  await runTest('5. Missing SUPABASE_URL / SUPABASE_SECRET_KEY returns 503 STORAGE_UNAVAILABLE with correlationId', async () => {
    const res = await uploadSessionPost({
      request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.50' },
        body: JSON.stringify({})
      }),
      env: {}
    });
    assert.equal(res.status, 503);
    const body = (await res.json()) as Record<string, any>;
    assert.equal(body.code, 'STORAGE_UNAVAILABLE');
    assert.ok(typeof body.correlationId === 'string' && body.correlationId.length > 8);
  });

  // 6. Missing creator_upload_sessions table
  await runTest('6. Missing creator_upload_sessions table (PGRST205/42P01) returns safe 503 SESSION_STORAGE_SCHEMA_MISSING', async () => {
    await withMockFetch(
      () =>
        new Response(
          JSON.stringify({
            code: 'PGRST205',
            message: "Could not find the table 'public.creator_upload_sessions' in the schema cache"
          }),
          { status: 404, headers: { 'Content-Type': 'application/json', 'sb-request-id': 'sb-req-missing-tbl' } }
        ),
      async () => {
        const res = await uploadSessionPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.60' },
            body: JSON.stringify({})
          }),
          env: { SUPABASE_URL: TEST_SUPABASE_URL, SUPABASE_SECRET_KEY: TEST_MODERN_SECRET }
        });
        assert.equal(res.status, 503);
        const raw = await res.text();
        const body = JSON.parse(raw) as Record<string, any>;
        assert.equal(body.code, 'SESSION_STORAGE_SCHEMA_MISSING');
        assert.equal(body.retryable, true);
        assert.ok(body.correlationId);
        assert.ok(!raw.includes('PGRST205'), 'Raw PostgREST code must not leak into client response');
        assert.ok(!raw.includes('creator_upload_sessions'), 'Raw table name must not leak into client response');
      }
    );
  });

  // 7. Insufficient database permissions
  await runTest('7. Insufficient database permissions (42501 / 403) returns safe 503 SESSION_PERMISSION_DENIED', async () => {
    await withMockFetch(
      () =>
        new Response(
          JSON.stringify({ code: '42501', message: 'permission denied for table creator_upload_sessions' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        ),
      async () => {
        const res = await uploadSessionPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.70' },
            body: JSON.stringify({})
          }),
          env: { SUPABASE_URL: TEST_SUPABASE_URL, SUPABASE_SECRET_KEY: TEST_MODERN_SECRET }
        });
        assert.equal(res.status, 503);
        const body = (await res.json()) as Record<string, any>;
        assert.equal(body.code, 'SESSION_PERMISSION_DENIED');
        assert.ok(body.correlationId);
        assert.ok(!String(body.error).includes('42501'));
      }
    );
  });

  // 8. Successful session insert with modern sb_secret_
  await runTest('8. Successful upload session insert with sb_secret_ omits Bearer and returns session credentials', async () => {
    await withMockFetch(
      (req) => {
        assert.equal(req.method, 'POST');
        assert.ok(req.url.endsWith('/rest/v1/creator_upload_sessions'));
        assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
        assert.equal(req.headers.authorization, undefined);
        const inserted = JSON.parse(req.body || '{}');
        assert.match(inserted.id, /^upsess_/);
        assert.match(inserted.submission_secret, /^subsec_/);
        assert.equal(inserted.status, 'created');
        return new Response(JSON.stringify([inserted]), {
          status: 201,
          headers: { 'Content-Type': 'application/json' }
        });
      },
      async () => {
        const res = await uploadSessionPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.80' },
            body: JSON.stringify({})
          }),
          env: { SUPABASE_URL: TEST_SUPABASE_URL, SUPABASE_SECRET_KEY: TEST_MODERN_SECRET }
        });
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, any>;
        assert.equal(body.success, true);
        assert.match(body.uploadSessionId, /^upsess_/);
        assert.match(body.submissionSecret, /^subsec_/);
        assert.ok(!Number.isNaN(Date.parse(body.expiresAt)));
      }
    );
  });

  // 9. Failed session insert & non-PII diagnostic logging
  await runTest('9. Failed session insert logs safe structured non-PII diagnostic without secrets', async () => {
    const capturedLogs: string[] = [];
    const origError = console.error;
    console.error = (...args: unknown[]) => {
      capturedLogs.push(args.map((a) => String(a)).join(' '));
    };

    try {
      await withMockFetch(
        () =>
          new Response(JSON.stringify({ code: 'XX000', message: 'internal failure' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json', 'sb-request-id': 'req-diag-500' }
          }),
        async () => {
          const res = await uploadSessionPost({
            request: new Request('https://www.unikorn360.com/api/creators/upload-session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.90' },
              body: JSON.stringify({})
            }),
            env: { SUPABASE_URL: TEST_SUPABASE_URL, SUPABASE_SECRET_KEY: TEST_MODERN_SECRET }
          });
          assert.equal(res.status, 503);
          const body = (await res.json()) as Record<string, any>;
          assert.equal(body.code, 'SESSION_PERSISTENCE_FAILED');
          assert.ok(body.correlationId);

          const diagLine = capturedLogs.find((l) => l.includes('[SUPABASE_REST_FAILURE]'));
          assert.ok(diagLine, 'Expected structured [SUPABASE_REST_FAILURE] log entry');
          assert.ok(diagLine.includes(body.correlationId));
          assert.ok(diagLine.includes(TEST_PROJECT_REF));
          assert.ok(diagLine.includes('"keyType":"modern_secret"'));
          assert.ok(diagLine.includes('"httpStatus":500'));
          assert.ok(diagLine.includes('req-diag-500'));
          assert.ok(!diagLine.includes(TEST_MODERN_SECRET), 'Secret key MUST NOT appear in logs');
          assert.ok(!diagLine.includes('subsec_'), 'Submission secret MUST NOT appear in logs');
        }
      );
    } finally {
      console.error = origError;
    }
  });

  // 10. Concurrent ensureUploadSession deduplication & safe session preservation/reset
  await runTest('10. Concurrent ensureUploadSession() deduplicates to 1 fetch and preserves session across transient errors', async () => {
    creatorService.resetUploadSession();

    await withMockFetch(
      async (req) => {
        if (req.url.endsWith('/api/creators/upload-session')) {
          await new Promise((r) => setTimeout(r, 25));
          return new Response(
            JSON.stringify({
              success: true,
              uploadSessionId: 'upsess_1700000000000_abcdef1234567890',
              submissionSecret: 'subsec_11223344556677889900aabbccddeeff',
              expiresAt: new Date(Date.now() + 1800_000).toISOString()
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Creator registration storage authentication is temporarily unavailable. Please try again shortly.',
            code: 'SUPABASE_AUTH_FAILED',
            correlationId: 'u360_apply_test1234',
            retryable: true
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        );
      },
      async (calls) => {
        const [s1, s2, s3] = await Promise.all([
          creatorService.ensureUploadSession(),
          creatorService.ensureUploadSession(),
          creatorService.ensureUploadSession()
        ]);
        assert.equal(calls.length, 1, 'Expected concurrent ensureUploadSession calls to share 1 HTTP request');
        assert.equal(s1.uploadSessionId, s2.uploadSessionId);
        assert.equal(s2.uploadSessionId, s3.uploadSessionId);

        // Transient 503 on submitApplication preserves session AND exposes CreatorApiError metadata
        let caught: unknown = null;
        try {
          await creatorService.submitApplication({
            fullName: 'Karthik',
            whatsapp: '+91 98848 24360',
            email: 'karthik@example.com',
            state: 'Tamil Nadu',
            district: 'Chennai',
            cityTown: 'Adyar',
            contactLanguage: 'Tamil',
            is18Plus: true,
            primaryPlatform: 'Instagram',
            instagramUrl: 'https://instagram.com/karthik',
            youtubeUrl: '',
            otherPlatformUrl: '',
            followerCount: '10000',
            subscriberCount: '',
            averageViewsLast10: '5000',
            publishingFrequency: 'Daily',
            categories: ['Food & Culinary'],
            otherCategoryText: '',
            primaryLanguage: 'Tamil',
            additionalLanguages: [],
            regionalDialects: ['Standard / Neutral Tamil'],
            classification: 'l2_nano',
            audienceLocation: 'Tamil Nadu',
            genderBreakdown: '',
            topAgeGroup: '18-35',
            hasPriorCollabs: 'no',
            priorCollabDetails: '',
            sampleLinks: ['https://instagram.com/reel/1', 'https://instagram.com/reel/2'],
            uploadedVideos: [],
            uploadedInsights: [],
            uploadedMediaKit: null,
            collaborationTypes: ['UGC Video Creation Only'],
            rateUgcVideo: '₹1,500',
            rateSponsoredReel: '₹3,000',
            rateStory: '₹800',
            rateAdditionalProduction: '₹1,000',
            rateOnLocationDaily: '₹4,000',
            travelAvailability: 'Across Tamil Nadu',
            preferredCampaignLocations: '',
            equipmentSummary: [],
            equipmentOther: '',
            additionalNotes: '',
            consentAccuracy: true,
            consentProcessing: true,
            consentContact: true,
            consentBrandSharing: true
          });
        } catch (err) {
          caught = err;
        }
        assert.ok(caught instanceof CreatorApiError);
        assert.equal(caught.status, 503);
        assert.equal(caught.code, 'SUPABASE_AUTH_FAILED');
        assert.equal(caught.correlationId, 'u360_apply_test1234');
        assert.equal(caught.retryable, true);
        assert.equal(
          creatorService.getUploadSessionId(),
          'upsess_1700000000000_abcdef1234567890',
          'Transient 503 MUST NOT discard a valid upload session'
        );
      }
    );

    // Explicit EXPIRED_SESSION DOES reset the session
    await withMockFetch(
      () =>
        new Response(
          JSON.stringify({
            success: false,
            error: 'Upload session has expired.',
            code: 'EXPIRED_SESSION',
            retryable: true
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        ),
      async () => {
        await assert.rejects(
          () =>
            creatorService.submitApplication({
              fullName: 'Karthik',
              whatsapp: '+91 98848 24360',
              email: 'karthik@example.com',
              state: 'Tamil Nadu',
              district: 'Chennai',
              cityTown: 'Adyar',
              contactLanguage: 'Tamil',
              is18Plus: true,
              primaryPlatform: 'Instagram',
              instagramUrl: 'https://instagram.com/karthik',
              youtubeUrl: '',
              otherPlatformUrl: '',
              followerCount: '10000',
              subscriberCount: '',
              averageViewsLast10: '5000',
              publishingFrequency: 'Daily',
              categories: ['Food & Culinary'],
              otherCategoryText: '',
              primaryLanguage: 'Tamil',
              additionalLanguages: [],
              regionalDialects: [],
              classification: 'l2_nano',
              audienceLocation: 'Tamil Nadu',
              genderBreakdown: '',
              topAgeGroup: '',
              hasPriorCollabs: 'no',
              priorCollabDetails: '',
              sampleLinks: ['https://instagram.com/reel/1', 'https://instagram.com/reel/2'],
              uploadedVideos: [],
              uploadedInsights: [],
              uploadedMediaKit: null,
              collaborationTypes: ['UGC Video Creation Only'],
              rateUgcVideo: '',
              rateSponsoredReel: '',
              rateStory: '',
              rateAdditionalProduction: '',
              rateOnLocationDaily: '',
              travelAvailability: '',
              preferredCampaignLocations: '',
              equipmentSummary: [],
              equipmentOther: '',
              additionalNotes: '',
              consentAccuracy: true,
              consentProcessing: true,
              consentContact: true,
              consentBrandSharing: true
            }),
          CreatorApiError
        );
        assert.equal(creatorService.getUploadSessionId(), null, 'EXPIRED_SESSION must reset session');
      }
    );
  });

  // 11. Signed upload behavior (upload-sign) with sb_secret_
  await runTest('11. POST /api/creators/upload-sign uses sb_secret_ without Bearer and enforces session ownership', async () => {
    const validSessionId = 'upsess_1700000000000_abcdef1234567890';
    const validSecret = 'subsec_11223344556677889900aabbccddeeff';

    await withMockFetch(
      (req) => {
        assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
        assert.equal(req.headers.authorization, undefined);
        if (req.method === 'GET' && req.url.includes('creator_upload_sessions')) {
          return new Response(
            JSON.stringify([
              {
                id: validSessionId,
                submission_secret: validSecret,
                status: 'created',
                expires_at: new Date(Date.now() + 600_000).toISOString(),
                assets: []
              }
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (req.url.includes('/storage/v1/object/upload/sign/creator-submissions/')) {
          return new Response(JSON.stringify({ url: '/object/upload/sign/creator-submissions/test?token=tok123' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        if (req.method === 'PATCH') {
          return new Response(null, { status: 204 });
        }
        return new Response('unexpected', { status: 500 });
      },
      async () => {
        const res = await uploadSignPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-sign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.110' },
            body: JSON.stringify({
              uploadSessionId: validSessionId,
              submissionSecret: validSecret,
              filename: 'sample-reel.mp4',
              fileType: 'video/mp4',
              fileSize: 1024 * 1024,
              category: 'video_sample'
            })
          }),
          env: { SUPABASE_URL: TEST_SUPABASE_URL, SUPABASE_SECRET_KEY: TEST_MODERN_SECRET }
        });
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, any>;
        assert.equal(body.mode, 'direct_signed_url');
        assert.ok(String(body.signedUrl).startsWith(`${TEST_SUPABASE_URL}/storage/v1/`));
        assert.ok(String(body.storagePath).startsWith(`applications/uploads/${validSessionId}/video_sample/`));

        // Wrong secret rejected with 403
        const badRes = await uploadSignPost({
          request: new Request('https://www.unikorn360.com/api/creators/upload-sign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.111' },
            body: JSON.stringify({
              uploadSessionId: validSessionId,
              submissionSecret: 'subsec_wrong_secret',
              filename: 'sample-reel.mp4',
              fileType: 'video/mp4',
              fileSize: 1024 * 1024,
              category: 'video_sample'
            })
          }),
          env: { SUPABASE_URL: TEST_SUPABASE_URL, SUPABASE_SECRET_KEY: TEST_MODERN_SECRET }
        });
        assert.equal(badRes.status, 403);
      }
    );
  });

  // 12. Application persistence (apply RPC) with sb_secret_
  await runTest('12. POST /api/creators/apply invokes submit_creator_application RPC without Bearer and returns 201', async () => {
    await withMockFetch(
      (req) => {
        if (req.url.includes('challenges.cloudflare.com/turnstile/v0/siteverify')) {
          return new Response(
            JSON.stringify({ success: true, hostname: 'www.unikorn360.com' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
        assert.equal(req.headers.authorization, undefined);
        assert.ok(req.url.endsWith('/rest/v1/rpc/submit_creator_application'));
        const rpcPayload = JSON.parse(req.body || '{}');
        assert.equal(rpcPayload.p_session_id, 'upsess_1700000000000_abcdef1234567890');
        assert.equal(rpcPayload.p_app_data.creator_classification, 'l3_micro');
        return new Response(JSON.stringify({ id: '33333333-3333-4333-8333-333333333333' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      },
      async () => {
        const res = await applyPost({
          request: new Request('https://www.unikorn360.com/api/creators/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.120' },
            body: JSON.stringify({
              fullName: 'Priya Dharshini',
              whatsapp: '+91 98401 11223',
              email: 'priya@example.com',
              district: 'Coimbatore',
              cityTown: 'RS Puram',
              is18Plus: true,
              primaryPlatform: 'Instagram',
              instagramUrl: 'https://instagram.com/priyacreates',
              followerCount: '32000',
              classification: 'l3_micro',
              categories: ['Fashion & Lifestyle'],
              sampleLinks: ['https://instagram.com/reel/abc', 'https://instagram.com/reel/def'],
              collaborationTypes: ['Sponsored Reel / Short'],
              consentAccuracy: true,
              consentProcessing: true,
              consentContact: true,
              consentBrandSharing: true,
              uploadSessionId: 'upsess_1700000000000_abcdef1234567890',
              submissionSecret: 'subsec_11223344556677889900aabbccddeeff',
              turnstileToken: 'test-valid-turnstile-token'
            })
          }),
          env: {
            SUPABASE_URL: TEST_SUPABASE_URL,
            SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
            TURNSTILE_SECRET_KEY: 'test-turnstile-secret'
          }
        });
        assert.equal(res.status, 201);
        const body = (await res.json()) as Record<string, any>;
        assert.equal(body.success, true);
        assert.match(body.referenceNumber, /^U360-CR-/);
      }
    );
  });

  // 13. Admin RBAC & signed download with sb_secret_
  await runTest('13. Admin RBAC enforces evaluator redaction & superadmin access while using sb_secret_ without Bearer', async () => {
    const sampleRow = {
      id: '44444444-4444-4444-8444-444444444444',
      application_reference: 'U360-CR-998877',
      full_name: 'Karthik',
      whatsapp_number: '+91 98848 24360',
      email: 'karthik@example.com',
      district: 'Chennai',
      town: 'Adyar',
      creator_classification: 'l2_nano',
      application_status: 'pending',
      admin_notes: 'Confidential internal note',
      payments: [{ id: 'p1', amount: 5000, status: 'paid' }]
    };

    for (const role of ['evaluator', 'superadmin'] as const) {
      await withMockFetch(
        (req) => {
          if (req.url.includes('/auth/v1/user')) {
            assert.equal(req.headers.apikey, TEST_MODERN_PUBLISHABLE);
            assert.equal(req.headers.authorization, `Bearer ${TEST_USER_JWT}`);
            return new Response(
              JSON.stringify({ id: '11111111-1111-4111-8111-111111111111', email: `${role}@unikorn360.com` }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
          assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
          assert.equal(req.headers.authorization, undefined);
          if (req.url.includes('/rest/v1/creator_admin_users')) {
            return new Response(JSON.stringify([{ role }]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          }
          if (req.url.includes('/storage/v1/object/sign/creator-submissions/')) {
            return new Response(JSON.stringify({ signedURL: '/object/sign/creator-submissions/test?token=dl' }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          }
          return new Response(JSON.stringify([sampleRow]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        },
        async () => {
          const listRes = await adminCreatorsGet({
            request: new Request('https://www.unikorn360.com/api/admin/creators', {
              headers: { Authorization: `Bearer ${TEST_USER_JWT}` }
            }),
            env: {
              SUPABASE_URL: TEST_SUPABASE_URL,
              SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
              SUPABASE_PUBLISHABLE_KEY: TEST_MODERN_PUBLISHABLE
            }
          });
          assert.equal(listRes.status, 200);
          const data = (await listRes.json()) as { applications: Array<Record<string, any>> };
          assert.equal(data.applications.length, 1);
          if (role === 'evaluator') {
            assert.equal(data.applications[0].payments, undefined);
            assert.equal(data.applications[0].admin_notes, undefined);
          } else {
            assert.ok(Array.isArray(data.applications[0].payments));
            assert.equal(data.applications[0].admin_notes, 'Confidential internal note');
          }

          const dlRes = await adminSignedDownloadPost({
            request: new Request('https://www.unikorn360.com/api/admin/creators/signed-download', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${TEST_USER_JWT}`
              },
              body: JSON.stringify({
                storagePath: 'applications/upsess_1700000000000_abcdef1234567890/video_sample/reel.mp4'
              })
            }),
            env: {
              SUPABASE_URL: TEST_SUPABASE_URL,
              SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
              SUPABASE_PUBLISHABLE_KEY: TEST_MODERN_PUBLISHABLE
            }
          });
          assert.equal(dlRes.status, 200);
        }
      );
    }
  });

  // 14. Status lookup privacy + migration inventory + browser bundle zero-secret scan
  await runTest('14. Status lookup enforces anti-enumeration privacy, migrations exist, and browser bundle contains zero secrets', async () => {
    await withMockFetch(
      (req) => {
        if (req.url.includes('challenges.cloudflare.com/turnstile/v0/siteverify')) {
          return new Response(
            JSON.stringify({ success: true, hostname: 'www.unikorn360.com' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        assert.equal(req.headers.apikey, TEST_MODERN_SECRET);
        assert.equal(req.headers.authorization, undefined);
        if (req.url.includes('U360-CR-EXIST1')) {
          return new Response(
            JSON.stringify([
              {
                application_reference: 'U360-CR-EXIST1',
                full_name: 'Meenakshi Sundaram',
                email: 'meenakshi@example.com',
                whatsapp_number: '+91 98400 12345',
                district: 'Madurai',
                creator_classification: 'l2_nano',
                application_status: 'under_review',
                created_at: '2026-12-08T10:00:00.000Z',
                updated_at: '2026-12-09T10:00:00.000Z'
              }
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      },
      async () => {
        const env = {
          SUPABASE_URL: TEST_SUPABASE_URL,
          SUPABASE_SECRET_KEY: TEST_MODERN_SECRET,
          TURNSTILE_SECRET_KEY: 'test-turnstile-secret'
        };

        // Matched lookup
        const okRes = await statusPost({
          request: new Request('https://www.unikorn360.com/api/creators/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.140' },
            body: JSON.stringify({
              referenceNumber: 'U360-CR-EXIST1',
              contact: 'meenakshi@example.com',
              turnstileToken: 'test-valid-turnstile-token'
            })
          }),
          env
        });
        assert.equal(okRes.status, 200);
        const okBody = (await okRes.json()) as { application: Record<string, any> };
        assert.equal(okBody.application.firstName, 'Meenakshi');
        assert.equal(okBody.application.email, undefined);
        assert.equal(okBody.application.whatsapp_number, undefined);
        assert.equal(okBody.application.admin_notes, undefined);

        // Wrong contact vs unknown ref -> identical anti-enumeration 404 body
        const wrongContactRes = await statusPost({
          request: new Request('https://www.unikorn360.com/api/creators/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.141' },
            body: JSON.stringify({
              referenceNumber: 'U360-CR-EXIST1',
              contact: 'wrong@example.com',
              turnstileToken: 'test-valid-turnstile-token'
            })
          }),
          env
        });
        const unknownRefRes = await statusPost({
          request: new Request('https://www.unikorn360.com/api/creators/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.142' },
            body: JSON.stringify({
              referenceNumber: 'U360-CR-NOPE99',
              contact: 'wrong@example.com',
              turnstileToken: 'test-valid-turnstile-token'
            })
          }),
          env
        });
        assert.equal(wrongContactRes.status, 404);
        assert.equal(unknownRefRes.status, 404);
        assert.equal(await wrongContactRes.text(), await unknownRefRes.text());
      }
    );

    // Verify all 6 Creator SQL migrations exist in repository
    const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
    const requiredMigrations = [
      '20261028_creator_network_tables.sql',
      '20261104_creator_upload_sessions.sql',
      '20261105_submit_creator_application_rpc.sql',
      '20261106_harden_creator_submission_transaction.sql',
      '20261107_creator_upload_session_protection.sql',
      '20261207_creator_upload_session_dedupe_fix.sql'
    ];
    for (const file of requiredMigrations) {
      assert.ok(fs.existsSync(path.join(migrationsDir, file)), `Missing required Creator migration: ${file}`);
    }

    // Verify browser bundle (if built) contains ZERO server secret key identifiers or values
    const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
    if (fs.existsSync(distAssetsDir)) {
      const jsFiles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.js'));
      assert.ok(jsFiles.length > 0, 'Expected compiled JS chunks in dist/assets');
      for (const jsFile of jsFiles) {
        const content = fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf8');
        assert.ok(!/sb_secret_[A-Za-z0-9_-]{8,}/.test(content), `Found sb_secret_ literal in ${jsFile}`);
        assert.ok(!content.includes('SUPABASE_SERVICE_ROLE_KEY'), `Found SUPABASE_SERVICE_ROLE_KEY in ${jsFile}`);
      }
    }
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected test runner error:', err);
  process.exit(1);
});
