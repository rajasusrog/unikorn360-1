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
import { SocialPlatformIcon } from './SocialPlatformIcon';
import { usePublishedCatalog } from '../hooks/usePublishedCatalog';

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
    <footer className="bg-[#EFECE5] text-[#263449] border-t border-[#E4DFD5] pt-16 pb-24 lg:pb-16 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-14 border-b border-[#E4DFD5]">

          {/* Col 1 & 2: Square BI Logo & Contact Details */}
          <div className="lg:col-span-2 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 bg-white border border-[#E4DFD5] rounded-xl flex items-center justify-center p-1.5 shadow-xs shrink-0 overflow-hidden">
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
              <div className="pt-1">
                <span className="text-xl font-bold tracking-tight text-[#0B1426] block">
                  {OFFICIAL_BRAND_IDENTITY.officialDisplayName}
                </span>
                <p className="text-xs text-[#526176] leading-relaxed mt-2 max-w-sm">
                  Custom websites, workflow software, business intelligence dashboards, and statutory business setup for growing companies.
                </p>
              </div>
            </div>

            <div className="pt-1 space-y-2.5 text-xs text-[#263449]">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#0B1426] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0B1426]">Registered Office:</strong> {BUSINESS_INFO.address.full}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#0B1426] shrink-0" />
                <span>
                  <strong className="text-[#0B1426]">Phone / WhatsApp:</strong>{' '}
                  <a href={`tel:${BUSINESS_INFO.phoneRaw}`} className="text-[#0B1426] hover:text-[#C49A36] hover:underline font-semibold">
                    {BUSINESS_INFO.phone}
                  </a>{' '}
                  <span className="text-[#526176]">({BUSINESS_INFO.founder})</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0B1426] shrink-0" />
                <span>
                  <strong className="text-[#0B1426]">Email:</strong>{' '}
                  <a href={`mailto:${BUSINESS_INFO.email}`} className="text-[#0B1426] hover:text-[#C49A36] hover:underline font-medium">
                    {BUSINESS_INFO.email}
                  </a>
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#263449]">
                <CheckCircle2 className="w-4 h-4 text-[#C49A36] shrink-0" />
                <span>GSTIN: <strong className="text-[#0B1426]">{BUSINESS_INFO.gstin}</strong></span>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => onOpenReviewModal('Footer CTA Discussion')}
                className="px-5 py-2.5 bg-[#0B1426] hover:bg-[#172744] text-white font-semibold text-xs rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Discuss your project</span>
              </button>
            </div>
          </div>

          {/* Col 3: Services & Divisions */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B1426]">
              Services
            </h2>
            <ul className="space-y-2 text-xs text-[#526176]">
              {divisionLinks.map((div) => (
                <li key={div.slug}>
                  <a
                    href={`/services/${div.slug}`}
                    onClick={(e) => { e.preventDefault(); handleNav(`/services/${div.slug}`); }}
                    className="hover:text-[#0B1426] transition-colors"
                  >
                    {div.name}
                  </a>
                </li>
              ))}
              <li className="pt-2 border-t border-[#E4DFD5]">
                <a
                  href="/services"
                  onClick={(e) => { e.preventDefault(); handleNav('/services'); }}
                  className="text-[#0B1426] hover:text-[#C49A36] font-semibold block"
                >
                  {directoryLabel}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Solutions & Guides */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B1426]">
              Solutions &amp; Guides
            </h2>
            <ul className="space-y-2 text-xs text-[#526176]">
              <li>
                <a
                  href="/solutions/start-a-business"
                  onClick={(e) => { e.preventDefault(); handleNav('/solutions/start-a-business'); }}
                  className="hover:text-[#0B1426] transition-colors"
                >
                  Start a Business
                </a>
              </li>
              <li>
                <a
                  href="/solutions/run-and-stay-compliant"
                  onClick={(e) => { e.preventDefault(); handleNav('/solutions/run-and-stay-compliant'); }}
                  className="hover:text-[#0B1426] transition-colors"
                >
                  Run &amp; Stay Compliant
                </a>
              </li>
              <li>
                <a
                  href="/solutions/get-business-funding"
                  onClick={(e) => { e.preventDefault(); handleNav('/solutions/get-business-funding'); }}
                  className="hover:text-[#0B1426] transition-colors"
                >
                  Business Funding &amp; DPRs
                </a>
              </li>
              <li>
                <a
                  href="/solutions/digitise-your-business"
                  onClick={(e) => { e.preventDefault(); handleNav('/solutions/digitise-your-business'); }}
                  className="hover:text-[#0B1426] transition-colors"
                >
                  Digitise Your Business
                </a>
              </li>
              <li>
                <a
                  href="/solutions/automate-your-business"
                  onClick={(e) => { e.preventDefault(); handleNav('/solutions/automate-your-business'); }}
                  className="hover:text-[#0B1426] transition-colors"
                >
                  Automate Operations
                </a>
              </li>
              <li className="pt-2 border-t border-[#E4DFD5]">
                <a
                  href="/resources"
                  onClick={(e) => { e.preventDefault(); handleNav('/resources'); }}
                  className="text-[#0B1426] hover:text-[#C49A36] font-semibold block"
                >
                  Resources &amp; Guides →
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Products & Company */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B1426]">
              Products &amp; Company
            </h2>
            <ul className="space-y-2 text-xs text-[#526176]">
              <li>
                <a
                  href="/products"
                  onClick={(e) => { e.preventDefault(); handleNav('/products'); }}
                  className="hover:text-[#0B1426] font-semibold text-[#0B1426] block"
                >
                  All Products →
                </a>
              </li>
              <li>
                <a
                  href="/products/invoicepro360"
                  onClick={(e) => { e.preventDefault(); handleNav('/products/invoicepro360'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  InvoicePro360
                </a>
              </li>
              <li>
                <a
                  href="/products/deeds360"
                  onClick={(e) => { e.preventDefault(); handleNav('/products/deeds360'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  Deeds360
                </a>
              </li>
              <li>
                <a
                  href="/products/property360"
                  onClick={(e) => { e.preventDefault(); handleNav('/products/property360'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  Property360
                </a>
              </li>
              <li>
                <a
                  href="/products/advocate360"
                  onClick={(e) => { e.preventDefault(); handleNav('/products/advocate360'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  Advocate360
                </a>
              </li>
              <li className="pt-2 border-t border-[#E4DFD5]">
                <a
                  href="/marketing"
                  onClick={(e) => { e.preventDefault(); handleNav('/marketing'); }}
                  className="hover:text-[#0B1426] font-semibold text-[#0B1426] block"
                >Marketing360</a></li>
              <li><a href="/build360" onClick={(e) => { e.preventDefault(); handleNav('/build360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">BUILD360</a></li>
              <li><a href="/secure360" onClick={(e) => { e.preventDefault(); handleNav('/secure360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">SECURE360</a></li>
              <li><a href="/grow360" onClick={(e) => { e.preventDefault(); handleNav('/grow360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">GROW360</a></li>
              <li><a href="/automate360" onClick={(e) => { e.preventDefault(); handleNav('/automate360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">AUTOMATE360</a></li>
              <li><a href="/influence360" onClick={(e) => { e.preventDefault(); handleNav('/influence360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">INFLUENCE360</a></li>
              <li><a href="/setup360" onClick={(e) => { e.preventDefault(); handleNav('/setup360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">SETUP360</a></li>
              <li><a href="/research360" onClick={(e) => { e.preventDefault(); handleNav('/research360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">RESEARCH360</a></li>
              <li><a href="/life360" onClick={(e) => { e.preventDefault(); handleNav('/life360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">LIFE360</a></li>
              <li><a href="/profession360" onClick={(e) => { e.preventDefault(); handleNav('/profession360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">PROFESSION360</a></li>
              <li><a href="/industry360" onClick={(e) => { e.preventDefault(); handleNav('/industry360'); }}
                className="hover:text-[#0B1426] font-semibold text-[#0B1426] block">INDUSTRY360</a></li>
              <li><a
                  href="/creators"
                  onClick={(e) => { e.preventDefault(); handleNav('/creators'); }}
                  className="hover:text-[#0B1426] font-semibold text-[#0B1426] block"
                >
                  Creators Network
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => { e.preventDefault(); handleNav('/about'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="/brand/official-identity"
                  onClick={(e) => { e.preventDefault(); handleNav('/brand/official-identity'); }}
                  className="hover:text-[#0B1426] font-semibold text-[#0B1426] transition-colors block"
                >
                  Official Brand Identity
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => { e.preventDefault(); handleNav('/contact'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  Contact
                </a>
              </li>
              <li>
                <a
                  href="/faq"
                  onClick={(e) => { e.preventDefault(); handleNav('/faq'); }}
                  className="hover:text-[#0B1426] transition-colors block"
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Official Social & Community Profiles Grid (11 company/community profiles) */}
        <nav
          aria-label="Official UNIKORN360 social and community profiles"
          className="pt-6 pb-6 border-b border-[#E4DFD5]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B1426]">
              Follow UNIKORN360
            </span>
            <a
              href="/brand/official-identity"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/brand/official-identity');
              }}
              className="text-xs font-semibold text-[#214E78] hover:text-[#0B1426] hover:underline"
            >
              View all official profiles →
            </a>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2.5">
            {getFooterCompanySocialProfiles().map((s) => {
              const shortLabel = s.platform
                .replace(/ (Company Page|Business Account|Official Channel|Official Account|Official Page|\(Twitter\)|\(Public Brand\)|Space)$/g, '')
                .replace('DEV Community', 'DEV')
                .replace('X (Twitter)', 'X')
                .replace('GitHub (Public Brand)', 'GitHub')
                .trim();
              return (
                <a
                  key={s.id}
                  href={s.url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${s.platform}${s.handleDisplay ? ` — ${s.handleDisplay}` : ''}`}
                  aria-label={`UNIKORN360 on ${s.platform}`}
                  className="group flex flex-col items-center gap-1.5 text-[#263449] hover:text-[#0B1426] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#214E78] rounded-lg"
                >
                  <span className="w-10 h-10 rounded-xl border border-[#D8DEE5] bg-white group-hover:border-[#0B1426] group-hover:bg-[#0B1426] group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                    <SocialPlatformIcon id={s.id} className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-medium leading-tight text-[#526176] group-hover:text-[#0B1426] text-center">
                    {shortLabel}
                  </span>
                </a>
              );
            })}
          </div>
        </nav>

        {/* Governance, Legal & Trust Row */}
        <nav
          aria-label="Legal and governance links"
          className="pt-6 pb-4 border-b border-[#E4DFD5] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#526176]"
        >
          {[
            { path: '/brand/official-identity', label: 'Official Brand Identity' },
            { path: '/privacy-policy', label: 'Privacy Policy' },
            { path: '/terms', label: 'Terms of Service' },
            { path: '/disclaimer', label: 'Legal & AI Disclaimer' },
            { path: '/cookie-policy', label: 'Cookie Policy' },
            { path: '/refund-policy', label: 'Refund Policy' },
            { path: '/security', label: 'Security & Disclosure' }
          ].map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => {
                e.preventDefault();
                handleNav(link.path);
              }}
              className="hover:text-[#0B1426] transition-colors"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={openConsentPreferences}
            data-testid="footer-cookie-preferences-btn"
            className="hover:text-[#0B1426] transition-colors underline cursor-pointer"
          >
            Cookie Preferences
          </button>
        </nav>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#526176]">
          <p>
            © {new Date().getFullYear()} {BUSINESS_INFO.brand}. Sole Proprietorship · Proprietor: {BUSINESS_INFO.founder}. Vaniyambadi, Tamil Nadu.
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span>Written Scope &amp; Quotations</span>
            <span>·</span>
            <span>GSTIN: {BUSINESS_INFO.gstin}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
