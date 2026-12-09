import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Award
} from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { CreatorApiError, creatorService } from '../../services/creatorService';
import {
  CLASSIFICATION_LABELS,
  CreatorStatusLookupResult
} from '../../types/creator';
import {
  TurnstileChallengeController,
  TurnstileVerificationError,
  isRegisteredTurnstileHost
} from '../../lib/turnstile';
import { trackCreatorFunnelEvent } from '../../lib/creatorAnalytics';

interface CreatorStatusPageProps {
  onNavigate: (path: string) => void;
  search?: string;
}

const PIPELINE_STEPS = [
  { step: 1, title: 'Submitted', caption: 'Application received' },
  { step: 2, title: 'Under Review', caption: 'Portfolio & audio check' },
  { step: 3, title: 'Shortlisted', caption: 'Queued for brands' },
  { step: 4, title: 'Approved', caption: 'Active roster member' }
];

export const CreatorStatusPage: React.FC<CreatorStatusPageProps> = ({
  onNavigate
}) => {
  // Never pre-fill reference numbers from URL query strings to prevent leaking IDs via URLs, referrers, or analytics
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [contact, setContact] = useState<string>('');
  const [websiteHp, setWebsiteHp] = useState<string>('');
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isVerifyingSecurity, setIsVerifyingSecurity] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [errorCorrelationId, setErrorCorrelationId] = useState<string>('');
  const [result, setResult] = useState<CreatorStatusLookupResult | null>(null);

  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileControllerRef = useRef<TurnstileChallengeController | null>(null);

  useEffect(() => {
    trackCreatorFunnelEvent('creator_status_view');

    // Strip any accidental query string from the URL bar without triggering navigation
    if (typeof window !== 'undefined' && window.location.search) {
      try {
        window.history.replaceState(null, '', '/creators/status');
      } catch {
        // Ignore history restrictions in sandboxed frames
      }
    }
  }, []);

  useEffect(() => {
    if (!isRegisteredTurnstileHost()) return;

    const container = turnstileContainerRef.current;
    if (!container) return;

    const controller = new TurnstileChallengeController();
    turnstileControllerRef.current = controller;

    controller.mount(container).catch(() => {
      // Surfacing happens cleanly when the user submits if Turnstile is blocked or unavailable
    });

    return () => {
      controller.destroy();
      turnstileControllerRef.current = null;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setErrorCorrelationId('');
    setResult(null);

    const cleanedRef = referenceNumber.trim().toUpperCase();
    const cleanedContact = contact.trim();

    if (!cleanedRef || !/^U360-CR-[A-Z0-9-]{4,24}$/.test(cleanedRef)) {
      setErrorMessage('Enter a valid application reference number (e.g. U360-CR-AB12CD).');
      return;
    }

    if (!cleanedContact || cleanedContact.length < 5) {
      setErrorMessage('Enter the registered email address or WhatsApp number used when applying.');
      return;
    }

    setIsChecking(true);
    let usedTurnstile = false;
    try {
      let turnstileToken: string | undefined;
      if (isRegisteredTurnstileHost()) {
        usedTurnstile = true;
        setIsVerifyingSecurity(true);
        try {
          if (!turnstileControllerRef.current) {
            turnstileControllerRef.current = new TurnstileChallengeController();
          }
          turnstileToken = await turnstileControllerRef.current.executeFreshChallenge(
            turnstileContainerRef.current
          );
        } finally {
          setIsVerifyingSecurity(false);
        }

        if (!turnstileToken || !turnstileToken.trim()) {
          throw new TurnstileVerificationError(
            'Security verification did not return a valid token. Please retry.',
            'TURNSTILE_FAILED'
          );
        }
      }

      const lookup = await creatorService.checkApplicationStatus(cleanedRef, cleanedContact, {
        turnstileToken,
        website_hp: websiteHp
      });
      setResult(lookup);
      trackCreatorFunnelEvent('creator_status_view', {
        lookupOutcome: 'matched',
        stageKey: lookup.stage.stageKey
      });
    } catch (err: any) {
      const msg = err?.message || 'Unable to verify your application status right now.';
      setErrorMessage(msg);
      setErrorCorrelationId(err instanceof CreatorApiError && err.correlationId ? err.correlationId : '');
      trackCreatorFunnelEvent('creator_status_view', {
        lookupOutcome: msg.toLowerCase().includes('no matching') ? 'not_found' : 'error',
        errorCode:
          err instanceof TurnstileVerificationError
            ? err.code
            : err instanceof CreatorApiError
              ? err.code
              : 'LOOKUP_FAILED'
      });
    } finally {
      if (usedTurnstile) {
        turnstileControllerRef.current?.reset();
      }
      setIsVerifyingSecurity(false);
      setIsChecking(false);
    }
  };

  const levelMeta = result
    ? CLASSIFICATION_LABELS[result.classification] || CLASSIFICATION_LABELS.l1_community
    : null;

  const isTerminalNotice =
    result?.stage.stageKey === 'closed' || result?.stage.stageKey === 'paused';

  return (
    <main className="bg-[#06162D] text-white min-h-screen py-14 px-4 sm:px-6">
      <SEOHead
        title="Track Creator Application Status — UNIKORN360 Creator Network"
        description="Check your UNIKORN360 Creator Network application review progress using your reference number and registered email or WhatsApp number."
        canonicalUrl="https://www.unikorn360.com/creators/status"
        robots="noindex, nofollow"
      />

      <div className="max-w-2xl mx-auto">
        <div className="mb-8 flex items-center justify-between gap-3 text-xs">
          <a
            href="/creators"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/creators');
            }}
            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#F3C94F] transition-colors focus-visible:outline-2 focus-visible:outline-[#F3C94F] rounded py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Creator Network</span>
          </a>

          <a
            href="/creators/apply"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/creators/apply');
            }}
            className="text-[#43C8E8] hover:text-white font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#43C8E8] rounded py-1"
          >
            New Application →
          </a>
        </div>

        <header className="mb-8">
          <p className="text-xs font-semibold text-[#43C8E8] tracking-wide mb-2">
            UNIKORN360 Creator Network · Private Status Lookup
          </p>

          <h1 className="text-2xl sm:text-4xl font-bold font-serif text-white tracking-tight text-balance">
            Check Your Creator Application Status
          </h1>

          <p className="text-sm text-slate-300 mt-3 leading-relaxed max-w-xl">
            Enter your application reference code manually along with the registered email address or WhatsApp number you submitted during registration.
          </p>
        </header>

        {/* Lookup Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="p-6 sm:p-8 rounded-2xl bg-[#081B37] border border-slate-800 space-y-5"
        >
          {/* Silent honeypot field */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="creator-status-hp">Leave this field empty</label>
            <input
              id="creator-status-hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHp}
              onChange={(e) => setWebsiteHp(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="creator-ref-input"
                className="block text-xs font-semibold text-slate-200 mb-1.5"
              >
                Reference Number <span className="text-[#F3C94F]" aria-hidden="true">*</span>
              </label>
              <input
                id="creator-ref-input"
                name="referenceNumber"
                type="text"
                required
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. U360-CR-AB12CD"
                autoComplete="off"
                spellCheck={false}
                className="w-full min-h-[44px] bg-[#06162D] border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-white placeholder-slate-500 focus:border-[#43C8E8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#43C8E8]/50 uppercase"
              />
            </div>

            <div>
              <label
                htmlFor="creator-contact-input"
                className="block text-xs font-semibold text-slate-200 mb-1.5"
              >
                Registered Email or WhatsApp <span className="text-[#F3C94F]" aria-hidden="true">*</span>
              </label>
              <input
                id="creator-contact-input"
                name="contact"
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@example.com or +91 98XXX XXXXX"
                autoComplete="off"
                className="w-full min-h-[44px] bg-[#06162D] border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#43C8E8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#43C8E8]/50"
              />
            </div>
          </div>

          {/* Explicit Cloudflare Turnstile widget container on production hosts */}
          <div
            ref={turnstileContainerRef}
            className="min-h-[4px]"
            aria-label="Cloudflare Turnstile security verification"
          />

          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <span>{errorMessage}</span>
                {errorCorrelationId && (
                  <p className="text-[11px] text-rose-300/90 font-mono">
                    Support Reference: <span className="text-white select-all">{errorCorrelationId}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div className="flex items-start gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Dual-factor lookup protected by rate limiting and Cloudflare Turnstile. Never exposes contact info, scores, or internal notes.
              </span>
            </div>

            <button
              type="submit"
              disabled={isChecking}
              className="min-h-[44px] px-6 py-3 bg-[#F3C94F] hover:bg-[#e0b83f] text-[#06162D] font-bold text-xs tracking-wide rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60 shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3C94F]"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>
                {isVerifyingSecurity
                  ? 'Verifying Security...'
                  : isChecking
                    ? 'Checking Status...'
                    : 'Check Status'}
              </span>
            </button>
          </div>
        </form>

        {/* Status Result Card */}
        {result && (
          <section
            aria-live="polite"
            aria-label="Application status summary"
            className="mt-8 p-6 sm:p-8 rounded-2xl bg-[#081B37] border border-[#43C8E8]/40 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800">
              <div>
                <p className="font-mono text-xs font-bold text-[#43C8E8] tracking-wider tabular-nums">
                  {result.referenceNumber}
                </p>
                <h2 className="text-xl font-bold font-serif text-white mt-1">
                  Hello, {result.firstName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1.5">
                  {result.district && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      {result.district}
                    </span>
                  )}
                  {result.district && levelMeta && <span aria-hidden="true">·</span>}
                  {levelMeta && (
                    <span className="text-slate-200 font-medium">{levelMeta.label}</span>
                  )}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-400">Current Stage</p>
                <p
                  className={`mt-1 text-sm font-bold ${
                    result.stage.stageKey === 'approved'
                      ? 'text-emerald-300'
                      : isTerminalNotice
                        ? 'text-slate-300'
                        : 'text-[#F3C94F]'
                  }`}
                >
                  {result.stage.stageLabel}
                </p>
              </div>
            </div>

            {/* 4-Stage Visual Progress Bar */}
            {!isTerminalNotice && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PIPELINE_STEPS.map((item) => {
                  const isCompleted = result.stage.stepIndex > item.step;
                  const isCurrent = result.stage.stepIndex === item.step;
                  return (
                    <div
                      key={item.step}
                      className={`p-3 rounded-xl border transition-colors ${
                        isCurrent
                          ? 'bg-[#06162D] border-[#F3C94F]'
                          : isCompleted
                            ? 'bg-emerald-950/30 border-emerald-800/60'
                            : 'bg-[#06162D]/50 border-slate-800 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                          0{item.step}
                        </span>
                        {isCompleted || (isCurrent && result.stage.stageKey === 'approved') ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        ) : isCurrent ? (
                          <Clock className="w-3.5 h-3.5 text-[#F3C94F]" aria-hidden="true" />
                        ) : (
                          <Award className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                        )}
                      </div>
                      <p className={`text-xs font-bold ${isCurrent ? 'text-[#F3C94F]' : 'text-white'}`}>
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.caption}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Stage Explanation & Next Step */}
            <div className="p-4 rounded-xl bg-[#06162D] border border-slate-800 text-xs text-slate-200 leading-relaxed space-y-2">
              <p>{result.stage.summary}</p>
              <p className="text-slate-400 border-t border-slate-800/80 pt-2">
                <strong className="text-[#43C8E8]">Next Step:</strong> {result.stage.nextStep}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-2 border-t border-slate-800 tabular-nums">
              <span>
                Submitted: {new Date(result.submittedAt).toLocaleDateString('en-IN')}
              </span>
              <span>
                Last Updated: {new Date(result.updatedAt).toLocaleDateString('en-IN')}
              </span>
            </div>
          </section>
        )}

        {/* Helpful Footer Note */}
        <div className="mt-8 p-5 rounded-2xl bg-[#081B37]/60 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="text-slate-300">
            <p className="font-semibold text-white">Haven&apos;t applied yet?</p>
            <p className="text-slate-400 mt-0.5">
              Registration in the UNIKORN360 Creator Network is 100% free and takes under 5 minutes.
            </p>
          </div>
          <a
            href="/creators/apply"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/creators/apply');
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[#43C8E8] border border-slate-700 font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors whitespace-nowrap"
          >
            <span>Apply to Join</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </main>
  );
};
