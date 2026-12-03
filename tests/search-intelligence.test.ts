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
import { resolvePublicRouteMeta, getCanonicalPrerenderPaths } from '../src/lib/seo';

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

  console.log(`\nSummary: ${passed}/${passed} Search & Brand Intelligence QA checks passed.`);
}

main().catch((err) => {
  console.error('Search Intelligence QA test failed:', err);
  process.exit(1);
});
