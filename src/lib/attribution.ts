import { hasAnalyticsConsent } from './consent';

/**
 * Privacy-safe campaign attribution module for UNIKORN360.
 * - Allowlists strictly non-PII UTM parameters, sanitised landing-page pathname, and referring domain hostname.
 * - Never stores arbitrary query params, customer emails, phone numbers, tokens, or browser fingerprints.
 * - Pre-consent: holds attribution ONLY in memory (does not write to sessionStorage/localStorage).
 * - Post-consent (`hasAnalyticsConsent() === true`): persists first-touch (30d) and last non-direct touch (7d).
 */

export const ATTRIBUTION_STORAGE_KEY = 'unikorn360:attribution_v1';
export const ATTRIBUTION_SCHEMA_VERSION = 1 as const;
const FIRST_TOUCH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const LAST_TOUCH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTRIBUTION_BYTES = 2048;
const SAFE_UTM_VALUE_REGEX = /^[a-z0-9._-]{1,80}$/i;
const SAFE_DOMAIN_REGEX = /^(?!\d+(?:\.\d+)*$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const UUID_SEGMENT_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LONG_HEX_OR_TOKEN_REGEX = /^[a-f0-9_-]{24,}$/i;
const ALLOWED_TOP_LEVEL_KEYS = new Set(['v', 'first_touch', 'last_touch']);
const ALLOWED_TOUCH_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'landing_page',
  'referring_domain',
  'captured_at'
]);

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const storage = window.localStorage;
    return storage || null;
  } catch {
    return null;
  }
}

function looksSensitiveToken(val: string): boolean {
  const lower = val.toLowerCase();
  if (lower.includes('@') || lower.includes('%40') || lower.includes('mailto:')) return true;
  if (lower.startsWith('eyj') || lower.includes('bearer') || lower.includes('token=')) return true;
  // Reject phone-number-like numeric runs: 7+ consecutive digits OR 10+ digits with . _ - separators.
  // Allows legitimate campaign slugs like `u360_2027_01_webintel360`.
  if (/\d{7,}/.test(lower)) return true;
  const separatedRuns = lower.match(/\d[\d._-]{8,}\d/g) || [];
  if (separatedRuns.some((r) => r.replace(/[^0-9]/g, '').length >= 10)) {
    return true;
  }
  // Reject long hex / opaque identifier tokens.
  if (LONG_HEX_OR_TOKEN_REGEX.test(lower)) return true;
  return false;
}

export interface AttributionTouch {
  utm_source: string;
  utm_medium: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  landing_page: string;
  referring_domain?: string;
  captured_at: string;
}

export interface AttributionSnapshot {
  v: typeof ATTRIBUTION_SCHEMA_VERSION;
  first_touch: AttributionTouch;
  last_touch: AttributionTouch;
}

let inMemorySnapshot: AttributionSnapshot | null = null;

function sanitizeUtmToken(raw: string | null | undefined): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Reject malformed percent-encoding
    return undefined;
  }
  const trimmed = decoded.trim().toLowerCase();
  if (!trimmed || trimmed.length > 80 || !SAFE_UTM_VALUE_REGEX.test(trimmed)) {
    return undefined;
  }
  if (looksSensitiveToken(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function sanitizeLandingPath(rawPath: string | null | undefined): string {
  const base = String(rawPath || '/').split('?')[0].split('#')[0].trim();
  if (!base.startsWith('/')) return '/';
  let decoded = base;
  try {
    decoded = decodeURIComponent(base);
  } catch {
    return '/';
  }
  if (decoded.includes('@') || decoded.toLowerCase().includes('mailto:')) {
    return '/';
  }
  const segments = decoded
    .split('/')
    .filter(Boolean)
    .slice(0, 8)
    .map((seg) => {
      if (UUID_SEGMENT_REGEX.test(seg) || looksSensitiveToken(seg)) {
        return '[redacted]';
      }
      if (/^[a-z0-9._-]{1,64}$/i.test(seg)) {
        return seg.toLowerCase();
      }
      return '[redacted]';
    });
  return segments.length ? `/${segments.join('/')}`.slice(0, 200) : '/';
}

export function sanitizeReferringDomain(rawReferrer: string | null | undefined): string | undefined {
  if (!rawReferrer || typeof rawReferrer !== 'string') return undefined;
  try {
    const parsed = new URL(rawReferrer);
    const host = parsed.hostname.toLowerCase().trim();
    if (
      !host ||
      host.length > 120 ||
      host === 'www.unikorn360.com' ||
      host === 'unikorn360.com' ||
      !SAFE_DOMAIN_REGEX.test(host)
    ) {
      return undefined;
    }
    return host;
  } catch {
    return undefined;
  }
}

export function isDirectOrUnknown(touch: AttributionTouch): boolean {
  return (
    (touch.utm_source === '(direct)' && touch.utm_medium === '(none)') ||
    (touch.utm_source === '(unknown)' && touch.utm_medium === '(unknown)')
  );
}

function isExpired(iso: string | undefined, ttlMs: number, nowMs: number): boolean {
  if (!iso) return true;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return true;
  return nowMs - ts > ttlMs;
}

export function extractTouchFromLocation(
  urlSearch: string,
  pathname: string,
  referrer?: string,
  nowIso = new Date().toISOString()
): AttributionTouch {
  const params = new URLSearchParams(urlSearch || '');
  const utmSource = sanitizeUtmToken(params.get('utm_source'));
  const utmMedium = sanitizeUtmToken(params.get('utm_medium'));
  const utmCampaign = sanitizeUtmToken(params.get('utm_campaign'));
  const utmContent = sanitizeUtmToken(params.get('utm_content'));
  const utmTerm = sanitizeUtmToken(params.get('utm_term'));
  const referringDomain = sanitizeReferringDomain(referrer);
  const landingPage = sanitizeLandingPath(pathname);

  if (utmSource || utmMedium) {
    return {
      utm_source: utmSource || '(unknown)',
      utm_medium: utmMedium || '(unknown)',
      ...(utmCampaign ? { utm_campaign: utmCampaign } : {}),
      ...(utmContent ? { utm_content: utmContent } : {}),
      ...(utmTerm ? { utm_term: utmTerm } : {}),
      landing_page: landingPage,
      ...(referringDomain ? { referring_domain: referringDomain } : {}),
      captured_at: nowIso
    };
  }

  if (referringDomain) {
    return {
      utm_source: referringDomain,
      utm_medium: 'referral',
      landing_page: landingPage,
      referring_domain: referringDomain,
      captured_at: nowIso
    };
  }

  return {
    utm_source: '(direct)',
    utm_medium: '(none)',
    landing_page: landingPage,
    captured_at: nowIso
  };
}

function loadPersistedSnapshot(nowMs: number): AttributionSnapshot | null {
  if (!hasAnalyticsConsent()) {
    return inMemorySnapshot;
  }
  const storage = getSafeLocalStorage();
  if (!storage) {
    return inMemorySnapshot;
  }
  try {
    const raw = storage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return inMemorySnapshot;
    const parsed = JSON.parse(raw) as Partial<AttributionSnapshot> | null;
    if (
      !parsed ||
      parsed.v !== ATTRIBUTION_SCHEMA_VERSION ||
      !parsed.first_touch ||
      !parsed.last_touch
    ) {
      return null;
    }
    if (isExpired(parsed.first_touch.captured_at, FIRST_TOUCH_TTL_MS, nowMs)) {
      return null;
    }
    const lastExpired = isExpired(parsed.last_touch.captured_at, LAST_TOUCH_TTL_MS, nowMs);
    return {
      v: ATTRIBUTION_SCHEMA_VERSION,
      first_touch: parsed.first_touch,
      last_touch: lastExpired ? parsed.first_touch : parsed.last_touch
    };
  } catch {
    return null;
  }
}

export function captureAttributionVisit(
  urlSearch: string,
  pathname: string,
  referrer?: string,
  nowMs = Date.now()
): AttributionSnapshot {
  const nowIso = new Date(nowMs).toISOString();
  const incoming = extractTouchFromLocation(urlSearch, pathname, referrer, nowIso);
  const existing = loadPersistedSnapshot(nowMs);

  let next: AttributionSnapshot;
  if (!existing) {
    next = {
      v: ATTRIBUTION_SCHEMA_VERSION,
      first_touch: incoming,
      last_touch: incoming
    };
  } else {
    // Never overwrite a known non-direct last touch with a direct return.
    const nextLastTouch = isDirectOrUnknown(incoming) ? existing.last_touch : incoming;
    next = {
      v: ATTRIBUTION_SCHEMA_VERSION,
      first_touch: existing.first_touch,
      last_touch: nextLastTouch
    };
  }

  inMemorySnapshot = next;
  const storage = hasAnalyticsConsent() ? getSafeLocalStorage() : null;
  if (storage) {
    try {
      storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota/security errors
    }
  }
  return next;
}

export function getCurrentAttribution(): AttributionSnapshot | null {
  return loadPersistedSnapshot(Date.now());
}

/**
 * Clears BOTH persisted attribution AND the in-memory snapshot so that
 * withdrawing or rejecting analytics consent stops all future attribution use.
 */
export function clearPersistedAttribution(): void {
  inMemorySnapshot = null;
  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.removeItem(ATTRIBUTION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export const clearAllAttribution = clearPersistedAttribution;

export function resetAttributionForTests(): void {
  clearPersistedAttribution();
}

function sanitizeTouchForServer(raw: unknown, nowMs: number, maxAgeMs: number): AttributionTouch | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (!ALLOWED_TOUCH_KEYS.has(key)) return null;
  }

  const sourceRaw = typeof obj.utm_source === 'string' ? obj.utm_source.trim().toLowerCase() : '';
  const mediumRaw = typeof obj.utm_medium === 'string' ? obj.utm_medium.trim().toLowerCase() : '';

  const safeSource =
    sourceRaw === '(direct)' || sourceRaw === '(unknown)'
      ? sourceRaw
      : sanitizeUtmToken(sourceRaw);
  const safeMedium =
    mediumRaw === '(none)' || mediumRaw === '(unknown)'
      ? mediumRaw
      : sanitizeUtmToken(mediumRaw);

  if (!safeSource || !safeMedium) return null;

  const utmCampaign = sanitizeUtmToken(typeof obj.utm_campaign === 'string' ? obj.utm_campaign : undefined);
  const utmContent = sanitizeUtmToken(typeof obj.utm_content === 'string' ? obj.utm_content : undefined);
  const utmTerm = sanitizeUtmToken(typeof obj.utm_term === 'string' ? obj.utm_term : undefined);
  const rawDomain = typeof obj.referring_domain === 'string' ? obj.referring_domain.trim().toLowerCase() : '';
  const refDomain = rawDomain && rawDomain.length <= 120 && SAFE_DOMAIN_REGEX.test(rawDomain) ? rawDomain : undefined;
  const landingPage = sanitizeLandingPath(typeof obj.landing_page === 'string' ? obj.landing_page : '/');

  if (typeof obj.captured_at !== 'string' || !Number.isFinite(Date.parse(obj.captured_at))) {
    return null;
  }
  const capturedMs = Date.parse(obj.captured_at);
  if (capturedMs > nowMs + 5 * 60_000 || nowMs - capturedMs > maxAgeMs) {
    return null;
  }

  return {
    utm_source: safeSource,
    utm_medium: safeMedium,
    ...(utmCampaign ? { utm_campaign: utmCampaign } : {}),
    ...(utmContent ? { utm_content: utmContent } : {}),
    ...(utmTerm ? { utm_term: utmTerm } : {}),
    landing_page: landingPage,
    ...(refDomain ? { referring_domain: refDomain } : {}),
    captured_at: new Date(capturedMs).toISOString()
  };
}

/**
 * Strict server-side validator for versioned non-PII attribution payloads.
 * Rejects arbitrary keys, PII/phone/token strings, unknown schema versions,
 * expired/future timestamps, and oversized JSON payloads.
 */
export function validateAttributionPayload(raw: unknown, nowMs = Date.now()): AttributionSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (!ALLOWED_TOP_LEVEL_KEYS.has(key)) return null;
  }
  if (obj.v !== ATTRIBUTION_SCHEMA_VERSION) return null;
  try {
    if (JSON.stringify(raw).length > MAX_ATTRIBUTION_BYTES) return null;
  } catch {
    return null;
  }
  const firstTouch = sanitizeTouchForServer(obj.first_touch, nowMs, FIRST_TOUCH_TTL_MS);
  const lastTouch = sanitizeTouchForServer(obj.last_touch, nowMs, LAST_TOUCH_TTL_MS);
  if (!firstTouch || !lastTouch) return null;
  return {
    v: ATTRIBUTION_SCHEMA_VERSION,
    first_touch: firstTouch,
    last_touch: lastTouch
  };
}
