import React from 'react';
import { BUSINESS_INFO } from '../../data/servicesData';
import { LegalDocumentLayout, LegalSection } from './LegalDocumentLayout';

interface SecurityPolicyPageProps {
  onNavigate: (path: string) => void;
}

export const SecurityPolicyPage: React.FC<SecurityPolicyPageProps> = ({ onNavigate }) => {
  const sections: LegalSection[] = [
    {
      id: 'security-posture',
      heading: 'Enterprise Security Architecture',
      body: (
        <>
          <p>
            Security is a core discipline at <strong>{BUSINESS_INFO.brand}</strong>—both across the systems we engineer
            for clients and our own web infrastructure. Key controls protecting <code>www.unikorn360.com</code> and its
            APIs include:
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong>Transport &amp; Browser Hardening:</strong> Mandatory HTTPS with HTTP Strict Transport Security
              (HSTS), strict Content Security Policy (CSP), <code>X-Content-Type-Options: nosniff</code>,{' '}
              <code>X-Frame-Options: SAMEORIGIN</code>, and restrictive <code>Permissions-Policy</code> headers.
            </li>
            <li>
              <strong>Edge Anti-Abuse &amp; Rate Limiting:</strong> Cloudflare edge network inspection, automated
              blocking of exploit probes and bulk training scrapers, server-side Cloudflare Turnstile verification on
              public submission endpoints, and IP-based request throttling.
            </li>
            <li>
              <strong>Role-Based Access Control (RBAC) &amp; Database Isolation:</strong> Administrative portals
              enforce authenticated server-side JWT verification, strict role checks (<code>superadmin</code>,{' '}
              <code>admin</code>, <code>evaluator</code>), and Supabase Row-Level Security (RLS) policies.
            </li>
            <li>
              <strong>Private File Storage:</strong> Creator portfolio uploads are stored in private non-public buckets
              with strict MIME/size validation and served to authorized reviewers solely via short-lived (60-second)
              signed URLs.
            </li>
          </ul>
        </>
      )
    },
    {
      id: 'responsible-disclosure',
      heading: 'Responsible Vulnerability Disclosure',
      body: (
        <>
          <p>
            We welcome good-faith security researchers who responsibly report potential vulnerabilities affecting{' '}
            <code>www.unikorn360.com</code> or our standalone software subdomains. Our machine-readable disclosure
            manifest is published at{' '}
            <a
              href="/.well-known/security.txt"
              className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]"
            >
              /.well-known/security.txt
            </a>{' '}
            in accordance with RFC 9116.
          </p>
          <p>
            Please email detailed reproduction steps, affected URLs, and impact assessment to{' '}
            <a href={`mailto:${BUSINESS_INFO.email}`} className="text-[#0B1426] font-semibold underline hover:text-[#C49A36]">
              {BUSINESS_INFO.email}
            </a>{' '}
            with the subject line <strong>[SECURITY REPORT]</strong>.
          </p>
        </>
      )
    },
    {
      id: 'researcher-guidelines',
      heading: 'Good-Faith Testing Guidelines',
      body: (
        <ul className="list-disc pl-5 space-y-2">
          <li>Do not exfiltrate, modify, or delete data belonging to other visitors, clients, or creators.</li>
          <li>Do not conduct volumetric denial-of-service (DDoS) attacks, automated brute-force credential attacks, or social engineering against staff.</li>
          <li>Allow us reasonable time to validate and remediate the reported issue prior to public disclosure.</li>
        </ul>
      )
    }
  ];

  return (
    <LegalDocumentLayout
      slug="/security"
      eyebrow="Cybersecurity & Trust"
      title="Security & Responsible Disclosure"
      seoTitle="Security & Responsible Disclosure | UNIKORN360 Business Intelligence"
      seoDescription="Security architecture, edge anti-scraping, RBAC/RLS controls, and RFC 9116 responsible vulnerability disclosure policy for UNIKORN360 Business Intelligence."
      summary="How UNIKORN360 safeguards website visitors, business enquiries, creator media, and administrative systems—plus how researchers can report security issues."
      lastReviewed="December 2026"
      sections={sections}
      onNavigate={onNavigate}
    />
  );
};
