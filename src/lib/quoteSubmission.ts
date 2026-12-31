import { receptionistService } from '../services/receptionistService';
import { getCurrentAttribution } from './attribution';
import { hasAnalyticsConsent } from './consent';
import { clearBuyerEnquiryDraft } from './enquiryDraft';
import { isRegisteredTurnstileHost, TurnstileChallengeController } from './turnstile';
import {
  parseInrEstimate,
  saveRecentQuoteSubmission,
  type QuoteSourceSurface,
  type QuoteStorageMode,
  type QuoteSubmissionReceipt
} from './quoteAnalytics';

export interface SubmitQuoteOrEnquiryInput {
  sourceSurface: QuoteSourceSurface;
  pageUrl: string;
  customerName: string;
  contactNumber: string;
  email?: string;
  businessName?: string;
  serviceRequired: string;
  packageLabel?: string;
  priceLabel?: string;
  expectedTimeline?: string;
  clientSubmissionId?: string;
  notes?: string;
  whatsappMessage?: string;
  turnstileToken?: string;
  turnstileContainer?: HTMLElement | null;
  onStageChange?: (stage: 'verifying' | 'saving') => void;
}

/**
 * Generates an opaque, PII-free per-submission idempotency key (`web-sub:<uuid>`).
 * Separate namespace from external worker `enq:*` deduplication keys.
 */
export function createClientSubmissionId(): string {
  const uuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().toLowerCase()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
          const r = (Math.random() * 16) | 0;
          const v = ch === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
  return `web-sub:${uuid}`;
}

export interface QuoteSubmissionResult extends QuoteSubmissionReceipt {
  /** Non-PII error message when backend submission or Turnstile verification failed. */
  backendError?: string;
}

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateLocalQuoteReference(): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  return `U360-QT-${randomPart}`;
}

function generateSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Persists a quotation or project enquiry into the existing Inbox360
 * `/api/receptionist/enquiry` workflow when valid email + details are supplied,
 * and saves a non-PII `sessionStorage` receipt for `/quote-success`.
 *
 * `conversionEligible` is `true` ONLY when `storage === 'supabase'` is confirmed.
 * Preview fallbacks (`preview_memory`), failed backend calls, and WhatsApp-only
 * handoffs keep `conversionEligible: false` so primary ad conversions never fire
 * on unverified submissions.
 */
export async function submitQuoteOrEnquiry(
  input: SubmitQuoteOrEnquiryInput
): Promise<QuoteSubmissionResult> {
  const trimmedName = input.customerName.trim();
  const trimmedPhone = input.contactNumber.trim();
  const trimmedEmail = (input.email || '').trim().toLowerCase();
  const trimmedBusiness = (input.businessName || '').trim();
  const trimmedService = input.serviceRequired.trim() || 'Consultation & Quotation';
  const trimmedNotes = (input.notes || '').trim();
  const trimmedTimeline = (input.expectedTimeline || '').trim();
  const submissionIdempotencyKey =
    input.clientSubmissionId &&
    /^web-sub:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      input.clientSubmissionId.trim().toLowerCase()
    )
      ? input.clientSubmissionId.trim().toLowerCase()
      : createClientSubmissionId();

  let referenceCode = generateLocalQuoteReference();
  let storage: QuoteStorageMode = 'whatsapp_handoff';
  let persistedToInbox360 = false;
  let conversionEligible = false;
  let backendError: string | undefined;
  let createdAt = new Date().toISOString();

  const hasValidEmail = BASIC_EMAIL_REGEX.test(trimmedEmail);
  const digitsOnly = trimmedPhone.replace(/\D/g, '');
  const hasValidBackendPhone = digitsOnly.length >= 10 && digitsOnly.length <= 15;

  if (hasValidEmail && hasValidBackendPhone) {
    const composedDescription = [
      trimmedService,
      input.packageLabel ? `Package: ${input.packageLabel}` : '',
      input.priceLabel ? `Estimate: ${input.priceLabel}` : '',
      trimmedNotes || 'Website quotation request'
    ]
      .filter(Boolean)
      .join(' | ');

    const projectDescription =
      composedDescription.length >= 10
        ? composedDescription
        : `${composedDescription} — Website quotation request`;

    try {
      let turnstileToken = input.turnstileToken;
      if (!turnstileToken && typeof document !== 'undefined' && isRegisteredTurnstileHost()) {
        input.onStageChange?.('verifying');
        const providedContainer = input.turnstileContainer || null;
        let overlayWrapper: HTMLDivElement | null = null;
        let challengeTarget = providedContainer;

        // NEVER render Cloudflare Turnstile off-screen at left: -9999px.
        // Interactive challenges must remain visible so visitors can complete them.
        if (!challengeTarget) {
          overlayWrapper = document.createElement('div');
          overlayWrapper.setAttribute('data-testid', 'turnstile-visible-container');
          overlayWrapper.className =
            'fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] bg-white border border-[#E4DFD5] rounded-xl shadow-2xl p-4 flex flex-col items-center gap-2';
          const caption = document.createElement('p');
          caption.textContent = 'Please complete security verification to continue';
          caption.className = 'text-xs font-semibold text-[#0B1426] text-center';
          const widgetHost = document.createElement('div');
          overlayWrapper.appendChild(caption);
          overlayWrapper.appendChild(widgetHost);
          document.body.appendChild(overlayWrapper);
          challengeTarget = widgetHost;
        }

        const controller = new TurnstileChallengeController({ challengeTimeoutMs: 45_000 });
        try {
          turnstileToken = await controller.executeFreshChallenge(challengeTarget);
        } finally {
          controller.destroy();
          if (overlayWrapper) {
            overlayWrapper.remove();
          }
        }
      }

      input.onStageChange?.('saving');
      const consentedAttribution = hasAnalyticsConsent() ? getCurrentAttribution() : null;
      const response = await receptionistService.submitEnquiry({
        sessionId: `web-${input.sourceSurface}`,
        sourceMode: 'live',
        detectedLanguage: 'en',
        pageUrl: input.pageUrl || '/',
        clientSubmissionId: submissionIdempotencyKey,
        ...(consentedAttribution ? { attribution: consentedAttribution } : {}),
        turnstileToken,
        enquiry: {
          customerName: trimmedName,
          businessName: trimmedBusiness,
          contactNumber: trimmedPhone,
          email: trimmedEmail,
          serviceRequired: trimmedService,
          projectDescription,
          budgetRange: input.priceLabel || '',
          expectedTimeline: trimmedTimeline
        },
        conversationHistory: []
      });

      if (response?.referenceCode) {
        referenceCode = response.referenceCode;
        storage = response.storage;
        persistedToInbox360 = response.storage === 'supabase' || response.storage === 'preview_memory';
        conversionEligible = response.storage === 'supabase';
        createdAt = response.createdAt || createdAt;
        if (response.storage === 'supabase') {
          clearBuyerEnquiryDraft();
        }
      } else {
        backendError = 'We could not confirm storage of your enquiry. You can still copy or send your message via WhatsApp, phone, or email.';
      }
    } catch (err) {
      // Preserve local WhatsApp/receipt flow while surfacing a clear, actionable message
      // and keeping conversionEligible = false so failed submissions never fire ad conversions.
      backendError =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Unable to save your enquiry to the advisory desk right now. You can still send your message via WhatsApp, phone, or email.';
    }
  }

  const receipt: QuoteSubmissionReceipt = {
    submissionId: generateSubmissionId(),
    referenceCode,
    sourceSurface: input.sourceSurface,
    serviceLabel: trimmedService,
    packageLabel: input.packageLabel,
    priceLabel: input.priceLabel,
    estimatedValueInr: parseInrEstimate(input.priceLabel),
    storage,
    persistedToInbox360,
    conversionEligible,
    createdAt
  };

  saveRecentQuoteSubmission(receipt);
  return { ...receipt, backendError };
}
