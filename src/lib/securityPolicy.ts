/**
 * UNIKORN360 Enterprise Security Policy, Headers, CORS, Bot Posture & Sanitization
 * Shared across Cloudflare Pages Functions, _middleware.ts, _headers, Express server.ts, and client exports.
 */

export const CANONICAL_SITE_ORIGIN = 'https://www.unikorn360.com';

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self' https://wa.me",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://*.supabase.co",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com https://inbox360-whatsapp-webhook.raj-asusrog.workers.dev",
  "frame-src 'self' https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  'upgrade-insecure-requests'
].join('; ');

export const BASE_SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Cross-Origin-Resource-Policy': 'same-origin'
};

export const HTML_SECURITY_HEADERS: Record<string, string> = {
  ...BASE_SECURITY_HEADERS,
  'Content-Security-Policy': CONTENT_SECURITY_POLICY
};

const EXACT_ALLOWED_ORIGINS = new Set<string>([
  'https://www.unikorn360.com',
  'https://unikorn360.com'
]);

const ALLOWED_ORIGIN_PATTERNS: RegExp[] = [
  /^https:\/\/[a-z0-9-]+\.unikorn360\.com$/i,
  /^https:\/\/[a-z0-9-]+\.unikorn360\.pages\.dev$/i,
  /^https:\/\/[a-z0-9-]+\.unikorn360-1\.pages\.dev$/i,
  /^http:\/\/localhost:\d{2,5}$/i,
  /^http:\/\/127\.0\.0\.1:\d{2,5}$/i
];

export function isAllowedApiOrigin(origin: string | null | undefined): boolean {
  if (!origin) return false;
  const trimmed = origin.trim();
  if (EXACT_ALLOWED_ORIGINS.has(trimmed)) return true;
  return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Returns strict CORS headers for API responses.
 * Never emits wildcard Access-Control-Allow-Origin: *.
 */
export function buildStrictCorsHeaders(
  origin: string | null | undefined,
  allowedMethods = 'GET, HEAD, OPTIONS',
  allowedHeaders = 'Content-Type, Authorization, X-Unikorn-Knowledge-Token'
): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': allowedMethods,
    'Access-Control-Allow-Headers': allowedHeaders
  };
  if (origin && isAllowedApiOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin.trim();
  }
  return headers;
}

/**
 * Applies enterprise security headers to a Fetch Headers instance.
 * Explicitly deletes any upstream wildcard CORS header on HTML / admin responses.
 */
export function applySecurityHeadersToResponseHeaders(
  headers: Headers,
  options?: { isHtml?: boolean; stripWildcardCors?: boolean }
): void {
  const source = options?.isHtml ? HTML_SECURITY_HEADERS : BASE_SECURITY_HEADERS;
  for (const [key, value] of Object.entries(source)) {
    headers.set(key, value);
  }
  if (options?.stripWildcardCors !== false && headers.get('access-control-allow-origin') === '*') {
    headers.delete('access-control-allow-origin');
  }
}

/**
 * Allowed verified search engines and AI search crawlers (explicitly permitted).
 */
const ALLOWED_SEARCH_AND_AI_SEARCH_UA =
  /\b(Googlebot|Google-InspectionTool|Storebot-Google|Bingbot|msnbot|DuckDuckBot|Applebot|OAI-SearchBot|ChatGPT-User|PerplexityBot|Claude-SearchBot|LinkedInBot|Twitterbot|facebookexternalhit|WhatsApp)\b/i;

/**
 * Blocked bulk AI training scrapers and automated bulk harvesting user agents.
 */
const BLOCKED_BULK_SCRAPER_UA =
  /\b(GPTBot|CCBot|Bytespider|ClaudeBot|anthropic-ai|Google-Extended|meta-externalagent|FacebookBot|Diffbot|Amazonbot|PetalBot|Omgilibot|Scrapy|HTTrack|MJ12bot|AhrefsBot|SemrushBot|BLEXBot|DataForSeoBot|ImagesiftBot|Kangaroo Bot|Timpibot|VelenPublicWebCrawler)\b/i;

export function isBlockedScraperUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  if (ALLOWED_SEARCH_AND_AI_SEARCH_UA.test(userAgent)) {
    return false;
  }
  return BLOCKED_BULK_SCRAPER_UA.test(userAgent);
}

/**
 * Common vulnerability scanner & exploit probe paths blocked immediately at the edge.
 */
const SCANNER_PROBE_PATTERNS: RegExp[] = [
  /^\/\.env(\.|$)/i,
  /^\/\.git(\/|$)/i,
  /^\/\.hg(\/|$)/i,
  /^\/\.svn(\/|$)/i,
  /^\/wp-(login|admin|content|includes|config)/i,
  /^\/xmlrpc\.php$/i,
  /^\/phpmyadmin/i,
  /^\/cgi-bin\//i,
  /^\/vendor\/phpunit/i,
  /\.(php|asp|aspx|jsp|sql|bak|old|orig|swp)$/i
];

export function isSuspiciousScannerPath(pathname: string): boolean {
  if (!pathname) return false;
  return SCANNER_PROBE_PATTERNS.some((pattern) => pattern.test(pathname));
}

/**
 * Sanitizes any cell value before CSV serialization to prevent spreadsheet
 * formula injection (=, +, -, @, tab, CR) and safely quotes per RFC 4180.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const trimmedLeading = normalized.replace(/^[\t ]+/, '');
  const needsFormulaNeutralization =
    /^[=+\-@]/.test(trimmedLeading) || /^[\t\r\n]/.test(normalized);
  const safe = needsFormulaNeutralization ? `'${normalized}` : normalized;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Validates that a honeypot field is completely empty (anti-bot form guard).
 */
export function isHoneypotTriggered(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}
