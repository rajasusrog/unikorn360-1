import assert from 'node:assert/strict';
import {
  buildMinimalWhatsAppHandoffUrl,
  readRecentQuoteSubmission,
  saveRecentQuoteSubmission,
  QUOTE_RECEIPT_STORAGE_KEY
} from '../src/lib/quoteAnalytics';
import {
  clearBuyerEnquiryDraft,
  loadBuyerEnquiryDraft,
  saveBuyerEnquiryDraft
} from '../src/lib/enquiryDraft';
import { createClientSubmissionId } from '../src/lib/quoteSubmission';
import { validateEnquirySubmissionPayload } from '../src/lib/receptionistKnowledge';
import { insertEnquiryIntoSupabaseRest } from '../src/lib/receptionistServerCore';
import { onRequestPost } from '../functions/api/receptionist/enquiry';

function createMockSessionStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    raw: map
  };
}

const FAKE_ENV = {
  SUPABASE_URL: 'https://exampleproj.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_step06_test_only_key',
  TURNSTILE_SECRET_KEY: 'turnstile-mock-secret'
};

async function run() {
  let passed = 0;

  // 1. S06-02: saveRecentQuoteSubmission strips PII-bearing whatsappUrl from sessionStorage
  {
    const sessionStorage = createMockSessionStorage();
    (globalThis as unknown as { window: unknown }).window = { sessionStorage };
    saveRecentQuoteSubmission({
      submissionId: 'sub-1',
      referenceCode: 'U360-REC-PRIV01',
      sourceSurface: 'quote_modal',
      serviceLabel: 'Industrial Website',
      storage: 'supabase',
      persistedToInbox360: true,
      conversionEligible: true,
      whatsappUrl: 'https://wa.me/919884824360?text=Name%3A%20Private%20Person%209000099999',
      createdAt: '2026-12-31T07:00:00.000Z'
    });
    const storedRaw = sessionStorage.getItem(QUOTE_RECEIPT_STORAGE_KEY) || '';
    assert.equal(storedRaw.includes('whatsappUrl'), false);
    assert.equal(storedRaw.includes('Private%20Person'), false);
    assert.equal(storedRaw.includes('9000099999'), false);
    passed++;
  }

  // 2. S06-02: readRecentQuoteSubmission drops legacy stored whatsappUrl containing PII
  {
    const sessionStorage = createMockSessionStorage();
    (globalThis as unknown as { window: unknown }).window = { sessionStorage };
    sessionStorage.setItem(
      QUOTE_RECEIPT_STORAGE_KEY,
      JSON.stringify({
        submissionId: 'sub-legacy',
        referenceCode: 'U360-REC-LEGACY',
        sourceSurface: 'contact_page',
        serviceLabel: 'BUILD360',
        storage: 'supabase',
        persistedToInbox360: true,
        conversionEligible: true,
        whatsappUrl: 'https://wa.me/919884824360?text=LegacySecretEmail%40example.com',
        createdAt: '2026-12-20T00:00:00.000Z'
      })
    );
    const loaded = readRecentQuoteSubmission();
    assert.ok(loaded);
    assert.equal(loaded.whatsappUrl, undefined);
    assert.equal(JSON.stringify(loaded).includes('LegacySecretEmail'), false);
    passed++;
  }

  // 3. S06-02: buildMinimalWhatsAppHandoffUrl carries ONLY referenceCode + serviceLabel
  {
    const url = buildMinimalWhatsAppHandoffUrl('U360-REC-SAFE01', 'Industrial Website');
    assert.ok(url.startsWith('https://wa.me/'));
    const decoded = decodeURIComponent(url);
    assert.ok(decoded.includes('U360-REC-SAFE01'));
    assert.ok(decoded.includes('Industrial Website'));
    assert.equal(decoded.includes('@'), false);
    passed++;
  }

  // 4. S06-02: clearBuyerEnquiryDraft clears stored draft cleanly
  {
    const sessionStorage = createMockSessionStorage();
    (globalThis as unknown as { window: unknown }).window = { sessionStorage };
    saveBuyerEnquiryDraft({ name: 'Test User', phone: '9000000000', email: 't@example.invalid' });
    assert.equal(loadBuyerEnquiryDraft().name, 'Test User');
    clearBuyerEnquiryDraft();
    assert.deepEqual(loadBuyerEnquiryDraft(), {});
    passed++;
  }

  // 5. S06-04: createClientSubmissionId uses opaque web-sub:<uuid> namespace (zero collision w/ enq:*)
  {
    const id1 = createClientSubmissionId();
    const id2 = createClientSubmissionId();
    assert.match(id1, /^web-sub:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    assert.notEqual(id1, id2);
    assert.equal(id1.startsWith('enq:'), false);
    passed++;
  }

  // 6. S06-03 & S06-04: validateEnquirySubmissionPayload preserves expectedTimeline & validates dedupe key
  {
    const validKey = createClientSubmissionId();
    const okRes = validateEnquirySubmissionPayload({
      sessionId: 'web-quote_modal',
      sourceMode: 'live',
      detectedLanguage: 'en',
      clientSubmissionId: validKey,
      enquiry: {
        customerName: 'Example Buyer',
        businessName: 'Example Co',
        contactNumber: '9000000000',
        email: 'buyer@example.invalid',
        serviceRequired: 'Industrial Website',
        projectDescription: 'Need a modern B2B website',
        budgetRange: 'Request a quote',
        expectedTimeline: 'Within 2 weeks'
      },
      conversationHistory: []
    });
    assert.equal(okRes.ok, true);
    if (okRes.ok) {
      assert.equal(okRes.data.enquiry.expectedTimeline, 'Within 2 weeks');
      assert.equal(okRes.data.clientSubmissionId, validKey);
    }

    // Reject PII-bearing string in clientSubmissionId (silently dropped -> undefined)
    const piiAttempt = validateEnquirySubmissionPayload({
      sessionId: 'web-quote_modal',
      sourceMode: 'live',
      detectedLanguage: 'en',
      clientSubmissionId: 'email:buyer@example.invalid',
      enquiry: {
        customerName: 'Example Buyer',
        contactNumber: '9000000000',
        email: 'buyer@example.invalid',
        serviceRequired: 'Industrial Website',
        projectDescription: 'Need a modern B2B website'
      },
      conversationHistory: []
    });
    assert.equal(piiAttempt.ok, true);
    if (piiAttempt.ok) {
      assert.equal(piiAttempt.data.clientSubmissionId, undefined);
    }
    passed++;
  }

  // 7. S06-03 & S06-04: insertEnquiryIntoSupabaseRest populates expected_timeline & enquiry_dedupe_key
  {
    const dedupeKey = createClientSubmissionId();
    let seenPayload: Record<string, unknown> = {};
    const saved = await insertEnquiryIntoSupabaseRest(
      {
        sessionId: 'web-quote_modal',
        sourceMode: 'live',
        detectedLanguage: 'en',
        clientSubmissionId: dedupeKey,
        enquiry: {
          customerName: 'Example Buyer',
          businessName: '',
          contactNumber: '9000000000',
          email: 'buyer@example.invalid',
          serviceRequired: 'Industrial Website',
          projectDescription: 'Need a modern B2B website',
          budgetRange: 'Request a quote',
          expectedTimeline: 'Within 2 weeks'
        },
        conversationHistory: []
      },
      FAKE_ENV,
      (async (_url: RequestInfo | URL, init?: RequestInit) => {
        seenPayload = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
        return new Response(
          JSON.stringify([{ id: 'row-1', reference_code: 'U360-REC-NEW001', created_at: '2026-12-31T07:00:00Z' }]),
          { status: 201 }
        );
      }) as typeof fetch
    );
    assert.equal(saved.ok, true);
    assert.equal(seenPayload.expected_timeline, 'Within 2 weeks');
    assert.equal(seenPayload.enquiry_dedupe_key, dedupeKey);
    if (saved.ok) {
      assert.equal(saved.deduplicated, false);
      assert.equal(saved.record.reference_code, 'U360-REC-NEW001');
    }
    passed++;
  }

  // 8. S06-04: Retry hitting 409/23505 returns ONLY non-PII confirmation metadata (deduplicated: true)
  {
    const dedupeKey = createClientSubmissionId();
    const saved = await insertEnquiryIntoSupabaseRest(
      {
        sessionId: 'web-quote_modal',
        sourceMode: 'live',
        detectedLanguage: 'en',
        clientSubmissionId: dedupeKey,
        enquiry: {
          customerName: 'Example Buyer',
          businessName: '',
          contactNumber: '9000000000',
          email: 'buyer@example.invalid',
          serviceRequired: 'Industrial Website',
          projectDescription: 'Need a modern B2B website',
          budgetRange: 'Request a quote',
          expectedTimeline: 'Within 2 weeks'
        },
        conversationHistory: []
      },
      FAKE_ENV,
      (async (url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'GET') {
          assert.ok(String(url).includes('enquiry_dedupe_key=eq.'));
          return new Response(
            JSON.stringify([
              {
                id: 'row-existing',
                reference_code: 'U360-REC-DUP001',
                created_at: '2026-12-31T07:00:00Z',
                email: 'buyer@example.invalid',
                service_required: 'Industrial Website',
                expected_timeline: 'Within 2 weeks'
              }
            ]),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ code: '23505', message: 'duplicate key value' }), { status: 409 });
      }) as typeof fetch
    );
    assert.equal(saved.ok, true);
    if (saved.ok) {
      assert.equal(saved.deduplicated, true);
      assert.equal(saved.record.reference_code, 'U360-REC-DUP001');
      assert.equal(saved.record.email, undefined);
      assert.equal(saved.record.contact_number, undefined);
    }
    passed++;
  }

  // 9. S06-04: Unverified 409 MUST NOT be treated as deduplicated persistence
  {
    const dedupeKey = createClientSubmissionId();
    const failed = await insertEnquiryIntoSupabaseRest(
      {
        sessionId: 'web-quote_modal',
        sourceMode: 'live',
        detectedLanguage: 'en',
        clientSubmissionId: dedupeKey,
        enquiry: {
          customerName: 'Example Buyer',
          businessName: '',
          contactNumber: '9000000000',
          email: 'buyer@example.invalid',
          serviceRequired: 'Industrial Website',
          projectDescription: 'Need a modern B2B website',
          budgetRange: '',
          expectedTimeline: ''
        },
        conversationHistory: []
      },
      FAKE_ENV,
      (async (_url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'GET') {
          return new Response(JSON.stringify([]), { status: 200 });
        }
        return new Response(JSON.stringify({ code: '23505', message: 'unrelated conflict' }), { status: 409 });
      }) as typeof fetch
    );
    assert.equal(failed.ok, false);
    if (!failed.ok) {
      assert.equal(failed.status, 409);
    }
    passed++;
  }

  // 10. S06-04: E2E onRequestPost duplicate retry returns 200 deduplicated=true & handles notif 409 idempotently
  {
    const originalFetch = globalThis.fetch;
    const dedupeKey = createClientSubmissionId();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('challenges.cloudflare.com/turnstile')) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      if (url.includes('/rest/v1/receptionist_enquiries') && init?.method === 'POST') {
        return new Response(JSON.stringify({ code: '23505', message: 'duplicate key value' }), { status: 409 });
      }
      if (url.includes('/rest/v1/receptionist_enquiries') && init?.method === 'GET') {
        return new Response(
          JSON.stringify([
            {
              id: 'row-e2e-dup',
              reference_code: 'U360-REC-E2EDUP',
              created_at: '2026-12-31T07:00:00Z',
              email: 'buyer@example.invalid',
              service_required: 'Industrial Website',
              expected_timeline: 'Within 2 weeks'
            }
          ]),
          { status: 200 }
        );
      }
      if (url.includes('/rest/v1/inbox360_operational_notifications') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            code: '23505',
            details: 'Key (event_key)=(enquiry:U360-REC-E2EDUP) already exists.'
          }),
          { status: 409 }
        );
      }
      return new Response(null, { status: 204 });
    }) as typeof fetch;

    try {
      const req = new Request('https://www.unikorn360.com/api/receptionist/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.77' },
        body: JSON.stringify({
          turnstileToken: 'mock-valid',
          sessionId: 'web-quote_modal',
          sourceMode: 'live',
          detectedLanguage: 'en',
          clientSubmissionId: dedupeKey,
          enquiry: {
            customerName: 'Example Buyer',
            contactNumber: '9000000000',
            email: 'buyer@example.invalid',
            serviceRequired: 'Industrial Website',
            projectDescription: 'Need a modern B2B website',
            expectedTimeline: 'Within 2 weeks'
          },
          conversationHistory: []
        })
      });
      const res = await onRequestPost({ request: req, env: FAKE_ENV });
      const body = (await res.json()) as Record<string, unknown>;
      assert.equal(res.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.deduplicated, true);
      assert.equal(body.referenceCode, 'U360-REC-E2EDUP');
      assert.equal(body.notificationRecorded, true);
      passed++;
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  // 11. S06-04: Mismatched payload reusing existing web-sub:<uuid> MUST be rejected with 409
  {
    const dedupeKey = createClientSubmissionId();
    const mismatch = await insertEnquiryIntoSupabaseRest(
      {
        sessionId: 'web-quote_modal',
        sourceMode: 'live',
        detectedLanguage: 'en',
        clientSubmissionId: dedupeKey,
        enquiry: {
          customerName: 'Different Buyer',
          businessName: '',
          contactNumber: '9000000001',
          email: 'other@example.invalid',
          serviceRequired: 'Different Service',
          projectDescription: 'Completely different submission reusing same key',
          budgetRange: '',
          expectedTimeline: 'Flexible'
        },
        conversationHistory: []
      },
      FAKE_ENV,
      (async (_url: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'GET') {
          return new Response(
            JSON.stringify([
              {
                id: 'row-orig',
                reference_code: 'U360-REC-ORIG01',
                created_at: '2026-12-31T07:00:00Z',
                email: 'buyer@example.invalid',
                service_required: 'Industrial Website',
                expected_timeline: 'Within 2 weeks'
              }
            ]),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ code: '23505', message: 'duplicate key value' }), { status: 409 });
      }) as typeof fetch
    );
    assert.equal(mismatch.ok, false);
    if (!mismatch.ok) {
      assert.equal(mismatch.status, 409);
      assert.equal(mismatch.error.includes('U360-REC-ORIG01'), false);
    }
    passed++;
  }

  console.log(`ALL STEP 06 ENQUIRY INTEGRITY TESTS PASSED (${passed}/11)`);
}

run();
