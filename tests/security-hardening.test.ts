process.env.NODE_ENV = 'test';
import assert from 'assert';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { app } from '../server.js';
import {
  CONTENT_SECURITY_POLICY,
  CONTENT_SECURITY_POLICY_REPORT_ONLY,
  STRICT_TRANSPORT_SECURITY,
  buildStrictCorsHeaders,
  isAllowedApiOrigin,
  isBlockedScraperUserAgent,
  isHoneypotTriggered,
  isSuspiciousScannerPath,
  sanitizeCspViolationReport,
  sanitizeCsvCell
} from '../src/lib/securityPolicy.js';
import { onRequest as cloudflareMiddleware, PagesAssetsBinding } from '../functions/_middleware.js';
import { checkEdgeRateLimit, verifyEdgeTurnstileToken } from '../functions/_lib/edgeSecurity.js';
import { onRequestGet as cfPublishedCatalogGet } from '../functions/api/catalog/published.js';
import { onRequestGet as cfCreatorsCatalogGet } from '../functions/api/creators/catalog.js';
import { onRequestPost as cfCreatorsApplyPost } from '../functions/api/creators/apply.js';
import { onRequestGet as cfSitemapGet } from '../functions/sitemap.xml.js';
import { onRequestGet as cfAdminCreatorsGet } from '../functions/api/admin/creators/index.js';
import { onRequestGet as cfAdminMembersGet } from '../functions/api/admin/members/index.js';
import { onRequestPost as cfReceptionistEnquiryPost } from '../functions/api/receptionist/enquiry.js';
import { onRequest as cfCspReportHandler } from '../functions/api/csp-report.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

interface TestResult {
  name: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function check(name: string, fn: () => void | Promise<void>) {
  return async () => {
    try {
      await fn();
      results.push({ name, passed: true, details: 'OK' });
    } catch (err: any) {
      results.push({ name, passed: false, details: err?.message || String(err) });
    }
  };
}

async function run() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const tests = [
      check('1. CSV formula injection payloads are neutralized by sanitizeCsvCell', () => {
        const payloads = [
          `=cmd|' /C calc'!A0`,
          `+SUM(A1:A10)`,
          `-2+3+cmd|' /C calc'!A0`,
          `@HYPERLINK("https://evil.example","Click")`,
          `   =1+1`,
          `\t=1+1`
        ];
        for (const payload of payloads) {
          const out = sanitizeCsvCell(payload);
          assert.ok(out.startsWith('"\''), `Expected leading single-quote neutralization for ${payload}, got ${out}`);
        }
        assert.strictEqual(sanitizeCsvCell('Normal Creator Name'), '"Normal Creator Name"');
        assert.strictEqual(sanitizeCsvCell('Quote "Test"'), '"Quote ""Test"""');
      }),

      check('2. Crawler posture blocks bulk AI training scrapers while preserving verified search & AI search bots', () => {
        const blocked = [
          'Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)',
          'CCBot/2.0 (https://commoncrawl.org/faq/)',
          'Mozilla/5.0 (compatible; Bytespider)',
          'ClaudeBot/1.0',
          'Google-Extended',
          'meta-externalagent/1.1'
        ];
        for (const ua of blocked) {
          assert.strictEqual(isBlockedScraperUserAgent(ua), true, `Expected bulk scraper UA to be blocked: ${ua}`);
        }

        const allowed = [
          'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
          'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
          'OAI-SearchBot/1.0',
          'ChatGPT-User/1.0',
          'PerplexityBot/1.0',
          'Claude-SearchBot/1.0',
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36'
        ];
        for (const ua of allowed) {
          assert.strictEqual(isBlockedScraperUserAgent(ua), false, `Expected legitimate UA to be allowed: ${ua}`);
        }
      }),

      check('3. Exploit probe path detector catches credential/CMS probes and allows /.well-known/security.txt', () => {
        for (const bad of ['/.env', '/.env.local', '/.git/config', '/wp-login.php', '/wp-admin/install.php', '/phpmyadmin', '/phpinfo.php']) {
          assert.strictEqual(isSuspiciousScannerPath(bad), true, `Expected probe blocked: ${bad}`);
        }
        for (const good of ['/', '/services', '/.well-known/security.txt', '/robots.txt', '/sitemap.xml', '/privacy-policy']) {
          assert.strictEqual(isSuspiciousScannerPath(good), false, `Expected legitimate path allowed: ${good}`);
        }
      }),

      check('4. Strict CORS allowlist allows UNIKORN360 origins and rejects arbitrary external origins', () => {
        assert.strictEqual(isAllowedApiOrigin('https://www.unikorn360.com'), true);
        assert.strictEqual(isAllowedApiOrigin('https://invoicepro360.unikorn360.com'), true);
        assert.strictEqual(isAllowedApiOrigin('https://evil.example'), false);
        assert.strictEqual(isAllowedApiOrigin('https://unikorn360.com.evil.example'), false);

        const goodHeaders = buildStrictCorsHeaders('https://www.unikorn360.com', 'GET, OPTIONS', 'Content-Type');
        assert.strictEqual(goodHeaders['Access-Control-Allow-Origin'], 'https://www.unikorn360.com');
        assert.strictEqual(goodHeaders['Vary'], 'Origin');

        const badHeaders = buildStrictCorsHeaders('https://evil.example', 'GET, OPTIONS', 'Content-Type');
        assert.strictEqual(badHeaders['Access-Control-Allow-Origin'], undefined);
      }),

      check('5. Cloudflare _middleware.ts enforces security headers, blocks probes & GPTBot, and serves security.txt', async () => {
        const mockAssets: PagesAssetsBinding = {
          async fetch(input: Request | URL | string) {
            const url = typeof input === 'string' ? new URL(input) : input instanceof URL ? input : new URL(input.url);
            if (url.pathname === '/.well-known/security.txt') {
              const txt = fs.readFileSync(path.join(publicDir, '.well-known', 'security.txt'), 'utf-8');
              return new Response(txt, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
            }
            return new Response('<html><head></head><body><main><h1>OK</h1></main></body></html>', {
              status: 200,
              headers: { 'Content-Type': 'text/html; charset=utf-8' }
            });
          }
        };

        const runEdge = (url: string, headers: Record<string, string> = {}) => {
          const req = new Request(url, { method: 'GET', headers });
          return cloudflareMiddleware({
            request: req,
            env: { ASSETS: mockAssets },
            next: () => mockAssets.fetch(req)
          });
        };

        const probeRes = await runEdge('https://www.unikorn360.com/.env');
        assert.strictEqual(probeRes.status, 404);

        const scraperRes = await runEdge('https://www.unikorn360.com/services', {
          'User-Agent': 'GPTBot/1.2'
        });
        assert.strictEqual(scraperRes.status, 403);

        const searchBotRes = await runEdge('https://www.unikorn360.com/', {
          'User-Agent': 'OAI-SearchBot/1.0'
        });
        assert.strictEqual(searchBotRes.status, 200);
        assert.ok(searchBotRes.headers.get('strict-transport-security')?.includes('max-age=31536000'));
        assert.ok(searchBotRes.headers.get('content-security-policy')?.includes("default-src 'self'"));
        assert.strictEqual(searchBotRes.headers.get('x-content-type-options'), 'nosniff');
        assert.strictEqual(searchBotRes.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups');

        const secTxtRes = await runEdge('https://www.unikorn360.com/.well-known/security.txt');
        assert.strictEqual(secTxtRes.status, 200);
        const secBody = await secTxtRes.text();
        assert.ok(secBody.includes('contact@unikorn360.com'));
        assert.ok(!secBody.includes('contact.unikorn360@gmail.com'));
        assert.ok(secBody.includes('https://www.unikorn360.com/security'));
      }),

      check('6. Cloudflare Pages Functions parity: fail-closed catalog, creators catalog, dynamic sitemap, admin auth, KV rate limit', async () => {
        // Without Supabase credentials, /api/catalog/published must fail closed with 503 (never silently serve stale seed)
        const catRes = await cfPublishedCatalogGet({
          request: new Request('https://www.unikorn360.com/api/catalog/published'),
          env: {}
        });
        assert.strictEqual(catRes.status, 503);
        assert.strictEqual(catRes.headers.get('access-control-allow-origin'), null);

        const creatorCatRes = await cfCreatorsCatalogGet();
        assert.strictEqual(creatorCatRes.status, 200);
        const creatorCatJson = (await creatorCatRes.json()) as { status: string; districts: string[]; categories: string[] };
        assert.strictEqual(creatorCatJson.status, 'ok');
        assert.ok(creatorCatJson.districts.length >= 6);
        assert.ok(creatorCatJson.categories.length >= 5);

        const sitemapRes = await cfSitemapGet({
          request: new Request('https://www.unikorn360.com/sitemap.xml'),
          env: {}
        });
        assert.strictEqual(sitemapRes.status, 200);
        const xml = await sitemapRes.text();
        assert.ok(xml.includes('https://www.unikorn360.com/privacy-policy'));
        assert.ok(xml.includes('https://www.unikorn360.com/faq'));

        // Unauthenticated admin routes must fail closed (401)
        const unauthCreators = await cfAdminCreatorsGet({
          request: new Request('https://www.unikorn360.com/api/admin/creators'),
          env: { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-key' }
        });
        assert.strictEqual(unauthCreators.status, 401);

        const unauthMembers = await cfAdminMembersGet({
          request: new Request('https://www.unikorn360.com/api/admin/members'),
          env: { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-key' }
        });
        assert.strictEqual(unauthMembers.status, 401);

        // Honeypot detection on enquiry endpoint
        assert.strictEqual(isHoneypotTriggered('https://spam.example'), true);
        assert.strictEqual(isHoneypotTriggered(''), false);
        const hpRes = await cfReceptionistEnquiryPost({
          request: new Request('https://www.unikorn360.com/api/receptionist/enquiry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ website_hp: 'bot-filled', enquiry: { customerName: 'Bot' } })
          }),
          env: {}
        });
        assert.strictEqual(hpRes.status, 400);

        // Distributed KV rate limiter test
        const kvStore = new Map<string, string>();
        const mockKv = {
          async get(k: string) {
            return kvStore.get(k) ?? null;
          },
          async put(k: string, v: string) {
            kvStore.set(k, v);
          }
        };
        const r1 = await checkEdgeRateLimit({ RATE_LIMIT_KV: mockKv }, 'test:1.2.3.4', 2, 60_000);
        const r2 = await checkEdgeRateLimit({ RATE_LIMIT_KV: mockKv }, 'test:1.2.3.4', 2, 60_000);
        const r3 = await checkEdgeRateLimit({ RATE_LIMIT_KV: mockKv }, 'test:1.2.3.4', 2, 60_000);
        assert.strictEqual(r1.allowed, true);
        assert.strictEqual(r2.allowed, true);
        assert.strictEqual(r3.allowed, false);
        assert.ok(r3.retryAfterSeconds >= 1);
      }),

      check('7. Express server omits X-Powered-By, applies security headers, and blocks exploit probes', async () => {
        const res = await fetch(`${baseUrl}/api/receptionist/knowledge`, {
          headers: { Origin: 'https://evil.example' }
        });
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.headers.get('x-powered-by'), null);
        assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
        assert.strictEqual(res.headers.get('access-control-allow-origin'), null);

        const probeRes = await fetch(`${baseUrl}/.env`);
        assert.strictEqual(probeRes.status, 404);
      }),

      check('8. robots.txt explicitly blocks bulk AI training scrapers while allowing search & AI search crawlers', () => {
        const robots = fs.readFileSync(path.join(publicDir, 'robots.txt'), 'utf-8');
        for (const bot of ['GPTBot', 'CCBot', 'Bytespider', 'ClaudeBot', 'Google-Extended', 'meta-externalagent']) {
          assert.ok(robots.includes(`User-agent: ${bot}`), `Missing explicit block rule for ${bot} in robots.txt`);
        }
        for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot']) {
          assert.ok(robots.includes(`User-agent: ${bot}`), `Missing explicit allow rule for ${bot} in robots.txt`);
        }
      }),

      check('9. Turnstile verification fails closed (503) when unconfigured on production and rejects missing/invalid/replayed tokens', async () => {
        // Missing TURNSTILE_SECRET_KEY on production URL MUST fail closed with 503
        const missingSecret = await verifyEdgeTurnstileToken('any-token', '203.0.113.10', {}, {
          requestUrl: 'https://www.unikorn360.com/api/receptionist/enquiry'
        });
        assert.strictEqual(missingSecret.ok, false);
        if (!missingSecret.ok) {
          assert.strictEqual(missingSecret.status, 503);
          assert.strictEqual(missingSecret.code, 'TURNSTILE_NOT_CONFIGURED');
        }

        // Endpoint-level fail-closed check on /api/receptionist/enquiry and /api/creators/apply
        const enquiryUnconfigured = await cfReceptionistEnquiryPost({
          request: new Request('https://www.unikorn360.com/api/receptionist/enquiry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.11' },
            body: JSON.stringify({ sessionId: 'sess_1', enquiry: { customerName: 'Test User' } })
          }),
          env: {}
        });
        assert.strictEqual(enquiryUnconfigured.status, 503);

        const applyUnconfigured = await cfCreatorsApplyPost({
          request: new Request('https://www.unikorn360.com/api/creators/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.12' },
            body: JSON.stringify({ fullName: 'Test Creator' })
          }),
          env: {}
        });
        assert.strictEqual(applyUnconfigured.status, 503);

        // Missing token with configured secret -> 400
        const missingToken = await verifyEdgeTurnstileToken('', '203.0.113.10', { TURNSTILE_SECRET_KEY: 'test-secret' });
        assert.strictEqual(missingToken.ok, false);
        if (!missingToken.ok) {
          assert.strictEqual(missingToken.status, 400);
          assert.strictEqual(missingToken.code, 'TURNSTILE_TOKEN_REQUIRED');
        }

        // Invalid token -> 403
        const invalidToken = await verifyEdgeTurnstileToken('bad-token', '203.0.113.10', { TURNSTILE_SECRET_KEY: 'test-secret' }, {
          fetchImpl: async () => new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }), { status: 200 })
        });
        assert.strictEqual(invalidToken.ok, false);
        if (!invalidToken.ok) {
          assert.strictEqual(invalidToken.status, 403);
          assert.strictEqual(invalidToken.code, 'TURNSTILE_VERIFICATION_FAILED');
        }

        // Expired/replayed token -> 403 TURNSTILE_EXPIRED_OR_REPLAYED
        const replayedToken = await verifyEdgeTurnstileToken('spent-token', '203.0.113.10', { TURNSTILE_SECRET_KEY: 'test-secret' }, {
          fetchImpl: async () => new Response(JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }), { status: 200 })
        });
        assert.strictEqual(replayedToken.ok, false);
        if (!replayedToken.ok) {
          assert.strictEqual(replayedToken.status, 403);
          assert.strictEqual(replayedToken.code, 'TURNSTILE_EXPIRED_OR_REPLAYED');
        }

        // Valid token -> ok: true
        const validToken = await verifyEdgeTurnstileToken('fresh-valid-token', '203.0.113.10', { TURNSTILE_SECRET_KEY: 'test-secret' }, {
          fetchImpl: async () => new Response(JSON.stringify({ success: true }), { status: 200 })
        });
        assert.strictEqual(validToken.ok, true);
      }),

      check('10. Strict Content-Security-Policy removes unsafe-inline from script-src & style-src, narrows img-src/font-src, and reconciles 1-year HSTS', () => {
        const scriptSrcMatch = CONTENT_SECURITY_POLICY.match(/script-src[^;]+/);
        const styleSrcMatch = CONTENT_SECURITY_POLICY.match(/style-src[^;]+/);
        const fontSrcMatch = CONTENT_SECURITY_POLICY.match(/font-src[^;]+/);
        const imgSrcMatch = CONTENT_SECURITY_POLICY.match(/img-src[^;]+/);

        assert.ok(scriptSrcMatch, 'CSP must define script-src');
        assert.ok(!scriptSrcMatch[0].includes("'unsafe-inline'"), `script-src must not contain unsafe-inline: ${scriptSrcMatch[0]}`);
        assert.ok(!scriptSrcMatch[0].includes("'unsafe-eval'"), `script-src must not contain unsafe-eval: ${scriptSrcMatch[0]}`);
        assert.ok(scriptSrcMatch[0].includes('https://challenges.cloudflare.com'), 'script-src must allow Cloudflare Turnstile');

        assert.ok(styleSrcMatch, 'CSP must define style-src');
        assert.strictEqual(styleSrcMatch[0].trim(), "style-src 'self'", `style-src must be strictly 'self', got: ${styleSrcMatch[0]}`);

        assert.ok(fontSrcMatch, 'CSP must define font-src');
        assert.strictEqual(fontSrcMatch[0].trim(), "font-src 'self'", `font-src must be strictly 'self', got: ${fontSrcMatch[0]}`);

        assert.ok(imgSrcMatch, 'CSP must define img-src');
        assert.ok(!/\shttps:(?:\s|$)/.test(imgSrcMatch[0]), `img-src must not allow broad https: wildcard: ${imgSrcMatch[0]}`);
        assert.ok(imgSrcMatch[0].includes('https://*.supabase.co'), 'img-src must allow Supabase storage');
        assert.ok(imgSrcMatch[0].includes('https://lh3.googleusercontent.com'), 'img-src must allow Google avatars');

        assert.ok(CONTENT_SECURITY_POLICY.includes("object-src 'none'"), 'CSP must include object-src none');
        assert.ok(CONTENT_SECURITY_POLICY.includes("base-uri 'self'"), 'CSP must include base-uri self');
        assert.ok(CONTENT_SECURITY_POLICY.includes("frame-ancestors 'self'"), 'CSP must include frame-ancestors self');
        assert.ok(CONTENT_SECURITY_POLICY.includes('upgrade-insecure-requests'), 'CSP must include upgrade-insecure-requests');
        assert.ok(CONTENT_SECURITY_POLICY.includes('report-uri /api/csp-report'), 'CSP must include report-uri /api/csp-report');
        assert.ok(CONTENT_SECURITY_POLICY_REPORT_ONLY.includes('report-uri /api/csp-report'), 'Report-Only CSP must report to /api/csp-report');

        assert.strictEqual(STRICT_TRANSPORT_SECURITY, 'max-age=31536000; includeSubDomains');
        assert.ok(!STRICT_TRANSPORT_SECURITY.includes('preload'), 'HSTS must not auto-include preload without owner approval');
      }),

      check('11. Optimized brand display images exist and stay under 100 KB each for fast LCP', () => {
        const expectedAssets = [
          'unikorn360-mark-128.webp',
          'unikorn360-bi-square-256.webp',
          'unikorn360-bi-banner-1200.webp',
          'unikorn360-founder-card-800.webp',
          'unikorn360-favicon-192.png'
        ];
        for (const filename of expectedAssets) {
          const fullPath = path.join(publicDir, 'assets', 'brand', filename);
          assert.ok(fs.existsSync(fullPath), `Missing optimized brand asset: ${filename}`);
          const sizeBytes = fs.statSync(fullPath).size;
          assert.ok(sizeBytes > 1000 && sizeBytes < 100_000, `${filename} expected < 100 KB, got ${sizeBytes} bytes`);
        }
      }),

      check('12. Prerendered Privacy Policy includes DPDP Phase III breach notification, retention schedule, and under-18 notice', () => {
        const privacyHtmlPath = path.join(rootDir, 'dist', 'privacy-policy', 'index.html');
        assert.ok(fs.existsSync(privacyHtmlPath), 'dist/privacy-policy/index.html must exist after build');
        const html = fs.readFileSync(privacyHtmlPath, 'utf-8');
        assert.ok(html.includes('72 hours'), 'Privacy policy must include 72-hour breach reporting protocol');
        assert.ok(html.includes('Data Protection Board of India'), 'Privacy policy must reference DPBI');
        assert.ok(html.includes('Up to 12 months'), 'Privacy policy must include concrete retention schedule');
        assert.ok(html.includes('18 years and older'), 'Privacy policy must include under-18 notice');
      }),

      check('13. Hardened /api/csp-report endpoint strips query PII, rejects oversized payloads & non-POST, and maintains Express/Cloudflare parity', async () => {
        // Sanitizer strips tokens/query strings
        const sanitized = sanitizeCspViolationReport({
          'csp-report': {
            'document-uri': 'https://www.unikorn360.com/admin?access_token=secret-jwt#frag',
            'violated-directive': 'style-src-attr',
            'blocked-uri': 'https://evil.example/inject.css?key=123',
            disposition: 'report'
          }
        });
        assert.strictEqual(sanitized.length, 1);
        assert.strictEqual(sanitized[0].documentUri, 'https://www.unikorn360.com/admin');
        assert.strictEqual(sanitized[0].blockedUri, 'https://evil.example/inject.css');
        assert.strictEqual(sanitized[0].disposition, 'report');

        // Cloudflare Pages Function: GET -> 405
        const cfGet = await cfCspReportHandler({
          request: new Request('https://www.unikorn360.com/api/csp-report', { method: 'GET' }),
          env: {}
        });
        assert.strictEqual(cfGet.status, 405);
        assert.strictEqual(cfGet.headers.get('allow'), 'POST');

        // Cloudflare Pages Function: >16KB -> 413
        const oversizedBody = JSON.stringify({ 'csp-report': { 'blocked-uri': 'a'.repeat(20_000) } });
        const cfBig = await cfCspReportHandler({
          request: new Request('https://www.unikorn360.com/api/csp-report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/csp-report' },
            body: oversizedBody
          }),
          env: {}
        });
        assert.strictEqual(cfBig.status, 413);

        // Cloudflare Pages Function: valid report -> 204 no-store noindex
        const cfValid = await cfCspReportHandler({
          request: new Request('https://www.unikorn360.com/api/csp-report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/csp-report' },
            body: JSON.stringify({ 'csp-report': { 'violated-directive': 'img-src', 'blocked-uri': 'data' } })
          }),
          env: {}
        });
        assert.strictEqual(cfValid.status, 204);
        assert.strictEqual(cfValid.headers.get('cache-control'), 'no-store');
        assert.strictEqual(cfValid.headers.get('x-robots-tag'), 'noindex, nofollow');

        // Express parity: GET -> 405, valid application/csp-report POST -> 204
        const expGet = await fetch(`${baseUrl}/api/csp-report`);
        assert.strictEqual(expGet.status, 405);
        const expPost = await fetch(`${baseUrl}/api/csp-report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/csp-report' },
          body: JSON.stringify({ 'csp-report': { 'violated-directive': 'img-src', 'blocked-uri': 'data' } })
        });
        assert.strictEqual(expPost.status, 204);
        assert.strictEqual(expPost.headers.get('cache-control'), 'no-store');
      }),

      check('14. Prerendered homepage HTML has zero inline styles, zero static external scripts, and authoritative non-duplicate HSTS in dist/_headers', () => {
        const homeHtml = fs.readFileSync(path.join(rootDir, 'dist', 'index.html'), 'utf-8');
        assert.strictEqual((homeHtml.match(/<style\b/gi) || []).length, 0, 'dist/index.html must contain zero <style> tags');
        assert.strictEqual((homeHtml.match(/\sstyle="/gi) || []).length, 0, 'dist/index.html must contain zero inline style="..." attributes');
        const extScripts = homeHtml.match(/<script[^>]+src="https?:\/\//gi) || [];
        assert.strictEqual(extScripts.length, 0, `dist/index.html must contain zero static third-party <script> tags, found: ${extScripts.join(', ')}`);
        const extStyles = homeHtml.match(/<link[^>]+rel="stylesheet"[^>]+href="https?:\/\//gi) || [];
        assert.strictEqual(extStyles.length, 0, 'dist/index.html must contain zero external stylesheet links');

        const headersTxt = fs.readFileSync(path.join(rootDir, 'dist', '_headers'), 'utf-8');
        const hstsMatches = headersTxt.match(/Strict-Transport-Security:/gi) || [];
        assert.strictEqual(hstsMatches.length, 1, 'dist/_headers must emit exactly one Strict-Transport-Security header');
        assert.ok(headersTxt.includes('Strict-Transport-Security: max-age=31536000; includeSubDomains'));
        assert.ok(!headersTxt.includes('15768000'), 'dist/_headers must not contain legacy 6-month HSTS');
        assert.ok(headersTxt.includes('Content-Security-Policy-Report-Only:'), 'dist/_headers must emit Content-Security-Policy-Report-Only');
        assert.ok(!headersTxt.includes('Cross-Origin-Embedder-Policy:'), 'COEP must remain unset due to Turnstile/OAuth compatibility');
      })
    ];

    for (const t of tests) {
      await t();
    }

    let passed = 0;
    console.log('\n=== UNIKORN360 Security Hardening & Edge Parity Verification Suite ===');
    for (const r of results) {
      if (r.passed) {
        passed += 1;
        console.log(`PASS: ${r.name}`);
      } else {
        console.error(`FAIL: ${r.name} -> ${r.details}`);
      }
    }
    console.log(`\nSummary: ${passed}/${results.length} security checks passed.`);
    if (passed !== results.length) {
      process.exitCode = 1;
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error('Security hardening suite fatal error:', err);
  process.exit(1);
});
