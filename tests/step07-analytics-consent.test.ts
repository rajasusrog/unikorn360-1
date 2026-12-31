import assert from 'node:assert/strict';
import {
  CONSENT_STORAGE_KEY,
  CONSENT_VERSION,
  getConsentPreferences,
  hasAnalyticsConsent,
  hasMarketingConsent,
  resetConsentForTests,
  setConsentPreferences
} from '../src/lib/consent';
import {
  ATTRIBUTION_STORAGE_KEY,
  captureAttributionVisit,
  clearPersistedAttribution,
  getCurrentAttribution,
  resetAttributionForTests,
  sanitizeLandingPath,
  validateAttributionPayload
} from '../src/lib/attribution';
import { validateEnquirySubmissionPayload } from '../src/lib/receptionistKnowledge';
import { insertEnquiryIntoSupabaseRest } from '../src/lib/receptionistServerCore';
import {
  ensureGtagLoaded,
  resetQuoteAnalyticsForTests,
  syncGtagConsentState,
  trackCanonicalEvent,
  trackSpaPageView
} from '../src/lib/quoteAnalytics';
import { computeCommercialKpis } from '../src/lib/commercialKpis';

function createMockBrowser() {
  const ls = new Map<string, string>();
  const ss = new Map<string, string>();
  const gtagCalls: unknown[][] = [];
  const dataLayer: Array<Record<string, unknown>> = [];
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => ls.get(k) ?? null,
      setItem: (k: string, v: string) => ls.set(k, v),
      removeItem: (k: string) => ls.delete(k)
    },
    sessionStorage: {
      getItem: (k: string) => ss.get(k) ?? null,
      setItem: (k: string, v: string) => ss.set(k, v),
      removeItem: (k: string) => ss.delete(k)
    },
    dataLayer,
    gtag: (...args: unknown[]) => gtagCalls.push(args)
  };
  (globalThis as unknown as { window: unknown }).window = mockWindow;
  return { ls, ss, gtagCalls, dataLayer, mockWindow };
}

async function run() {
  let passed = 0;

  // 1. First visit without consent: optional categories strictly false
  {
    createMockBrowser();
    resetConsentForTests();
    assert.equal(getConsentPreferences(), null);
    assert.equal(hasAnalyticsConsent(), false);
    assert.equal(hasMarketingConsent(), false);
    passed++;
  }

  // 2. Reject optional, analytics-only, marketing-only, accept both, withdraw
  {
    const { ls } = createMockBrowser();
    resetConsentForTests();

    setConsentPreferences({ analytics: false, marketing: false });
    assert.equal(hasAnalyticsConsent(), false);
    assert.equal(hasMarketingConsent(), false);

    setConsentPreferences({ analytics: true, marketing: false });
    assert.equal(hasAnalyticsConsent(), true);
    assert.equal(hasMarketingConsent(), false);

    setConsentPreferences({ analytics: false, marketing: true });
    assert.equal(hasAnalyticsConsent(), false);
    assert.equal(hasMarketingConsent(), true);

    setConsentPreferences({ analytics: true, marketing: true });
    assert.equal(hasAnalyticsConsent(), true);
    assert.equal(hasMarketingConsent(), true);

    // Withdraw
    setConsentPreferences({ analytics: false, marketing: false });
    assert.equal(hasAnalyticsConsent(), false);
    assert.equal(hasMarketingConsent(), false);

    // Stale consent version treated as undecided
    ls.set(
      CONSENT_STORAGE_KEY,
      JSON.stringify({
        version: 'old-version-0',
        necessary: true,
        analytics: true,
        marketing: true,
        decidedAt: '2026-01-01T00:00:00.000Z'
      })
    );
    resetConsentForTests();
    assert.equal(getConsentPreferences(), null);
    assert.notEqual(CONSENT_VERSION, 'old-version-0');
    passed++;
  }

  // 3. Attribution pre-consent: in-memory only (zero localStorage write!)
  {
    const { ls } = createMockBrowser();
    resetConsentForTests();
    resetAttributionForTests();
    const snap = captureAttributionVisit(
      '?utm_source=instagram&utm_medium=organic_social&utm_campaign=u360_2027_01_webintel360&utm_content=reel01_ta&email=leak@example.com&phone=9999999999',
      '/services/websites-software/website-development?secret=abc',
      'https://l.instagram.com/some/path?token=xyz'
    );
    assert.equal(ls.get(ATTRIBUTION_STORAGE_KEY), undefined);
    assert.equal(snap.first_touch.utm_source, 'instagram');
    assert.equal(snap.first_touch.utm_campaign, 'u360_2027_01_webintel360');
    assert.equal(snap.first_touch.landing_page, '/services/websites-software/website-development');
    assert.equal(snap.first_touch.referring_domain, 'l.instagram.com');
    assert.equal(JSON.stringify(snap).includes('leak@example.com'), false);
    assert.equal(JSON.stringify(snap).includes('9999999999'), false);
    assert.equal(JSON.stringify(snap).includes('token=xyz'), false);
    passed++;
  }

  // 4. Attribution post-consent: multi-touch preserves first touch & does not overwrite w/ direct return
  {
    const { ls } = createMockBrowser();
    resetConsentForTests();
    resetAttributionForTests();
    setConsentPreferences({ analytics: true, marketing: false });

    const t0 = Date.parse('2026-12-01T00:00:00.000Z');
    captureAttributionVisit('?utm_source=instagram&utm_medium=organic_social&utm_campaign=reel01', '/', 'https://instagram.com', t0);
    assert.ok(ls.get(ATTRIBUTION_STORAGE_KEY));

    // Direct return must NOT overwrite known last_touch
    const afterDirect = captureAttributionVisit('', '/build360', '', t0 + 60_000);
    assert.equal(afterDirect.first_touch.utm_source, 'instagram');
    assert.equal(afterDirect.last_touch.utm_source, 'instagram');

    // New campaign updates last_touch while preserving first_touch
    const afterGoogle = captureAttributionVisit('?utm_source=google&utm_medium=organic_gbp', '/contact', 'https://google.com', t0 + 120_000);
    assert.equal(afterGoogle.first_touch.utm_source, 'instagram');
    assert.equal(afterGoogle.last_touch.utm_source, 'google');

    clearPersistedAttribution();
    assert.equal(ls.get(ATTRIBUTION_STORAGE_KEY), undefined);
    // In-memory snapshot MUST also be cleared on withdrawal!
    assert.equal(getCurrentAttribution(), null);
    passed++;
  }

  // 5. Server-side validateAttributionPayload rejects unknown versions, extra keys, phone/encoded PII & UUID paths
  {
    const nowIso = new Date().toISOString();
    assert.equal(validateAttributionPayload({ v: 99, first_touch: {}, last_touch: {} }), null);
    assert.equal(validateAttributionPayload('not-an-object'), null);
    // Reject extra top-level property
    assert.equal(
      validateAttributionPayload({
        v: 1,
        extra: true,
        first_touch: { utm_source: '(direct)', utm_medium: '(none)', landing_page: '/', captured_at: nowIso },
        last_touch: { utm_source: '(direct)', utm_medium: '(none)', landing_page: '/', captured_at: nowIso }
      }),
      null
    );
    // Reject phone-number UTM token & encoded @
    assert.equal(
      validateAttributionPayload({
        v: 1,
        first_touch: { utm_source: '9876543210', utm_medium: 'organic_social', landing_page: '/', captured_at: nowIso },
        last_touch: { utm_source: '(direct)', utm_medium: '(none)', landing_page: '/', captured_at: nowIso }
      }),
      null
    );
    assert.equal(
      validateAttributionPayload({
        v: 1,
        first_touch: { utm_source: 'buyer%40example.com', utm_medium: 'organic_social', landing_page: '/', captured_at: nowIso },
        last_touch: { utm_source: '(direct)', utm_medium: '(none)', landing_page: '/', captured_at: nowIso }
      }),
      null
    );
    // Redact UUID & phone segments inside landing paths
    assert.equal(
      sanitizeLandingPath('/enquiries/550e8400-e29b-41d4-a716-446655440000/9876543210'),
      '/enquiries/[redacted]/[redacted]'
    );
    // Valid attribution passes server validation
    const valid = validateAttributionPayload({
      v: 1,
      first_touch: { utm_source: 'instagram', utm_medium: 'organic_social', utm_campaign: 'reel_01', landing_page: '/services', captured_at: nowIso },
      last_touch: { utm_source: 'instagram', utm_medium: 'organic_social', landing_page: '/services', captured_at: nowIso }
    });
    assert.ok(valid);
    assert.equal(valid.first_touch.utm_source, 'instagram');
    passed++;
  }

  // 5b. Storage getter throwing SecurityError does NOT crash consent or attribution
  {
    const throwingWindow = {};
    Object.defineProperty(throwingWindow, 'localStorage', {
      get() {
        throw new Error('SecurityError');
      }
    });
    (globalThis as unknown as { window: unknown }).window = throwingWindow;
    resetConsentForTests();
    assert.equal(getConsentPreferences(), null);
    assert.equal(hasAnalyticsConsent(), false);
    const prefs = setConsentPreferences({ analytics: false, marketing: false });
    assert.equal(prefs.analytics, false);
    const snap = captureAttributionVisit('?utm_source=instagram&utm_medium=social', '/services');
    assert.equal(snap.first_touch.utm_source, 'instagram');
    clearPersistedAttribution();
    assert.equal(getCurrentAttribution(), null);
    passed++;
  }

  // 5c. End-to-end server validation + default-disabled attribution persistence pre-migration
  {
    const nowIso = new Date().toISOString();
    const validEnquiry = validateEnquirySubmissionPayload({
      sessionId: 'web-quote_modal',
      sourceMode: 'live',
      detectedLanguage: 'en',
      pageUrl: '/services',
      record_kind: 'commercial', // MUST be ignored from public clients!
      attribution: {
        v: 1,
        first_touch: {
          utm_source: 'internal_qa',
          utm_medium: 'qa_test',
          utm_campaign: 'u360_step07c_validation',
          landing_page: '/services',
          captured_at: nowIso
        },
        last_touch: {
          utm_source: 'internal_qa',
          utm_medium: 'qa_test',
          utm_campaign: 'u360_step07c_validation',
          landing_page: '/services',
          captured_at: nowIso
        }
      },
      enquiry: {
        customerName: 'QA Test',
        businessName: 'QA Co',
        contactNumber: '+919876543210',
        email: 'qa@example.com',
        serviceRequired: 'Industrial Websites',
        projectDescription: 'Testing validated attribution persistence',
        budgetRange: '₹45,000',
        expectedTimeline: 'Within 2 weeks'
      },
      conversationHistory: []
    });
    assert.equal(validEnquiry.ok, true);
    if (validEnquiry.ok) {
      assert.equal('record_kind' in validEnquiry.data, false);
      assert.ok(validEnquiry.data.attribution);

      let capturedBody: Record<string, unknown> = {};
      const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
        capturedBody = JSON.parse(String(init?.body || '{}'));
        return new Response(JSON.stringify([{ id: 'enq-1', reference_code: 'U360-REC-TEST01', created_at: nowIso }]), { status: 201 });
      }) as typeof fetch;

      // Default disabled (pre-migration): MUST omit `attribution` & report `migration_pending`
      const preMig = await insertEnquiryIntoSupabaseRest(
        validEnquiry.data,
        { SUPABASE_URL: 'https://test.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-key' },
        mockFetch
      );
      assert.equal(preMig.ok, true);
      if (preMig.ok) {
        assert.equal('attribution' in capturedBody, false);
        assert.equal('record_kind' in capturedBody, false);
        assert.equal(preMig.attributionPersisted, false);
        assert.equal(preMig.attributionStatus, 'migration_pending');
      }

      // Fail-closed: flag=true WITHOUT allowlist MUST disable persistence (never unrestricted!)
      const missingAllowlist = await insertEnquiryIntoSupabaseRest(
        validEnquiry.data,
        {
          SUPABASE_URL: 'https://test.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          ATTRIBUTION_PERSISTENCE_ENABLED: 'true'
        },
        mockFetch,
        { qaAuthorized: true }
      );
      assert.equal(missingAllowlist.ok, true);
      if (missingAllowlist.ok) {
        assert.equal('attribution' in capturedBody, false);
        assert.equal(missingAllowlist.attributionPersisted, false);
        assert.equal(missingAllowlist.attributionStatus, 'disabled');
      }

      // Fail-closed: invalid allowlist MUST disable persistence
      const invalidAllowlist = await insertEnquiryIntoSupabaseRest(
        validEnquiry.data,
        {
          SUPABASE_URL: 'https://test.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          ATTRIBUTION_PERSISTENCE_ENABLED: 'true',
          ATTRIBUTION_ALLOWED_CAMPAIGNS: 'bad campaign!,   , @@@'
        },
        mockFetch,
        { qaAuthorized: true }
      );
      assert.equal(invalidAllowlist.ok, true);
      if (invalidAllowlist.ok) {
        assert.equal('attribution' in capturedBody, false);
        assert.equal(invalidAllowlist.attributionPersisted, false);
        assert.equal(invalidAllowlist.attributionStatus, 'disabled');
      }

      // Fail-closed: matching QA campaign WITHOUT server-verified QA auth MUST save enquiry with attribution=NULL
      const unauthQa = await insertEnquiryIntoSupabaseRest(
        validEnquiry.data,
        {
          SUPABASE_URL: 'https://test.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          ATTRIBUTION_PERSISTENCE_ENABLED: 'true',
          ATTRIBUTION_ALLOWED_CAMPAIGNS: 'u360_step07c_validation'
        },
        mockFetch,
        { qaAuthorized: false }
      );
      assert.equal(unauthQa.ok, true);
      if (unauthQa.ok) {
        assert.equal('attribution' in capturedBody, false);
        assert.equal(unauthQa.attributionPersisted, false);
        assert.equal(unauthQa.attributionStatus, 'disabled');
      }

      // Fail-closed: non-matching public campaign WITH QA auth MUST save enquiry with attribution=NULL
      const nonMatchingEnquiry = {
        ...validEnquiry.data,
        attribution: {
          v: 1 as const,
          first_touch: {
            utm_source: 'instagram',
            utm_medium: 'organic_social',
            utm_campaign: 'public_campaign',
            landing_page: '/services',
            captured_at: nowIso
          },
          last_touch: {
            utm_source: 'instagram',
            utm_medium: 'organic_social',
            utm_campaign: 'public_campaign',
            landing_page: '/services',
            captured_at: nowIso
          }
        }
      };
      const nonMatchingRes = await insertEnquiryIntoSupabaseRest(
        nonMatchingEnquiry,
        {
          SUPABASE_URL: 'https://test.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          ATTRIBUTION_PERSISTENCE_ENABLED: 'true',
          ATTRIBUTION_ALLOWED_CAMPAIGNS: 'u360_step07c_validation'
        },
        mockFetch,
        { qaAuthorized: true }
      );
      assert.equal(nonMatchingRes.ok, true);
      if (nonMatchingRes.ok) {
        assert.equal('attribution' in capturedBody, false);
        assert.equal(nonMatchingRes.attributionPersisted, false);
        assert.equal(nonMatchingRes.attributionStatus, 'disabled');
      }

      // Explicitly enabled + valid allowlist + matching campaign + server-verified QA auth: persists validated `attribution`
      const postMig = await insertEnquiryIntoSupabaseRest(
        validEnquiry.data,
        {
          SUPABASE_URL: 'https://test.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          ATTRIBUTION_PERSISTENCE_ENABLED: 'true',
          ATTRIBUTION_ALLOWED_CAMPAIGNS: 'u360_step07c_validation'
        },
        mockFetch,
        { qaAuthorized: true }
      );
      assert.equal(postMig.ok, true);
      if (postMig.ok) {
        assert.ok(capturedBody.attribution);
        assert.equal('record_kind' in capturedBody, false);
        assert.equal(postMig.attributionPersisted, true);
        assert.equal(postMig.attributionStatus, 'persisted');
        // Never leak bearer tokens inside persisted attribution JSON
        assert.equal(JSON.stringify(capturedBody.attribution).toLowerCase().includes('bearer'), false);
      }

      // Rejected consent (attribution omitted) even with QA auth: saves enquiry with attribution=NULL
      const rejectedConsentEnquiry = { ...validEnquiry.data };
      delete (rejectedConsentEnquiry as { attribution?: unknown }).attribution;
      const rejectedConsentRes = await insertEnquiryIntoSupabaseRest(
        rejectedConsentEnquiry,
        {
          SUPABASE_URL: 'https://test.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: 'test-key',
          ATTRIBUTION_PERSISTENCE_ENABLED: 'true',
          ATTRIBUTION_ALLOWED_CAMPAIGNS: 'u360_step07c_validation'
        },
        mockFetch,
        { qaAuthorized: true }
      );
      assert.equal(rejectedConsentRes.ok, true);
      if (rejectedConsentRes.ok) {
        assert.equal('attribution' in capturedBody, false);
        assert.equal(rejectedConsentRes.attributionPersisted, false);
        assert.equal(rejectedConsentRes.attributionStatus, 'none');
      }
    }
    passed++;
  }

  // 6. Consent-gated GA4: zero events before consent, PII stripped, SPA dedupe, ga-disable on withdraw
  {
    const { gtagCalls, dataLayer, mockWindow } = createMockBrowser();
    resetConsentForTests();
    resetQuoteAnalyticsForTests();

    ensureGtagLoaded({ ga4MeasurementId: 'G-TEST1234' });
    assert.equal(trackCanonicalEvent('service_view', { service_slug: 'web-dev' }).sent, false);
    assert.equal(trackSpaPageView('/services', { ga4MeasurementId: 'G-TEST1234' }).sent, false);
    assert.equal(gtagCalls.length, 0);

    setConsentPreferences({ analytics: true, marketing: false });
    assert.equal(trackSpaPageView('/services?secret=123', { ga4MeasurementId: 'G-TEST1234' }).sent, true);
    assert.equal(trackSpaPageView('/services', { ga4MeasurementId: 'G-TEST1234' }).reason, 'duplicate_path');

    trackCanonicalEvent(
      'service_view',
      { service_slug: 'web-dev', email: 'drop@example.com', customer_name: 'Secret', notes: 'Private' },
      { ga4MeasurementId: 'G-TEST1234' }
    );
    const serialized = JSON.stringify({ gtagCalls, dataLayer });
    assert.equal(serialized.includes('secret=123'), false);
    assert.equal(serialized.includes('drop@example.com'), false);
    assert.equal(serialized.includes('customer_name'), false);
    assert.equal(serialized.includes('notes'), false);

    // Withdraw sets ga-disable-<id> = true via syncGtagConsentState
    setConsentPreferences({ analytics: false, marketing: false });
    syncGtagConsentState('G-TEST1234');
    assert.equal(trackCanonicalEvent('service_view', { service_slug: 'web-dev' }, { ga4MeasurementId: 'G-TEST1234' }).sent, false);
    assert.equal((mockWindow as unknown as Record<string, unknown>)['ga-disable-G-TEST1234'], true);
    passed++;
  }

  // 7. Commercial KPI calculations: zero-denominator safety, zero ad spend ROAS null, partial/refund, n < 10
  {
    const zero = computeCommercialKpis({
      commercialEnquiries: 0,
      qualifiedLeads: 0,
      quotationsIssued: 0,
      newPayingCustomers: 0,
      netCollectedRevenueExGstInr: 0,
      refundsExGstInr: 0,
      directDeliveryCostInr: 0,
      paidAdSpendInr: 0,
      agencyFeeInr: 0,
      contentProductionCostInr: 0,
      founderHours: 0,
      founderHourlyRateInr: 1000
    });
    assert.equal(zero.costPerCommercialEnquiryInr, null);
    assert.equal(zero.roas, null);
    assert.equal(zero.marketingRoiPercent, null);
    assert.equal(zero.insufficientSampleSize, true);

    const organic = computeCommercialKpis({
      commercialEnquiries: 12,
      qualifiedLeads: 4,
      quotationsIssued: 3,
      newPayingCustomers: 1,
      netCollectedRevenueExGstInr: 30000,
      refundsExGstInr: 5000,
      directDeliveryCostInr: 5000,
      paidAdSpendInr: 0,
      agencyFeeInr: 10000,
      contentProductionCostInr: 2000,
      founderHours: 8,
      founderHourlyRateInr: 1000
    });
    assert.equal(organic.roas, null); // ZERO paid ad spend -> NEVER invent ROAS!
    assert.equal(organic.cashAcquisitionSpendInr, 12000);
    assert.equal(organic.fullyLoadedAcquisitionSpendInr, 20000);
    assert.equal(organic.netRevenueAfterRefundsInr, 25000);
    assert.equal(organic.contributionMarginInr, 8000);
    assert.equal(organic.contributionPerFounderHourInr, 1000);
    assert.equal(organic.insufficientSampleSize, false);
    passed++;
  }

  console.log(`ALL STEP 07 ANALYTICS, CONSENT & KPI TESTS PASSED (${passed}/9)`);
}

run();
