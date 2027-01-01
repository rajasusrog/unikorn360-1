import React from 'react';
import {
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  CheckCircle2
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/servicesData';
import { openConsentPreferences } from '../lib/consent';
import { OFFICIAL_BRAND_IDENTITY, getFooterCompanySocialProfiles } from '../data/brandIdentityData';
import { usePublishedCatalog } from '../hooks/usePublishedCatalog';
import { SocialPlatformIcon } from './SocialPlatformIcon';

interface FooterProps {
  onNavigate?: (path: string) => void;
  onOpenReviewModal: (prefill?: string) => void;
  onScrollToSection: (sectionId: string) => void;
  onSelectCategory?: (category: string) => void;
}

const FALLBACK_DIVISIONS = [
  { slug: 'websites-software', name: 'Websites & Software' },
  { slug: 'security-maintenance', name: 'Security & Maintenance' },
  { slug: 'marketing-creator-campaigns', name: 'Marketing & Creator Campaigns' },
  { slug: 'ai-automation-business-systems', name: 'AI, Automation & Business Systems' },
  { slug: 'research-business-strategy', name: 'Research & Business Strategy' },
  { slug: 'business-setup-documentation', name: 'Business Setup & Documentation' }
];

const SOLUTION_LINKS = [
  { path: '/solutions/start-a-business', label: 'Start a Business' },
  { path: '/solutions/run-and-stay-compliant', label: 'Run & Stay Compliant' },
  { path: '/solutions/get-business-funding', label: 'Business Funding & DPRs' },
  { path: '/solutions/digitise-your-business', label: 'Digitise Your Business' },
  { path: '/solutions/automate-your-business', label: 'Automate Operations' }
];

const PRODUCT_LINKS = [
  { path: '/products', label: 'All Products →', emphasis: true },
  { path: '/products/invoicepro360', label: 'InvoicePro360' },
  { path: '/products/deeds360', label: 'Deeds360' },
  { path: '/products/property360', label: 'Property360' },
  { path: '/products/advocate360', label: 'Advocate360' },
  { path: '/creators', label: 'Creators Network', emphasis: true }
];

const COMPANY_LINKS = [
  { path: '/about', label: 'About' },
  { path: '/brand/official-identity', label: 'Official Brand Identity', emphasis: true },
  { path: '/contact', label: 'Contact' },
  { path: '/faq', label: 'FAQ' }
];

const PLATFORM_LINKS = [
  { path: '/marketing', label: 'Marketing360' },
  { path: '/build360', label: 'BUILD360' },
  { path: '/secure360', label: 'SECURE360' },
  { path: '/grow360', label: 'GROW360' },
  { path: '/automate360', label: 'AUTOMATE360' },
  { path: '/influence360', label: 'INFLUENCE360' },
  { path: '/setup360', label: 'SETUP360' },
  { path: '/research360', label: 'RESEARCH360' },
  { path: '/life360', label: 'LIFE360' },
  { path: '/profession360', label: 'PROFESSION360' },
  { path: '/industry360', label: 'INDUSTRY360' }
];

const LEGAL_LINKS = [
  { path: '/brand/official-identity', label: 'Official Brand Identity' },
  { path: '/privacy-policy', label: 'Privacy Policy' },
  { path: '/terms', label: 'Terms of Service' },
  { path: '/disclaimer', label: 'Legal & AI Disclaimer' },
  { path: '/cookie-policy', label: 'Cookie Policy' },
  { path: '/refund-policy', label: 'Refund Policy' },
  { path: '/security', label: 'Security & Disclosure' }
];

export const Footer: React.FC<FooterProps> = ({
  onNavigate = (path: string) => {
    if (typeof window !== 'undefined') window.location.pathname = path;
  },
  onOpenReviewModal,
  onScrollToSection
}) => {
  const { divisions, totalPublishedServices, status: catalogStatus } = usePublishedCatalog();

  const handleNav = (path: string, sectionId?: string) => {
    if (sectionId && typeof window !== 'undefined' && window.location.pathname === '/') {
      onScrollToSection(sectionId);
    } else {
      onNavigate(path);
    }
  };

  const divisionLinks = divisions.length > 0 ? divisions : FALLBACK_DIVISIONS;
  const directoryLabel =
    catalogStatus === 'ready'
      ? `Services Directory (${totalPublishedServices}) →`
      : 'Services Directory →';

  return (
    <footer className="bg-[#EFECE5] text-[#263449] border-t border-[#E4DFD5] pt-8 pb-20 lg:pb-6 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Row 1: Balanced 12-column grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-x-6 gap-y-6 pb-6 border-b border-[#E4DFD5]">
          {/* Brand & Contact */}
          <div className="col-span-2 md:col-span-4 lg:col-span-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 bg-white border border-[#E4DFD5] rounded-lg flex items-center justify-center p-1 shadow-xs shrink-0 overflow-hidden">
                <img
                  src={OFFICIAL_BRAND_IDENTITY.officialLogo.squareWebp}
                  alt={OFFICIAL_BRAND_IDENTITY.officialLogo.fullAlt}
                  width={256}
                  height={256}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <span className="text-base font-bold tracking-tight text-[#0B1426] block leading-tight">
                  {OFFICIAL_BRAND_IDENTITY.officialDisplayName}
                </span>
                <p className="text-[11px] text-[#526176] leading-snug mt-1">
                  AI-powered websites, software, automation &amp; business systems for growing enterprises.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-[11px] text-[#263449] leading-snug">
              <div className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0B1426] shrink-0 mt-0.5" />
                <span>{BUSINESS_INFO.address.full}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#0B1426] shrink-0" />
                  <a
                    href={`tel:${BUSINESS_INFO.phoneRaw}`}
                    className="text-[#0B1426] hover:text-[#C49A36] hover:underline font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
                  >
                    {BUSINESS_INFO.phone}
                  </a>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#0B1426] shrink-0" />
                  <a
                    href={`mailto:${BUSINESS_INFO.email}`}
                    className="text-[#0B1426] hover:text-[#C49A36] hover:underline font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
                  >
                    {BUSINESS_INFO.email}
                  </a>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#C49A36] shrink-0" />
                  <span>GSTIN: <strong className="text-[#0B1426]">{BUSINESS_INFO.gstin}</strong></span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenReviewModal('Footer CTA Discussion')}
                  className="px-3.5 py-1.5 bg-[#0B1426] hover:bg-[#172744] text-white font-semibold text-[11px] rounded-md transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78]"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Discuss your project</span>
                </button>
              </div>
            </div>
          </div>

          {/* Services */}
          <div className="lg:col-span-2 space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#0B1426]">
              Services
            </h2>
            <ul className="space-y-1 text-xs text-[#526176]">
              {divisionLinks.map((div) => (
                <li key={div.slug}>
                  <a
                    href={`/services/${div.slug}`}
                    onClick={(e) => { e.preventDefault(); handleNav(`/services/${div.slug}`); }}
                    className="hover:text-[#0B1426] transition-colors block leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
                  >
                    {div.name}
                  </a>
                </li>
              ))}
              <li className="pt-1 border-t border-[#E4DFD5]">
                <a
                  href="/services"
                  onClick={(e) => { e.preventDefault(); handleNav('/services'); }}
                  className="text-[#0B1426] hover:text-[#C49A36] font-semibold block leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
                >
                  {directoryLabel}
                </a>
              </li>
            </ul>
          </div>

          {/* Solutions & Guides */}
          <div className="lg:col-span-2 space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#0B1426]">
              Solutions &amp; Guides
            </h2>
            <ul className="space-y-1 text-xs text-[#526176]">
              {SOLUTION_LINKS.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => { e.preventDefault(); handleNav(link.path); }}
                    className="hover:text-[#0B1426] transition-colors block leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li className="pt-1 border-t border-[#E4DFD5]">
                <a
                  href="/resources"
                  onClick={(e) => { e.preventDefault(); handleNav('/resources'); }}
                  className="text-[#0B1426] hover:text-[#C49A36] font-semibold block leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
                >
                  Resources &amp; Guides →
                </a>
              </li>
            </ul>
          </div>

          {/* Products */}
          <div className="lg:col-span-2 space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#0B1426]">
              Products
            </h2>
            <ul className="space-y-1 text-xs text-[#526176]">
              {PRODUCT_LINKS.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => { e.preventDefault(); handleNav(link.path); }}
                    className={`hover:text-[#0B1426] transition-colors block leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded ${
                      link.emphasis ? 'font-semibold text-[#0B1426]' : ''
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="lg:col-span-2 space-y-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#0B1426]">
              Company
            </h2>
            <ul className="space-y-1 text-xs text-[#526176]">
              {COMPANY_LINKS.map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => { e.preventDefault(); handleNav(link.path); }}
                    className={`hover:text-[#0B1426] transition-colors block leading-snug focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded ${
                      link.emphasis ? 'font-semibold text-[#0B1426]' : ''
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Row 2: Compact Branded 360° Platforms Strip */}
        <nav
          aria-label="UNIKORN360 branded platforms"
          className="py-3 border-b border-[#E4DFD5] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]"
        >
          <span className="font-bold uppercase tracking-wider text-[#A57C35] shrink-0">
            360° Platforms:
          </span>
          {PLATFORM_LINKS.map((p) => (
            <a
              key={p.path}
              href={p.path}
              onClick={(e) => { e.preventDefault(); handleNav(p.path); }}
              className="font-semibold text-[#0B1426] hover:text-[#C49A36] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
            >
              {p.label}
            </a>
          ))}
        </nav>

        {/* Row 3: Compact Inline Follow Us Bar (11 icon tiles + View all link, clears floating AI receptionist) */}
        <nav
          aria-label="Official UNIKORN360 social and community profiles"
          className="py-3 border-b border-[#E4DFD5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 lg:pr-20"
        >
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B1426]">
              Follow Us
            </span>
            <a
              href="/brand/official-identity"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/brand/official-identity');
              }}
              className="text-[11px] font-semibold text-[#214E78] hover:text-[#0B1426] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
            >
              View all official profiles →
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {getFooterCompanySocialProfiles().map((s) => (
              <a
                key={s.id}
                href={s.url!}
                target="_blank"
                rel="noopener noreferrer"
                title={`${s.platform}${s.handleDisplay ? ` — ${s.handleDisplay}` : ''}`}
                aria-label={`UNIKORN360 on ${s.platform}`}
                className="w-8 h-8 rounded-lg border border-[#D8DEE5] bg-white hover:border-[#0B1426] hover:bg-[#0B1426] hover:text-white text-[#263449] flex items-center justify-center transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78]"
              >
                <SocialPlatformIcon id={s.id} className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </nav>

        {/* Row 4: Governance, Legal & Copyright (single tight footer band) */}
        <div className="pt-3 flex flex-col gap-2 text-[11px] text-[#526176] lg:pr-20">
          <nav
            aria-label="Legal and governance links"
            className="flex flex-wrap items-center gap-x-4 gap-y-1"
          >
            {LEGAL_LINKS.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(link.path);
                }}
                className="hover:text-[#0B1426] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={openConsentPreferences}
              data-testid="footer-cookie-preferences-btn"
              className="hover:text-[#0B1426] transition-colors underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded"
            >
              Cookie Preferences
            </button>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <p>
              © {new Date().getFullYear()} {BUSINESS_INFO.brand}. Sole Proprietorship · Proprietor: {BUSINESS_INFO.founder}. Vaniyambadi, Tamil Nadu.
            </p>
            <span>Written Scope &amp; Quotations · GSTIN: {BUSINESS_INFO.gstin}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
