import React from 'react';
import { BUSINESS_INFO } from '../../data/servicesData';
import { LegalDocumentLayout, LegalSection } from './LegalDocumentLayout';

interface PrivacyPolicyPageProps {
  onNavigate: (path: string) => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onNavigate }) => {
  const sections: LegalSection[] = [
    {
      id: 'scope-and-fiduciary',
      heading: 'Scope & Data Fiduciary Identity',
      body: (
        <>
          <p>
            This Privacy Policy explains how <strong>{BUSINESS_INFO.brand}</strong> (operated as a registered Indian
            Sole Proprietorship under Proprietor <strong>{BUSINESS_INFO.founder}</strong>, GSTIN{' '}
            <strong>{BUSINESS_INFO.gstin}</strong>) collects, uses, stores, protects, and disposes of personal data
            when you browse <strong>https://www.unikorn360.com</strong>, submit a project or service enquiry, interact
            with our on-site AI Website Receptionist, register for the UNIKORN360 Creator Network, or access our
            standalone software applications (<strong>InvoicePro360</strong>, <strong>Deeds360</strong>,{' '}
            <strong>Property360</strong>, and <strong>Advocate360</strong>).
          </p>
          <p>
            This notice is published in accordance with India&apos;s{' '}
            <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and the{' '}
            <strong>Information Technology Act, 2000</strong> (including the Reasonable Security Practices and
            Procedures and Sensitive Personal Data or Information Rules).
          </p>
        </>
      )
    },
    {
      id: 'categories-of-data',
      heading: 'Categories of Personal Data We Collect',
      body: (
        <>
          <p>We collect only the personal data reasonably necessary for the specific purpose you initiate:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Business &amp; Project Enquiries:</strong> Full name, phone or WhatsApp number, email address,
              company or organization name, service division of interest, and project description submitted through our
              contact form, quotation modals, or AI Receptionist enquiry handoff.
            </li>
            <li>
              <strong>Creator Network Applications:</strong> Full name, age confirmation (18+), contact details, Tamil
              Nadu district/city, social media profile links, portfolio links, content niche, sample media uploads, and
              payout details (only when selected and onboarded for paid brand assignments).
            </li>
            <li>
              <strong>AI Website Receptionist Sessions:</strong> Conversation messages you enter, session identifier
              tokens, and the page path from which you started the session so our assistant can provide relevant
              service guidance and route enquiries.
            </li>
            <li>
              <strong>Technical &amp; Anti-Abuse Telemetry:</strong> Server-side security metadata such as truncated
              or hashed client IP addresses for rate limiting, Cloudflare Turnstile verification tokens, HTTP user-agent
              headers, and error logs needed to prevent spam, automated scraping, and denial-of-service attacks.
            </li>
          </ul>
        </>
      )
    },
    {
      id: 'purpose-and-basis',
      heading: 'How We Use Your Personal Data',
      body: (
        <ul className="list-disc pl-5 space-y-2">
          <li>Respond to project consultations, prepare written scopes of work, and issue GST-compliant quotations.</li>
          <li>Evaluate Creator Network applications, shortlist creators for brand campaigns, and process agreed creator payouts.</li>
          <li>Operate, secure, and troubleshoot our public website, APIs, and standalone SaaS web applications.</li>
          <li>Prevent automated abuse, credential stuffing, bulk scraping, and fraudulent form submissions.</li>
          <li>Comply with statutory obligations under Indian GST, accounting, taxation, and cybersecurity laws.</li>
        </ul>
      )
    },
    {
      id: 'processors-and-sharing',
      heading: 'Infrastructure Sub-Processors & Disclosures',
      body: (
        <>
          <p>
            <strong>We do not sell, rent, or trade your personal data to third-party data brokers or advertisers.</strong>{' '}
            We share limited data strictly with vetted technical service providers necessary to deliver our services:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Cloudflare, Inc.:</strong> Edge content delivery, TLS encryption, Web Application Firewall (WAF),
              Pages Functions execution, and Turnstile bot verification.
            </li>
            <li>
              <strong>Supabase, Inc.:</strong> Managed PostgreSQL database, Row-Level Security (RLS), authentication
              for authorized administrators, and private object storage for Creator Network media uploads.
            </li>
            <li>
              <strong>Conversational AI Inference Gateway:</strong> Processes visitor questions submitted to the on-site
              AI Receptionist solely to generate service-oriented replies. Please avoid sharing sensitive personal
              identifiers (such as Aadhaar, PAN, or banking credentials) inside the public chat widget.
            </li>
            <li>
              <strong>WhatsApp / Direct Telephony:</strong> Used only when you voluntarily initiate a WhatsApp message
              or request a callback on {BUSINESS_INFO.phone}.
            </li>
          </ul>
        </>
      )
    },
    {
      id: 'retention-and-security',
      heading: 'Data Retention Schedule & Security Safeguards',
      body: (
        <>
          <p>
            We retain personal data only for the duration required to deliver the stated purpose or satisfy Indian
            statutory record-keeping obligations, aligned with India&apos;s DPDP Act, 2023 and the DPDP Rules, 2025
            phased implementation schedule (operational safeguards maintained ahead of the May 13, 2027 Phase III
            compliance deadline):
          </p>
          <div className="overflow-x-auto border border-[#E4DFD5] rounded-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#F6F5F1] text-[#0B1426]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold border-b border-[#E4DFD5]">Record Category</th>
                  <th className="py-2.5 px-3 font-semibold border-b border-[#E4DFD5]">Retention Period</th>
                  <th className="py-2.5 px-3 font-semibold border-b border-[#E4DFD5]">Disposal / Erasure Trigger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD5] text-[#263449]">
                <tr>
                  <td className="py-2.5 px-3 font-medium">Unconverted Project &amp; Service Enquiries</td>
                  <td className="py-2.5 px-3">Up to 12 months from last interaction</td>
                  <td className="py-2.5 px-3">Periodic purge or earlier on verified erasure request</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium">AI Website Receptionist Sessions</td>
                  <td className="py-2.5 px-3">Up to 90 days</td>
                  <td className="py-2.5 px-3">Rolling expiry unless linked to an active project enquiry</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium">Temporary Creator Upload Sessions</td>
                  <td className="py-2.5 px-3">24 hours</td>
                  <td className="py-2.5 px-3">Automatic expiry of unclaimed upload tokens and temporary files</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium">Creator Network Profiles &amp; Portfolio Media</td>
                  <td className="py-2.5 px-3">Duration of active roster participation</td>
                  <td className="py-2.5 px-3">Deleted within 30 days of consent withdrawal or removal request</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-medium">GST Invoices, Contracts &amp; Accounting Records</td>
                  <td className="py-2.5 px-3">8 years (statutory period)</td>
                  <td className="py-2.5 px-3">Retained as mandated by Indian GST and Income Tax laws</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Security controls include mandatory HTTPS/HSTS transport encryption, Role-Based Access Control (RBAC),
            private time-limited signed URLs for uploaded creator media, strict Content Security Policy (CSP) headers,
            and server-side anti-automation checks. Infrastructure sub-processors (such as Cloudflare edge nodes and
            managed Supabase cloud regions) may process limited data outside India under contractual security controls,
            subject to any cross-border transfer restrictions notified by the Central Government of India. Review our{' '}
            <a
              href="/security"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/security');
              }}
              className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]"
            >
              Security &amp; Responsible Disclosure Policy
            </a>{' '}
            for additional details.
          </p>
        </>
      )
    },
    {
      id: 'breach-notification',
      heading: 'Personal Data Breach Notification (72-Hour Protocol)',
      body: (
        <>
          <p>
            In the event of a confirmed personal data breach involving unauthorized access, disclosure, alteration, or
            loss of personal data processed by UNIKORN360 Business Intelligence, we execute our incident containment
            protocol immediately—revoking compromised credentials, preserving audit logs, and assessing scope.
          </p>
          <p>
            In line with the DPDP Act, 2023 and DPDP Rules, 2025, we notify affected Data Principals without undue
            delay and submit a formal breach intimation to the <strong>Data Protection Board of India (DPBI)</strong>{' '}
            within <strong>72 hours</strong> of becoming aware of a reportable breach, including the nature of the
            incident, likely impact, containment measures taken, and Grievance Officer contact details.
          </p>
        </>
      )
    },
    {
      id: 'children-and-age',
      heading: 'Children & Under-18 Notice',
      body: (
        <p>
          UNIKORN360 Business Intelligence provides commercial technology services, B2B software platforms, and Creator
          Network engagements strictly to adults aged <strong>18 years and older</strong> and authorized business
          representatives. We do not knowingly collect or process personal data of children under 18 years of age
          without verifiable parental or lawful guardian consent. If you believe a minor has submitted personal data
          through any of our forms, please notify our Grievance Officer immediately for prompt erasure.
        </p>
      )
    },
    {
      id: 'dpdp-rights',
      heading: 'Your Rights Under India’s DPDP Act, 2023',
      body: (
        <>
          <p>As a Data Principal, you have the right to:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Right to Access:</strong> Request a summary of personal data we hold about you and the processing
              activities undertaken.
            </li>
            <li>
              <strong>Right to Correction &amp; Erasure:</strong> Request correction of inaccurate information or
              deletion of personal data no longer required for the purpose collected (subject to statutory retention
              obligations).
            </li>
            <li>
              <strong>Right to Withdraw Consent:</strong> Withdraw previously granted consent for optional processing
              or Creator Network listing at any time.
            </li>
            <li>
              <strong>Right to Grievance Redressal &amp; Nomination:</strong> Escalate any privacy concern directly to
              our Grievance Officer or nominate an individual to exercise rights on your behalf as permitted by law.
            </li>
          </ul>
        </>
      )
    },
    {
      id: 'grievance-officer',
      heading: 'Grievance Officer & Privacy Contact',
      body: (
        <>
          <p>
            To exercise any data rights, request erasure, request a Tamil-language copy of this privacy notice, or
            report a privacy concern, please contact our designated Grievance Officer:
          </p>
          <div className="bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg p-4 text-sm space-y-1">
            <p><strong>Grievance Officer:</strong> {BUSINESS_INFO.founder} (Founder &amp; Proprietor)</p>
            <p><strong>Entity:</strong> {BUSINESS_INFO.brand}</p>
            <p><strong>Address:</strong> {BUSINESS_INFO.address.full}</p>
            <p>
              <strong>Email:</strong>{' '}
              <a href={`mailto:${BUSINESS_INFO.email}`} className="text-[#0B1426] underline font-medium">
                {BUSINESS_INFO.email}
              </a>
            </p>
            <p>
              <strong>Phone:</strong>{' '}
              <a href={`tel:${BUSINESS_INFO.phoneRaw}`} className="text-[#0B1426] underline font-medium">
                {BUSINESS_INFO.phone}
              </a>
            </p>
          </div>
          <p className="text-xs text-[#526176]">
            We acknowledge privacy requests promptly and aim to resolve verified requests within 15 business days. This
            policy is reviewed periodically to align with evolving Indian statutory notifications and qualified legal
            review ahead of the May 2027 DPDP Phase III effective date.
          </p>
        </>
      )
    }
  ];

  return (
    <LegalDocumentLayout
      slug="/privacy-policy"
      eyebrow="Privacy & Data Protection"
      title="Privacy Policy"
      seoTitle="Privacy Policy (DPDP Act 2023) | UNIKORN360 Business Intelligence"
      seoDescription="Privacy notice for UNIKORN360 Business Intelligence covering enquiries, Creator Network applications, AI Receptionist, DPDP Act 2023 rights, and Grievance Officer contact."
      summary="How UNIKORN360 Business Intelligence collects, protects, and governs personal data across our website, enquiries, Creator Network, and standalone software platforms."
      lastReviewed="December 2026"
      sections={sections}
      onNavigate={onNavigate}
    />
  );
};
