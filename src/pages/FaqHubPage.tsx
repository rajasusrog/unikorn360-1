import React, { useState } from 'react';
import { ChevronDown, ArrowRight, MessageSquare, HelpCircle } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SEOHead } from '../components/SEOHead';
import { BUSINESS_INFO } from '../data/servicesData';
import { CANONICAL_ORIGIN } from '../lib/seo';

interface FaqHubPageProps {
  onNavigate: (path: string) => void;
  onOpenReviewModal: (prefill?: string) => void;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface FaqCategory {
  id: string;
  title: string;
  description: string;
  items: FaqEntry[];
}

export const ENTERPRISE_FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'services-and-divisions',
    title: 'Agency Services & Six Divisions',
    description: 'How UNIKORN360 structures technical builds, advisory, and growth engagements.',
    items: [
      {
        question: 'What services does UNIKORN360 Business Intelligence provide?',
        answer:
          'UNIKORN360 operates six specialized service divisions: (1) Websites & Software, (2) Security & Maintenance, (3) Marketing & Creator Campaigns, (4) AI, Automation & Business Systems, (5) Research & Business Strategy, and (6) Business Setup & Documentation.'
      },
      {
        question: 'Do you work only in Vaniyambadi and Tamil Nadu, or across India?',
        answer:
          'Our registered office is in Vaniyambadi, Tirupathur District, Tamil Nadu, and we serve MSMEs, manufacturing units, retail brands, legal/property professionals, and enterprises across Tamil Nadu and pan-India via online consultations and structured remote delivery.'
      },
      {
        question: 'Can we combine multiple divisions into a single project?',
        answer:
          'Yes. Many clients combine Websites & Software with Security & Maintenance, AI Workflow Automation, or Business Setup & Documentation under a single unified scope of work and project timeline.'
      }
    ]
  },
  {
    id: 'quotations-and-engagement',
    title: 'Quotations, Timelines & Commercial Terms',
    description: 'How scoping, written quotations, GST invoicing, and milestone execution work.',
    items: [
      {
        question: 'How do we receive a commercial quotation for a project?',
        answer:
          'Share your requirements via our Contact page, project enquiry form, or WhatsApp (+91 98848 24360). After an initial discovery review, we issue a written Scope of Work and itemized commercial quotation before any work begins.'
      },
      {
        question: 'Does UNIKORN360 issue GST-compliant invoices?',
        answer: `Yes. UNIKORN360 Business Intelligence is a GST-registered Indian sole proprietorship (GSTIN: ${BUSINESS_INFO.gstin}) and issues GST-compliant commercial invoices for all paid services and software engagements.`
      },
      {
        question: 'How are cancellations and refunds handled?',
        answer:
          'Engagements are structured around written milestones. Unutilized advances prior to work commencement are refundable subject to documented processing costs, while completed milestones and disbursed third-party pass-through costs (such as domains, hosting, or government fees) are non-refundable. Full details appear on our Refund & Engagement Policy page.'
      }
    ]
  },
  {
    id: 'software-products',
    title: 'Standalone Software Products',
    description: 'Questions about InvoicePro360, Deeds360, Property360, and Advocate360.',
    items: [
      {
        question: 'How are UNIKORN360 standalone software products different from agency services?',
        answer:
          'InvoicePro360, Deeds360, Property360, and Advocate360 are ready-to-use web applications hosted on dedicated unikorn360.com subdomains. Agency services, by contrast, are custom projects built or managed specifically for your business.'
      },
      {
        question: 'Do Deeds360, Property360, or Advocate360 replace a qualified advocate or legal advisor?',
        answer:
          'No. UNIKORN360 is a technology and software firm, not a law firm. Our legal-tech and property workflow products assist with structured drafting, document organization, and practice workflows; all legal documents must be verified by a qualified advocate or authorized professional before execution or registration.'
      }
    ]
  },
  {
    id: 'creator-network',
    title: 'UNIKORN360 Creator Network',
    description: 'Registration, campaign briefs, and payouts for Tamil digital creators.',
    items: [
      {
        question: 'Is there any fee to join the UNIKORN360 Creator Network?',
        answer:
          'No. Creator registration is 100% free. Eligible Tamil UGC, nano, micro, and established creators across all districts can apply online without paying any onboarding or listing charge.'
      },
      {
        question: 'How are creators selected and paid for brand campaigns?',
        answer:
          'Our review team evaluates submitted applications and portfolio links for brand fit. When a client campaign matches your niche and region, we share a written campaign brief with clear deliverables and payout terms prior to production.'
      }
    ]
  },
  {
    id: 'privacy-and-security',
    title: 'Data Privacy, Security & Compliance',
    description: 'How we protect client information under India’s DPDP Act 2023.',
    items: [
      {
        question: 'How does UNIKORN360 protect personal data submitted through forms or the Creator Network?',
        answer:
          'We enforce HTTPS/HSTS encryption, Cloudflare edge WAF and Turnstile bot protection, Role-Based Access Control (RBAC), Row-Level Security (RLS), and private time-limited signed URLs for uploaded creator media. We never sell personal data to third-party brokers.'
      },
      {
        question: 'How can I request data correction, erasure, or report a security issue?',
        answer: `You can contact our Proprietor and Grievance Officer, ${BUSINESS_INFO.founder}, directly at ${BUSINESS_INFO.email} or ${BUSINESS_INFO.phone}. Security researchers may also follow our RFC 9116 disclosure policy at /.well-known/security.txt.`
      }
    ]
  }
];

export const ALL_ENTERPRISE_FAQS: FaqEntry[] = ENTERPRISE_FAQ_CATEGORIES.flatMap((c) => c.items);

export const FaqHubPage: React.FC<FaqHubPageProps> = ({ onNavigate, onOpenReviewModal }) => {
  const [openKey, setOpenKey] = useState<string>('services-and-divisions-0');
  const canonicalUrl = `${CANONICAL_ORIGIN}/faq`;

  return (
    <main className="bg-[#F6F5F1] min-h-screen pb-20">
      <SEOHead
        title="Frequently Asked Questions (FAQ) | UNIKORN360 Business Intelligence"
        description="Answers to common questions about UNIKORN360's six service divisions, GST quotations, InvoicePro360, Deeds360, Property360, Advocate360, Creator Network, and DPDP privacy."
        canonicalUrl={canonicalUrl}
        schema={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'FAQPage',
              '@id': `${canonicalUrl}#faqpage`,
              url: canonicalUrl,
              name: 'UNIKORN360 Business Intelligence — Frequently Asked Questions',
              mainEntity: ALL_ENTERPRISE_FAQS.map((faq) => ({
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
                { '@type': 'ListItem', position: 2, name: 'FAQ', item: canonicalUrl }
              ]
            }
          ]
        }}
      />

      <Breadcrumbs items={[{ label: 'Frequently Asked Questions' }]} onNavigate={onNavigate} />

      {/* Header Band */}
      <section className="bg-[#0B1426] text-white border-b border-[#1E3153]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4B05B] mb-3">
            Client &amp; Partner Support
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white max-w-4xl leading-tight">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#C7D1E0] max-w-3xl leading-relaxed">
            Clear answers on how UNIKORN360 Business Intelligence scopes projects, delivers standalone software,
            manages creator campaigns, and safeguards client data.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Categories & Accordions */}
          <div className="lg:col-span-8 space-y-8">
            {ENTERPRISE_FAQ_CATEGORIES.map((category) => (
              <section
                key={category.id}
                id={category.id}
                className="bg-white border border-[#E4DFD5] rounded-xl p-6 sm:p-8 shadow-xs scroll-mt-24"
              >
                <div className="mb-5">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#0B1426] tracking-tight">
                    {category.title}
                  </h2>
                  <p className="text-sm text-[#526176] mt-1">{category.description}</p>
                </div>

                <div className="divide-y divide-[#EFECE5] border-t border-[#EFECE5]">
                  {category.items.map((item, idx) => {
                    const key = `${category.id}-${idx}`;
                    const isOpen = openKey === key;
                    return (
                      <div key={key} className="py-4">
                        <button
                          type="button"
                          onClick={() => setOpenKey(isOpen ? '' : key)}
                          aria-expanded={isOpen}
                          className="w-full flex items-start justify-between gap-4 text-left cursor-pointer group"
                        >
                          <span className="text-sm sm:text-base font-semibold text-[#0B1426] group-hover:text-[#214E78] transition-colors">
                            {item.question}
                          </span>
                          <ChevronDown
                            className={`w-5 h-5 text-[#C49A36] shrink-0 mt-0.5 transition-transform duration-200 ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-3 text-sm text-[#334155] leading-relaxed pr-6">
                            {item.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Sidebar Navigation & Direct Consultation */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E4DFD5] rounded-xl p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B1426] mb-3">
                <HelpCircle className="w-4 h-4 text-[#C49A36]" />
                <span>Topics</span>
              </div>
              <ul className="space-y-2 text-xs text-[#526176]">
                {ENTERPRISE_FAQ_CATEGORIES.map((category) => (
                  <li key={category.id}>
                    <a
                      href={`#${category.id}`}
                      className="hover:text-[#0B1426] hover:underline block py-0.5"
                    >
                      {category.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#0B1426] text-white border border-[#1E3153] rounded-xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-white">Need a tailored written scope?</h3>
              <p className="text-xs text-[#C7D1E0] leading-relaxed">
                Speak directly with our team to review your technical, compliance, or software requirements.
              </p>
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenReviewModal('FAQ Page Project Consultation')}
                  className="w-full px-4 py-2.5 bg-[#C49A36] hover:bg-[#B0882C] text-[#0B1426] font-semibold text-xs rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Discuss Your Project</span>
                </button>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/contact');
                  }}
                  className="w-full px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-xs rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Go to Contact Page</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
