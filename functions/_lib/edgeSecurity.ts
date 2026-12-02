import {
  BASE_SECURITY_HEADERS,
  buildStrictCorsHeaders
} from '../../src/lib/securityPolicy';
import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig,
  verifySupabaseAdminBearerToken
} from '../../src/lib/receptionistServerCore';

export type AdminRole = 'superadmin' | 'admin' | 'evaluator';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SESSION_ID_REGEX = /^upsess_\d+_[a-f0-9]{16}$/i;

const fallbackRateBuckets = new Map<string, { count: number; resetAt: number }>();

export function getEdgeClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return 'unknown';
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomHex(byteLength: number): string {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Distributed Cloudflare KV rate limiter with automatic in-memory fallback
 * when RATE_LIMIT_KV is not yet bound in the Cloudflare Pages project.
 */
export async function checkEdgeRateLimit(
  env: ReceptionistRuntimeEnv,
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number; backend: 'kv' | 'memory' }> {
  const now = Date.now();
  const windowSeconds = Math.max(60, Math.ceil(windowMs / 1000));

  if (env.RATE_LIMIT_KV) {
    const windowSlot = Math.floor(now / windowMs);
    const kvKey = `rl:${bucketKey}:${windowSlot}`;
    try {
      const existingRaw = await env.RATE_LIMIT_KV.get(kvKey);
      const count = existingRaw ? Number.parseInt(existingRaw, 10) || 0 : 0;
      if (count >= maxRequests) {
        const retryAfterSeconds = Math.max(1, Math.ceil(((windowSlot + 1) * windowMs - now) / 1000));
        return { allowed: false, remaining: 0, retryAfterSeconds, backend: 'kv' };
      }
      await env.RATE_LIMIT_KV.put(kvKey, String(count + 1), {
        expirationTtl: windowSeconds
      });
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - (count + 1)),
        retryAfterSeconds: 0,
        backend: 'kv'
      };
    } catch (kvErr) {
      console.warn('KV rate limiter warning, falling back to memory:', kvErr);
    }
  }

  // Per-isolate fallback
  if (fallbackRateBuckets.size > 4000) {
    for (const [k, v] of fallbackRateBuckets.entries()) {
      if (v.resetAt <= now) fallbackRateBuckets.delete(k);
    }
  }
  const existing = fallbackRateBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    fallbackRateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 0, backend: 'memory' };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      backend: 'memory'
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
    backend: 'memory'
  };
}

export interface EdgeTurnstileVerifyOptions {
  fetchImpl?: typeof fetch;
  requestUrl?: string;
  failClosedWhenUnconfigured?: boolean;
}

export function shouldFailClosedTurnstile(
  requestUrl?: string,
  env?: ReceptionistRuntimeEnv
): boolean {
  if (env?.CF_PAGES === '1') return true;
  if (!requestUrl) return true;
  try {
    const hostname = new URL(requestUrl).hostname.toLowerCase();
    return hostname !== 'localhost' && hostname !== '127.0.0.1';
  } catch {
    return true;
  }
}

/**
 * Verifies Cloudflare Turnstile token server-side via Siteverify.
 * Fails closed with 503 TURNSTILE_NOT_CONFIGURED on production/Cloudflare hosts
 * when TURNSTILE_SECRET_KEY is missing so misconfiguration can never bypass verification.
 */
export async function verifyEdgeTurnstileToken(
  token: string | null | undefined,
  clientIp: string,
  env: ReceptionistRuntimeEnv,
  optionsOrFetch?: EdgeTurnstileVerifyOptions | typeof fetch
): Promise<{ ok: true; skipped?: boolean } | { ok: false; status: number; code: string; error: string }> {
  const options: EdgeTurnstileVerifyOptions =
    typeof optionsOrFetch === 'function'
      ? { fetchImpl: optionsOrFetch }
      : optionsOrFetch || {};
  const fetchImpl = options.fetchImpl || fetch;
  const failClosed =
    options.failClosedWhenUnconfigured ?? shouldFailClosedTurnstile(options.requestUrl, env);

  const secret = (env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) {
    if (failClosed) {
      return {
        ok: false,
        status: 503,
        code: 'TURNSTILE_NOT_CONFIGURED',
        error: 'Security verification service is not configured. Please contact support or try again later.'
      };
    }
    return { ok: true, skipped: true };
  }

  const trimmedToken = typeof token === 'string' ? token.trim() : '';
  if (!trimmedToken) {
    return {
      ok: false,
      status: 400,
      code: 'TURNSTILE_TOKEN_REQUIRED',
      error: 'Please complete the security verification check before submitting.'
    };
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', trimmedToken);
    if (clientIp && clientIp !== 'unknown') {
      form.set('remoteip', clientIp);
    }

    const verifyRes = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString()
    });

    if (!verifyRes.ok) {
      return {
        ok: false,
        status: 502,
        code: 'TURNSTILE_VERIFICATION_UNAVAILABLE',
        error: 'Unable to verify security check right now. Please try again.'
      };
    }

    const payload = (await verifyRes.json().catch(() => null)) as {
      success?: boolean;
      'error-codes'?: string[];
    } | null;

    if (!payload?.success) {
      const errorCodes = Array.isArray(payload?.['error-codes']) ? payload['error-codes'] : [];
      if (errorCodes.includes('timeout-or-duplicate')) {
        return {
          ok: false,
          status: 403,
          code: 'TURNSTILE_EXPIRED_OR_REPLAYED',
          error: 'Security verification expired or was already used. Please retry.'
        };
      }
      return {
        ok: false,
        status: 403,
        code: 'TURNSTILE_VERIFICATION_FAILED',
        error: 'Security verification failed or expired. Please try again.'
      };
    }

    return { ok: true };
  } catch (err) {
    console.error('Turnstile siteverify error:', err);
    return {
      ok: false,
      status: 502,
      code: 'TURNSTILE_VERIFICATION_UNAVAILABLE',
      error: 'Unable to verify security check right now. Please try again.'
    };
  }
}

export function jsonApiResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
  headOnly = false
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    ...BASE_SECURITY_HEADERS,
    ...(extraHeaders || {})
  });
  return new Response(headOnly ? null : JSON.stringify(body), { status, headers });
}

export function buildApiCorsHeaders(
  request: Request,
  allowedMethods = 'GET, POST, PATCH, DELETE, OPTIONS'
): Record<string, string> {
  return buildStrictCorsHeaders(request.headers.get('Origin'), allowedMethods);
}

export async function requireEdgeAdmin(
  request: Request,
  env: ReceptionistRuntimeEnv,
  allowedRoles?: AdminRole[]
): Promise<
  | { ok: true; user: { id: string; email: string }; role: AdminRole; cfg: ReturnType<typeof resolveWorkerSupabaseConfig> }
  | { ok: false; response: Response }
> {
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) {
    return { ok: false, response: jsonApiResponse({ error: auth.error }, auth.status) };
  }
  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    return {
      ok: false,
      response: jsonApiResponse(
        { error: 'Insufficient role permissions for this operation.', code: 'FORBIDDEN' },
        403
      )
    };
  }
  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return {
      ok: false,
      response: jsonApiResponse(
        { error: 'Supabase privileged credentials are not configured.', code: 'STORAGE_UNAVAILABLE' },
        503
      )
    };
  }
  return { ok: true, user: auth.user, role: auth.role, cfg };
}

export function validateCreatorFileConstraints(
  mimeType: string,
  size: number,
  category: string
): { valid: boolean; error?: string } {
  const allowedCategories = ['video_sample', 'audience_insight', 'media_kit'];
  if (!allowedCategories.includes(category)) {
    return { valid: false, error: 'Invalid asset category.' };
  }
  if (!Number.isFinite(size) || size <= 0) {
    return { valid: false, error: 'Invalid file size.' };
  }
  if (category === 'video_sample') {
    const allowedMimes = ['video/mp4', 'video/quicktime'];
    if (!allowedMimes.includes(mimeType)) {
      return { valid: false, error: 'Video samples must be MP4 or MOV format.' };
    }
    if (size > 30 * 1024 * 1024) {
      return { valid: false, error: 'Video sample exceeds 30 MB size limit.' };
    }
  } else if (category === 'audience_insight') {
    const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedMimes.includes(mimeType)) {
      return { valid: false, error: 'Audience insights must be JPG, PNG, or PDF.' };
    }
    if (size > 10 * 1024 * 1024) {
      return { valid: false, error: 'Audience insight file exceeds 10 MB size limit.' };
    }
  } else if (category === 'media_kit') {
    if (mimeType !== 'application/pdf') {
      return { valid: false, error: 'Media kit must be a PDF document.' };
    }
    if (size > 10 * 1024 * 1024) {
      return { valid: false, error: 'Media kit exceeds 10 MB size limit.' };
    }
  }
  return { valid: true };
}

export function sanitizeStorageFilename(originalName: string): string {
  const clean = (originalName || 'upload.bin').split(/[\\/]/).pop() || 'upload.bin';
  const dotIdx = clean.lastIndexOf('.');
  const ext = dotIdx > 0 ? clean.slice(dotIdx).toLowerCase().replace(/[^a-z0-9.]/g, '') : '';
  const base = (dotIdx > 0 ? clean.slice(0, dotIdx) : clean)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40) || 'file';
  return `${base}_${randomHex(4)}${ext}`;
}
