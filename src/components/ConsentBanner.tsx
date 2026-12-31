import React, { useEffect, useState } from 'react';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  getConsentPreferences,
  setConsentPreferences,
  subscribeOpenConsentPreferences
} from '../lib/consent';
import { clearPersistedAttribution } from '../lib/attribution';
import { clearPendingOptionalAnalyticsState, syncGtagConsentState } from '../lib/quoteAnalytics';

export const ConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [marketingEnabled, setMarketingEnabled] = useState(false);

  useEffect(() => {
    const existing = getConsentPreferences();
    if (!existing) {
      setVisible(true);
    } else {
      setAnalyticsEnabled(existing.analytics);
      setMarketingEnabled(existing.marketing);
    }

    return subscribeOpenConsentPreferences(() => {
      const current = getConsentPreferences();
      setAnalyticsEnabled(Boolean(current?.analytics));
      setMarketingEnabled(Boolean(current?.marketing));
      setManaging(true);
      setVisible(true);
    });
  }, []);

  const applyChoice = (analytics: boolean, marketing: boolean) => {
    const prefs = setConsentPreferences({ analytics, marketing });
    if (!prefs.analytics) {
      clearPersistedAttribution();
      clearPendingOptionalAnalyticsState();
    } else {
      syncGtagConsentState();
    }
    setAnalyticsEnabled(prefs.analytics);
    setMarketingEnabled(prefs.marketing);
    setManaging(false);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      data-testid="consent-banner"
      role="region"
      aria-label="Privacy and cookie preferences"
      className="fixed bottom-16 lg:bottom-4 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-50 bg-white border border-[#0B1426] rounded-xl shadow-2xl p-4 text-[#263449]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#C49A36] shrink-0" />
          <h2 className="text-sm font-bold text-[#0B1426]">Privacy &amp; Cookie Choices</h2>
        </div>
        {getConsentPreferences() && (
          <button
            type="button"
            onClick={() => {
              setManaging(false);
              setVisible(false);
            }}
            aria-label="Close privacy preferences"
            className="p-1 text-[#526176] hover:text-[#0B1426] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="mt-2 text-xs text-[#526176] leading-relaxed">
        Essential features (enquiry forms, package selection, AI receptionist) always work. Optional analytics and marketing stay off unless you choose to enable them.{' '}
        <a href="/privacy-policy" className="underline font-semibold text-[#0B1426] hover:text-[#C49A36]">
          Privacy Policy
        </a>
        . <span className="block mt-1 text-[11px]">அத்தியாவசிய சேவைகள் எப்போதும் செயல்படும்; விருப்ப பகுப்பாய்வு உங்கள் அனுமதியின் பின் மட்டுமே இயங்கும்.</span>
      </p>

      {managing && (
        <div className="mt-3 space-y-2 border-t border-[#E4DFD5] pt-3 text-xs">
          <label className="flex items-start justify-between gap-3 opacity-80">
            <span>
              <strong className="text-[#0B1426] block">Strictly necessary</strong>
              <span className="text-[#526176]">Security, forms, session stability (always active).</span>
            </span>
            <input type="checkbox" checked disabled className="mt-0.5 accent-[#0B1426]" />
          </label>
          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <span>
              <strong className="text-[#0B1426] block">Optional analytics</strong>
              <span className="text-[#526176]">Helps understand which services &amp; campaigns generate enquiries (no PII).</span>
            </span>
            <input
              type="checkbox"
              data-testid="consent-analytics-toggle"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="mt-0.5 accent-[#0B1426]"
            />
          </label>
          <label className="flex items-start justify-between gap-3 cursor-pointer">
            <span>
              <strong className="text-[#0B1426] block">Optional marketing</strong>
              <span className="text-[#526176]">Currently unused; enables future campaign measurement only if activated.</span>
            </span>
            <input
              type="checkbox"
              data-testid="consent-marketing-toggle"
              checked={marketingEnabled}
              onChange={(e) => setMarketingEnabled(e.target.checked)}
              className="mt-0.5 accent-[#0B1426]"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="consent-reject-btn"
          onClick={() => applyChoice(false, false)}
          className="flex-1 px-3 py-2 rounded-lg border border-[#0B1426] bg-white hover:bg-[#F6F5F1] text-[#0B1426] text-xs font-semibold cursor-pointer"
        >
          Reject optional
        </button>
        {managing ? (
          <button
            type="button"
            data-testid="consent-save-btn"
            onClick={() => applyChoice(analyticsEnabled, marketingEnabled)}
            className="flex-1 px-3 py-2 rounded-lg bg-[#0B1426] hover:bg-[#172744] text-white text-xs font-semibold cursor-pointer"
          >
            Save choices
          </button>
        ) : (
          <button
            type="button"
            data-testid="consent-accept-btn"
            onClick={() => applyChoice(true, true)}
            className="flex-1 px-3 py-2 rounded-lg bg-[#0B1426] hover:bg-[#172744] text-white text-xs font-semibold cursor-pointer"
          >
            Accept optional
          </button>
        )}
        {!managing && (
          <button
            type="button"
            data-testid="consent-manage-btn"
            onClick={() => setManaging(true)}
            className="w-full px-3 py-1.5 rounded-lg text-[#526176] hover:text-[#0B1426] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Manage preferences</span>
          </button>
        )}
      </div>

      <p className="mt-2 text-[10px] text-[#526176]">
        Provisional privacy notice pending legal review.
      </p>
    </div>
  );
};
