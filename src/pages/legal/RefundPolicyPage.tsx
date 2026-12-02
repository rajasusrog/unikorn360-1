import React from 'react';
import { BUSINESS_INFO } from '../../data/servicesData';
import { LegalDocumentLayout, LegalSection } from './LegalDocumentLayout';

interface RefundPolicyPageProps {
  onNavigate: (path: string) => void;
}

export const RefundPolicyPage: React.FC<RefundPolicyPageProps> = ({ onNavigate }) => {
  const sections: LegalSection[] = [
    {
      id: 'written-quotation-terms',
      heading: 'Milestone-Based Professional Services',
      body: (
        <>
          <p>
            All custom agency engagements—including websites, e-commerce systems, custom SaaS applications,
            cybersecurity audits, AI workflow automation, marketing retainers, and business documentation—are executed
            against an itemized written quotation and milestone schedule agreed upon before commencement.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Before Work Commences:</strong> If a client cancels in writing before discovery, design, or
              technical provisioning begins, any unutilized advance (less documented administrative or payment-gateway
              charges) is eligible for refund.
            </li>
            <li>
              <strong>In-Progress Milestones:</strong> Once engineering, research, drafting, or campaign execution has
              commenced for a milestone, fees attributable to completed or delivered work phases are non-refundable.
              Remaining unearned future milestones are not billed upon formal written cancellation.
            </li>
          </ul>
        </>
      )
    },
    {
      id: 'pass-through-costs',
      heading: 'Non-Refundable Third-Party & Statutory Pass-Through Costs',
      body: (
        <p>
          Direct third-party expenses incurred on a client&apos;s behalf—including domain registrations, cloud hosting
          infrastructure, third-party SaaS/API credits, paid advertising budgets remitted to ad platforms, and
          government/statutory filing fees—are governed by the respective third party&apos;s policies and are
          non-refundable once disbursed.
        </p>
      )
    },
    {
      id: 'saas-products',
      heading: 'Standalone Software Subscriptions',
      body: (
        <p>
          Subscriptions for <strong>InvoicePro360</strong>, <strong>Deeds360</strong>, <strong>Property360</strong>,
          and <strong>Advocate360</strong> may be cancelled prior to the next renewal cycle to prevent future billing.
          In the event of an accidental duplicate payment or verified billing error, please write to us within{' '}
          <strong>7 business days</strong> of the transaction with your payment reference for prompt verification and
          reversal.
        </p>
      )
    },
    {
      id: 'creator-network-zero-fee',
      heading: 'Creator Network (Free Registration)',
      body: (
        <p>
          Registration for the UNIKORN360 Creator Network is completely free. UNIKORN360 does not charge creators any
          onboarding or listing fee.
        </p>
      )
    },
    {
      id: 'refund-process',
      heading: 'Requesting a Billing Review or Refund',
      body: (
        <p>
          To request a billing review, cancellation, or eligible refund, email{' '}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]">
            {BUSINESS_INFO.email}
          </a>{' '}
          with your quotation or GST invoice number and payment receipt. Approved refunds are processed back to the
          original payment method or verified client bank account within 7 to 14 business days.
        </p>
      )
    }
  ];

  return (
    <LegalDocumentLayout
      slug="/refund-policy"
      eyebrow="Commercial Clarity"
      title="Refund & Engagement Policy"
      seoTitle="Refund & Engagement Policy | UNIKORN360 Business Intelligence"
      seoDescription="Clear milestone refund, cancellation, third-party pass-through, and SaaS billing policy for UNIKORN360 Business Intelligence."
      summary="Transparent commercial terms covering milestone-based agency projects, third-party pass-through costs, and standalone software subscriptions."
      lastReviewed="December 2026"
      sections={sections}
      onNavigate={onNavigate}
    />
  );
};
