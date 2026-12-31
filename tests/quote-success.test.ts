import assert from 'node:assert/strict';
import {
  fireQuoteConversionIfEligible,
  parseInrEstimate,
  readRecentQuoteSubmission,
  resetQuoteAnalyticsForTests,
  resolveGoogleAdsSendTo,
  saveRecentQuoteSubmission,
  type QuoteSubmissionReceipt
} from '../src/lib/quoteAnalytics';
import { resolvePublicRouteMeta } from '../src/lib/seo';
import { setConsentPreferences, resetConsentForTests } from '../src/lib/consent';
import { forwardEnquiryToReception360IfConfigured } from '../src/lib/receptionistServerCore';

function createMockWindow() {
  const storage = new Map<string, string>();
  const gtagCalls: unknown[][] = [];
  const dataLayer: Array<Record<string, unknown>> = [];

  const mockWindow = {
    sessionStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v);
      },
      removeItem: (k: string) => {
        storage.delete(k);
      }
    },
    dataLayer,
    gtag: (...args: unknown[]) => {
      gtagCalls.push(args);
    }
  };

  return { mockWindow, gtagCalls, dataLayer };
}

async function run() {
  // 1. Direct/ordinary visit to /quote-success must NEVER fire lead conversion
  {
    resetQuoteAnalyticsForTests();
    const { mockWindow, gtagCalls, dataLayer } = createMockWindow();
    (globalThis as unknown as { window: unknown }).window = mockWindow;

    assert.equal(readRecentQuoteSubmission(), null);
    const result = fireQuoteConversionIfEligible(null, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionId: 'AW-123456/AbCdEf'
    });

    assert.deepEqual(result, { fired: false, reason: 'no_receipt' });
    assert.equal(gtagCalls.length, 0);
    assert.equal(dataLayer.length, 0);
  }

  // 2. Local preview fallback & WhatsApp-only handoff MUST NOT fire primary conversions
  {
    resetQuoteAnalyticsForTests();
    const { mockWindow, gtagCalls, dataLayer } = createMockWindow();
    (globalThis as unknown as { window: unknown }).window = mockWindow;

    const previewReceipt: QuoteSubmissionReceipt = {
      submissionId: 'sub-preview-001',
      referenceCode: 'U360-REC-PREVIEW',
      sourceSurface: 'quote_modal',
      serviceLabel: 'BUILD360',
      storage: 'preview_memory',
      persistedToInbox360: true,
      conversionEligible: false,
      createdAt: '2026-12-21T12:00:00.000Z'
    };
    const resPreview = fireQuoteConversionIfEligible(previewReceipt, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionLabel: 'AbCdEf'
    });
    assert.deepEqual(resPreview, {
      fired: false,
      reason: 'unverified_submission',
      transactionId: 'U360-REC-PREVIEW'
    });

    const whatsappReceipt: QuoteSubmissionReceipt = {
      submissionId: 'sub-wa-001',
      referenceCode: 'U360-QT-WA1',
      sourceSurface: 'contact_page',
      serviceLabel: 'SETUP360',
      storage: 'whatsapp_handoff',
      persistedToInbox360: false,
      conversionEligible: false,
      createdAt: '2026-12-21T12:00:00.000Z'
    };
    const resWa = fireQuoteConversionIfEligible(whatsappReceipt, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionLabel: 'AbCdEf'
    });
    assert.deepEqual(resWa, {
      fired: false,
      reason: 'unverified_submission',
      transactionId: 'U360-QT-WA1'
    });

    assert.equal(gtagCalls.length, 0);
    assert.equal(dataLayer.length, 0);
  }

  // 3. Verified Supabase submission fires GA4 + Google Ads + dataLayer once ONLY WITH analytics consent
  {
    resetQuoteAnalyticsForTests();
    resetConsentForTests();
    const { mockWindow, gtagCalls, dataLayer } = createMockWindow();
    (globalThis as unknown as { window: unknown }).window = mockWindow;

    const receipt: QuoteSubmissionReceipt = {
      submissionId: 'sub-test-001',
      referenceCode: 'U360-REC-20261221-1001',
      sourceSurface: 'quote_modal',
      serviceLabel: 'Custom Business Software',
      packageLabel: 'Growth Tier',
      priceLabel: '₹45,000',
      estimatedValueInr: parseInrEstimate('₹45,000'),
      storage: 'supabase',
      persistedToInbox360: true,
      conversionEligible: true,
      createdAt: '2026-12-21T12:00:00.000Z'
    };

    // Without consent: MUST NOT fire
    const withoutConsent = fireQuoteConversionIfEligible(receipt, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionLabel: 'AbCdEf'
    });
    assert.deepEqual(withoutConsent, {
      fired: false,
      reason: 'unverified_submission',
      transactionId: 'U360-REC-20261221-1001'
    });
    assert.equal(gtagCalls.length, 0);

    // With explicit analytics consent:
    // - Unclassified enquiry emits ONLY operational `enquiry_persisted` (NO `generate_lead`!)
    setConsentPreferences({ analytics: true, marketing: false });

    saveRecentQuoteSubmission(receipt);
    const loaded = readRecentQuoteSubmission();
    assert.ok(loaded);
    assert.equal(loaded.referenceCode, 'U360-REC-20261221-1001');
    assert.equal(loaded.estimatedValueInr, 45000);
    assert.equal(loaded.conversionEligible, true);

    const unclassifiedResult = fireQuoteConversionIfEligible(loaded, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionLabel: 'AbCdEf'
    });
    assert.deepEqual(unclassifiedResult, {
      fired: true,
      transactionId: 'U360-REC-20261221-1001',
      ga4Fired: false,
      googleAdsFired: false,
      googleAdsSendTo: undefined
    });
    assert.equal(gtagCalls.length, 1);
    assert.equal(gtagCalls[0][1], 'enquiry_persisted');

    // Verified commercial enquiry (`recordKind: 'commercial'`) emits `enquiry_persisted` + `generate_lead` + Ads `conversion`
    resetQuoteAnalyticsForTests();
    const commercialReceipt: QuoteSubmissionReceipt = {
      ...receipt,
      submissionId: 'sub-test-commercial-001',
      recordKind: 'commercial'
    };
    const first = fireQuoteConversionIfEligible(commercialReceipt, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionLabel: 'AbCdEf'
    });

    assert.deepEqual(first, {
      fired: true,
      transactionId: 'U360-REC-20261221-1001',
      ga4Fired: true,
      googleAdsFired: true,
      googleAdsSendTo: 'AW-123456/AbCdEf'
    });

    assert.equal(gtagCalls.length, 4);
    assert.equal(gtagCalls[1][1], 'enquiry_persisted');
    assert.equal(gtagCalls[2][0], 'event');
    assert.equal(gtagCalls[2][1], 'generate_lead');
    assert.equal((gtagCalls[2][2] as Record<string, unknown>).transaction_id, 'U360-REC-20261221-1001');
    assert.equal((gtagCalls[2][2] as Record<string, unknown>).value, 45000);

    assert.equal(gtagCalls[3][0], 'event');
    assert.equal(gtagCalls[3][1], 'conversion');
    assert.equal((gtagCalls[3][2] as Record<string, unknown>).send_to, 'AW-123456/AbCdEf');
    assert.equal((gtagCalls[3][2] as Record<string, unknown>).transaction_id, 'U360-REC-20261221-1001');

    assert.equal(dataLayer.length, 2);
    assert.equal(dataLayer[1].event, 'quote_submission_success');
    assert.equal(dataLayer[1].transaction_id, 'U360-REC-20261221-1001');

    const serialized = JSON.stringify({ gtagCalls, dataLayer });
    assert.equal(serialized.includes('customerName'), false);
    assert.equal(serialized.includes('contactNumber'), false);
    assert.equal(serialized.includes('email'), false);

    // 4. Duplicate conversion prevention (browser refresh / re-mount)
    const duplicate = fireQuoteConversionIfEligible(commercialReceipt, {
      ga4MeasurementId: 'G-TEST1234',
      googleAdsId: 'AW-123456',
      googleAdsConversionLabel: 'AbCdEf'
    });
    assert.deepEqual(duplicate, {
      fired: false,
      reason: 'already_tracked',
      transactionId: 'U360-REC-20261221-1001'
    });
    assert.equal(gtagCalls.length, 4);
    assert.equal(dataLayer.length, 2);
  }

  // 5. Google Ads send_to resolution (full AW-ID/label vs separate ID + label)
  {
    assert.equal(
      resolveGoogleAdsSendTo({ googleAdsConversionId: 'AW-999/XYZ' }),
      'AW-999/XYZ'
    );
    assert.equal(
      resolveGoogleAdsSendTo({ googleAdsId: 'AW-999', googleAdsConversionLabel: 'XYZ' }),
      'AW-999/XYZ'
    );
    assert.equal(resolveGoogleAdsSendTo({ googleAdsId: 'AW-999' }), '');
  }

  // 6. SEO metadata for /quote-success must be 200 & noindex, nofollow
  {
    const seo = resolvePublicRouteMeta('/quote-success');
    assert.equal(seo.statusCode, 200);
    assert.equal(seo.isIndexable, false);
    assert.equal(seo.robots, 'noindex, nofollow');
  }

  // 7. Optional Reception360 forwarding hook
  {
    const sampleRecord = {
      id: 'enq-1',
      reference_code: 'U360-REC-20261221-1001',
      session_id: 'web-quote_modal',
      source_mode: 'live' as const,
      detected_language: 'en' as const,
      page_url: '/services',
      customer_name: 'Test Buyer',
      business_name: 'Test Co',
      contact_number: '+919884824360',
      email: 'buyer@example.com',
      service_required: 'Custom Software',
      project_description: 'Need custom quotation system',
      budget_range: '₹45,000',
      expected_timeline: null,
      created_at: '2026-12-21T12:00:00.000Z'
    };

    const disabled = await forwardEnquiryToReception360IfConfigured(sampleRecord, {});
    assert.deepEqual(disabled, { forwarded: false });

    const originalFetch = globalThis.fetch;
    let capturedUrl = '';
    let capturedAuth = '';
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedAuth = String((init?.headers as Record<string, string>)?.Authorization || '');
      return new Response(JSON.stringify({ ok: true }), { status: 202 });
    }) as typeof fetch;

    try {
      const enabled = await forwardEnquiryToReception360IfConfigured(sampleRecord, {
        RECEPTION360_ENQUIRY_WEBHOOK_URL: 'https://reception360.example.com/webhooks/website-enquiry',
        RECEPTION360_ENQUIRY_WEBHOOK_TOKEN: 'secret-token-123'
      });
      assert.deepEqual(enabled, { forwarded: true, status: 202 });
      assert.equal(capturedUrl, 'https://reception360.example.com/webhooks/website-enquiry');
      assert.equal(capturedAuth, 'Bearer secret-token-123');
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  console.log('ALL QUOTE-SUCCESS TESTS PASSED (7/7)');
}

run();
