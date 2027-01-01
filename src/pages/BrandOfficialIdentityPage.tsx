import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { BUSINESS_INFO } from '../data/servicesData';
import { SEED_DIVISIONS } from '../data/seedData';
import { UNIKORN_FOUR_PRODUCTS } from '../data/productsData';
import {
  AUTHORIZED_DOMAINS,
  BRAND_IDENTITY_CANONICAL_PATH,
  BRAND_IDENTITY_H1,
  BRAND_IDENTITY_SEO_DESCRIPTION,
  BRAND_IDENTITY_SEO_TITLE,
  BRAND_VERIFICATION_FAQS,
  CLIENT_VERIFICATION_CHECKLIST,
  OFFICIAL_BRAND_IDENTITY,
  getVerifiedOrganizationSameAsUrls,
  OFFICIAL_SOCIAL_PROFILE_SLOTS
} from '../data/brandIdentityData';
import { CANONICAL_ORIGIN } from '../lib/seo';
import { SocialPlatformIcon } from '../components/SocialPlatformIcon';

interface BrandOfficialIdentityPageProps {
  onNavigate: (path: string) => void;
  onOpenReviewModal: (prefill?: string) => void;
}

export const BrandOfficialIdentityPage: React.FC<BrandOfficialIdentityPageProps> = ({
  onNavigate,
  onOpenReviewModal
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [assetError, setAssetError] = useState<Record<string, boolean>>({});

  const verifiedSocials = OFFICIAL_SOCIAL_PROFILE_SLOTS.filter(
    (s) => s.verified && Boolean(s.url)
  );
  const verifiedSameAs = getVerifiedOrganizationSameAsUrls(OFFICIAL_SOCIAL_PROFILE_SLOTS);
  const publishedDivisions = SEED_DIVISIONS.filter((d) => d.status === 'published').sort(
    (a, b) => a.display_order - b.display_order
  );

  const canonicalUrl = `${CANONICAL_ORIGIN}${BRAND_IDENTITY_CANONICAL_PATH}`;

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['AboutPage', 'ProfilePage'],
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: BRAND_IDENTITY_SEO_TITLE,
        headline: BRAND_IDENTITY_H1,
        description: BRAND_IDENTITY_SEO_DESCRIPTION,
        isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
        mainEntity: { '@id': `${CANONICAL_ORIGIN}/#organization` },
        about: { '@id': `${CANONICAL_ORIGIN}/#organization` },
        publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
        ...(verifiedSameAs.length > 0 ? { sameAs: verifiedSameAs } : {})
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: BRAND_VERIFICATION_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer
          }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${CANONICAL_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Official Brand Identity',
            item: canonicalUrl
          }
        ]
      }
    ]
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setCopiedField(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#263449]">
      <SEOHead
        title={BRAND_IDENTITY_SEO_TITLE}
        description={BRAND_IDENTITY_SEO_DESCRIPTION}
        canonicalPath={BRAND_IDENTITY_CANONICAL_PATH}
        schema={schema}
      />

      <Breadcrumbs
        items={[
          { label: 'About', path: '/about' },
          { label: 'Official Brand Identity' }
        ]}
        onNavigate={onNavigate}
      />

      {/* Section 1: Hero & Official Verification Dossier */}
      <header className="py-12 lg:py-16 border-b border-[#E4DFD5] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wide text-[#A57C35] mb-2">
              Official Corporate Verification Record · India &amp; International
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#0B1426] tracking-tight leading-[1.14] [text-wrap:balance]">
              {BRAND_IDENTITY_H1}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#526176] leading-relaxed max-w-[68ch]">
              {OFFICIAL_BRAND_IDENTITY.spellingClarificationStatement}{' '}
              {OFFICIAL_BRAND_IDENTITY.verifiedDescription}
            </p>
            <div className="mt-5 p-4 bg-[#FAF8F2] border border-[#E4DFD5] rounded-lg max-w-2xl">
              <p className="text-xs font-semibold text-[#0B1426]">
                Official Spelling &amp; Naming Standard
              </p>
              <p className="mt-1 text-xs sm:text-sm text-[#263449] leading-relaxed">
                Primary Brand:{' '}
                <strong className="font-mono text-[#0B1426]">
                  {OFFICIAL_BRAND_IDENTITY.primaryBrandName}
                </strong>{' '}
                ({OFFICIAL_BRAND_IDENTITY.exactSpelling}) · Business Descriptor:{' '}
                <strong className="text-[#0B1426]">
                  {OFFICIAL_BRAND_IDENTITY.businessDescriptor}
                </strong>{' '}
                · Approved Spaced Variation:{' '}
                <span className="font-mono text-[#0B1426]">
                  {OFFICIAL_BRAND_IDENTITY.approvedSpacedVariation}
                </span>
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#526176]">
              <span className="font-mono text-[#0B1426]">{OFFICIAL_BRAND_IDENTITY.canonicalOrigin}</span>
              <span aria-hidden="true">·</span>
              <span>Proprietor: {BUSINESS_INFO.founder}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#0B1426]">
                GSTIN: {BUSINESS_INFO.gstin}
              </span>
              <span aria-hidden="true">·</span>
              <span>Vaniyambadi, Tamil Nadu, India</span>
            </div>
          </div>

          {/* Quick Verification Facts Grid (Single Elevation, Zero Pills) */}
          <dl className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#E4DFD5] pt-8">
            <div className="p-4 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg">
              <dt className="text-xs text-[#526176]">Official Brand &amp; Descriptor</dt>
              <dd className="mt-1 text-sm font-bold text-[#0B1426]">
                {OFFICIAL_BRAND_IDENTITY.primaryBrandName}
              </dd>
              <dd className="mt-0.5 text-xs text-[#526176]">
                {OFFICIAL_BRAND_IDENTITY.officialDisplayName}
              </dd>
            </div>

            <div className="p-4 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg">
              <dt className="text-xs text-[#526176] flex items-center justify-between gap-2">
                <span>Canonical Website</span>
                <button
                  type="button"
                  onClick={() => handleCopy('domain', CANONICAL_ORIGIN)}
                  className="text-xs text-[#0B1426] hover:text-[#A57C35] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  aria-label="Copy canonical website URL"
                >
                  {copiedField === 'domain' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </dt>
              <dd className="mt-1 text-sm font-mono font-semibold text-[#0B1426] break-all">
                www.unikorn360.com
              </dd>
              <dd className="mt-0.5 text-xs text-[#526176]">HTTPS enforced globally</dd>
            </div>

            <div className="p-4 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg">
              <dt className="text-xs text-[#526176] flex items-center justify-between gap-2">
                <span>Statutory GSTIN</span>
                <button
                  type="button"
                  onClick={() => handleCopy('gstin', BUSINESS_INFO.gstin)}
                  className="text-xs text-[#0B1426] hover:text-[#A57C35] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  aria-label="Copy UNIKORN360 GSTIN"
                >
                  {copiedField === 'gstin' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </dt>
              <dd className="mt-1 text-sm font-mono font-semibold tabular-nums text-[#0B1426]">
                {BUSINESS_INFO.gstin}
              </dd>
              <dd className="mt-0.5 text-xs text-[#526176]">Sole Proprietorship · India</dd>
            </div>

            <div className="p-4 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg">
              <dt className="text-xs text-[#526176] flex items-center justify-between gap-2">
                <span>Official Phone &amp; Email</span>
                <button
                  type="button"
                  onClick={() => handleCopy('email', BUSINESS_INFO.email)}
                  className="text-xs text-[#0B1426] hover:text-[#A57C35] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  aria-label="Copy official email address"
                >
                  {copiedField === 'email' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </dt>
              <dd className="mt-1 text-sm font-mono font-semibold tabular-nums text-[#0B1426]">
                {BUSINESS_INFO.phone}
              </dd>
              <dd className="mt-0.5 text-xs font-mono text-[#526176] truncate">
                {BUSINESS_INFO.email}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
        {/* Sections 2 & 3: Official Nomenclature & Authorized Domain Registry */}
        <section aria-labelledby="section-domains" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 id="section-domains" className="text-2xl font-bold text-[#0B1426] tracking-tight">
              01. Official Brand Name &amp; Domain Registry
            </h2>
            <p className="text-sm text-[#526176] leading-relaxed">
              {OFFICIAL_BRAND_IDENTITY.spellingClarificationStatement} Its approved public
              presentation with business descriptor is{' '}
              <strong className="text-[#0B1426]">
                {OFFICIAL_BRAND_IDENTITY.officialDisplayName}
              </strong>
              , and the natural spaced variation{' '}
              <strong className="text-[#0B1426]">
                {OFFICIAL_BRAND_IDENTITY.approvedSpacedVariation}
              </strong>{' '}
              refers to the same business.
            </p>
            <p className="text-sm text-[#526176] leading-relaxed">
              Every official corporate page, service catalogue entry, quotation verification
              pathway, and standalone web application operates exclusively under{' '}
              <span className="font-mono text-[#0B1426]">unikorn360.com</span>. We do not operate
              websites under similarly spelled domains outside{' '}
              <span className="font-mono text-[#0B1426]">unikorn360.com</span>.
            </p>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E4DFD5] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4DFD5] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1426]">
                Authorized Web Domains &amp; Application Subdomains
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#526176]">
                {AUTHORIZED_DOMAINS.length} verified hosts
              </span>
            </div>
            <div className="divide-y divide-[#E4DFD5]">
              {AUTHORIZED_DOMAINS.map((item) => (
                <div
                  key={item.host}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <a
                      href={item.url}
                      target={item.host === 'www.unikorn360.com' ? undefined : '_blank'}
                      rel={item.host === 'www.unikorn360.com' ? undefined : 'noopener noreferrer'}
                      className="text-sm font-mono font-semibold text-[#0B1426] hover:text-[#A57C35] inline-flex items-center gap-1.5"
                    >
                      <span>{item.host}</span>
                      {item.host !== 'www.unikorn360.com' && (
                        <ExternalLink className="w-3.5 h-3.5 text-[#526176]" aria-hidden="true" />
                      )}
                    </a>
                    <p className="text-xs text-[#526176] mt-0.5">{item.role}</p>
                  </div>
                  <span className="text-xs text-[#526176] whitespace-nowrap shrink-0">
                    {item.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sections 4 & 5: Founder, Leadership & Verified Brand Assets */}
        <section
          aria-labelledby="section-leadership"
          className="pt-12 border-t border-[#E4DFD5] grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          <div className="lg:col-span-6 space-y-5">
            <h2 id="section-leadership" className="text-2xl font-bold text-[#0B1426] tracking-tight">
              02. Founder, Proprietorship &amp; Registered Office
            </h2>
            <p className="text-sm text-[#526176] leading-relaxed">
              UNIKORN360 Business Intelligence is operated as an Indian sole proprietorship founded
              and led by <strong className="text-[#0B1426]">{BUSINESS_INFO.founder}</strong>, who
              also serves as the designated Grievance Officer under India&apos;s Digital Personal
              Data Protection Act, 2023.
            </p>

            <dl className="divide-y divide-[#E4DFD5] border-y border-[#E4DFD5] text-sm">
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-medium text-[#526176]">Founder &amp; Proprietor</dt>
                <dd className="sm:col-span-2 font-semibold text-[#0B1426]">
                  {BUSINESS_INFO.founder}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-medium text-[#526176]">Legal Structure</dt>
                <dd className="sm:col-span-2 text-[#263449]">
                  Sole Proprietorship · GST Registered ({BUSINESS_INFO.gstin})
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-medium text-[#526176]">Registered Office</dt>
                <dd className="sm:col-span-2 text-[#263449] leading-relaxed">
                  {BUSINESS_INFO.address.full}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="text-xs font-medium text-[#526176]">Advisory Desk Hours</dt>
                <dd className="sm:col-span-2 text-[#263449]">
                  Monday – Saturday, 09:30 AM – 07:00 PM IST (Sunday by prior appointment)
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div>
              <h3 className="text-base font-bold text-[#0B1426] mb-3">
                Official Founder Contact Card
              </h3>
              <figure className="bg-white border border-[#E4DFD5] rounded-xl p-3">
                <div className="rounded-lg overflow-hidden bg-[#080A0E]">
                  {assetError.founderCard ? (
                    <div className="aspect-[16/9] flex flex-col items-center justify-center text-white p-6 text-center">
                      <span className="text-sm font-bold">UNIKORN360 Business Intelligence</span>
                      <span className="text-xs text-slate-300 mt-1">
                        {BUSINESS_INFO.founder} · {BUSINESS_INFO.phone}
                      </span>
                    </div>
                  ) : (
                    <img
                      src="/assets/brand/unikorn360-founder-card-800.webp"
                      alt="Official UNIKORN360 Business Card — S. Rajkumar, Founder, +91 98848 24360, Vaniyambadi"
                      width={800}
                      height={447}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setAssetError((prev) => ({ ...prev, founderCard: true }))}
                      className="w-full h-auto object-contain"
                    />
                  )}
                </div>
                <figcaption className="mt-2.5 px-1 text-xs text-[#526176] flex items-center justify-between">
                  <span>Official Founder Business Card · {BUSINESS_INFO.founder}</span>
                  <span className="font-mono text-[#0B1426]">{BUSINESS_INFO.phone}</span>
                </figcaption>
              </figure>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#0B1426] mb-3">
                Approved Brand Visual Marks
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                <div className="bg-white border border-[#E4DFD5] rounded-xl p-4 flex flex-col items-center justify-center text-center">
                  {assetError.squareLogo ? (
                    <div className="w-20 h-20 rounded-lg bg-[#0B1426] text-white flex items-center justify-center font-bold text-xs">
                      U360
                    </div>
                  ) : (
                    <img
                      src={OFFICIAL_BRAND_IDENTITY.officialLogo.squareWebp}
                      alt={OFFICIAL_BRAND_IDENTITY.officialLogo.fullAlt}
                      width={256}
                      height={256}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setAssetError((prev) => ({ ...prev, squareLogo: true }))}
                      className="w-20 h-20 object-contain"
                    />
                  )}
                  <span className="mt-2 text-xs text-[#526176]">Primary Square Emblem</span>
                </div>

                <div className="sm:col-span-2 bg-white border border-[#E4DFD5] rounded-xl p-4 flex flex-col items-center justify-center text-center">
                  {assetError.bannerLogo ? (
                    <div className="w-full py-6 rounded-lg bg-[#FAF8F2] text-[#0B1426] font-bold text-sm">
                      UNIKORN360 Business Intelligence
                    </div>
                  ) : (
                    <img
                      src={OFFICIAL_BRAND_IDENTITY.officialLogo.bannerWebp}
                      alt="UNIKORN360 Official Logo Horizontal Banner"
                      width={1200}
                      height={400}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setAssetError((prev) => ({ ...prev, bannerLogo: true }))}
                      className="w-full h-20 object-contain"
                    />
                  )}
                  <span className="mt-2 text-xs text-[#526176]">
                    Official Wide Corporate Banner
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: How Clients Verify Official UNIKORN360 Communications */}
        <section aria-labelledby="section-verify" className="pt-12 border-t border-[#E4DFD5] space-y-6">
          <div className="max-w-2xl">
            <h2 id="section-verify" className="text-2xl font-bold text-[#0B1426] tracking-tight">
              03. How to Verify Official UNIKORN360 Communications
            </h2>
            <p className="mt-2 text-sm text-[#526176] leading-relaxed">
              Before approving a commercial quotation, transferring project milestones, or sharing
              business documents, verify these four official markers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CLIENT_VERIFICATION_CHECKLIST.map((item) => (
              <div
                key={item.step}
                className="bg-white border border-[#E4DFD5] rounded-xl p-5 space-y-2"
              >
                <div className="text-xs font-mono font-semibold text-[#A57C35]">{item.step}.</div>
                <h3 className="text-base font-bold text-[#0B1426]">{item.title}</h3>
                <p className="text-sm text-[#526176] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sections 7 & 8: Official Service Divisions & Standalone Software Products */}
        <section aria-labelledby="section-offerings" className="pt-12 border-t border-[#E4DFD5] space-y-10">
          <div>
            <h2 id="section-offerings" className="text-2xl font-bold text-[#0B1426] tracking-tight">
              04. Official Service Divisions &amp; Software Products
            </h2>
            <p className="mt-2 text-sm text-[#526176] max-w-2xl leading-relaxed">
              UNIKORN360 Business Intelligence delivers client engagements across six specialized
              agency divisions and operates four independent standalone web software products.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3">
                <h3 className="text-base font-bold text-[#0B1426]">Six Service Divisions</h3>
                <a
                  href="/services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/services');
                  }}
                  className="text-xs font-semibold text-[#0B1426] hover:text-[#A57C35] inline-flex items-center gap-1"
                >
                  <span>Full Directory</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <ol className="divide-y divide-[#E4DFD5]">
                {publishedDivisions.map((div, idx) => (
                  <li key={div.slug} className="py-3 first:pt-0 last:pb-0">
                    <a
                      href={`/services/${div.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/services/${div.slug}`);
                      }}
                      className="group flex items-baseline justify-between gap-3"
                    >
                      <div>
                        <span className="text-xs font-mono text-[#A57C35] mr-2">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="text-sm font-semibold text-[#0B1426] group-hover:text-[#A57C35] transition-colors">
                          {div.name}
                        </span>
                        <p className="text-xs text-[#526176] mt-0.5 pl-6">
                          {div.short_description}
                        </p>
                      </div>
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3">
                <h3 className="text-base font-bold text-[#0B1426]">
                  Four Official Software Products
                </h3>
                <a
                  href="/products"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/products');
                  }}
                  className="text-xs font-semibold text-[#0B1426] hover:text-[#A57C35] inline-flex items-center gap-1"
                >
                  <span>All Products</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
              <ul className="divide-y divide-[#E4DFD5]">
                {UNIKORN_FOUR_PRODUCTS.map((product) => (
                  <li key={product.slug} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={product.path}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(product.path);
                        }}
                        className="text-sm font-bold text-[#0B1426] hover:text-[#A57C35] transition-colors"
                      >
                        {product.name}
                      </a>
                      <a
                        href={product.appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-[#526176] hover:text-[#0B1426] inline-flex items-center gap-1"
                      >
                        <span>{product.appUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '')}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                    <p className="text-xs text-[#526176] leading-relaxed">
                      {product.shortDescription}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Sections 9, 10 & 11: Markets Served, Verified Social Profiles & Legal Governance */}
        <section
          aria-labelledby="section-presence"
          className="pt-12 border-t border-[#E4DFD5] grid grid-cols-1 lg:grid-cols-3 gap-8"
        >
          <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-3">
            <h2 id="section-presence" className="text-lg font-bold text-[#0B1426]">
              05. Markets &amp; Service Coverage
            </h2>
            <p className="text-sm text-[#526176] leading-relaxed">
              Primary market: <strong className="text-[#0B1426]">India</strong> (on-site advisory in
              Tamil Nadu and remote delivery nationwide across manufacturing, trading, legal, and
              MSME sectors).
            </p>
            <p className="text-sm text-[#526176] leading-relaxed">
              International delivery: Remote software engineering, custom web applications,
              cybersecurity audits, and AI workflow automation engagements with written project
              scopes.
            </p>
            <p className="text-sm text-[#526176] leading-relaxed mt-3 pt-3 border-t border-[#E4DFD5]">
              <strong className="text-[#0B1426]">Brand Clarification:</strong>{' '}
              UNIKORN360 Business Intelligence is a business technology brand focused on software
              development, artificial intelligence, business automation, digital marketing,
              cybersecurity and business consulting. UNIKORN360 Agro Systems Private Limited is a
              separately identified agricultural business with common ownership. This website,
              www.unikorn360.com, represents the business technology operations of UNIKORN360
              Business Intelligence.
            </p>
          </div>

          <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1426]">
              06. Verified Official Digital Footprint Directory
            </h2>
            {verifiedSocials.length > 0 ? (
              <div className="space-y-4">
                {[
                  { key: 'corporate', label: 'Corporate & Professional Networks' },
                  { key: 'social_visual', label: 'Social & Visual Discovery' },
                  { key: 'technical', label: 'Technical & Developer Communities' },
                  { key: 'community', label: 'Knowledge & Community Platforms' }
                ].map((group) => {
                  const items = verifiedSocials.filter((p) => p.profileGroup === group.key);
                  if (items.length === 0) return null;
                  return (
                    <div key={group.key}>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A57C35] mb-1.5">
                        {group.label}
                      </h3>
                      <ul className="space-y-1.5 text-sm">
                        {items.map((profile) => (
                          <li key={profile.id}>
                            <a
                              href={profile.url!}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`${profile.platform}${profile.handleDisplay ? ` — ${profile.handleDisplay}` : ''}`}
                              aria-label={`${profile.platform} (${profile.handleDisplay || profile.url})`}
                              className="text-[#0B1426] hover:text-[#A57C35] font-medium inline-flex items-center gap-2"
                            >
                              <span className="w-6 h-6 rounded-md border border-[#D8DEE5] bg-[#F5F6F7] flex items-center justify-center shrink-0">
                                <SocialPlatformIcon id={profile.id} className="w-3.5 h-3.5" />
                              </span>
                              <span>{profile.platform}</span>
                              {profile.handleDisplay && (
                                <span className="text-xs text-[#526176] font-normal">
                                  ({profile.handleDisplay})
                                </span>
                              )}
                              <ExternalLink className="w-3.5 h-3.5 text-[#526176]" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#526176] leading-relaxed">
                External social profile URLs are published here only after formal handle
                verification by our proprietor. Until linked directly on this page, treat{' '}
                <span className="font-mono text-[#0B1426]">https://www.unikorn360.com</span>,{' '}
                <span className="font-mono text-[#0B1426]">{BUSINESS_INFO.phone}</span>, and{' '}
                <span className="font-mono text-[#0B1426]">{BUSINESS_INFO.email}</span> as the sole
                authoritative verification channels.
              </p>
            )}
          </div>

          <div className="bg-white border border-[#E4DFD5] rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0B1426]">
              07. Official Legal &amp; Trust Policies
            </h2>
            <ul className="space-y-2 text-sm text-[#263449]">
              {[
                { path: '/privacy-policy', label: 'Privacy Policy (DPDP Act 2023)' },
                { path: '/terms', label: 'Terms of Service' },
                { path: '/disclaimer', label: 'Legal, Advisory & AI Disclaimer' },
                { path: '/cookie-policy', label: 'Cookie & Storage Policy' },
                { path: '/refund-policy', label: 'Refund & Engagement Policy' },
                { path: '/security', label: 'Security & Responsible Disclosure' },
                { path: '/faq', label: 'Enterprise FAQ Hub' }
              ].map((doc) => (
                <li key={doc.path}>
                  <a
                    href={doc.path}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(doc.path);
                    }}
                    className="hover:text-[#A57C35] underline decoration-[#E4DFD5] underline-offset-4 transition-colors"
                  >
                    {doc.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Sections 12 & 13: Independent Brand Distinction & Reporting Brand Confusion */}
        <section
          aria-labelledby="section-distinction"
          className="pt-12 border-t border-[#E4DFD5] grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          <div className="lg:col-span-7 bg-white border border-[#E4DFD5] rounded-xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-[#0B1426]">
              <ShieldCheck className="w-5 h-5 text-[#A57C35]" aria-hidden="true" />
              <h2 id="section-distinction" className="text-xl font-bold tracking-tight">
                08. Independent Brand Distinction Notice
              </h2>
            </div>
            <p className="text-sm text-[#263449] leading-relaxed">
              <strong className="text-[#0B1426]">UNIKORN360 Business Intelligence</strong> is an
              independent technology, custom software, cybersecurity, AI automation, and MSME
              advisory proprietorship registered in Vaniyambadi, Tamil Nadu under GSTIN{' '}
              <span className="font-mono">{BUSINESS_INFO.gstin}</span>.
            </p>
            <p className="text-sm text-[#526176] leading-relaxed">
              We are <strong className="text-[#0B1426]">not affiliated</strong> with any third-party
              marketing agency, unrelated corporate entity, or similarly named website operating
              outside <span className="font-mono text-[#0B1426]">unikorn360.com</span>. Clients
              evaluating proposals or digital services should always verify our domain, phone
              number, and GSTIN directly from this page.
            </p>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E4DFD5] rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1426] tracking-tight">
              09. Report Brand Confusion or Impersonation
            </h2>
            <p className="text-sm text-[#526176] leading-relaxed">
              If you encounter a website, quotation, or message misrepresenting itself as
              UNIKORN360 Business Intelligence, please email our Grievance Officer with the URL,
              date observed, and supporting screenshot.
            </p>
            <div className="space-y-2 text-sm">
              <a
                href={`mailto:${BUSINESS_INFO.email}?subject=UNIKORN360%20Brand%20Verification%20Report`}
                className="flex items-center gap-2 font-mono text-xs text-[#0B1426] hover:text-[#A57C35]"
              >
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{BUSINESS_INFO.email}</span>
              </a>
              <a
                href={`tel:${BUSINESS_INFO.phoneRaw}`}
                className="flex items-center gap-2 font-mono text-xs text-[#0B1426] hover:text-[#A57C35]"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {BUSINESS_INFO.phone} ({BUSINESS_INFO.founder})
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Section 14: Brand Verification & Confusion FAQ */}
        <section aria-labelledby="section-faq" className="pt-12 border-t border-[#E4DFD5] space-y-6">
          <div className="max-w-2xl">
            <h2 id="section-faq" className="text-2xl font-bold text-[#0B1426] tracking-tight">
              10. Brand Verification Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-[#526176]">
              Direct answers to help buyers, partners, and reviewers verify UNIKORN360 Business
              Intelligence.
            </p>
          </div>

          <div className="bg-white border border-[#E4DFD5] rounded-xl divide-y divide-[#E4DFD5]">
            {BRAND_VERIFICATION_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              const panelId = `brand-faq-panel-${idx}`;
              const btnId = `brand-faq-btn-${idx}`;
              return (
                <div key={faq.question}>
                  <h3>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF8F4] transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-[#0B1426]">{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#526176] shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    hidden={!isOpen}
                    className="px-6 pb-5 text-sm text-[#526176] leading-relaxed max-w-[72ch]"
                  >
                    {faq.answer}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 15: Single Primary Verification & Advisory CTA */}
        <section
          aria-labelledby="section-cta"
          className="bg-[#0B1426] text-white rounded-xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
        >
          <div className="max-w-2xl space-y-2">
            <h2 id="section-cta" className="text-2xl font-bold tracking-tight">
              Need to Verify a Quotation or Speak with Our Advisory Desk?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Connect directly with {BUSINESS_INFO.founder} and the official UNIKORN360 Business
              Intelligence team for proposal verification, software demos, or custom systems
              scoping.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenReviewModal('Official Brand Verification / Project Enquiry')}
              className="px-5 py-3 bg-[#C49A36] hover:bg-[#b58c2e] text-[#0B1426] font-bold text-xs rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Contact Official Advisory Desk</span>
            </button>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact');
              }}
              className="px-4 py-3 border border-slate-600 hover:border-slate-400 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              View Office Details
            </a>
          </div>
        </section>
      </main>
    </div>
  );
};
