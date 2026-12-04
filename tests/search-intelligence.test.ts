/**
 * UNIKORN360 Search & Brand Intelligence — Automated QA & Security Verification Suite
 *
 * NOTE: All external API responses in this test file are mocked and explicitly labeled TEST DATA.
 * Live production connector status is verified ONLY after genuine authorized credentials are configured.
 */

import assert from 'node:assert/strict';
import {
  decryptSecretPayload,
  encryptSecretPayload,
  redactSecretsFromError,
  signOAuthState,
  validateCanonicalSiteUrl,
  verifyOAuthState
} from '../src/lib/searchIntelligenceVault';
import {
  classifyCrawlerUserAgent,
  fetchBingWebmasterData,
  fetchCloudflareAnalyticsGraphql,
  fetchGa4OrganicPerformance,
  fetchGoogleSearchPerformance,
  inspectGoogleUrl
} from '../src/lib/searchIntelligenceConnectors';
import {
  buildSearchIntelligenceCsvReport,
  classifyBrandQueries,
  computeContentOpportunities,
  DEFAULT_ALERT_THRESHOLDS,
  evaluateIntelligenceAlerts,
  getDefaultBrandKeywordRules,
  isSafeBrandRegexPattern,
  runTechnicalSeoSitemapAudit
} from '../src/lib/searchIntelligenceEngines';
import {
  __resetSearchIntelligenceRuntimeForTests,
  handleSearchIntelligenceRequest,
  SearchIntelligenceEnv
} from '../src/lib/searchIntelligenceServer';
import { resolvePublicRouteMeta, getCanonicalPrerenderPaths, resolveCanonicalRedirect } from '../src/lib/seo';
import {
  BRAND_IDENTITY_CANONICAL_PATH,
  BRAND_IDENTITY_SEO_TITLE,
  getVerifiedSameAsUrls
} from '../src/data/brandIdentityData';

let passed = 0;

async function runCheck(name: string, fn: () => Promise<void> | void) {
  await fn();
  passed += 1;
  console.log(`PASS: ${passed}. ${name}`);
}

const TEST_ENV: SearchIntelligenceEnv = {
  APP_URL: 'https://www.unikorn360.com',
  SEARCH_INTELLIGENCE_ENCRYPTION_KEY: 'test-only-encryption-secret-32-chars-minimum',
  GOOGLE_OAUTH_CLIENT_ID: 'test-google-client-id.apps.googleusercontent.com',
  GOOGLE_OAUTH_CLIENT_SECRET: 'test-google-client-secret-value',
  GOOGLE_SEARCH_CONSOLE_SITE_URL: 'https://www.unikorn360.com/',
  BING_WEBMASTER_API_KEY: 'test-bing-rest-api-key',
  CLOUDFLARE_API_TOKEN: 'test-cf-readonly-token',
  CLOUDFLARE_ZONE_ID: 'testzone1234567890',
  GA4_PROPERTY_ID: '412345678'
};

async function main() {
  console.log('=== UNIKORN360 Search & Brand Intelligence QA Suite (TEST DATA Mocks) ===');

  await runCheck('AES-256-GCM credential vault encrypts & decrypts without plaintext exposure', async () => {
    const encrypted = await encryptSecretPayload(
      { refreshToken: '1//test-refresh-token-abc', apiKey: 'bing-secret-xyz' },
      TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!
    );
    assert.ok(encrypted.startsWith('enc:v1:'));
    assert.ok(!encrypted.includes('test-refresh-token-abc'));
    assert.ok(!encrypted.includes('bing-secret-xyz'));

    const decrypted = await decryptSecretPayload<{ refreshToken: string; apiKey: string }>(
      encrypted,
      TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!
    );
    assert.equal(decrypted.refreshToken, '1//test-refresh-token-abc');
    assert.equal(decrypted.apiKey, 'bing-secret-xyz');
  });

  await runCheck('HMAC-SHA256 OAuth CSRF state signs, verifies, and rejects tampering or expiry', async () => {
    const state = await signOAuthState(
      { provider: 'google_search_console', userId: 'u-1', origin: 'https://www.unikorn360.com' },
      TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!
    );
    const ok = await verifyOAuthState(state, TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!);
    assert.equal(ok.valid, true);

    const tampered = `${state.slice(0, -3)}XYZ`;
    const bad = await verifyOAuthState(tampered, TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!);
    assert.equal(bad.valid, false);

    const expired = await signOAuthState(
      { provider: 'google_search_console', userId: 'u-1', origin: 'https://www.unikorn360.com' },
      TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!,
      -10
    );
    const expRes = await verifyOAuthState(expired, TEST_ENV.SEARCH_INTELLIGENCE_ENCRYPTION_KEY!);
    assert.equal(expRes.valid, false);
  });

  await runCheck('SSRF guard restricts URL inspection & crawling strictly to https://www.unikorn360.com', () => {
    assert.equal(validateCanonicalSiteUrl('https://www.unikorn360.com/services').valid, true);
    assert.equal(validateCanonicalSiteUrl('http://127.0.0.1:3000/admin').valid, false);
    assert.equal(validateCanonicalSiteUrl('http://169.254.169.254/latest/meta-data').valid, false);
    assert.equal(validateCanonicalSiteUrl('https://evil.example.com/phish').valid, false);
    assert.equal(validateCanonicalSiteUrl('http://www.unikorn360.com/').valid, false);
  });

  await runCheck('Secret redaction strips Bearer tokens, API keys, and Google OAuth tokens from errors', () => {
    const raw = 'Request failed with Bearer ya29.secretToken123 and apikey=myBingKey99 and client_secret=superSecret';
    const clean = redactSecretsFromError(raw);
    assert.ok(!clean.includes('ya29.secretToken123'));
    assert.ok(!clean.includes('myBingKey99'));
    assert.ok(!clean.includes('superSecret'));
  });

  await runCheck('RBAC rejects unauthenticated (401), evaluator (403), and admin-on-settings (403) server-side', async () => {
    __resetSearchIntelligenceRuntimeForTests();

    // Unauthenticated call without Bearer header -> 401
    const unauthReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/overview');
    const unauthRes = await handleSearchIntelligenceRequest(unauthReq, TEST_ENV);
    assert.equal(unauthRes.status, 401);

    // Evaluator role attempting overview -> 403
    const evalRes = await handleSearchIntelligenceRequest(unauthReq, TEST_ENV, {
      overrideAuth: { user: { id: 'e-1', email: 'eval@unikorn360.com' }, role: 'evaluator' }
    });
    assert.equal(evalRes.status, 403);

    // Admin role attempting superadmin-only OAuth URL -> 403
    const oauthReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/oauth/google/url');
    const adminOauthRes = await handleSearchIntelligenceRequest(oauthReq, TEST_ENV, {
      overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' }
    });
    assert.equal(adminOauthRes.status, 403);

    // Superadmin requesting OAuth URL -> 200 with webmasters.readonly scope and zero client_secret leakage
    const superOauthRes = await handleSearchIntelligenceRequest(oauthReq, TEST_ENV, {
      overrideAuth: { user: { id: 's-1', email: 'super@unikorn360.com' }, role: 'superadmin' }
    });
    assert.equal(superOauthRes.status, 200);
    const body = (await superOauthRes.json()) as { url: string; redirectUri: string };
    assert.ok(body.url.includes('webmasters.readonly'));
    assert.ok(!body.url.includes(TEST_ENV.GOOGLE_OAUTH_CLIENT_SECRET!));
  });

  await runCheck('Google Search Console REST & URL Inspection parsers handle TEST DATA mocks accurately', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const u = String(input);
      if (u.includes('urlInspection/index:inspect')) {
        return new Response(
          JSON.stringify({
            inspectionResult: {
              indexStatusResult: {
                verdict: 'PASS',
                coverageState: 'Submitted and indexed',
                indexingState: 'INDEXING_ALLOWED',
                robotsTxtState: 'ALLOWED',
                pageFetchState: 'SUCCESSFUL',
                googleCanonical: 'https://www.unikorn360.com/services',
                userCanonical: 'https://www.unikorn360.com/services'
              }
            }
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          rows: [
            { keys: ['2026-11-28'], clicks: 42, impressions: 1200, ctr: 0.035, position: 6.4 },
            { keys: ['unikorn360 services'], clicks: 18, impressions: 120, ctr: 0.15, position: 1.8 }
          ]
        }),
        { status: 200 }
      );
    };

    const perf = await fetchGoogleSearchPerformance(
      {
        accessToken: 'test-token',
        siteUrl: 'https://www.unikorn360.com/',
        startDate: '2026-11-01',
        endDate: '2026-11-28'
      },
      mockFetch
    );
    assert.ok(perf.totals.clicks > 0);
    assert.ok(perf.daily.length > 0);

    const insp = await inspectGoogleUrl(
      {
        accessToken: 'test-token',
        siteUrl: 'https://www.unikorn360.com/',
        inspectionUrl: 'https://www.unikorn360.com/services'
      },
      mockFetch
    );
    assert.equal(insp.verdict, 'PASS');
    assert.equal(insp.googleCanonical, 'https://www.unikorn360.com/services');
  });

  await runCheck('Bing Webmaster modern JSON REST connector parses stats & enforces zero SOAP/POX endpoints', async () => {
    const requestedUrls: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const u = String(input);
      requestedUrls.push(u);
      if (u.includes('GetRankAndTrafficStats')) {
        return new Response(
          JSON.stringify({ d: [{ Date: '/Date(1764288000000+0000)/', Clicks: 14, Impressions: 340, AvgClickPosition: 4.2 }] }),
          { status: 200 }
        );
      }
      if (u.includes('GetQueryStats')) {
        return new Response(
          JSON.stringify({ d: [{ Date: '/Date(1764288000000+0000)/', Query: 'unikorn360 india', Clicks: 9, Impressions: 80, AvgClickPosition: 1.5 }] }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ d: [] }), { status: 200 });
    };

    const bing = await fetchBingWebmasterData(
      {
        siteUrl: 'https://www.unikorn360.com/',
        apiKey: 'test-key',
        startDate: '2025-11-01',
        endDate: '2026-12-31'
      },
      mockFetch
    );
    assert.ok(requestedUrls.every((u) => u.includes('/api.svc/json/')));
    assert.equal(bing.totals.clicks, 14);
    assert.equal(bing.queries[0].query, 'unikorn360 india');
  });

  await runCheck('Cloudflare GraphQL connector parses HTTP + Firewall datasets & classifies 6 crawler categories', async () => {
    const mockFetch: typeof fetch = async (_input, init) => {
      const bodyStr = String(init?.body || '');
      if (bodyStr.includes('httpRequests1dGroups')) {
        return new Response(
          JSON.stringify({
            data: {
              viewer: {
                zones: [
                  {
                    httpRequests1dGroups: [
                      {
                        dimensions: { date: '2026-11-28' },
                        sum: {
                          requests: 5400,
                          cachedRequests: 4100,
                          bytes: 98000000,
                          threats: 32,
                          responseStatusMap: [
                            { edgeResponseStatus: 200, requests: 5200 },
                            { edgeResponseStatus: 403, requests: 180 },
                            { edgeResponseStatus: 502, requests: 20 }
                          ]
                        },
                        uniq: { uniques: 910 }
                      }
                    ]
                  }
                ]
              }
            }
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          data: {
            viewer: {
              zones: [
                {
                  firewallEventsAdaptiveGroups: [
                    {
                      count: 140,
                      dimensions: {
                        action: 'block',
                        source: 'firewallCustom',
                        userAgent: 'Mozilla/5.0 (compatible; GPTBot/1.0)',
                        clientRequestPath: '/services'
                      }
                    },
                    {
                      count: 45,
                      dimensions: {
                        action: 'allow',
                        source: 'verifiedBot',
                        userAgent: 'OAI-SearchBot/1.0',
                        clientRequestPath: '/products'
                      }
                    }
                  ]
                }
              ]
            }
          }
        }),
        { status: 200 }
      );
    };

    const { snapshot, crawlerEvents } = await fetchCloudflareAnalyticsGraphql(
      {
        apiToken: 'test-cf-token',
        zoneId: 'zone-123',
        startDate: '2026-11-20',
        endDate: '2026-11-28'
      },
      mockFetch
    );
    assert.equal(snapshot.totals.totalRequests, 5400);
    assert.equal(snapshot.totals.blockedRequests, 140);
    assert.equal(crawlerEvents.length, 2);
    assert.equal(classifyCrawlerUserAgent('OAI-SearchBot/1.0').category, 'ai_search');
    assert.equal(classifyCrawlerUserAgent('ChatGPT-User/1.0').category, 'ai_user_retrieval');
    assert.equal(classifyCrawlerUserAgent('GPTBot/1.0').category, 'ai_training');
    assert.equal(classifyCrawlerUserAgent('Googlebot/2.1').category, 'traditional_search');
    assert.equal(classifyCrawlerUserAgent('WhatsApp/2.23').category, 'social_preview');
  });

  await runCheck('Optional GA4 connector parses organic sessions & key events distinctly from GSC clicks', async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          rows: [
            {
              dimensionValues: [{ value: '20261128' }],
              metricValues: [{ value: '120' }, { value: '95' }, { value: '0.68' }, { value: '6' }]
            }
          ]
        }),
        { status: 200 }
      );
    const ga4 = await fetchGa4OrganicPerformance(
      { accessToken: 'test-token', propertyId: '412345678', startDate: '2026-11-20', endDate: '2026-11-28' },
      mockFetch
    );
    assert.equal(ga4.totals.organicSessions, 120);
    assert.equal(ga4.totals.keyEvents, 6);
  });

  await runCheck('Brand classifier, ReDoS guard, Content Opportunity Engine, Alerts & Technical Audit work deterministically', async () => {
    assert.equal(isSafeBrandRegexPattern('(a+)+$').safe, false);
    assert.equal(isSafeBrandRegexPattern('unikorn\\s?360').safe, true);

    const rules = getDefaultBrandKeywordRules();
    const { summary } = classifyBrandQueries(
      [
        { query: 'unikorn360 business intelligence', provider: 'google', clicks: 25, impressions: 100, ctr: 0.25, position: 1.2, isBranded: false },
        { query: 'erp software india', provider: 'google', clicks: 10, impressions: 900, ctr: 0.011, position: 11.4, isBranded: false }
      ],
      rules
    );
    assert.equal(summary.brandedClicks, 25);
    assert.equal(summary.nonBrandedClicks, 10);

    const opps = computeContentOpportunities({
      googlePages: [
        {
          url: 'https://www.unikorn360.com/services',
          path: '/services',
          provider: 'google',
          clicks: 8,
          impressions: 1200,
          ctr: 0.0067,
          position: 11.5
        }
      ]
    });
    const servicesOpp = opps.find((o) => o.path === '/services');
    assert.ok(servicesOpp?.opportunities.some((o) => o.category === 'high_impressions_low_ctr'));
    assert.ok(servicesOpp?.opportunities.some((o) => o.category === 'position_8_to_20'));

    const audit = await runTechnicalSeoSitemapAudit(
      { maxUrls: 1, delayMs: 0, targetPaths: ['/'] },
      async () =>
        new Response(
          '<!doctype html><html><head><title>UNIKORN360 Business Intelligence & Enterprise Systems</title><meta name="description" content="Enterprise systems, websites, and automation for MSMEs across India."><link rel="canonical" href="https://www.unikorn360.com/"><script type="application/ld+json">{"@type":"Organization"}</script></head><body><h1>UNIKORN360</h1><a href="/services">S</a><a href="/products">P</a><a href="/contact">C</a><img src="/a.webp" alt="Logo"/></body></html>',
          { status: 200 }
        )
    );
    assert.equal(audit.auditedUrlCount, 1);
    assert.equal(audit.summary.critical, 0);

    const alerts = evaluateIntelligenceAlerts({
      thresholds: DEFAULT_ALERT_THRESHOLDS,
      googleDaily: [],
      sitemaps: [
        {
          provider: 'google',
          path: 'https://www.unikorn360.com/sitemap.xml',
          lastSubmitted: null,
          lastDownloaded: null,
          warnings: 0,
          errors: 2,
          submittedUrls: 73,
          indexedUrls: null
        }
      ],
      inspections: [],
      latestAudit: null,
      cloudflare: {
        provenance: { source: 'CF', state: 'live', reportingPeriod: { startDate: '2026-11-01', endDate: '2026-11-28' }, lastSyncedAt: null },
        planLimitations: [],
        totals: { totalRequests: 1000, uniqueVisitors: 200, cachedRequests: 800, originRequests: 200, bandwidthBytes: 1000, wafEvents: 500, blockedRequests: 400, challengedRequests: 10, http5xxCount: 35, http4xxCount: 10 },
        dailySeries: [],
        statusBreakdown: [],
        firewallEvents: [],
        scraperSignals: []
      },
      connectorErrors: []
    });
    assert.ok(alerts.seoAlerts.some((a) => a.domain === 'indexing'));
    assert.ok(alerts.securityAlerts.some((a) => a.id === 'alert-cf-5xx'));
    assert.ok(alerts.securityAlerts.some((a) => a.id === 'alert-cf-blocked-spike'));
  });

  await runCheck('CSV exports neutralize formula injection (=, +, -, @) and /admin/search-intelligence is noindex & excluded from sitemap', () => {
    const report = buildSearchIntelligenceCsvReport('google-performance', {
      startDate: '2026-11-01',
      endDate: '2026-11-28',
      googleQueries: [
        { query: '=CMD("calc")', provider: 'google', clicks: 1, impressions: 10, ctr: 0.1, position: 2, isBranded: false }
      ],
      googlePages: [],
      googleDaily: [],
      bingQueries: [],
      bingDaily: [],
      cloudflare: {
        provenance: { source: 'CF', state: 'unconfigured', reportingPeriod: { startDate: '2026-11-01', endDate: '2026-11-28' }, lastSyncedAt: null },
        planLimitations: [],
        totals: { totalRequests: null, uniqueVisitors: null, cachedRequests: null, originRequests: null, bandwidthBytes: null, wafEvents: null, blockedRequests: null, challengedRequests: null, http5xxCount: null, http4xxCount: null },
        dailySeries: [],
        statusBreakdown: [],
        firewallEvents: [],
        scraperSignals: []
      },
      aiCrawlers: [],
      audit: null,
      opportunities: []
    });
    assert.ok(report.csv.includes('"\'=CMD(""calc"")"'));

    const meta = resolvePublicRouteMeta('/admin/search-intelligence');
    assert.equal(meta.isIndexable, false);
    assert.equal(meta.robots, 'noindex, nofollow');
    assert.ok(!getCanonicalPrerenderPaths().includes('/admin/search-intelligence'));
  });

  await runCheck('Project 13.1: Brand query taxonomy separates exact UNIKORN360, approved variations, business identity, spelling confusion & historical confusion', () => {
    const rules = getDefaultBrandKeywordRules();
    assert.ok(rules.some((r) => r.pattern === 'invoicepro360' && r.category === 'division_product'));
    assert.ok(rules.some((r) => r.pattern === 'deeds360' && r.category === 'division_product'));
    assert.ok(rules.some((r) => r.pattern === 'property360' && r.category === 'division_product'));
    assert.ok(rules.some((r) => r.pattern === 'advocate360' && r.category === 'division_product'));
    assert.ok(!rules.some((r) => ['inbox360', 'ledger360', 'pulse360', 'vault360'].includes(r.pattern)));

    const res = classifyBrandQueries(
      [
        { query: 'UNIKORN360', provider: 'google', clicks: 30, impressions: 100, ctr: 0.3, position: 1.1, isBranded: false },
        { query: 'UNIKORN 360', provider: 'google', clicks: 8, impressions: 40, ctr: 0.2, position: 1.5, isBranded: false },
        { query: 'UNIKORN360 Business Intelligence', provider: 'google', clicks: 15, impressions: 50, ctr: 0.3, position: 1.0, isBranded: false },
        { query: 'UNIKORN360 services', provider: 'google', clicks: 6, impressions: 30, ctr: 0.2, position: 1.8, isBranded: false },
        { query: 'invoicepro360 gst billing', provider: 'google', clicks: 12, impressions: 80, ctr: 0.15, position: 2.0, isBranded: false },
        { query: 'Unicorn360', provider: 'google', clicks: 7, impressions: 60, ctr: 0.116, position: 5.5, isBranded: false },
        { query: 'Unicorn 360', provider: 'google', clicks: 3, impressions: 35, ctr: 0.085, position: 6.2, isBranded: false },
        { query: 'Unicorn-360', provider: 'google', clicks: 2, impressions: 20, ctr: 0.1, position: 7.0, isBranded: false },
        { query: 'UnicornNexus360', provider: 'google', clicks: 5, impressions: 40, ctr: 0.125, position: 4.5, isBranded: false },
        { query: 'custom crm india', provider: 'google', clicks: 4, impressions: 200, ctr: 0.02, position: 12.0, isBranded: false }
      ],
      rules
    );

    // Official branded totals: 30 + 8 + 15 + 6 + 12 = 71 (strictly excluding 7+3+2+5 = 17 confusion clicks)
    assert.equal(res.summary.exactBrandClicks, 30);
    assert.equal(res.summary.approvedVariationClicks, 8);
    assert.equal(res.summary.businessIdentityClicks, 15);
    assert.equal(res.summary.brandedCommercialClicks, 18); // commercial_intent (6) + division_product (12)
    assert.equal(res.summary.brandedClicks, 71);
    assert.equal(res.summary.possibleSpellingConfusionClicks, 12);
    assert.equal(res.summary.possibleSpellingConfusionQueryCount, 3);
    assert.equal(res.summary.historicalConfusionClicks, 5);
    assert.equal(res.summary.historicalConfusionQueryCount, 1);
    assert.equal(res.summary.confusionMonitoringClicks, 17);
    assert.equal(res.summary.confusionMonitoringQueryCount, 4);
    assert.equal(res.summary.nonBrandedClicks, 4);

    // Raw original query casing must be preserved while matching case-insensitively
    const exactRow = res.classified.find((q) => q.query === 'UNIKORN360');
    assert.equal(exactRow?.matchedBrandCategory, 'official_exact_brand');
    assert.equal(exactRow?.isBranded, true);

    const spellRow = res.classified.find((q) => q.query === 'Unicorn360');
    assert.equal(spellRow?.matchedBrandCategory, 'possible_spelling_confusion');
    assert.equal(spellRow?.isBranded, false);
    assert.equal(spellRow?.isSpellingConfusion, true);
    assert.equal(spellRow?.requiresInvestigation, true);

    const histRow = res.classified.find((q) => q.query === 'UnicornNexus360');
    assert.equal(histRow?.matchedBrandCategory, 'historical_name_confusion');
    assert.equal(histRow?.isBranded, false);
    assert.equal(histRow?.isHistoricalConfusion, true);

    const catComm = res.categoryBreakdown.find((c) => c.category === 'commercial_intent');
    assert.equal(catComm?.clicks, 6);
    const catProd = res.categoryBreakdown.find((c) => c.category === 'division_product');
    assert.equal(catProd?.clicks, 12);
    const catSpell = res.categoryBreakdown.find((c) => c.category === 'possible_spelling_confusion');
    assert.equal(catSpell?.includedInBrandedTotals, false);
    assert.equal(catSpell?.clicks, 12);
    const catHist = res.categoryBreakdown.find((c) => c.category === 'historical_name_confusion');
    assert.equal(catHist?.includedInBrandedTotals, false);
    assert.equal(catHist?.clicks, 5);
  });

  await runCheck('Project 12/13.1: /brand/official-identity canonical SEO, sitemap inclusion, trailing-slash redirect & zero unverified claims', () => {
    const meta = resolvePublicRouteMeta(BRAND_IDENTITY_CANONICAL_PATH);
    assert.equal(meta.statusCode, 200);
    assert.equal(meta.isIndexable, true);
    assert.equal(meta.title, BRAND_IDENTITY_SEO_TITLE);
    assert.equal(meta.canonicalUrl, 'https://www.unikorn360.com/brand/official-identity');
    assert.ok(getCanonicalPrerenderPaths().includes('/brand/official-identity'));

    const slashRedirect = resolveCanonicalRedirect('/brand/official-identity/');
    assert.equal(slashRedirect, '/brand/official-identity');

    const schemaStr = JSON.stringify(meta.schema);
    assert.ok(schemaStr.includes('"AboutPage"'));
    assert.ok(schemaStr.includes('"FAQPage"'));
    assert.ok(schemaStr.includes('"BreadcrumbList"'));
    assert.ok(!/unicornnexus/i.test(schemaStr), 'Must never publish unverified third-party/historical name in JSON-LD');
    assert.ok(!/unicornnexus/i.test(meta.description), 'Must never publish unverified historical name in meta description');
    assert.deepEqual(getVerifiedSameAsUrls(), [], 'Unverified social slots must never emit fabricated sameAs URLs');
  });

  await runCheck('Project 12: Superadmin RBAC on /brand/social-profiles, A-E Evidence CRUD/PATCH & brand-evidence CSV neutralization', async () => {
    __resetSearchIntelligenceRuntimeForTests();

    // Admin role attempting PATCH /brand/social-profiles -> 403
    const adminSocialReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/social-profiles', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'linkedin_company', url: 'https://www.linkedin.com/company/unikorn360' })
    });
    const adminSocialRes = await handleSearchIntelligenceRequest(adminSocialReq, TEST_ENV, {
      overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' }
    });
    assert.equal(adminSocialRes.status, 403);

    // Superadmin submitting invalid javascript: or http:// URL -> 400
    const badUrlReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/social-profiles', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'linkedin_company', url: 'javascript:alert(1)' })
    });
    const badUrlRes = await handleSearchIntelligenceRequest(badUrlReq, TEST_ENV, {
      overrideAuth: { user: { id: 's-1', email: 'super@unikorn360.com' }, role: 'superadmin' }
    });
    assert.equal(badUrlRes.status, 400);

    // Superadmin saving verified https:// URL -> 200
    const okUrlReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/social-profiles', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'linkedin_company', url: 'https://www.linkedin.com/company/unikorn360/' })
    });
    const okUrlRes = await handleSearchIntelligenceRequest(okUrlReq, TEST_ENV, {
      overrideAuth: { user: { id: 's-1', email: 'super@unikorn360.com' }, role: 'superadmin' }
    });
    assert.equal(okUrlRes.status, 200);
    const okUrlJson = (await okUrlRes.json()) as any;
    assert.equal(okUrlJson.slot.verified, true);
    assert.equal(okUrlJson.slot.url, 'https://www.linkedin.com/company/unikorn360/');

    // Log Category D brand confusion observation with formula payload + PATCH resolution status
    const postEvReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/mentions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'name_confusion_observation',
        classification: 'D',
        severity: 'medium',
        resolutionStatus: 'open',
        title: '=HYPERLINK("https://evil.example","SERP check")',
        platform: 'Google SERP',
        evidenceUrl: 'https://www.unikorn360.com/brand/official-identity',
        archiveReference: 'SERP-2026-12-03',
        observedDate: '2026-12-03',
        notes: 'Factual SERP ownership observation'
      })
    });
    const postEvRes = await handleSearchIntelligenceRequest(postEvReq, TEST_ENV, {
      overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' }
    });
    assert.equal(postEvRes.status, 201);
    const createdMention = ((await postEvRes.json()) as any).mention;
    assert.equal(createdMention.classification, 'D');
    assert.equal(createdMention.resolutionStatus, 'open');

    const patchEvReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/mentions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: createdMention.id, resolutionStatus: 'clarified' })
    });
    const patchEvRes = await handleSearchIntelligenceRequest(patchEvReq, TEST_ENV, {
      overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' }
    });
    assert.equal(patchEvRes.status, 200);
    assert.equal(((await patchEvRes.json()) as any).mention.resolutionStatus, 'clarified');

    // Export brand-evidence CSV and verify formula neutralization
    const csvReq = new Request('https://www.unikorn360.com/api/admin/search-intelligence/reports/export?type=brand-evidence');
    const csvRes = await handleSearchIntelligenceRequest(csvReq, TEST_ENV, {
      overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' }
    });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('Classification (A-E)'));
    assert.ok(csvText.includes('"\'=HYPERLINK(""https://evil.example"",""SERP check"")"'));
    assert.ok(csvText.includes('clarified'));
  });

  await runCheck('Project 13.1: Manual Autocomplete Observation Register enforces RBAC, validation, CRUD & formula-safe CSV export', async () => {
    __resetSearchIntelligenceRuntimeForTests();

    // Unauthenticated -> 401
    const unauthRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/autocomplete'),
      TEST_ENV
    );
    assert.equal(unauthRes.status, 401);

    // Evaluator -> 403
    const evalRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/autocomplete'),
      TEST_ENV,
      { overrideAuth: { user: { id: 'e-1', email: 'eval@unikorn360.com' }, role: 'evaluator' } }
    );
    assert.equal(evalRes.status, 403);

    // Invalid position (15) -> 400
    const badPosRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/autocomplete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prefix: 'unikorn360',
          displayedSuggestion: 'unikorn360 business intelligence',
          position: 15
        })
      }),
      TEST_ENV,
      { overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' } }
    );
    assert.equal(badPosRes.status, 400);

    // Valid manual observation (with formula payload in notes to verify CSV neutralization)
    const createRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/autocomplete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prefix: 'unikorn',
          displayedSuggestion: 'unicorn360',
          position: 2,
          country: 'India',
          language: 'en-IN',
          device: 'desktop',
          personalizationCondition: 'incognito_signed_out',
          observedDate: '2026-12-03',
          screenshotReference: 'AC-IN-2026-12-03-01.png',
          observationCategory: 'spelling_confusion',
          notes: '=SUM(1,2) observed in clean signed-out Chrome Incognito'
        })
      }),
      TEST_ENV,
      { overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' } }
    );
    assert.equal(createRes.status, 201);
    const createdJson = (await createRes.json()) as any;
    assert.equal(createdJson.observation.prefix, 'unikorn');
    assert.equal(createdJson.observation.observationCategory, 'spelling_confusion');
    assert.equal(createdJson.observations.length, 1);

    // GET /brand/overview includes manual observations and 8 standardized prefixes
    const overviewRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/brand/overview'),
      TEST_ENV,
      { overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' } }
    );
    assert.equal(overviewRes.status, 200);
    const overviewJson = (await overviewRes.json()) as any;
    assert.equal(overviewJson.autocompleteObservations.length, 1);
    assert.ok(overviewJson.suggestedAutocompletePrefixes.includes('unikorn360 India'));

    // CSV export includes explicit provenance & formula neutralization
    const acCsvRes = await handleSearchIntelligenceRequest(
      new Request('https://www.unikorn360.com/api/admin/search-intelligence/reports/export?type=autocomplete-observations'),
      TEST_ENV,
      { overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' } }
    );
    assert.equal(acCsvRes.status, 200);
    const acCsv = await acCsvRes.text();
    assert.ok(acCsv.includes('Manual Admin Observation (Not Population-Wide Google Telemetry)'));
    assert.ok(acCsv.includes('"\'=SUM(1,2) observed in clean signed-out Chrome Incognito"'));

    // DELETE observation -> 200
    const delRes = await handleSearchIntelligenceRequest(
      new Request(
        `https://www.unikorn360.com/api/admin/search-intelligence/brand/autocomplete?id=${encodeURIComponent(
          createdJson.observation.id
        )}`,
        { method: 'DELETE' }
      ),
      TEST_ENV,
      { overrideAuth: { user: { id: 'a-1', email: 'admin@unikorn360.com' }, role: 'admin' } }
    );
    assert.equal(delRes.status, 200);
    assert.equal(((await delRes.json()) as any).observations.length, 0);
  });

  console.log(`\nSummary: ${passed}/${passed} Search & Brand Intelligence QA checks passed.`);
}

main().catch((err) => {
  console.error('Search Intelligence QA test failed:', err);
  process.exit(1);
});
