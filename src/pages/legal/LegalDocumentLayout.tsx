import React from 'react';
import { ShieldCheck, Mail, Phone, MapPin, FileText, ArrowRight } from 'lucide-react';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { SEOHead } from '../../components/SEOHead';
import { BUSINESS_INFO } from '../../data/servicesData';
import { CANONICAL_ORIGIN } from '../../lib/seo';

export interface LegalSection {
  id: string;
  heading: string;
  body: React.ReactNode;
}

interface LegalDocumentLayoutProps {
  slug: string;
  eyebrow: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  summary: string;
  lastReviewed: string;
  sections: LegalSection[];
  onNavigate: (path: string) => void;
}

const LEGAL_NAV_LINKS = [
  { path: '/privacy-policy', label: 'Privacy Policy (DPDP Act 2023)' },
  { path: '/terms', label: 'Terms of Service' },
  { path: '/disclaimer', label: 'Legal, Advisory & AI Disclaimer' },
  { path: '/cookie-policy', label: 'Cookie & Storage Policy' },
  { path: '/refund-policy', label: 'Refund & Engagement Policy' },
  { path: '/security', label: 'Security & Responsible Disclosure' },
  { path: '/faq', label: 'Enterprise FAQ Hub' }
];

export const LegalDocumentLayout: React.FC<LegalDocumentLayoutProps> = ({
  slug,
  eyebrow,
  title,
  seoTitle,
  seoDescription,
  summary,
  lastReviewed,
  sections,
  onNavigate
}) => {
  const canonicalPath = slug.startsWith('/') ? slug : `/${slug}`;
  const canonicalUrl = `${CANONICAL_ORIGIN}${canonicalPath}`;

  return (
    <main className="bg-[#F6F5F1] min-h-screen pb-20">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        canonicalUrl={canonicalUrl}
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              '@id': `${canonicalUrl}#webpage`,
              url: canonicalUrl,
              name: title,
              description: seoDescription,
              isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
              publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` }
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${CANONICAL_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: title, item: canonicalUrl }
              ]
            }
          ]
        }}
      />

      <Breadcrumbs items={[{ label: title }]} onNavigate={onNavigate} />

      {/* Header Band */}
      <section className="bg-[#0B1426] text-white border-b border-[#1E3153]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B05B] mb-3">
            {eyebrow}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white max-w-4xl leading-tight">
            {title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#C7D1E0] max-w-3xl leading-relaxed">
            {summary}
          </p>
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A7B5CB]">
            <span>Entity: <strong className="text-white">{BUSINESS_INFO.brand}</strong> (Sole Proprietorship)</span>
            <span>GSTIN: <strong className="text-white">{BUSINESS_INFO.gstin}</strong></span>
            <span>Last Reviewed: <strong className="text-white">{lastReviewed}</strong></span>
          </div>
        </div>
      </section>

      {/* Document Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary Legal Body */}
          <article className="lg:col-span-8 bg-white border border-[#E4DFD5] rounded-xl p-6 sm:p-10 shadow-xs space-y-10">
            {sections.map((section, idx) => (
              <section
                key={section.id}
                id={section.id}
                className={idx > 0 ? 'pt-8 border-t border-[#EFECE5] scroll-mt-24' : 'scroll-mt-24'}
              >
                <h2 className="text-xl sm:text-2xl font-bold text-[#0B1426] tracking-tight mb-4">
                  {idx + 1}. {section.heading}
                </h2>
                <div className="space-y-4 text-sm sm:text-[15px] text-[#334155] leading-relaxed">
                  {section.body}
                </div>
              </section>
            ))}
          </article>

          {/* Sticky Governance Sidebar */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Table of Contents */}
            <div className="bg-white border border-[#E4DFD5] rounded-xl p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B1426] mb-3">
                <FileText className="w-4 h-4 text-[#C49A36]" />
                <span>Contents</span>
              </div>
              <nav aria-label="Document sections">
                <ol className="space-y-2 text-xs text-[#526176]">
                  {sections.map((section, idx) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="hover:text-[#0B1426] hover:underline transition-colors block py-0.5"
                      >
                        {idx + 1}. {section.heading}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>

            {/* Verified Business Entity & Grievance Officer */}
            <div className="bg-[#0B1426] text-white border border-[#1E3153] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D4B05B]">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Legal Identity</span>
              </div>
              <div className="space-y-2.5 text-xs text-[#C7D1E0] leading-relaxed">
                <p>
                  <strong className="text-white">{BUSINESS_INFO.brand}</strong><br />
                  Sole Proprietorship · Proprietor &amp; Grievance Officer:{' '}
                  <strong className="text-white">{BUSINESS_INFO.founder}</strong>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#D4B05B] shrink-0 mt-0.5" />
                  <span>{BUSINESS_INFO.address.full}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#D4B05B] shrink-0" />
                  <a href={`tel:${BUSINESS_INFO.phoneRaw}`} className="text-white hover:text-[#D4B05B] hover:underline font-medium">
                    {BUSINESS_INFO.phone}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#D4B05B] shrink-0" />
                  <a href={`mailto:${BUSINESS_INFO.email}`} className="text-white hover:text-[#D4B05B] hover:underline font-medium break-all">
                    {BUSINESS_INFO.email}
                  </a>
                </p>
                <p className="pt-2 border-t border-white/10 text-[11px] text-[#A7B5CB]">
                  GSTIN: <strong className="text-white">{BUSINESS_INFO.gstin}</strong>
                </p>
              </div>
            </div>

            {/* Related Governance Documents */}
            <div className="bg-white border border-[#E4DFD5] rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1426] mb-3">
                Governance &amp; Trust Center
              </h3>
              <ul className="space-y-1.5 text-xs">
                {LEGAL_NAV_LINKS.map((item) => {
                  const isActive = item.path === canonicalPath;
                  return (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.path);
                        }}
                        className={`flex items-center justify-between py-1.5 px-2.5 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-[#0B1426] text-white font-semibold'
                            : 'text-[#526176] hover:bg-[#F6F5F1] hover:text-[#0B1426]'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
