import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCheck2,
  MessageCircle,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import {
  buildMinimalWhatsAppHandoffUrl,
  fireQuoteConversionIfEligible,
  readRecentQuoteSubmission,
  type QuoteSubmissionReceipt
} from '../lib/quoteAnalytics';

interface QuoteSuccessPageProps {
  onNavigate: (path: string) => void;
}

export const QuoteSuccessPage: React.FC<QuoteSuccessPageProps> = ({ onNavigate }) => {
  const [receipt, setReceipt] = useState<QuoteSubmissionReceipt | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      window.history.replaceState({}, '', '/quote-success');
    }

    const stored = readRecentQuoteSubmission();
    setReceipt(stored);
    setHydrated(true);

    // Fires GA4 generate_lead & optional Google Ads conversion AT MOST ONCE per verified
    // Supabase-persisted submissionId. Direct visits, local preview fallbacks, and
    // WhatsApp-only handoffs never fire primary lead conversions.
    fireQuoteConversionIfEligible(stored);
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#263449]">
      <SEOHead
        title="Quotation Request Confirmed | UNIKORN360"
        description="Confirmation page for submitted UNIKORN360 quotation and project enquiry requests."
        canonicalPath="/quote-success"
        robots="noindex, nofollow"
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        {!hydrated ? (
          <div className="bg-white border border-[#E4DFD5] rounded-2xl p-8 shadow-xs text-center text-sm text-[#526176]">
            Loading confirmation details...
          </div>
        ) : receipt ? (
          <div
            data-testid="quote-success-confirmed"
            className="bg-white border border-[#E4DFD5] rounded-2xl p-6 sm:p-10 shadow-sm space-y-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {receipt.storage === 'supabase'
                      ? 'Quotation Request Saved'
                      : 'Quotation Summary Prepared'}
                  </span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1426] mt-1">
                  Thank You — Your Scope Request Is Ready
                </h1>
                <p className="text-sm text-[#526176] mt-2 leading-relaxed">
                  Our advisory desk has received your requirement and will prepare your written pre-scoped quotation.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 sm:p-5 bg-[#F6F5F1] border border-[#E4DFD5] rounded-xl text-xs">
              <div>
                <span className="text-[#526176] uppercase tracking-wider font-semibold block">
                  Reference Number
                </span>
                <strong
                  data-testid="quote-success-reference"
                  className="text-base font-bold text-[#0B1426] font-mono mt-1 block"
                >
                  {receipt.referenceCode}
                </strong>
              </div>

              <div>
                <span className="text-[#526176] uppercase tracking-wider font-semibold block">
                  Service / Requirement
                </span>
                <strong className="text-sm font-semibold text-[#0B1426] mt-1 block">
                  {receipt.serviceLabel}
                </strong>
              </div>

              {receipt.packageLabel && (
                <div>
                  <span className="text-[#526176] uppercase tracking-wider font-semibold block">
                    Selected Package
                  </span>
                  <strong className="text-sm font-semibold text-[#0B1426] mt-1 block">
                    {receipt.packageLabel}
                  </strong>
                </div>
              )}

              {receipt.priceLabel && (
                <div>
                  <span className="text-[#526176] uppercase tracking-wider font-semibold block">
                    Indicative Pricing
                  </span>
                  <strong className="text-sm font-semibold text-[#0B1426] mt-1 block">
                    {receipt.priceLabel}
                  </strong>
                </div>
              )}
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-[#263449]">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0B1426]">
                What Happens Next
              </h2>
              <ul className="space-y-2.5">
                <li className="flex items-start gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-[#C49A36] shrink-0 mt-0.5" />
                  <span>
                    {receipt.storage === 'supabase'
                      ? 'Your enquiry has been recorded in our UNIKORN360 Inbox360 desk for priority follow-up.'
                      : receipt.storage === 'preview_memory'
                      ? 'Your enquiry was captured in preview verification mode. Use WhatsApp below for immediate live coordination.'
                      : 'Your quotation summary is prepared for immediate WhatsApp handoff with our founder & technical team.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#C49A36] shrink-0 mt-0.5" />
                  <span>
                    We review technical scope, timelines, and deliverables, then share a transparent written quotation before any engagement begins.
                  </span>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-[#E4DFD5] flex flex-wrap items-center gap-3">
              <a
                href={buildMinimalWhatsAppHandoffUrl(receipt.referenceCode, receipt.serviceLabel)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="quote-success-whatsapp-link"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0E7A52] hover:bg-[#0B6342] text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open WhatsApp Chat</span>
              </a>

              <button
                type="button"
                onClick={() => onNavigate('/services')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1426] hover:bg-[#172642] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#C49A36]" />
                <span>Explore Services</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F6F5F1] hover:bg-[#EFECE5] border border-[#E4DFD5] text-[#0B1426] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="quote-success-empty"
            className="bg-white border border-[#E4DFD5] rounded-2xl p-6 sm:p-10 shadow-sm space-y-5"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C49A36] block">
              Quotation Confirmation
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1426]">
              No Recent Quotation Submission Found
            </h1>
            <p className="text-sm text-[#526176] leading-relaxed">
              This confirmation page displays details immediately after you submit a quotation or project enquiry. Direct visits to this URL are not recorded as new enquiries.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1426] hover:bg-[#172642] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Request a Quotation</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F6F5F1] hover:bg-[#EFECE5] border border-[#E4DFD5] text-[#0B1426] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
