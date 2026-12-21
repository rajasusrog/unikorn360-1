process.env.NODE_ENV = 'test';
import assert from 'assert';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { app } from '../server.js';
import { onRequest as cloudflareMiddleware, PagesAssetsBinding } from '../functions/_middleware.js';
import { UNIKORN_FOUR_PRODUCTS } from '../src/data/productsData.js';
import { RESOURCE_GUIDES } from '../src/data/resourcesData.js';
import { SEED_DIVISIONS, SEED_SERVICES } from '../src/data/seedData.js';
import { SOLUTIONS_DATA } from '../src/data/solutionsData.js';
import {
  CANONICAL_ORIGIN,
  HOMEPAGE_SEO_DESCRIPTION,
  HOMEPAGE_SEO_TITLE,
  getCanonicalPrerenderPaths,
  resolvePublicRouteMeta
} from '../src/lib/seo.js';
import { runBrandGovernanceAudit } from '../src/lib/brandGovernanceAudit.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');

interface TestCaseResult {
  name: string;
  passed: boolean;
  details: string;
}

const results: TestCaseResult[] = [];

function record(name: string, fn: () => void | Promise<void>) {
  return async () => {
    try {
      await fn();
      results.push({ name, passed: true, details: 'OK' });
    } catch (err: any) {
      results.push({
        name,
        passed: false,
        details: err?.message || String(err)
      });
    }
  };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractTagContent(html: string, regex: RegExp): string {
  const match = html.match(regex);
  return match ? decodeHtmlEntities(match[1].trim()) : '';
}

async function rawHttpRequest(
  baseUrl: string,
  reqPath: string,
  headers?: Record<string, string>
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  const url = new URL(reqPath, baseUrl);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        headers
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          resolve({
            status: res.statusCode || 0,
            headers: res.headers,
            body
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function runSuite() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind test HTTP server.');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const checks = [
      record('1. /robots.txt serves canonical www sitemap and disallows utility routes', async () => {
        const res = await rawHttpRequest(baseUrl, '/robots.txt');
        assert.strictEqual(res.status, 200);
        assert.ok(String(res.headers['content-type']).includes('text/plain'));
        assert.ok(res.body.includes('Sitemap: https://www.unikorn360.com/sitemap.xml'));
        assert.ok(res.body.includes('Disallow: /admin'));
        assert.ok(res.body.includes('Disallow: /creators/apply'));
        assert.ok(res.body.includes('Disallow: /creators/success'));
        assert.ok(res.body.includes('Disallow: /api/'));
      }),

      record('2. /llms.txt serves accurate UNIKORN360 overview', async () => {
        const res = await rawHttpRequest(baseUrl, '/llms.txt');
        assert.strictEqual(res.status, 200);
        assert.ok(String(res.headers['content-type']).includes('text/plain'));
        assert.ok(res.body.includes('UNIKORN360 Business Intelligence'));
        assert.ok(res.body.includes('https://www.unikorn360.com/services/websites-software'));
        assert.ok(res.body.includes('https://invoicepro360.unikorn360.com/'));
      }),

      record('3. /sitemap.xml includes all canonical indexable URLs and zero legacy/admin URLs', async () => {
        const res = await rawHttpRequest(baseUrl, '/sitemap.xml');
        assert.strictEqual(res.status, 200);
        assert.ok(String(res.headers['content-type']).includes('application/xml'));

        const locs = Array.from(res.body.matchAll(/<loc>(.*?)<\/loc>/g)).map((m) => m[1]);
        const expectedCount =
          1 +
          1 +
          1 +
          UNIKORN_FOUR_PRODUCTS.length +
          1 + // /marketing
          1 + // /industry360
          1 + // /profession360
          1 + // /influence360
          1 + // /setup360
          1 + // /research360
          1 + // /automate360
          1 + // /grow360
          1 + // /secure360
          1 + // /build360
          1 + // /life360
          1 +
          1 +
          Object.keys(SOLUTIONS_DATA).length +
          1 +
          Object.keys(RESOURCE_GUIDES).length +
          1 +
          1 + // /brand/official-identity
          1 +
          SEED_DIVISIONS.length +
          SEED_SERVICES.length +
          7; // /faq, /privacy-policy, /terms, /disclaimer, /cookie-policy, /refund-policy, /security
        assert.strictEqual(locs.length, expectedCount, `Expected ${expectedCount} sitemap URLs, got ${locs.length}`);
        assert.ok(locs.includes(`${CANONICAL_ORIGIN}/brand/official-identity`), 'Sitemap missing /brand/official-identity');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/industry360`).length, 1, 'Sitemap must include exactly one INDUSTRY360 canonical URL');
        const industry = await rawHttpRequest(baseUrl, '/industry360');
        assert.equal(industry.status, 200, 'INDUSTRY360 must return HTTP 200');
        assert.ok(industry.body.includes('Stronger factories.'), 'INDUSTRY360 must render its own page');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/profession360`).length, 1, 'Sitemap must include exactly one PROFESSION360 canonical page');
        const profession = await rawHttpRequest(baseUrl, '/profession360');
        assert.equal(profession.status, 200, 'PROFESSION360 must return HTTP 200');
        for (const code of ['CA360', 'ADVOCATE360', 'HEALTH360', 'DENTAL360', 'PHYSIO360', 'ARCHITECT360', 'ENGINEER360', 'CONSULTANT360', 'TUTOR360', 'REALTY360', 'FINANCE360', 'VET360', 'DESIGNER360', 'PHOTO360', 'FITNESS360', 'THERAPIST360', 'CS360', 'CMA360', 'SURVEYOR360', 'RECRUITER360']) {
          assert.ok(profession.body.includes(code), 'Missing professional vertical: ' + code);
        }
        assert.ok(profession.body.includes('₹14,999') && profession.body.includes('₹3,99,999'), 'PROFESSION360 must render introductory package pricing');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/automate360`).length, 1, 'Sitemap must include exactly one AUTOMATE360 canonical page');
        const automate = await rawHttpRequest(baseUrl, '/automate360');
        assert.equal(automate.status, 200, 'AUTOMATE360 must return HTTP 200');
        for (const [id, name, regular, setup, monthly] of [
          ['basic', 'AUTOMATE360 BASIC', '₹14,999', '₹9,999', '₹1,999'],
          ['standard', 'AUTOMATE360 STANDARD', '₹34,999', '₹24,999', '₹4,999'],
          ['premium', 'AUTOMATE360 PREMIUM', '₹74,999', '₹49,999', '₹9,999'],
          ['ultra', 'AUTOMATE360 ULTRA', '₹1,49,999', '₹99,999', '₹24,999'],
          ['elite', 'AUTOMATE360 ELITE', '₹2,99,999+', '₹1,99,999+', '₹49,999+']
        ]) {
          assert.ok(automate.body.includes('id="' + id + '"'), 'Missing AUTOMATE360 package anchor: ' + id);
          assert.ok(automate.body.includes(name) && automate.body.includes(regular) && automate.body.includes(setup) && automate.body.includes(monthly), 'Missing AUTOMATE360 package and pricing: ' + name);
        }
        for (const term of ['Automation maturity levels', 'UNIKORN360 product ecosystem', 'Responsible automation by design', 'Human takeover', 'Inbox360', 'Reception360', 'production readiness', 'expenditure controls']) {
          assert.ok(automate.body.includes(term), 'AUTOMATE360 missing commercial detail: ' + term);
        }
        assert.ok(automate.body.includes('Compare the five packages'), 'AUTOMATE360 comparison table missing');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/grow360`).length, 1, 'Sitemap must include exactly one GROW360 canonical page');
        const grow = await rawHttpRequest(baseUrl, '/grow360');
        assert.equal(grow.status, 200, 'GROW360 must return HTTP 200');
        for (const [id, name, regular, setup, monthly] of [
          ['basic', 'GROW360 BASIC', '₹7,499', '₹4,999', '₹4,999'],
          ['standard', 'GROW360 STANDARD', '₹14,999', '₹9,999', '₹9,999'],
          ['premium', 'GROW360 PREMIUM', '₹29,999', '₹19,999', '₹19,999'],
          ['ultra', 'GROW360 ULTRA', '₹59,999', '₹39,999', '₹39,999'],
          ['elite', 'GROW360 ELITE', '₹1,19,999', '₹79,999', '₹79,999']
        ]) {
          assert.ok(grow.body.includes('id="' + id + '"'), 'Missing GROW360 package anchor: ' + id);
          assert.ok(grow.body.includes(name) && grow.body.includes(regular) && grow.body.includes(setup) && grow.body.includes(monthly), 'Missing GROW360 package and pricing: ' + name);
        }
        for (const term of ['8 social media creatives/month', '16 social media creatives/month', '24 social media creatives/month', '40 social media creatives/month', 'Suggested advertising budgets', '₹15,000–₹30,000/mo', '₹40,000–₹75,000/mo', '₹1,00,000+/mo', 'Measure what matters']) {
          assert.ok(grow.body.includes(term), 'GROW360 missing commercial detail: ' + term);
        }
        assert.ok(grow.body.includes('Compare the five packages'), 'GROW360 comparison table missing');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/secure360`).length, 1, 'Sitemap must include exactly one SECURE360 canonical page');
        const secure = await rawHttpRequest(baseUrl, '/secure360');
        assert.equal(secure.status, 200, 'SECURE360 must return HTTP 200');
        for (const [id, name, regular, setup, monthly] of [
          ['basic', 'SECURE360 BASIC', '₹7,499', '₹4,999', '₹999'],
          ['standard', 'SECURE360 STANDARD', '₹14,999', '₹9,999', '₹1,999'],
          ['premium', 'SECURE360 PREMIUM', '₹34,999', '₹24,999', '₹4,999'],
          ['ultra', 'SECURE360 ULTRA', '₹74,999', '₹49,999', '₹9,999'],
          ['elite', 'SECURE360 ELITE', '₹1,49,999+', '₹99,999+', '₹24,999+']
        ]) {
          assert.ok(secure.body.includes('id="' + id + '"'), 'Missing SECURE360 package anchor: ' + id);
          assert.ok(secure.body.includes(name) && secure.body.includes(regular) && secure.body.includes(setup) && secure.body.includes(monthly), 'Missing SECURE360 package and pricing: ' + name);
        }
        assert.ok(secure.body.includes('Compare the five packages'), 'SECURE360 comparison table missing');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/build360`).length, 1, 'Sitemap must include exactly one BUILD360 canonical page');
        const build = await rawHttpRequest(baseUrl, '/build360');
        assert.equal(build.status, 200, 'BUILD360 must return HTTP 200');
        for (const [id, name, setup, monthly] of [
          ['basic', 'BASIC360', '₹14,999', '₹1,999'],
          ['standard', 'STANDARD360', '₹29,999', '₹5,999'],
          ['premium', 'PREMIUM360', '₹59,999', '₹14,999'],
          ['ultra', 'ULTRA360', '₹1,49,999', '₹34,999'],
          ['elite', 'ELITE360', '₹3,99,999', '₹79,999']
        ]) {
          assert.ok(build.body.includes('id="' + id + '"'), 'Missing BUILD360 package anchor: ' + id);
          assert.ok(build.body.includes(name) && build.body.includes(setup) && build.body.includes(monthly), 'Missing BUILD360 package and pricing: ' + name);
        }
        assert.ok(build.body.includes('Compare the five packages'), 'BUILD360 comparison table missing');
        assert.equal(locs.filter(loc => loc === `${CANONICAL_ORIGIN}/life360`).length, 1, 'Sitemap must include exactly one LIFE360 canonical page');
        const life = await rawHttpRequest(baseUrl, '/life360');
        assert.equal(life.status, 200, 'LIFE360 must return HTTP 200');
        for (const term of ['Identity &amp; civil records', 'Property records &amp; land information', 'Legal matters &amp; advocate coordination', 'Personal tax &amp; compliance paperwork', 'Government applications, benefits &amp; grievances']) {
          assert.ok(life.body.includes(term), 'LIFE360 missing service area: ' + term);
        }

        for (const loc of locs) {
          assert.ok(loc.startsWith(`${CANONICAL_ORIGIN}`), `Non-canonical loc: ${loc}`);
        }
        assert.ok(!locs.some((l) => l.includes('/creator-network')));
        assert.ok(!locs.some((l) => l.includes('/admin')));
        assert.ok(!locs.some((l) => l.includes('/creators/apply')));
        assert.ok(!res.body.includes('<lastmod>'), 'Sitemap must not contain fabricated static lastmod timestamps');
      }),

      record('4. Legacy slugs & apex host emit HTTP 301 redirects preserving query params with zero loops', async () => {
        const legacyExpectations: Array<[string, string]> = [
          ['/build', '/services/websites-software'],
          ['/secure?utm=audit', '/services/security-maintenance?utm=audit'],
          ['/grow', '/services/business-setup-documentation'],
          ['/influence', '/services/marketing-creator-campaigns'],
          ['/automate', '/services/ai-automation-business-systems'],
          ['/research', '/services/research-business-strategy'],
          ['/setup', '/services/business-setup-documentation'],
          ['/services/build', '/services/websites-software'],
          ['/creator-network?ref=bio', '/creators?ref=bio'],
          ['/services/', '/services']
        ];

        for (const [source, expectedTarget] of legacyExpectations) {
          const res = await rawHttpRequest(baseUrl, source);
          assert.strictEqual(res.status, 301, `Expected 301 for ${source}, got ${res.status}`);
          assert.strictEqual(res.headers.location, expectedTarget, `Unexpected location for ${source}`);
        }

        const apexRes = await rawHttpRequest(baseUrl, '/services?ref=dns', { Host: 'unikorn360.com' });
        assert.strictEqual(apexRes.status, 301);
        assert.strictEqual(apexRes.headers.location, 'https://www.unikorn360.com/services?ref=dns');
      }),

      record('5. Built dist/ contains prerendered HTML for every sitemap URL, plus 404.html, _redirects, _headers, robots.txt, llms.txt, and sitemap.xml', async () => {
        assert.ok(fs.existsSync(distDir), 'dist/ directory must exist (run npm run build first)');
        assert.ok(fs.existsSync(path.join(distDir, 'app-shell.html')));
        assert.ok(fs.existsSync(path.join(distDir, '404.html')));
        assert.ok(fs.existsSync(path.join(distDir, '_redirects')));
        assert.ok(fs.existsSync(path.join(distDir, '_headers')));
        assert.ok(fs.existsSync(path.join(distDir, 'robots.txt')));
        assert.ok(fs.existsSync(path.join(distDir, 'llms.txt')));
        assert.ok(fs.existsSync(path.join(distDir, 'sitemap.xml')));
        assert.ok(fs.existsSync(path.join(publicDir, 'sitemap.xml')));

        const canonicalPaths = getCanonicalPrerenderPaths();
        for (const routePath of canonicalPaths) {
          const htmlFile =
            routePath === '/'
              ? path.join(distDir, 'index.html')
              : path.join(distDir, routePath.replace(/^\/+/, ''), 'index.html');
          assert.ok(fs.existsSync(htmlFile), `Missing prerendered HTML for ${routePath}`);

          const html = fs.readFileSync(htmlFile, 'utf-8');
          const expectedMeta = resolvePublicRouteMeta(routePath);

          const canonicalHref = extractTagContent(html, /<link rel="canonical" href="([^"]+)"/);
          assert.strictEqual(canonicalHref, expectedMeta.canonicalUrl, `Canonical mismatch on ${routePath}`);

          const robotsContent = extractTagContent(html, /<meta name="robots" content="([^"]+)"/);
          assert.ok(robotsContent.includes('index, follow'), `Expected indexable robots on ${routePath}`);

          const h1Matches = html.match(/<h1[\s>]/g) || [];
          assert.strictEqual(h1Matches.length, 1, `Expected single <h1> on ${routePath}, found ${h1Matches.length}`);
          assert.ok(html.includes('<main'), `Expected <main> landmark on ${routePath}`);
          assert.ok(!html.includes('Loading Division...'), `Unexpected loading state on ${routePath}`);
          assert.ok(!html.includes('Loading Service Details...'), `Unexpected loading state on ${routePath}`);
        }
      }),

      record('6. Homepage HTML delivers complete non-JS crawlable content, updated SEO metadata, products, and contact info', () => {
        const homeHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
        const actualTitle = extractTagContent(homeHtml, /<title>([^<]+)<\/title>/);
        const actualDesc = extractTagContent(homeHtml, /<meta name="description" content="([^"]+)"/);

        assert.strictEqual(actualTitle, HOMEPAGE_SEO_TITLE);
        assert.strictEqual(actualDesc, HOMEPAGE_SEO_DESCRIPTION);

        // Essential crawlable content without JS
        assert.ok(homeHtml.includes('UNIKORN'));
        assert.ok(homeHtml.includes('Intelligent Systems for Your Business.'));
        assert.ok(homeHtml.includes('href="/services/websites-software"'));
        assert.ok(homeHtml.includes('href="/services/business-setup-documentation"'));
        assert.ok(homeHtml.includes('href="/solutions"'));
        assert.ok(homeHtml.includes('href="/resources"'));
        assert.ok(homeHtml.includes('href="/creators"'));
        assert.ok(homeHtml.includes('+91 98848 24360'));
        assert.ok(homeHtml.includes('contact@unikorn360.com'));
        assert.ok(!homeHtml.includes('contact.unikorn360@gmail.com'));

        for (const prod of UNIKORN_FOUR_PRODUCTS) {
          assert.ok(homeHtml.includes(`href="${prod.path}"`), `Missing internal product link ${prod.path}`);
          assert.ok(homeHtml.includes(`href="${prod.appUrl}"`), `Missing external app link ${prod.appUrl}`);
        }

        // JSON-LD scripts must parse cleanly and contain zero fabricated ratings/reviews or temporary assets
        const jsonLdScripts = Array.from(
          homeHtml.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)
        );
        assert.strictEqual(jsonLdScripts.length, 2, 'Expected org schema + page schema on homepage');
        for (const m of jsonLdScripts) {
          const parsed = JSON.parse(m[1]);
          assert.ok(parsed);
        }
        assert.ok(!homeHtml.includes('aggregateRating'), 'Must not include fabricated aggregateRating');
        assert.ok(!homeHtml.includes('ChatGPT_Image_'), 'Homepage HTML must not reference temporary ChatGPT_Image assets');
        assert.ok(homeHtml.includes('/assets/brand/unikorn360-bi-banner-v1.png'), 'Homepage OG image must use official brand banner');
        assert.ok(homeHtml.includes('href="/privacy-policy"'), 'Footer must link to /privacy-policy');
        assert.ok(homeHtml.includes('href="/terms"'), 'Footer must link to /terms');
        assert.ok(homeHtml.includes('href="/disclaimer"'), 'Footer must link to /disclaimer');
        assert.ok(!homeHtml.includes('href="/admin"'), 'Public pages must not link to /admin');
      }),

      record('7. 404.html and utility routes enforce noindex, nofollow & SSR returns HTTP 404 for invalid paths', async () => {
        const notFoundHtml = fs.readFileSync(path.join(distDir, '404.html'), 'utf-8');
        assert.ok(notFoundHtml.includes('content="noindex, nofollow"'));
        assert.ok(notFoundHtml.includes('Page Not Found'));
        assert.ok(!notFoundHtml.includes('rel="canonical"'), '404.html must omit canonical link');
        assert.ok(!notFoundHtml.includes('__404__'), '404.html must not contain synthetic __404__ path');

        for (const utilPath of ['/admin', '/admin/login', '/creators/apply', '/creators/success']) {
          const htmlFile = path.join(distDir, utilPath.replace(/^\/+/, ''), 'index.html');
          assert.ok(fs.existsSync(htmlFile), `Missing prerendered utility HTML for ${utilPath}`);
          const html = fs.readFileSync(htmlFile, 'utf-8');
          assert.ok(html.includes('content="noindex, nofollow"'), `Missing noindex on ${utilPath}`);
        }

        const ssrEntry = path.join(rootDir, 'dist-server', 'entry-server.js');
        const ssrModule = await import(pathToFileURL(ssrEntry).href);
        const invalidRoutes = [
          '/does-not-exist',
          '/services/unknown-division',
          '/services/websites-software/unknown-service',
          '/products/unknown-product',
          '/solutions/unknown-solution',
          '/resources/unknown-guide'
        ];

        for (const invalidPath of invalidRoutes) {
          const out = ssrModule.render(invalidPath);
          assert.strictEqual(out.statusCode, 404, `Expected SSR 404 for ${invalidPath}`);
          assert.strictEqual(out.meta.robots, 'noindex, nofollow');
          assert.strictEqual(out.meta.canonicalUrl, '');
        }
      }),

      record('8. Cloudflare _redirects and _headers include domain canonicalization and all legacy 301s', () => {
        const redirects = fs.readFileSync(path.join(distDir, '_redirects'), 'utf-8');
        assert.ok(redirects.includes('https://unikorn360.com/* https://www.unikorn360.com/:splat 301'));
        assert.ok(redirects.includes('/creator-network /creators 301'));
        assert.ok(redirects.includes('/build /services/websites-software 301'));
        assert.ok(redirects.includes('/research /services/research-business-strategy 301'));
        assert.ok(redirects.includes('/setup /services/business-setup-documentation 301'));
        assert.ok(!redirects.includes('/* /index.html 200'), 'Must not catch-all 200 rewrite unknown routes');

        const headers = fs.readFileSync(path.join(distDir, '_headers'), 'utf-8');
        assert.ok(headers.includes('X-Content-Type-Options: nosniff'));
        assert.ok(headers.includes('Strict-Transport-Security:'));
        assert.ok(headers.includes('Content-Security-Policy:'));
        assert.ok(headers.includes('Permissions-Policy:'));
        assert.ok(headers.includes('/admin'));
        assert.ok(headers.includes('X-Robots-Tag: noindex, nofollow'));
      }),

      record('9. Cloudflare Pages _middleware.ts enforces apex 301, legacy 301, direct 200 (zero 308), and 404', async () => {
        const mockAssets: PagesAssetsBinding = {
          async fetch(input: Request | URL | string) {
            const reqUrl = typeof input === 'string' ? new URL(input) : input instanceof URL ? input : new URL(input.url);
            const rel = reqUrl.pathname;
            if (rel === '/robots.txt' || rel === '/sitemap.xml' || rel === '/llms.txt') {
              const file = path.join(distDir, rel.slice(1));
              return new Response(fs.readFileSync(file, 'utf-8'), {
                status: 200,
                headers: { 'Content-Type': rel.endsWith('.xml') ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8' }
              });
            }
            if (rel === '/404' || rel === '/404.html') {
              return new Response(fs.readFileSync(path.join(distDir, '404.html'), 'utf-8'), {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' }
              });
            }
            if (rel === '/') {
              return new Response(fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8'), {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' }
              });
            }
            // Simulate Cloudflare Pages returning 308 when trailing slash is omitted on folder index.html
            if (!rel.endsWith('/')) {
              return new Response(null, {
                status: 308,
                headers: { Location: `${rel}/` }
              });
            }
            const clean = rel.replace(/^\/+|\/+$/g, '');
            const htmlFile = path.join(distDir, clean, 'index.html');
            if (fs.existsSync(htmlFile)) {
              return new Response(fs.readFileSync(htmlFile, 'utf-8'), {
                status: 200,
                headers: { 'Content-Type': 'text/html; charset=utf-8' }
              });
            }
            return new Response('Not Found', { status: 404 });
          }
        };

        const runEdge = async (targetUrl: string, method = 'GET') => {
          const req = new Request(targetUrl, { method });
          return cloudflareMiddleware({
            request: req,
            env: { ASSETS: mockAssets },
            next: () => mockAssets.fetch(req)
          });
        };

        // Apex -> www 301
        const apexRes = await runEdge('https://unikorn360.com/services?utm=audit');
        assert.strictEqual(apexRes.status, 301);
        assert.strictEqual(apexRes.headers.get('location'), 'https://www.unikorn360.com/services?utm=audit');

        // Legacy slug 301
        const legacyRes = await runEdge('https://www.unikorn360.com/build?ref=nav');
        assert.strictEqual(legacyRes.status, 301);
        assert.strictEqual(legacyRes.headers.get('location'), 'https://www.unikorn360.com/services/websites-software?ref=nav');

        // Trailing slash strip 301
        const slashRes = await runEdge('https://www.unikorn360.com/services/');
        assert.strictEqual(slashRes.status, 301);
        assert.strictEqual(slashRes.headers.get('location'), 'https://www.unikorn360.com/services');

        // Canonical routes return 200 directly (no 308 bounce!)
        for (const p of ['/', '/services', '/services/websites-software', '/services/websites-software/website-development']) {
          const res = await runEdge(`https://www.unikorn360.com${p}`);
          assert.strictEqual(res.status, 200, `Expected direct 200 for ${p}, got ${res.status}`);
          const body = await res.text();
          assert.ok(body.includes('<h1'), `Missing <h1> on ${p}`);
        }

        const research = await runEdge(`${CANONICAL_ORIGIN}/research360`);
        assert.equal(research.status, 200);
        const researchHtml = await research.text();
        assert.ok(researchHtml.includes(`rel="canonical" href="${CANONICAL_ORIGIN}/research360"`));
        for (const id of ['basic', 'standard', 'premium', 'ultra', 'elite']) {
          const card = researchHtml.match(new RegExp(`<article[^>]*id="${id}"[^>]*>([\\s\\S]*?)</article>`))?.[1];
          assert.ok(card?.includes(`RESEARCH360 ${id.toUpperCase()}`) && card.includes('By quotation'), `Missing RESEARCH360 ${id} tier or quotation pricing`);
        }
        for (const term of ['Compare the five packages', 'Request a scoped quotation', 'Frequently asked questions', 'How is RESEARCH360 priced?']) {
          assert.ok(researchHtml.includes(term), 'RESEARCH360 missing SSR content: ' + term);
        }

        const setup = await runEdge(`${CANONICAL_ORIGIN}/setup360`);
        assert.equal(setup.status, 200);
        const setupHtml = await setup.text();
        assert.ok(setupHtml.includes(`rel="canonical" href="${CANONICAL_ORIGIN}/setup360"`));
        for (const [id, regular, intro, monthly] of [
          ['basic', '₹4,999', '₹2,999', '₹999'],
          ['standard', '₹11,999', '₹7,999', '₹1,999'],
          ['premium', '₹29,999', '₹19,999', '₹4,999'],
          ['ultra', '₹74,999', '₹49,999', '₹9,999'],
          ['elite', '₹1,49,999+', '₹99,999+', '₹24,999+']
        ]) {
          const card = setupHtml.match(new RegExp(`<article[^>]*id="${id}"[^>]*>([\\s\\S]*?)</article>`))?.[1] ?? '';
          for (const term of [`SETUP360 ${id.toUpperCase()}`, regular, intro, monthly, 'Optional business support']) {
            assert.ok(card.includes(term), `SETUP360 ${id} is missing ${term}`);
          }
        }

        const influence = await runEdge(`${CANONICAL_ORIGIN}/influence360`);
        assert.equal(influence.status, 200);
        const influenceHtml = await influence.text();
        assert.ok(influenceHtml.includes(`rel="canonical" href="${CANONICAL_ORIGIN}/influence360"`));
        for (const [id, regular, intro, monthly] of [
          ['basic', '₹7,499', '₹4,999', '₹1,999'],
          ['standard', '₹19,999', '₹14,999', '₹4,999'],
          ['premium', '₹39,999', '₹29,999', '₹9,999'],
          ['ultra', '₹99,999', '₹74,999', '₹24,999'],
          ['elite', '₹1,99,999+', '₹1,49,999+', '₹49,999+']
        ]) {
          const card = influenceHtml.match(new RegExp(`<article[^>]*id="${id}"[^>]*>([\\s\\S]*?)</article>`))?.[1] ?? '';
          for (const term of [`INFLUENCE360 ${id.toUpperCase()}`, regular, intro, monthly, 'Optional ongoing creator management']) {
            assert.ok(card.includes(term), `INFLUENCE360 ${id} is missing ${term}`);
          }
        }

        // robots.txt & sitemap.xml pass through cleanly
        const robotsRes = await runEdge('https://www.unikorn360.com/robots.txt');
        assert.strictEqual(robotsRes.status, 200);
        assert.ok((await robotsRes.text()).includes('Sitemap: https://www.unikorn360.com/sitemap.xml'));

        const sitemapRes = await runEdge('https://www.unikorn360.com/sitemap.xml');
        const sitemapXml = await sitemapRes.clone().text();
        const researchUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)]
          .filter(match => match[1] === `${CANONICAL_ORIGIN}/research360`);
        assert.equal(researchUrls.length, 1);
        assert.equal(sitemapXml.split(`<loc>${CANONICAL_ORIGIN}/setup360</loc>`).length - 1, 1);
        assert.equal(sitemapXml.split(`<loc>${CANONICAL_ORIGIN}/influence360</loc>`).length - 1, 1);
        assert.strictEqual(sitemapRes.status, 200);
        assert.ok((await sitemapRes.text()).includes('<urlset'));

        // Utility route sets X-Robots-Tag: noindex, nofollow
        const adminRes = await runEdge('https://www.unikorn360.com/admin');
        assert.strictEqual(adminRes.status, 200);
        assert.strictEqual(adminRes.headers.get('x-robots-tag'), 'noindex, nofollow');

        // Unknown route returns genuine 404 + noindex
        const notFoundRes = await runEdge('https://www.unikorn360.com/definitely-not-found');
        assert.strictEqual(notFoundRes.status, 404);
        assert.strictEqual(notFoundRes.headers.get('x-robots-tag'), 'noindex, nofollow');
        const nfBody = await notFoundRes.text();
        assert.ok(nfBody.includes('Page Not Found'));

        // Production homepage remains indexable (no X-Robots-Tag)
        const prodHomeRes = await runEdge('https://www.unikorn360.com/');
        assert.strictEqual(prodHomeRes.status, 200);
        assert.strictEqual(prodHomeRes.headers.get('x-robots-tag'), null);

        // Preview deployment (*.pages.dev) is non-indexable while preserving all security protections
        const previewHomeRes = await runEdge('https://stage12-preview.unikorn360.pages.dev/');
        assert.strictEqual(previewHomeRes.status, 200);
        assert.strictEqual(previewHomeRes.headers.get('x-robots-tag'), 'noindex, nofollow');
        assert.ok(previewHomeRes.headers.get('strict-transport-security'), 'Missing HSTS on preview host');
        assert.ok(previewHomeRes.headers.get('content-security-policy'), 'Missing CSP on preview host');

        const previewRobotsRes = await runEdge('https://stage12-preview.unikorn360.pages.dev/robots.txt');
        assert.strictEqual(previewRobotsRes.status, 200);
        assert.strictEqual(previewRobotsRes.headers.get('x-robots-tag'), 'noindex, nofollow');
        const previewRobotsText = await previewRobotsRes.text();
        assert.ok(previewRobotsText.includes('Disallow: /'), 'Preview robots.txt must disallow all');
        assert.ok(!previewRobotsText.includes('Sitemap:'), 'Preview robots.txt must not advertise sitemap');

        const previewSitemapRes = await runEdge('https://stage12-preview.unikorn360.pages.dev/sitemap.xml');
        assert.strictEqual(previewSitemapRes.status, 200);
        assert.strictEqual(previewSitemapRes.headers.get('x-robots-tag'), 'noindex, nofollow');
      }),

      record('10. Project 13.1: Automated Brand Governance Audit passes across homepage, brand hub, about, contact & products', () => {
        const auditRoutes = [
          '/',
          '/brand/official-identity',
          '/about',
          '/contact',
          '/products',
          '/products/invoicepro360',
          '/products/deeds360',
          '/products/property360',
          '/products/advocate360'
        ];
        const pagesByPath: Record<string, string> = {};
        for (const route of auditRoutes) {
          const htmlFile =
            route === '/'
              ? path.join(distDir, 'index.html')
              : path.join(distDir, route.replace(/^\/+/, ''), 'index.html');
          assert.ok(fs.existsSync(htmlFile), `Missing built HTML for brand governance audit: ${route}`);
          pagesByPath[route] = fs.readFileSync(htmlFile, 'utf-8');
        }

        const report = runBrandGovernanceAudit(pagesByPath);
        assert.strictEqual(
          report.passed,
          true,
          `Brand Governance Audit failed with ${report.summary.criticalCount} critical mismatch(es): ${report.mismatches
            .map((m) => `[${m.area}] ${m.message}`)
            .join(' | ')}`
        );
      })
    ];

    for (const check of checks) {
      await check();
    }

    let passedCount = 0;
    console.log('\n=== UNIKORN360 SEO & Crawlability Verification Suite ===');
    for (const res of results) {
      if (res.passed) {
        passedCount += 1;
        console.log(`PASS: ${res.name}`);
      } else {
        console.error(`FAIL: ${res.name} -> ${res.details}`);
      }
    }
    console.log(`\nSummary: ${passedCount}/${results.length} checks passed.`);

    if (passedCount !== results.length) {
      process.exitCode = 1;
    }
  } finally {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    process.exit(process.exitCode || 0);
  }
}

runSuite().catch((err) => {
  console.error('SEO suite fatal error:', err);
  process.exit(1);
});
