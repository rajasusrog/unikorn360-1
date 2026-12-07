/**
 * Privacy-safe creator acquisition funnel telemetry.
 * Dispatches strictly allowlisted, non-PII event metadata to window.dataLayer / window.gtag
 * (when present) and a lightweight browser CustomEvent for automated observability tests.
 *
 * NEVER transmits name, email, phone, WhatsApp, portfolio URLs, signed URLs,
 * application reference numbers, or upload session secrets.
 */

export type CreatorFunnelEventName =
  | 'creator_landing_view'
  | 'creator_apply_click'
  | 'creator_application_started'
  | 'creator_step_completed'
  | 'creator_upload_started'
  | 'creator_upload_success'
  | 'creator_upload_failed'
  | 'creator_submission_success'
  | 'creator_submission_failed'
  | 'creator_status_view';

export interface CreatorFunnelEventPayload {
  ctaLocation?: string;
  step?: number;
  assetCategory?: 'video_sample' | 'audience_insight' | 'media_kit';
  tierLevel?: string;
  errorCode?: string;
  stageKey?: string;
  lookupOutcome?: 'matched' | 'not_found' | 'error';
}

const ALLOWED_KEYS = new Set<keyof CreatorFunnelEventPayload>([
  'ctaLocation',
  'step',
  'assetCategory',
  'tierLevel',
  'errorCode',
  'stageKey',
  'lookupOutcome'
]);

const RECENT_CREATOR_REF_STORAGE_KEY = 'u360_recent_creator_ref';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
  }
}

export function sanitizeCreatorAnalyticsPayload(
  raw?: Record<string, unknown>
): Record<string, string | number> {
  const clean: Record<string, string | number> = {};
  if (!raw || typeof raw !== 'object') return clean;

  for (const [key, value] of Object.entries(raw)) {
    if (!ALLOWED_KEYS.has(key as keyof CreatorFunnelEventPayload)) continue;
    if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === 'string') {
      const trimmed = value.trim().slice(0, 64);
      // Defense-in-depth: never allow emails, URLs, or U360-CR references even inside allowed string fields
      if (
        !trimmed ||
        trimmed.includes('@') ||
        /^https?:\/\//i.test(trimmed) ||
        /U360-CR-/i.test(trimmed)
      ) {
        continue;
      }
      clean[key] = trimmed;
    }
  }

  return clean;
}

export function trackCreatorFunnelEvent(
  eventName: CreatorFunnelEventName,
  payload?: CreatorFunnelEventPayload
): { event: CreatorFunnelEventName; params: Record<string, string | number> } {
  const safeParams = sanitizeCreatorAnalyticsPayload(payload as Record<string, unknown>);
  const record = {
    event: eventName,
    funnel: 'creator_network',
    ...safeParams
  };

  if (typeof window !== 'undefined') {
    try {
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push(record);
      }
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, {
          event_category: 'creator_network',
          ...safeParams
        });
      }
      window.dispatchEvent(
        new CustomEvent('unikorn360:creator-analytics', {
          detail: record
        })
      );
    } catch {
      // Telemetry failures must never disrupt creator workflows
    }
  }

  return { event: eventName, params: safeParams };
}

/**
 * Ephemerally stores a newly generated application reference in sessionStorage
 * for display on /creators/success without leaking it into URL query strings or browser history.
 */
export function saveRecentCreatorReference(referenceNumber: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = String(referenceNumber || '').trim().toUpperCase();
    if (/^U360-CR-[A-Z0-9-]{4,24}$/.test(clean)) {
      window.sessionStorage.setItem(RECENT_CREATOR_REF_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage unavailability in private browsing modes
  }
}

export function readRecentCreatorReference(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(RECENT_CREATOR_REF_STORAGE_KEY);
    if (val && /^U360-CR-[A-Z0-9-]{4,24}$/.test(val.trim().toUpperCase())) {
      return val.trim().toUpperCase();
    }
  } catch {
    // Ignore storage unavailability
  }
  return null;
}

export function clearRecentCreatorReference(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RECENT_CREATOR_REF_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
