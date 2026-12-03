import {
  applySecurityHeadersToResponseHeaders,
  sanitizeCspViolationReport
} from '../../src/lib/securityPolicy';
import {
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse
} from '../_lib/edgeSecurity';

const MAX_CSP_REPORT_BYTES = 16 * 1024;
const ALLOWED_CONTENT_TYPES = [
  'application/csp-report',
  'application/reports+json',
  'application/json'
];

interface CspReportEnv {
  RATE_LIMIT_KV?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}

function buildNoContentHeaders(): Headers {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow'
  });
  applySecurityHeadersToResponseHeaders(headers, { isHtml: false, stripWildcardCors: true });
  return headers;
}

export async function onRequestPost(context: {
  request: Request;
  env: CspReportEnv;
}): Promise<Response> {
  const { request, env } = context;

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `csp-report:${clientIp}`, 60, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      { error: 'Too many CSP reports.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const contentType = (request.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
  if (contentType && !ALLOWED_CONTENT_TYPES.includes(contentType)) {
    return jsonApiResponse({ error: 'Unsupported report content type.', code: 'UNSUPPORTED_MEDIA_TYPE' }, 415);
  }

  const declaredLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_CSP_REPORT_BYTES) {
    return jsonApiResponse({ error: 'CSP report payload exceeds 16 KB limit.', code: 'PAYLOAD_TOO_LARGE' }, 413);
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return jsonApiResponse({ error: 'Unable to read CSP report payload.', code: 'INVALID_BODY' }, 400);
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_CSP_REPORT_BYTES) {
    return jsonApiResponse({ error: 'CSP report payload exceeds 16 KB limit.', code: 'PAYLOAD_TOO_LARGE' }, 413);
  }

  if (rawText.trim()) {
    try {
      const parsed = JSON.parse(rawText);
      const violations = sanitizeCspViolationReport(parsed);
      if (violations.length > 0) {
        console.warn('[CSP-REPORT]', JSON.stringify({ count: violations.length, violations }));
      }
    } catch {
      return jsonApiResponse({ error: 'Malformed CSP report JSON.', code: 'INVALID_JSON' }, 400);
    }
  }

  return new Response(null, { status: 204, headers: buildNoContentHeaders() });
}

export async function onRequest(context: {
  request: Request;
  env: CspReportEnv;
}): Promise<Response> {
  if (context.request.method.toUpperCase() === 'POST') {
    return onRequestPost(context);
  }
  const headers = buildNoContentHeaders();
  headers.set('Allow', 'POST');
  return new Response('Method Not Allowed', { status: 405, headers });
}
