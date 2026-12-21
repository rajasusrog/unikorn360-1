import { receptionistService } from '../services/receptionistService';
import { BUSINESS_INFO } from '../data/servicesData';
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
  notes?: string;
  whatsappMessage?: string;
  turnstileToken?: string;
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
): Promise<QuoteSubmissionReceipt> {
  const trimmedName = input.customerName.trim();
  const trimmedPhone = input.contactNumber.trim();
  const trimmedEmail = (input.email || '').trim().toLowerCase();
  const trimmedBusiness = (input.businessName || '').trim();
  const trimmedService = input.serviceRequired.trim() || 'Consultation & Quotation';
  const trimmedNotes = (input.notes || '').trim();

  const whatsappUrl = input.whatsappMessage
    ? `https://wa.me/${BUSINESS_INFO.whatsappRaw}?text=${encodeURIComponent(input.whatsappMessage)}`
    : undefined;

  let referenceCode = generateLocalQuoteReference();
  let storage: QuoteStorageMode = 'whatsapp_handoff';
  let persistedToInbox360 = false;
  let conversionEligible = false;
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
        const container = document.createElement('div');
        container.style.position = 'fixed';
        container.style.left = '-9999px';
        container.style.top = '0';
        document.body.appendChild(container);
        const controller = new TurnstileChallengeController();
        try {
          turnstileToken = await controller.executeFreshChallenge(container);
        } finally {
          controller.destroy();
          container.remove();
        }
      }

      const response = await receptionistService.submitEnquiry({
        sessionId: `web-${input.sourceSurface}`,
        sourceMode: 'live',
        detectedLanguage: 'en',
        pageUrl: input.pageUrl || '/',
        turnstileToken,
        enquiry: {
          customerName: trimmedName,
          businessName: trimmedBusiness,
          contactNumber: trimmedPhone,
          email: trimmedEmail,
          serviceRequired: trimmedService,
          projectDescription,
          budgetRange: input.priceLabel || '',
          expectedTimeline: ''
        },
        conversationHistory: []
      });

      if (response?.referenceCode) {
        referenceCode = response.referenceCode;
        storage = response.storage;
        persistedToInbox360 = response.storage === 'supabase' || response.storage === 'preview_memory';
        conversionEligible = response.storage === 'supabase';
        createdAt = response.createdAt || createdAt;
      }
    } catch {
      // Preserve local WhatsApp/receipt flow when backend storage or Turnstile fails,
      // while keeping conversionEligible = false so failed submissions never fire ad conversions.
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
    whatsappUrl,
    createdAt
  };

  saveRecentQuoteSubmission(receipt);
  return receipt;
}
