import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Clock,
  ShieldCheck,
  FileCheck2,
  Home
} from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { extractQueryParam } from '../../lib/router';
import { readRecentCreatorReference } from '../../lib/creatorAnalytics';

interface CreatorSuccessPageProps {
  onNavigate: (path: string) => void;
  search?: string;
}

export const CreatorSuccessPage: React.FC<CreatorSuccessPageProps> = ({ onNavigate, search }) => {
  const [copied, setCopied] = useState(false);
  const [refNumber, setRefNumber] = useState<string>(() => {
    const fromSession = readRecentCreatorReference();
    if (fromSession) return fromSession;
    const legacyParam = extractQueryParam(search || '', 'ref');
    return legacyParam ? legacyParam.toUpperCase() : '';
  });

  useEffect(() => {
    const fromSession = readRecentCreatorReference();
    if (fromSession && !refNumber) {
      setRefNumber(fromSession);
    }

    // Never keep application reference identifiers in URL query strings, browser history, or referrers
    if (typeof window !== 'undefined' && window.location.search) {
      try {
        window.history.replaceState(null, '', '/creators/success');
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }
  }, [refNumber]);

  const handleCopy = () => {
    if (refNumber && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(refNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <main className="bg-[#06162D] text-white min-h-screen py-16 px-4 sm:px-6">
      <SEOHead
        title="Application Received — UNIKORN360 Creator Network"
        description="Your creator network application has been recorded. Review timeline, evaluation steps, and campaign matching details."
        canonicalUrl="https://www.unikorn360.com/creators/success"
        robots="noindex, nofollow"
      />

      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-400 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>

          <p className="text-xs font-semibold text-[#F3C94F] tracking-wide mb-2">
            UNIKORN360 Creator Network · Application Logged
          </p>

          <h1 className="text-2xl sm:text-4xl font-bold font-serif text-white mb-3 text-balance">
            Your Creator Application Has Been Received
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-lg mx-auto leading-relaxed">
            Thank you for applying. Your profile and portfolio links are stored privately for human evaluation by the UNIKORN360 Creator Desk.
          </p>
        </div>

        {/* Reference Number Box */}
        <section
          aria-label="Application reference code"
          className="p-6 rounded-2xl bg-[#081B37] border border-[#43C8E8]/40 mb-8"
        >
          <p className="text-xs font-semibold text-[#43C8E8] mb-1.5">
            Private Application Reference Number
          </p>
          {refNumber ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xl sm:text-2xl font-mono font-bold text-white tracking-wider tabular-nums">
                  {refNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[40px] px-4 py-2 bg-[#06162D] hover:bg-slate-900 text-xs font-semibold text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Copy Reference</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                Save this reference code now. For your privacy, we do not store it in the page URL. You will need both this code and your registered email or WhatsApp number to check your status.
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-300 leading-relaxed">
              Your reference code was displayed immediately after submission and is not persisted in the URL for privacy protection. If you already saved your <span className="font-mono text-[#43C8E8]">U360-CR-XXXXXX</span> code, you can check progress anytime on the status tracker.
            </p>
          )}
        </section>

        {/* What Happens Next */}
        <section className="p-6 rounded-2xl bg-[#081B37] border border-slate-800 mb-8">
          <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F3C94F]" aria-hidden="true" />
            <span>What Happens Next</span>
          </h2>

          <ol className="space-y-4">
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-bold text-[#43C8E8] pt-0.5 tabular-nums">01</span>
              <div>
                <h3 className="text-xs font-bold text-white">Human Portfolio &amp; Audio-Video Review</h3>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Our creator relations desk audits your video samples, delivery clarity, and channel links within 3 to 5 business days.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-bold text-[#F3C94F] pt-0.5 tabular-nums">02</span>
              <div>
                <h3 className="text-xs font-bold text-white">Private Roster Classification</h3>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Approved profiles are organized privately by category, L1–L6 tier, language, and district—never listed in a public directory.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-bold text-[#43C8E8] pt-0.5 tabular-nums">03</span>
              <div>
                <h3 className="text-xs font-bold text-white">Campaign-Specific Brief &amp; Written Agreement</h3>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  When a client brief fits your profile, we contact you directly via WhatsApp or Email with deliverables, commercial terms, usage rights, and timelines before any filming begins.
                </p>
              </div>
            </li>
          </ol>
        </section>

        {/* Clear Operational Assurances */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          <div className="p-4 rounded-xl bg-[#081B37] border border-slate-800">
            <ShieldCheck className="w-5 h-5 text-emerald-400 mb-2" aria-hidden="true" />
            <h3 className="text-xs font-bold text-white">100% Free Registration</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              UNIKORN360 never charges creators registration, evaluation, or listing fees.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#081B37] border border-slate-800">
            <FileCheck2 className="w-5 h-5 text-[#F3C94F] mb-2" aria-hidden="true" />
            <h3 className="text-xs font-bold text-white">Scope-Based Written Agreements</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Compensation, usage rights, and NEFT/UPI payout milestones are agreed in writing per confirmed campaign brief.
            </p>
          </div>
        </div>

        {/* Navigation Buttons (Zero ?ref= query string in status link) */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <a
            href="/creators/status"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/creators/status');
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-[#43C8E8]/15 hover:bg-[#43C8E8]/25 text-[#43C8E8] border border-[#43C8E8]/40 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>Track Application Status</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>

          <a
            href="/creators"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/creators');
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-[#081B37] hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold inline-flex items-center justify-center cursor-pointer transition-colors whitespace-nowrap"
          >
            <span>Back to Creator Network</span>
          </a>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-[#F3C94F] hover:bg-[#e0b83f] text-[#06162D] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Return to Homepage</span>
          </a>
        </div>
      </div>
    </main>
  );
};
