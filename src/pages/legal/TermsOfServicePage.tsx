import React from 'react';
import { BUSINESS_INFO } from '../../data/servicesData';
import { LegalDocumentLayout, LegalSection } from './LegalDocumentLayout';

interface TermsOfServicePageProps {
  onNavigate: (path: string) => void;
}

export const TermsOfServicePage: React.FC<TermsOfServicePageProps> = ({ onNavigate }) => {
  const sections: LegalSection[] = [
    {
      id: 'acceptance',
      heading: 'Acceptance of Terms',
      body: (
        <>
          <p>
            By accessing or using <strong>https://www.unikorn360.com</strong> or any associated web portals operated by{' '}
            <strong>{BUSINESS_INFO.brand}</strong> (Sole Proprietorship, Proprietor: <strong>{BUSINESS_INFO.founder}</strong>,
            GSTIN: <strong>{BUSINESS_INFO.gstin}</strong>), you agree to comply with these Terms of Service and all
            applicable laws of India. If you do not agree with these terms, please discontinue use of the website.
          </p>
        </>
      )
    },
    {
      id: 'written-quotation-precedence',
      heading: 'Services, Quotations & Binding Scope',
      body: (
        <>
          <p>
            Service descriptions, illustrative workflows, typical timelines, and resource guides published on this
            website are provided for general business evaluation only. They do not constitute a binding offer,
            warranty, or fixed-price contract.
          </p>
          <p>
            All professional engagements—including website development, custom SaaS engineering, cybersecurity audits,
            digital marketing, creator campaigns, AI automation, research, and business setup documentation—are
            governed exclusively by a written Scope of Work (SOW), itemized commercial quotation, or signed service
            agreement issued by {BUSINESS_INFO.brand}.
          </p>
        </>
      )
    },
    {
      id: 'standalone-software',
      heading: 'Standalone Software Products',
      body: (
        <p>
          UNIKORN360 operates standalone web applications hosted on dedicated subdomains:{' '}
          <strong>InvoicePro360</strong> (<code>invoicepro360.unikorn360.com</code>), <strong>Deeds360</strong> (
          <code>deeds360.unikorn360.com</code>), <strong>Property360</strong> (<code>property360.unikorn360.com</code>),
          and <strong>Advocate360</strong> (<code>advocate360.unikorn360.com</code>). Use of each product is subject
          to its specific subscription plan, account credentials, acceptable use obligations, and our{' '}
          <a
            href="/disclaimer"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/disclaimer');
            }}
            className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]"
          >
            Legal &amp; Advisory Disclaimer
          </a>
          .
        </p>
      )
    },
    {
      id: 'creator-network-terms',
      heading: 'UNIKORN360 Creator Network',
      body: (
        <p>
          Registration for the UNIKORN360 Creator Network is free of charge. Submitting an application does not
          guarantee immediate campaign allocation. Selected creators receive written campaign briefs specifying content
          deliverables, usage rights, timelines, and payout terms prior to production. Applicants affirm that all
          uploaded portfolio samples and profile details are authentic and free of third-party copyright infringement.
        </p>
      )
    },
    {
      id: 'intellectual-property-anti-scraping',
      heading: 'Intellectual Property & Anti-Scraping Policy',
      body: (
        <>
          <p>
            All text, service frameworks, software interfaces, graphics, brand marks, structured catalogs, and source
            code on this website are the intellectual property of {BUSINESS_INFO.brand} or its respective licensors.
          </p>
          <p>
            Except for standard search indexing and citation permitted by our <code>robots.txt</code> policy for
            verified search engines and AI search crawlers, you may not:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Deploy automated scrapers, harvesters, headless browsers, or bots to bulk-extract website content or API responses.</li>
            <li>Harvest UNIKORN360 pages, guides, or service catalogs to train commercial machine-learning or LLM foundation models.</li>
            <li>Attempt to bypass rate limits, Cloudflare Turnstile challenges, authentication boundaries, or probe internal endpoints.</li>
            <li>Reproduce, frame, mirror, or resell our brand identity, guides, or UI assets without prior written consent.</li>
          </ul>
        </>
      )
    },
    {
      id: 'limitation-of-liability',
      heading: 'Disclaimers & Limitation of Liability',
      body: (
        <p>
          This website is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. To the maximum
          extent permitted under Indian law, {BUSINESS_INFO.brand} shall not be liable for any indirect, incidental,
          consequential, or special damages arising out of your browsing of this website, reliance on general
          informational articles or AI Receptionist summaries, or temporary network interruptions. Liability for paid
          client engagements is governed solely by the corresponding written contract.
        </p>
      )
    },
    {
      id: 'governing-law',
      heading: 'Governing Law & Jurisdiction',
      body: (
        <p>
          These Terms of Service are governed by and construed in accordance with the laws of India. Any dispute
          arising out of or relating to these terms or your use of this website shall be subject to the exclusive
          jurisdiction of the competent courts in <strong>Tirupathur District, Tamil Nadu</strong> and the{' '}
          <strong>High Court of Judicature at Madras</strong>.
        </p>
      )
    }
  ];

  return (
    <LegalDocumentLayout
      slug="/terms"
      eyebrow="Website & Commercial Governance"
      title="Terms of Service"
      seoTitle="Terms of Service | UNIKORN360 Business Intelligence"
      seoDescription="Terms of Service governing access to unikorn360.com, agency quotations, standalone software applications, Creator Network, anti-scraping rules, and Indian jurisdiction."
      summary="Conditions governing use of UNIKORN360 websites, intellectual property, anti-scraping protections, commercial quotations, and Indian legal jurisdiction."
      lastReviewed="December 2026"
      sections={sections}
      onNavigate={onNavigate}
    />
  );
};
