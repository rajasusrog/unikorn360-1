import {
  CANONICAL_ORIGIN,
  resolveCanonicalRedirect,
  resolvePublicRouteMeta
} from '../src/lib/seo';
import {
  applySecurityHeadersToResponseHeaders,
  isBlockedScraperUserAgent,
  isSuspiciousScannerPath
} from '../src/lib/securityPolicy';

export interface PagesAssetsBinding {
  fetch(input: Request | URL | string, init?: RequestInit): Promise<Response>;
}

export interface PagesEnv {
  ASSETS: PagesAssetsBinding;
  RATE_LIMIT_KV?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}

export interface PagesFunctionContext {
  request: Request;
  env: PagesEnv;
  next: () => Promise<Response>;
}

const STATIC_FILE_EXTENSION_REGEX = /\.[a-z0-9]{1,8}$/i;
const PASS_THROUGH_EXACT_PATHS = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/llms.txt',
  '/favicon.ico',
  '/.well-known/security.txt'
]);

function isPreviewHost(host: string): boolean {
  return host !== 'www.unikorn360.com' && host !== 'unikorn360.com';
}

function withSecurityHeaders(
  response: Response,
  options?: { isHtml?: boolean; stripWildcardCors?: boolean; forceNoIndex?: boolean }
): Response {
  const headers = new Headers(response.headers);
  applySecurityHeadersToResponseHeaders(headers, options);
  if (options?.forceNoIndex) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function fetchStaticAssetFollowingInternalRedirects(
  assets: PagesAssetsBinding,
  targetUrl: string,
  requestHeaders: Headers
): Promise<Response> {
  const cleanHeaders = new Headers(requestHeaders);
  cleanHeaders.delete('if-none-match');
  cleanHeaders.delete('if-modified-since');
  let currentUrl = targetUrl;
  for (let hop = 0; hop < 3; hop += 1) {
    const res = await assets.fetch(
      new Request(currentUrl, {
        method: 'GET',
        headers: cleanHeaders,
        redirect: 'manual'
      })
    );
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        return res;
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }
    return res;
  }
  return assets.fetch(new Request(currentUrl, { method: 'GET', headers: cleanHeaders }));
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const { request, env, next } = context;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const pathname = url.pathname || '/';
  const previewHost = isPreviewHost(host);

  // 0. Fast-fail exploit scanner probes (/.env, wp-login.php, .php, etc.)
  if (isSuspiciousScannerPath(pathname)) {
    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow'
    });
    applySecurityHeadersToResponseHeaders(headers, { isHtml: false });
    return new Response('Not Found', { status: 404, headers });
  }

  // 0b. Block bulk AI training scrapers & automated harvesters (allow search & AI search bots + crawler manifests)
  if (
    !PASS_THROUGH_EXACT_PATHS.has(pathname) &&
    !pathname.startsWith('/assets/') &&
    isBlockedScraperUserAgent(request.headers.get('user-agent'))
  ) {
    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow'
    });
    applySecurityHeadersToResponseHeaders(headers, { isHtml: false });
    return new Response('Automated bulk scraping is not permitted.', { status: 403, headers });
  }

  // 1. Enforce apex -> www and http -> https canonical domain 301 redirect
  //    (Never redirect *.pages.dev preview deployments or localhost)
  if (host === 'unikorn360.com' || (host === 'www.unikorn360.com' && url.protocol === 'http:')) {
    const redirectPath = resolveCanonicalRedirect(`${pathname}${url.search}`) || `${pathname}${url.search}`;
    const headers = new Headers({
      Location: `${CANONICAL_ORIGIN}${redirectPath}`,
      'Cache-Control': 'public, max-age=3600'
    });
    applySecurityHeadersToResponseHeaders(headers, { isHtml: false });
    return new Response(null, { status: 301, headers });
  }

  // Only perform HTML route/redirect logic on GET/HEAD; forward other methods directly with security headers
  if (method !== 'GET' && method !== 'HEAD') {
    const apiRes = await next();
    return withSecurityHeaders(apiRes, {
      isHtml: false,
      stripWildcardCors: true,
      forceNoIndex: previewHost
    });
  }

  // 1b. Prevent public search indexing on Cloudflare Pages preview (*.pages.dev) and staging hosts
  if (previewHost && pathname === '/robots.txt') {
    const headers = new Headers({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow'
    });
    applySecurityHeadersToResponseHeaders(headers, { isHtml: false });
    const body =
      '# Non-production preview deployment — search indexing disabled\n' +
      'User-agent: *\n' +
      'Disallow: /\n';
    return new Response(method === 'HEAD' ? null : body, { status: 200, headers });
  }

  // 2. Pass through API endpoints, crawler manifests, static assets, and explicit file extensions (except .html)
  if (
    pathname.startsWith('/api/') ||
    PASS_THROUGH_EXACT_PATHS.has(pathname) ||
    pathname.startsWith('/assets/') ||
    (STATIC_FILE_EXTENSION_REGEX.test(pathname) && !pathname.toLowerCase().endsWith('.html'))
  ) {
    const passRes = await next();
    const isApi = pathname.startsWith('/api/');
    const headers = new Headers(passRes.headers);
    applySecurityHeadersToResponseHeaders(headers, { isHtml: false, stripWildcardCors: true });
    if (isApi || previewHost) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return new Response(passRes.body, {
      status: passRes.status,
      statusText: passRes.statusText,
      headers
    });
  }

  // 3. Enforce canonical 301 redirects for legacy slugs, /creator-network, case variants, and trailing slashes
  const canonicalRedirectTarget = resolveCanonicalRedirect(`${pathname}${url.search}`);
  if (canonicalRedirectTarget) {
    const headers = new Headers({
      Location: new URL(canonicalRedirectTarget, url.origin).toString(),
      'Cache-Control': 'public, max-age=3600'
    });
    applySecurityHeadersToResponseHeaders(headers, { isHtml: false });
    if (previewHost) {
      headers.set('X-Robots-Tag', 'noindex, nofollow');
    }
    return new Response(null, { status: 301, headers });
  }

  // 4. Resolve authoritative route metadata and serve clean HTTP 200 (zero 308 trailing-slash bounces) or HTTP 404
  const routeMeta = resolvePublicRouteMeta(pathname);

  if (routeMeta.statusCode === 200) {
    const assetPath = routeMeta.pathname === '/' ? '/' : `${routeMeta.pathname}/`;
    const assetRes = await fetchStaticAssetFollowingInternalRedirects(
      env.ASSETS,
      new URL(assetPath, url.origin).toString(),
      request.headers
    );

    if (assetRes.ok) {
      const headers = new Headers(assetRes.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      applySecurityHeadersToResponseHeaders(headers, {
        isHtml: true,
        stripWildcardCors: true,
        workerOrigin:
          url.hostname === 'main.unikorn360-marketing-sandbox.pages.dev' ||
          url.hostname.endsWith('.unikorn360-marketing-sandbox.pages.dev')
            ? 'https://inbox360-whatsapp-webhook-staging.raj-asusrog.workers.dev'
            : url.hostname === 'inbox360-saas-acceptance.pages.dev' ||
                url.hostname.endsWith('.inbox360-saas-acceptance.pages.dev')
              ? 'https://inbox360-saas-acceptance.raj-asusrog.workers.dev'
              : undefined
      });
      if (!routeMeta.isIndexable || previewHost) {
        headers.set('X-Robots-Tag', 'noindex, nofollow');
      }
      return new Response(method === 'HEAD' ? null : assetRes.body, {
        status: 200,
        headers
      });
    }
  }

  // 5. Genuine HTTP 404 for unknown routes / invalid slugs
  const notFoundRes = await fetchStaticAssetFollowingInternalRedirects(
    env.ASSETS,
    new URL('/404', url.origin).toString(),
    request.headers
  );

  const notFoundHeaders = new Headers(notFoundRes.ok ? notFoundRes.headers : undefined);
  notFoundHeaders.set('Content-Type', 'text/html; charset=utf-8');
  notFoundHeaders.set('X-Robots-Tag', 'noindex, nofollow');
  notFoundHeaders.set('Cache-Control', 'no-store');
  applySecurityHeadersToResponseHeaders(notFoundHeaders, {
    isHtml: true,
    stripWildcardCors: true,
    workerOrigin:
      url.hostname === 'main.unikorn360-marketing-sandbox.pages.dev' ||
      url.hostname.endsWith('.unikorn360-marketing-sandbox.pages.dev')
        ? 'https://inbox360-whatsapp-webhook-staging.raj-asusrog.workers.dev'
        : url.hostname === 'inbox360-saas-acceptance.pages.dev' ||
            url.hostname.endsWith('.inbox360-saas-acceptance.pages.dev')
          ? 'https://inbox360-saas-acceptance.raj-asusrog.workers.dev'
          : undefined
  });

  if (notFoundRes.ok) {
    return new Response(method === 'HEAD' ? null : notFoundRes.body, {
      status: 404,
      headers: notFoundHeaders
    });
  }

  return new Response(method === 'HEAD' ? null : '404 Not Found', {
    status: 404,
    headers: notFoundHeaders
  });
}
