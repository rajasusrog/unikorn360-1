/**
 * Central Supabase REST, RPC, Storage & Auth Header Builder + Safe Diagnostics
 *
 * Implements current Supabase API key rules:
 *  - Modern secret keys (`sb_secret_...`): opaque API keys, NOT JWTs.
 *    Sent ONLY in `apikey` header; NEVER sent in `Authorization: Bearer`.
 *  - Modern publishable keys (`sb_publishable_...`): opaque API keys, NOT JWTs.
 *    Sent ONLY in `apikey` header when unauthenticated; NEVER sent as Bearer secret.
 *  - Legacy JWT keys (`service_role` / `anon` JWTs): preserve `apikey` + `Authorization: Bearer`.
 *  - User-authenticated requests: `apikey` uses the project's publishable key (never substituting
 *    a secret key for the user JWT), and `Authorization: Bearer <userJwt>` carries the real user JWT.
 */

export type SupabaseApiKeyType =
  | 'modern_secret'
  | 'modern_publishable'
  | 'legacy_jwt'
  | 'unknown'
  | 'missing';

export interface SupabaseKeyConfigLike {
  url?: string;
  publishableKey?: string;
  privilegedKey?: string;
}

export interface SupabaseProjectAlignmentResult {
  aligned: boolean;
  urlProjectRef: string;
  keyProjectRef: string | null;
  keyType: SupabaseApiKeyType;
  reason?: string;
}

export interface SafeSupabaseFailureDiagnostic {
  correlationId: string;
  endpoint: string;
  runtime: 'cloudflare_pages' | 'node_express' | 'edge';
  projectRef: string;
  keyType: SupabaseApiKeyType;
  httpStatus: number;
  supabaseRequestId: string | null;
  postgrestCode: string | null;
}

export interface ClassifiedSupabaseFailure {
  apiStatus: number;
  apiCode: string;
  userMessage: string;
  retryable: boolean;
  diagnostic: SafeSupabaseFailureDiagnostic;
}

const JWT_THREE_PART_REGEX = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const SAFE_CODE_REGEX = /^[A-Z0-9_]{2,28}$/i;
const SAFE_REQ_ID_REGEX = /^[A-Za-z0-9._:-]{4,80}$/;

export function classifySupabaseApiKey(rawKey: string | null | undefined): SupabaseApiKeyType {
  const key = (rawKey || '').trim();
  if (!key) return 'missing';
  if (key.startsWith('sb_secret_')) return 'modern_secret';
  if (key.startsWith('sb_publishable_')) return 'modern_publishable';
  if (JWT_THREE_PART_REGEX.test(key)) return 'legacy_jwt';
  return 'unknown';
}

export function extractSupabaseProjectRef(rawUrl: string | null | undefined): string {
  const url = (rawUrl || '').trim();
  if (!url) return 'unconfigured';
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const match = host.match(/^([a-z0-9-]+)\.supabase\.co$/);
    if (match?.[1]) return match[1];
    return host || 'custom-host';
  } catch {
    return 'invalid-url';
  }
}

function decodeBase64UrlToString(segment: string): string | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    if (typeof atob === 'function') {
      return atob(padded);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(padded, 'base64').toString('utf8');
    }
    return null;
  } catch {
    return null;
  }
}

function extractLegacyJwtProjectRef(rawKey: string): string | null {
  if (classifySupabaseApiKey(rawKey) !== 'legacy_jwt') return null;
  const parts = rawKey.trim().split('.');
  if (parts.length !== 3) return null;
  const decoded = decodeBase64UrlToString(parts[1]);
  if (!decoded) return null;
  try {
    const payload = JSON.parse(decoded) as { ref?: unknown; iss?: unknown };
    if (typeof payload.ref === 'string' && /^[a-z0-9-]{4,40}$/i.test(payload.ref.trim())) {
      return payload.ref.trim().toLowerCase();
    }
    if (typeof payload.iss === 'string') {
      const m = payload.iss.match(/https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
      if (m?.[1]) return m[1].toLowerCase();
    }
  } catch {
    // Ignore malformed JWT payloads
  }
  return null;
}

/**
 * Checks structural alignment between SUPABASE_URL and the configured key without exposing credentials.
 * For legacy JWT keys with an embedded `ref` claim, verifies the claim matches the URL project ref.
 */
export function checkSupabaseProjectAlignment(
  url: string | null | undefined,
  key: string | null | undefined
): SupabaseProjectAlignmentResult {
  const urlProjectRef = extractSupabaseProjectRef(url);
  const keyType = classifySupabaseApiKey(key);
  const trimmedKey = (key || '').trim();

  if (urlProjectRef === 'unconfigured' || urlProjectRef === 'invalid-url') {
    return {
      aligned: false,
      urlProjectRef,
      keyProjectRef: null,
      keyType,
      reason: 'INVALID_OR_MISSING_SUPABASE_URL'
    };
  }

  if (keyType === 'missing') {
    return {
      aligned: false,
      urlProjectRef,
      keyProjectRef: null,
      keyType,
      reason: 'MISSING_SUPABASE_KEY'
    };
  }

  if (keyType === 'legacy_jwt') {
    const keyProjectRef = extractLegacyJwtProjectRef(trimmedKey);
    if (keyProjectRef && urlProjectRef !== 'custom-host' && keyProjectRef !== urlProjectRef) {
      return {
        aligned: false,
        urlProjectRef,
        keyProjectRef,
        keyType,
        reason: 'SUPABASE_PROJECT_REF_MISMATCH'
      };
    }
    return {
      aligned: true,
      urlProjectRef,
      keyProjectRef,
      keyType
    };
  }

  return {
    aligned: true,
    urlProjectRef,
    keyProjectRef: null,
    keyType
  };
}

/**
 * Builds privileged server-side Supabase REST / RPC / Storage headers.
 *  - Modern `sb_secret_...`: sends ONLY `apikey` (omits `Authorization: Bearer`).
 *  - Legacy `service_role` JWT: sends `apikey` + `Authorization: Bearer <jwt>`.
 */
export function buildSupabasePrivilegedHeaders(
  privilegedKey: string,
  extraHeaders?: Record<string, string>
): Record<string, string> {
  const key = (privilegedKey || '').trim();
  const keyType = classifySupabaseApiKey(key);

  if (keyType === 'missing') {
    throw new Error('Supabase privileged server key is missing.');
  }
  if (keyType === 'modern_publishable') {
    throw new Error('Publishable key cannot be used for privileged server operations.');
  }

  const headers: Record<string, string> = {
    ...(extraHeaders || {}),
    apikey: key
  };

  // Preserve Authorization: Bearer ONLY for legacy JWT service_role keys (never for sb_secret_ keys)
  if (keyType === 'legacy_jwt') {
    headers.Authorization = `Bearer ${key}`;
  } else {
    delete headers.Authorization;
    delete headers.authorization;
  }

  return headers;
}

/**
 * Builds unauthenticated public-read headers (e.g. published catalog, sitemap) using
 * publishableKey first, falling back to privilegedKey only if no publishable key is configured.
 * Never sends opaque `sb_publishable_` or `sb_secret_` keys as `Authorization: Bearer`.
 */
export function buildSupabasePublicReadHeaders(
  cfg: SupabaseKeyConfigLike,
  extraHeaders?: Record<string, string>
): Record<string, string> {
  const readKey = (cfg.publishableKey || cfg.privilegedKey || '').trim();
  const keyType = classifySupabaseApiKey(readKey);

  if (keyType === 'missing') {
    throw new Error('No Supabase API key is configured for public reads.');
  }

  const headers: Record<string, string> = {
    ...(extraHeaders || {}),
    apikey: readKey
  };

  if (keyType === 'legacy_jwt') {
    headers.Authorization = `Bearer ${readKey}`;
  } else {
    delete headers.Authorization;
    delete headers.authorization;
  }

  return headers;
}

/**
 * Builds user-authenticated Supabase headers (e.g. `/auth/v1/user` verification or user-scoped PostgREST).
 *  - Uses `publishableKey` in `apikey` (falling back to `privilegedKey` only if publishableKey is absent).
 *  - Uses the actual signed-in user's JWT in `Authorization: Bearer <userJwt>`.
 *  - Strictly refuses to substitute the server secret key for a user JWT.
 */
export function buildSupabaseUserAuthHeaders(
  cfg: SupabaseKeyConfigLike,
  userJwt: string,
  extraHeaders?: Record<string, string>
): Record<string, string> {
  const cleanUserJwt = (userJwt || '').trim();
  const privilegedKey = (cfg.privilegedKey || '').trim();
  const apiKey = (cfg.publishableKey || privilegedKey || '').trim();

  if (!apiKey) {
    throw new Error('Supabase API key is not configured for user authentication.');
  }
  if (!cleanUserJwt) {
    throw new Error('User authentication JWT is required.');
  }
  if (
    cleanUserJwt.startsWith('sb_secret_') ||
    cleanUserJwt.startsWith('sb_publishable_') ||
    (privilegedKey && cleanUserJwt === privilegedKey)
  ) {
    throw new Error('Server API keys must never be substituted for a user JWT.');
  }

  return {
    ...(extraHeaders || {}),
    apikey: apiKey,
    Authorization: `Bearer ${cleanUserJwt}`
  };
}

export function createSupportCorrelationId(prefix = 'u360'): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    }
  } catch {
    // Fallback below
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeHeaderId(val: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return SAFE_REQ_ID_REGEX.test(trimmed) ? trimmed : null;
}

function extractSafePostgrestCode(bodyText: string): { code: string | null; indicatesMissingTable: boolean } {
  const trimmed = (bodyText || '').trim();
  let code: string | null = null;
  let messageText = '';

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { code?: unknown; error_code?: unknown; message?: unknown };
      const rawCode =
        typeof parsed.code === 'string'
          ? parsed.code.trim()
          : typeof parsed.error_code === 'string'
            ? parsed.error_code.trim()
            : '';
      if (rawCode && SAFE_CODE_REGEX.test(rawCode)) {
        code = rawCode.toUpperCase();
      }
      if (typeof parsed.message === 'string') {
        messageText = parsed.message;
      }
    } catch {
      // Non-JSON error body
    }
  }

  const combined = `${code || ''} ${messageText} ${trimmed.slice(0, 240)}`;
  const indicatesMissingTable =
    code === '42P01' ||
    code === 'PGRST205' ||
    /does not exist|could not find the table|relation .* does not exist/i.test(combined);

  return { code, indicatesMissingTable };
}

/**
 * Classifies a failed Supabase REST/RPC/Storage response into a safe, stable client error
 * and structured non-PII diagnostic object suitable for production logging.
 */
export async function inspectSupabaseRestFailure(
  res: Response,
  options: {
    correlationId?: string;
    endpoint: string;
    url: string;
    privilegedKey: string;
    runtime?: 'cloudflare_pages' | 'node_express' | 'edge';
    defaultCode?: string;
    defaultMessage?: string;
  }
): Promise<ClassifiedSupabaseFailure> {
  const correlationId = options.correlationId || createSupportCorrelationId('u360');
  const rawBody = await res.text().catch(() => '');
  const { code: postgrestCode, indicatesMissingTable } = extractSafePostgrestCode(rawBody);
  const supabaseRequestId =
    sanitizeHeaderId(res.headers.get('sb-request-id')) ||
    sanitizeHeaderId(res.headers.get('x-request-id')) ||
    sanitizeHeaderId(res.headers.get('cf-ray'));

  const diagnostic: SafeSupabaseFailureDiagnostic = {
    correlationId,
    endpoint: options.endpoint,
    runtime: options.runtime || 'cloudflare_pages',
    projectRef: extractSupabaseProjectRef(options.url),
    keyType: classifySupabaseApiKey(options.privilegedKey),
    httpStatus: res.status,
    supabaseRequestId,
    postgrestCode
  };

  if (indicatesMissingTable || res.status === 404) {
    return {
      apiStatus: 503,
      apiCode: 'SESSION_STORAGE_SCHEMA_MISSING',
      userMessage:
        'Creator upload service is temporarily undergoing setup maintenance. Please try again shortly.',
      retryable: true,
      diagnostic
    };
  }

  if (res.status === 401 || postgrestCode === 'PGRST301') {
    return {
      apiStatus: 503,
      apiCode: 'SUPABASE_AUTH_FAILED',
      userMessage:
        'Creator registration storage authentication is temporarily unavailable. Please try again shortly.',
      retryable: true,
      diagnostic
    };
  }

  if (res.status === 403 || postgrestCode === '42501') {
    return {
      apiStatus: 503,
      apiCode: 'SESSION_PERMISSION_DENIED',
      userMessage:
        'Creator registration storage permissions are temporarily unavailable. Please try again shortly.',
      retryable: true,
      diagnostic
    };
  }

  if (res.status === 409 || postgrestCode === '23505') {
    return {
      apiStatus: 409,
      apiCode: 'DUPLICATE_SESSION_CONFLICT',
      userMessage: 'Your previous session conflicted. Please retry to initialize a fresh upload session.',
      retryable: true,
      diagnostic
    };
  }

  return {
    apiStatus: res.status >= 500 ? 503 : 502,
    apiCode: options.defaultCode || 'SESSION_PERSISTENCE_FAILED',
    userMessage:
      options.defaultMessage ||
      'Unable to initialize your secure upload session right now. Please try again.',
    retryable: true,
    diagnostic
  };
}

export function logSafeSupabaseDiagnostic(diagnostic: SafeSupabaseFailureDiagnostic): void {
  console.error('[SUPABASE_REST_FAILURE]', JSON.stringify(diagnostic));
}
