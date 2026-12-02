import React from 'react';
import { LegalDocumentLayout, LegalSection } from './LegalDocumentLayout';

interface CookiePolicyPageProps {
  onNavigate: (path: string) => void;
}

export const CookiePolicyPage: React.FC<CookiePolicyPageProps> = ({ onNavigate }) => {
  const sections: LegalSection[] = [
    {
      id: 'strictly-necessary-approach',
      heading: 'Our Minimal, Strictly Necessary Storage Approach',
      body: (
        <p>
          <strong>UNIKORN360 Business Intelligence</strong> designs its website to prioritize visitor privacy and
          enterprise security. We do <strong>not</strong> run intrusive third-party behavioral advertising pixels,
          cross-site ad retargeting cookies, or data-broker tracking scripts on <code>www.unikorn360.com</code>.
        </p>
      )
    },
    {
      id: 'categories-used',
      heading: 'Cookies & Browser Storage Mechanisms Used',
      body: (
        <div className="overflow-x-auto border border-[#E4DFD5] rounded-lg">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F6F5F1] border-b border-[#E4DFD5] text-[#0B1426]">
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Mechanism / Provider</th>
                <th className="py-3 px-4 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE5]">
              <tr>
                <td className="py-3 px-4 font-medium text-[#0B1426]">Edge Security &amp; Anti-Bot</td>
                <td className="py-3 px-4">Cloudflare (<code>__cf_bm</code>, Turnstile challenge tokens)</td>
                <td className="py-3 px-4">Distinguishes human visitors from automated scrapers and spam bots on forms.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-[#0B1426]">Assistant Continuity</td>
                <td className="py-3 px-4">Browser <code>localStorage</code> / <code>sessionStorage</code></td>
                <td className="py-3 px-4">Preserves your active AI Receptionist session token so your conversation stays intact across page navigation.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-[#0B1426]">Form Progress</td>
                <td className="py-3 px-4">Browser <code>localStorage</code></td>
                <td className="py-3 px-4">Stores temporary multi-step form inputs locally on your device to prevent accidental data loss.</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium text-[#0B1426]">Staff Authentication</td>
                <td className="py-3 px-4">Supabase Auth session tokens</td>
                <td className="py-3 px-4">Used strictly for authenticated UNIKORN360 staff accessing restricted administrative workspaces.</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    },
    {
      id: 'managing-storage',
      heading: 'Managing or Clearing Cookies & Browser Storage',
      body: (
        <>
          <p>
            You may clear or block cookies and browser storage at any time through your web browser settings (Chrome,
            Safari, Firefox, Edge). Please note that blocking strictly necessary Cloudflare security tokens may
            prevent protected enquiry or Creator Network forms from completing bot verification.
          </p>
          <p>
            For full details on how submitted personal information is handled, please review our{' '}
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy-policy');
              }}
              className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]"
            >
              Privacy Policy
            </a>
            .
          </p>
        </>
      )
    }
  ];

  return (
    <LegalDocumentLayout
      slug="/cookie-policy"
      eyebrow="Browser Storage Transparency"
      title="Cookie & Storage Policy"
      seoTitle="Cookie & Storage Policy | UNIKORN360 Business Intelligence"
      seoDescription="Transparent disclosure of strictly necessary Cloudflare Turnstile cookies, receptionist session storage, and browser storage used on unikorn360.com."
      summary="Clear disclosure of the strictly necessary security cookies and browser storage tokens used to operate unikorn360.com safely without intrusive ad trackers."
      lastReviewed="December 2026"
      sections={sections}
      onNavigate={onNavigate}
    />
  );
};
