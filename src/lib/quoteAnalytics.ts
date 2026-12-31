import { BUSINESS_INFO } from '../data/servicesData';
import { hasAnalyticsConsent } from './consent';

export type QuoteSourceSurface =
  | 'quote_modal'
  | 'service_detail_package'
  | 'project_enquiry_section'
  | 'business_review_modal'
  | 'contact_page'
  | 'receptionist_widget';

/**
 * Builds a privacy-minimised post-save WhatsApp follow-up link containing only
 * the backend enquiry reference code and service label (zero personal contact details).
 */
export function buildMinimalWhatsAppHandoffUrl(
  referenceCode: string,
  serviceLabel?: string
): string {
  const safeRef = referenceCode.trim();
  const safeService = (serviceLabel || 'my enquiry').trim();
  const text = `Hello UNIKORN360, following up on my enquiry reference ${safeRef} for ${safeService}.`;
  return `https://wa.me/${BUSINESS_INFO.whatsappRaw}?text=${encodeURIComponent(text)}`;
}

export type QuoteStorageMode = 'supabase' | 'preview_memory' | 'whatsapp_handoff';

export interface QuoteSubmissionReceipt {
  submissionId: string;
  referenceCode: string;
  sourceSurface: QuoteSourceSurface;
  serviceLabel: string;
  packageLabel?: string;
  priceLabel?: string;
  estimatedValueInr?: number;
  storage: QuoteStorageMode;
  persistedToInbox360: boolean;
  /**
   * True ONLY when backend persistence to Supabase (`storage === 'supabase'`) succeeded.
   * Local preview fallback (`preview_memory`), failed submissions, button clicks,
   * and WhatsApp-only handoffs MUST set this to `false` so they never trigger primary conversions.
   */
  conversionEligible: boolean;
  /**
   * Trusted server-side commercial classification (`record_kind`). Public clients MUST NEVER
   * supply this. Commercial GA4 `generate_lead` fires ONLY when this is strictly `'commercial'`.
   */
  recordKind?: 'unclassified' | 'commercial' | 'internal_qa' | 'demo' | 'spam' | 'non_commercial';
  whatsappUrl?: string;
  createdAt: string;
}

export interface QuoteConversionResult {
  fired: boolean;
  reason?: 'no_receipt' | 'invalid_receipt' | 'unverified_submission' | 'already_tracked';
  transactionId?: string;
  ga4Fired?: boolean;
  googleAdsFired?: boolean;
  googleAdsSendTo?: string;
}

export const QUOTE_RECEIPT_STORAGE_KEY = 'unikorn360:recent_quote_submission';
export const QUOTE_TRACKED_IDS_STORAGE_KEY = 'unikorn360:tracked_quote_conversions';

const inMemoryTrackedSubmissionIds = new Set<string>();
let gtagScriptRequested = false;
let lastTrackedPagePath = '';

const PROHIBITED_ANALYTICS_PARAM_KEYS = new Set([
  'customer_name',
  'customername',
  'name',
  'email',
  'phone',
  'contact_number',
  'contactnumber',
  'business_name',
  'businessname',
  'notes',
  'project_description',
  'projectdescription',
  'whatsapp_message',
  'whatsapp_url',
  'whatsappurl',
  'ip',
  'ip_address',
  'clientsubmissionid',
  'enquiry_dedupe_key',
  'dedupe_key'
]);

function stripProhibitedParams(params?: Record<string, unknown>): Record<string, unknown> {
  if (!params) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (PROHIBITED_ANALYTICS_PARAM_KEYS.has(k.toLowerCase())) continue;
    if (typeof v === 'string' && v.includes('@')) continue;
    clean[k] = v;
  }
  return clean;
}

export function syncGtagConsentState(ga4MeasurementId?: string): void {
  if (typeof window === 'undefined') return;
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const ga4Id = (ga4MeasurementId ?? env.VITE_GA4_MEASUREMENT_ID ?? '').trim();
  if (ga4Id) {
    (window as unknown as Record<string, unknown>)[`ga-disable-${ga4Id}`] = !hasAnalyticsConsent();
  }
}

export function trackCanonicalEvent(
  eventName: string,
  params?: Record<string, unknown>,
  options?: { ga4MeasurementId?: string }
): { sent: boolean; reason?: 'no_consent' | 'no_window' } {
  if (typeof window === 'undefined') return { sent: false, reason: 'no_window' };
  if (!hasAnalyticsConsent()) return { sent: false, reason: 'no_consent' };

  const cleanParams = stripProhibitedParams(params);
  syncGtagConsentState(options?.ga4MeasurementId);

  const win = window as unknown as AnalyticsWindow;
  if (typeof win.gtag === 'function') {
    win.gtag('event', eventName, cleanParams);
  }
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ event: eventName, ...cleanParams });
  return { sent: true };
}

export function trackSpaPageView(
  pathname: string,
  options?: { ga4MeasurementId?: string }
): { sent: boolean; reason?: 'no_consent' | 'no_window' | 'duplicate_path' } {
  const safePath = (pathname || '/').split('?')[0].split('#')[0].slice(0, 200) || '/';
  if (safePath === lastTrackedPagePath) {
    return { sent: false, reason: 'duplicate_path' };
  }
  if (typeof window === 'undefined') return { sent: false, reason: 'no_window' };
  if (!hasAnalyticsConsent()) return { sent: false, reason: 'no_consent' };

  ensureGtagLoaded({ ga4MeasurementId: options?.ga4MeasurementId });
  lastTrackedPagePath = safePath;
  const res = trackCanonicalEvent(
    'page_view',
    { page_path: safePath },
    { ga4MeasurementId: options?.ga4MeasurementId }
  );
  return { sent: res.sent, reason: res.reason };
}

type AnalyticsWindow = Window & {
  dataLayer?: Array<Record<string, unknown>>;
  gtag?: (...args: unknown[]) => void;
};

export function parseInrEstimate(priceLabel?: string): number | undefined {
  if (!priceLabel) return undefined;
  const match = priceLabel.replace(/,/g, '').match(/₹\s*(\d{3,8})/);
  if (!match) return undefined;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function resolveGoogleAdsSendTo(config?: {
  googleAdsId?: string;
  googleAdsConversionId?: string;
  googleAdsConversionLabel?: string;
}): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const explicitConversionId = (
    config?.googleAdsConversionId ??
    env.VITE_GOOGLE_ADS_CONVERSION_ID ??
    ''
  ).trim();
  if (explicitConversionId.includes('/')) {
    return explicitConversionId;
  }

  const adsId = (config?.googleAdsId ?? env.VITE_GOOGLE_ADS_ID ?? '').trim();
  const label = (
    config?.googleAdsConversionLabel ??
    env.VITE_GOOGLE_ADS_CONVERSION_LABEL ??
    ''
  ).trim();

  if (adsId && label) {
    return `${adsId}/${label}`;
  }
  return '';
}

function getSafeSessionStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    const storage = window.sessionStorage;
    return storage || null;
  } catch {
    return null;
  }
}

export function clearPendingOptionalAnalyticsState(): void {
  lastTrackedPagePath = '';
  syncGtagConsentState();
}

export function saveRecentQuoteSubmission(receipt: QuoteSubmissionReceipt): void {
  const storage = getSafeSessionStorage();
  if (!storage) return;
  try {
    // Never persist PII-bearing WhatsApp query URLs inside sessionStorage receipts.
    const { whatsappUrl: _droppedWhatsappUrl, ...sanitized } = receipt;
    storage.setItem(QUOTE_RECEIPT_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota/security errors in restricted browsing contexts
  }
}

export function readRecentQuoteSubmission(): QuoteSubmissionReceipt | null {
  const sessionStore = getSafeSessionStorage();
  if (!sessionStore) return null;
  try {
    const raw = sessionStore.getItem(QUOTE_RECEIPT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuoteSubmissionReceipt> | null;
    if (
      !parsed ||
      typeof parsed.submissionId !== 'string' ||
      !parsed.submissionId.trim() ||
      typeof parsed.referenceCode !== 'string' ||
      !parsed.referenceCode.trim()
    ) {
      return null;
    }

    const storage: QuoteStorageMode =
      parsed.storage === 'supabase' || parsed.storage === 'preview_memory'
        ? parsed.storage
        : 'whatsapp_handoff';
    const persistedToInbox360 = Boolean(parsed.persistedToInbox360);
    const conversionEligible =
      Boolean(parsed.conversionEligible) &&
      storage === 'supabase' &&
      persistedToInbox360;

    // Drop any legacy stored whatsappUrl that may contain PII in query parameters.
    return {
      submissionId: parsed.submissionId.trim(),
      referenceCode: parsed.referenceCode.trim(),
      sourceSurface: parsed.sourceSurface || 'quote_modal',
      serviceLabel:
        typeof parsed.serviceLabel === 'string' && parsed.serviceLabel.trim()
          ? parsed.serviceLabel.trim()
          : 'Consultation & Quotation',
      packageLabel: typeof parsed.packageLabel === 'string' ? parsed.packageLabel.trim() : undefined,
      priceLabel: typeof parsed.priceLabel === 'string' ? parsed.priceLabel.trim() : undefined,
      estimatedValueInr:
        typeof parsed.estimatedValueInr === 'number' && Number.isFinite(parsed.estimatedValueInr)
          ? parsed.estimatedValueInr
          : undefined,
      storage,
      persistedToInbox360,
      conversionEligible,
      ...(parsed.recordKind ? { recordKind: parsed.recordKind } : {}),
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString()
    };
  } catch {
    return null;
  }
}

function readTrackedSubmissionIds(): Set<string> {
  const combined = new Set<string>(inMemoryTrackedSubmissionIds);
  const storage = getSafeSessionStorage();
  if (!storage) return combined;
  try {
    const raw = storage.getItem(QUOTE_TRACKED_IDS_STORAGE_KEY);
    if (!raw) return combined;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && item.trim()) {
          combined.add(item.trim());
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return combined;
}

function markSubmissionIdTracked(submissionId: string): void {
  inMemoryTrackedSubmissionIds.add(submissionId);
  const storage = getSafeSessionStorage();
  if (!storage) return;
  try {
    const existing = Array.from(readTrackedSubmissionIds());
    if (!existing.includes(submissionId)) {
      existing.push(submissionId);
    }
    storage.setItem(
      QUOTE_TRACKED_IDS_STORAGE_KEY,
      JSON.stringify(existing.slice(-25))
    );
  } catch {
    // Ignore storage write errors
  }
}

export function resetQuoteAnalyticsForTests(): void {
  inMemoryTrackedSubmissionIds.clear();
  gtagScriptRequested = false;
  lastTrackedPagePath = '';
}

export function ensureGtagLoaded(config?: {
  ga4MeasurementId?: string;
  googleAdsId?: string;
}): void {
  if (typeof window === 'undefined') return;
  if (!hasAnalyticsConsent()) return;

  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const ga4Id = (config?.ga4MeasurementId ?? env.VITE_GA4_MEASUREMENT_ID ?? '').trim();
  const adsId = (config?.googleAdsId ?? env.VITE_GOOGLE_ADS_ID ?? '').trim();
  const primaryId = ga4Id || adsId;

  syncGtagConsentState(ga4Id);

  const win = window as unknown as AnalyticsWindow;
  if (!win.dataLayer) {
    win.dataLayer = [];
  }
  if (typeof win.gtag !== 'function') {
    win.gtag = function gtag(...args: unknown[]) {
      win.dataLayer?.push(args as unknown as Record<string, unknown>);
    };
  }

  if (!primaryId || gtagScriptRequested || typeof document === 'undefined') {
    return;
  }

  gtagScriptRequested = true;
  const existingScript = document.querySelector(`script[src*="googletagmanager.com/gtag/js"]`);
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
    document.head.appendChild(script);
  }

  win.gtag('js', new Date());
  if (ga4Id) {
    win.gtag('config', ga4Id, { send_page_view: false });
  }
  if (adsId && adsId !== ga4Id) {
    win.gtag('config', adsId);
  }
}

/**
 * Fires GA4 `generate_lead`, optional Google Ads `conversion`, and `dataLayer`
 * `quote_submission_success` AT MOST ONCE per verified submissionId.
 *
 * Strict production guards:
 * - Direct/ordinary visits to `/quote-success` (`receipt === null`) NEVER fire conversions.
 * - Local preview fallback (`preview_memory`), failed submissions, button clicks, and
 *   unpersisted WhatsApp handoffs (`conversionEligible === false` or `storage !== 'supabase'`)
 *   NEVER fire primary conversions.
 * - Zero PII is ever sent in analytics payloads.
 */
export function fireQuoteConversionIfEligible(
  receipt: QuoteSubmissionReceipt | null,
  options?: {
    ga4MeasurementId?: string;
    googleAdsId?: string;
    googleAdsConversionId?: string;
    googleAdsConversionLabel?: string;
  }
): QuoteConversionResult {
  if (!receipt) {
    return { fired: false, reason: 'no_receipt' };
  }

  const submissionId = receipt.submissionId?.trim();
  const transactionId = receipt.referenceCode?.trim();
  if (!submissionId || !transactionId) {
    return { fired: false, reason: 'invalid_receipt' };
  }

  if (
    !receipt.conversionEligible ||
    receipt.storage !== 'supabase' ||
    !receipt.persistedToInbox360
  ) {
    return {
      fired: false,
      reason: 'unverified_submission',
      transactionId
    };
  }

  if (!hasAnalyticsConsent()) {
    return {
      fired: false,
      reason: 'unverified_submission',
      transactionId
    };
  }

  const alreadyTracked = readTrackedSubmissionIds();
  if (alreadyTracked.has(submissionId)) {
    return {
      fired: false,
      reason: 'already_tracked',
      transactionId
    };
  }

  // Mark tracked BEFORE dispatching so concurrent mounts/re-renders cannot double-fire.
  markSubmissionIdTracked(submissionId);

  if (typeof window === 'undefined') {
    return {
      fired: false,
      reason: 'no_receipt'
    };
  }

  ensureGtagLoaded({
    ga4MeasurementId: options?.ga4MeasurementId,
    googleAdsId: options?.googleAdsId
  });

  const adsSendTo = resolveGoogleAdsSendTo({
    googleAdsId: options?.googleAdsId,
    googleAdsConversionId: options?.googleAdsConversionId,
    googleAdsConversionLabel: options?.googleAdsConversionLabel
  });

  const value =
    typeof receipt.estimatedValueInr === 'number' && Number.isFinite(receipt.estimatedValueInr)
      ? receipt.estimatedValueInr
      : 0;

  const isVerifiedCommercial = receipt.recordKind === 'commercial';

  // Non-PII operational metadata only
  const ga4Params = {
    transaction_id: transactionId,
    currency: 'INR',
    value,
    service_category: receipt.serviceLabel,
    source_surface: receipt.sourceSurface,
    storage_mode: receipt.storage,
    record_kind: receipt.recordKind || 'unclassified'
  };

  const win = window as unknown as AnalyticsWindow;
  if (typeof win.gtag === 'function') {
    // Always record operational persistence separately from commercial lead conversion.
    win.gtag('event', 'enquiry_persisted', ga4Params);
    // Commercial `generate_lead` & Ads conversion emit ONLY for trusted `recordKind === 'commercial'`.
    if (isVerifiedCommercial) {
      win.gtag('event', 'generate_lead', ga4Params);
      if (adsSendTo) {
        win.gtag('event', 'conversion', {
          send_to: adsSendTo,
          transaction_id: transactionId,
          value,
          currency: 'INR'
        });
      }
    }
  }

  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: 'quote_submission_success',
    transaction_id: transactionId,
    currency: 'INR',
    value,
    service_category: receipt.serviceLabel,
    source_surface: receipt.sourceSurface,
    persisted_to_inbox360: receipt.persistedToInbox360,
    record_kind: receipt.recordKind || 'unclassified'
  });

  return {
    fired: true,
    transactionId,
    ga4Fired: isVerifiedCommercial,
    googleAdsFired: isVerifiedCommercial && Boolean(adsSendTo),
    googleAdsSendTo: isVerifiedCommercial && adsSendTo ? adsSendTo : undefined
  };
}
