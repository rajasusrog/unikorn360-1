import React from 'react';
import { BUSINESS_INFO } from '../../data/servicesData';
import { LegalDocumentLayout, LegalSection } from './LegalDocumentLayout';

interface DisclaimerPageProps {
  onNavigate: (path: string) => void;
}

export const DisclaimerPage: React.FC<DisclaimerPageProps> = ({ onNavigate }) => {
  const sections: LegalSection[] = [
    {
      id: 'not-a-law-firm',
      heading: 'Not a Law Firm or Legal Practice (Deeds360, Property360 & Advocate360)',
      body: (
        <>
          <p>
            <strong>{BUSINESS_INFO.brand}</strong> is a technology, software engineering, and business intelligence
            enterprise. We are <strong>not</strong> a law firm, advocate chamber, or legal practice regulated under the
            Advocates Act, 1961, and we do not provide legal representation or formal legal opinions.
          </p>
          <p>
            Our standalone software products—including <strong>Deeds360</strong>, <strong>Property360</strong>, and{' '}
            <strong>Advocate360</strong>—are productivity, drafting-assistance, and workflow management tools designed
            for professionals and organizations. Any generated draft, checklist, valuation workflow, or case record
            must be independently verified by a qualified advocate, licensed document writer, or authorized statutory
            professional before execution, filing, or sub-registrar registration.
          </p>
        </>
      )
    },
    {
      id: 'not-ca-bank-nbfc',
      heading: 'Not a Chartered Accountant, Bank, NBFC, or Government Agency',
      body: (
        <>
          <p>
            Under our Business Setup &amp; Documentation and Research &amp; Business Strategy divisions, we assist
            businesses with project documentation, Detailed Project Reports (DPRs), registration coordination, and
            process readiness.
          </p>
          <p>
            UNIKORN360 is <strong>not</strong> a Chartered Accountant firm, bank, Non-Banking Financial Company (NBFC),
            or government department. Final statutory tax filings, audit certifications, bank loan underwriting,
            credit sanctions, and government subsidy approvals (such as MSME, PMEGP, NEEDS, or state industrial
            schemes) are determined solely by qualified statutory practitioners, lending institutions, and respective
            government authorities based on their independent eligibility criteria.
          </p>
        </>
      )
    },
    {
      id: 'ai-receptionist-notice',
      heading: 'AI Website Receptionist & Automated Responses',
      body: (
        <p>
          Our website includes an automated AI Website Receptionist intended to help visitors explore our six service
          divisions, four standalone software products, and Creator Network. Automated responses are informational
          summaries and may occasionally omit project-specific nuances. AI chat outputs do not constitute formal
          quotations, legal advice, tax guidance, or contractual commitments. All formal engagements require direct
          confirmation and written documentation from our team.
        </p>
      )
    },
    {
      id: 'illustrative-prototypes',
      heading: 'Illustrative Dashboards, Case Examples & Resource Guides',
      body: (
        <p>
          Interactive dashboard previews (such as the Business Intelligence Control Center demonstration), example
          solution blueprints, and regulatory articles published in our{' '}
          <a
            href="/resources"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/resources');
            }}
            className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]"
          >
            Resources &amp; Guides
          </a>{' '}
          section use representative structures and general educational commentary. They do not guarantee specific
          revenue increases, marketing returns, or regulatory approval timelines for any particular business.
        </p>
      )
    },
    {
      id: 'external-links',
      heading: 'Third-Party Portals & External Links',
      body: (
        <p>
          References to government portals, third-party platforms, payment gateways, or cloud providers are provided
          for convenience. {BUSINESS_INFO.brand} has no control over the availability, policies, or statutory updates
          published by external government or commercial websites.
        </p>
      )
    }
  ];

  return (
    <LegalDocumentLayout
      slug="/disclaimer"
      eyebrow="Professional & Technical Boundaries"
      title="Legal, Advisory & AI Disclaimer"
      seoTitle="Legal, Advisory & AI Disclaimer | UNIKORN360 Business Intelligence"
      seoDescription="Important legal-tech, financial documentation, DPR/subsidy, and AI Receptionist disclaimers for UNIKORN360 Business Intelligence, Deeds360, Property360, and Advocate360."
      summary="Clear scope boundaries clarifying the informational and software-utility nature of UNIKORN360 legal-tech products, documentation advisory, and AI assistant."
      lastReviewed="December 2026"
      sections={sections}
      onNavigate={onNavigate}
    />
  );
};
