/**
 * UNIKORN360 Business Intelligence — Verified Brand Identity & Defence Registry
 *
 * Single source of truth for:
 * - Canonical brand identity metadata (strictly verified facts only)
 * - Authorized domain and product subdomain registry
 * - Verified official external social profile slots (emits `sameAs` ONLY for confirmed HTTPS URLs)
 * - Public client verification checklist & Brand Verification FAQ
 * - Internal IP documentary-proof checklist & 4-stage incident-response playbook
 *
 * GOVERNANCE RULE:
 * Never add unverified historical naming claims, unverified social URLs, or third-party
 * brand names as `alternateName` here.
 */

import { BUSINESS_INFO } from './servicesData';
import { UNIKORN_FOUR_PRODUCTS } from './productsData';

export interface OfficialSocialProfileSlot {
  id:
    | 'linkedin_company'
    | 'linkedin_founder'
    | 'instagram_business'
    | 'youtube_channel'
    | 'x_official'
    | 'facebook_official'
    | 'google_business_profile'
    | 'bing_places';
  platform: string;
  category: 'social' | 'search_directory';
  url: string | null;
  handleDisplay: string | null;
  verified: boolean;
  notes: string;
}

export interface BrandFaqItem {
  question: string;
  answer: string;
}

export interface IpEvidenceChecklistItem {
  id: string;
  title: string;
  purpose: string;
  acceptedProof: string;
  niceClassesNote?: string;
}

export interface IncidentPlaybookStage {
  stage: number;
  title: string;
  objective: string;
  actions: string[];
  guardrail: string;
}

export const BRAND_IDENTITY_CANONICAL_PATH = '/brand/official-identity';
export const BRAND_IDENTITY_SEO_TITLE =
  'UNIKORN360 Official Website | Business Intelligence & Technology';
export const BRAND_IDENTITY_SEO_DESCRIPTION =
  'Verify official UNIKORN360 Business Intelligence identity, canonical domain (unikorn360.com), founder S. Rajkumar, GSTIN 33ANBPR6486P2Z7, products, and contact channels.';
export const BRAND_IDENTITY_H1 =
  'UNIKORN360 — Official Brand Identity and Business Information';

export const AUTHORIZED_DOMAINS = [
  {
    host: 'www.unikorn360.com',
    url: 'https://www.unikorn360.com',
    role: 'Primary Official Corporate Website & Services Portal',
    type: 'Primary Domain'
  },
  ...UNIKORN_FOUR_PRODUCTS.map((product) => ({
    host: product.appUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, ''),
    url: product.appUrl,
    role: `${product.name} — ${product.categoryLabel}`,
    type: 'Authorized Product Subdomain'
  }))
];

/**
 * Verified Official Social & Search Profile Registry.
 * Populate `url` and set `verified: true` ONLY after confirming the live official HTTPS profile URL.
 * Empty / unverified slots are never emitted into Schema.org `sameAs` or rendered as fake links.
 */
export const OFFICIAL_SOCIAL_PROFILE_SLOTS: OfficialSocialProfileSlot[] = [
  {
    id: 'linkedin_company',
    platform: 'LinkedIn Company Page',
    category: 'social',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Confirmed active by owner — add exact verified https://www.linkedin.com/company/... URL to emit in sameAs.'
  },
  {
    id: 'linkedin_founder',
    platform: 'Founder LinkedIn Profile (S. Rajkumar)',
    category: 'social',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Confirmed active by owner — add exact verified https://www.linkedin.com/in/... URL to bind Person schema.'
  },
  {
    id: 'instagram_business',
    platform: 'Instagram Business Account',
    category: 'social',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Confirmed active by owner — add exact verified https://www.instagram.com/... URL.'
  },
  {
    id: 'youtube_channel',
    platform: 'YouTube Official Channel',
    category: 'social',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Confirmed active by owner — add exact verified https://www.youtube.com/@... URL.'
  },
  {
    id: 'x_official',
    platform: 'X (Twitter) Official Account',
    category: 'social',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Add exact verified https://x.com/... URL once confirmed for public directory.'
  },
  {
    id: 'facebook_official',
    platform: 'Facebook Official Page',
    category: 'social',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Add exact verified https://www.facebook.com/... URL once confirmed for public directory.'
  },
  {
    id: 'google_business_profile',
    platform: 'Google Business Profile (Vaniyambadi Office)',
    category: 'search_directory',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Link verified Google Maps / Business Profile listing matching GSTIN and VK Complex office address.'
  },
  {
    id: 'bing_places',
    platform: 'Bing Places for Business',
    category: 'search_directory',
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Claim and synchronize NAP details (Name, Address, Phone) with www.unikorn360.com.'
  }
];

export function getVerifiedSameAsUrls(
  slots: OfficialSocialProfileSlot[] = OFFICIAL_SOCIAL_PROFILE_SLOTS
): string[] {
  return slots
    .filter((s) => s.verified && typeof s.url === 'string' && /^https:\/\/[^\s]+$/i.test(s.url.trim()))
    .map((s) => s.url!.trim());
}

export const CLIENT_VERIFICATION_CHECKLIST = [
  {
    step: '01',
    title: 'Confirm the Website Domain',
    detail:
      'Every official service page, proposal link, and software portal operates exclusively under https://www.unikorn360.com or one of the four authorized *.unikorn360.com product subdomains.'
  },
  {
    step: '02',
    title: 'Verify Phone, WhatsApp & Email',
    detail: `Official business correspondence uses ${BUSINESS_INFO.phone} and ${BUSINESS_INFO.email}. Confirm any unexpected payment request directly on ${BUSINESS_INFO.phone}.`
  },
  {
    step: '03',
    title: 'Match Legal Entity & GSTIN on Quotations',
    detail: `Every commercial proposal and GST invoice issued by UNIKORN360 Business Intelligence carries Proprietor ${BUSINESS_INFO.founder}, GSTIN ${BUSINESS_INFO.gstin}, and our Vaniyambadi registered office address.`
  },
  {
    step: '04',
    title: 'Verify Standalone Software Applications',
    detail:
      'UNIKORN360 operates four standalone software applications: InvoicePro360, Deeds360, Property360, and Advocate360. Do not enter credentials on lookalike domains outside *.unikorn360.com.'
  }
];

export const BRAND_VERIFICATION_FAQS: BrandFaqItem[] = [
  {
    question: 'What is the official website of UNIKORN360 Business Intelligence?',
    answer:
      'The only official primary website of UNIKORN360 Business Intelligence is https://www.unikorn360.com. Its four authorized standalone software applications operate on subdomains of unikorn360.com: invoicepro360.unikorn360.com, deeds360.unikorn360.com, property360.unikorn360.com, and advocate360.unikorn360.com.'
  },
  {
    question: 'Who is the founder and legal proprietor of UNIKORN360 Business Intelligence?',
    answer: `UNIKORN360 Business Intelligence is a sole proprietorship founded and operated by ${BUSINESS_INFO.founder}, with its registered office at ${BUSINESS_INFO.address.full} and GSTIN ${BUSINESS_INFO.gstin}.`
  },
  {
    question: 'Is UNIKORN360 affiliated with other similarly named websites or agencies?',
    answer:
      'No. UNIKORN360 Business Intelligence is an independent technology, software, cybersecurity, AI automation, and business advisory proprietorship. It is not affiliated with any third-party agency, marketing firm, or similarly named domain operating outside unikorn360.com.'
  },
  {
    question: 'How can I verify that a quotation, invoice, or message came from UNIKORN360?',
    answer: `Confirm that the communication comes from ${BUSINESS_INFO.email} or ${BUSINESS_INFO.phone}, and verify that written quotations and GST tax invoices display UNIKORN360 Business Intelligence with GSTIN ${BUSINESS_INFO.gstin}. You may call ${BUSINESS_INFO.phone} directly before making any payment.`
  },
  {
    question: 'Does UNIKORN360 serve clients outside Tamil Nadu or internationally?',
    answer:
      'Yes. While our registered office is located in Vaniyambadi, Tirupathur District, Tamil Nadu, UNIKORN360 serves MSMEs, startups, and enterprises across India and works remotely with international clients for custom websites, SaaS systems, cybersecurity reviews, and AI automation.'
  },
  {
    question: 'How do I report a suspected lookalike domain, impersonation, or brand confusion?',
    answer: `Email ${BUSINESS_INFO.email} (Attention: Grievance Officer ${BUSINESS_INFO.founder}) with the website URL, platform name, date observed, and a screenshot or message reference. Our team documents factual reports for customer protection and review.`
  }
];

export const IP_EVIDENCE_READINESS_CHECKLIST: IpEvidenceChecklistItem[] = [
  {
    id: 'ip-chk-domain',
    title: 'Domain Registration & Renewal Receipts',
    purpose: 'Establishes dated priority and continuous control of official domain assets.',
    acceptedProof: 'Registrar tax invoices, WHOIS history exports, and DNS billing records with timestamps.'
  },
  {
    id: 'ip-chk-statutory',
    title: 'Statutory Business & Tax Registrations',
    purpose: 'Proves legal trade name operation in India under a verifiable government registry.',
    acceptedProof: 'GST Registration Certificate (GSTIN 33ANBPR6486P2Z7), Udyam MSME Certificate, and bank current account letters.'
  },
  {
    id: 'ip-chk-tm-filing',
    title: 'IP India Trademark Search & Application Dossier',
    purpose: 'Secures formal statutory protection across core software, marketing, and technology service classes.',
    acceptedProof: 'IP India public search screenshots, Form TM-A filing receipts, and Nice Classification mapping.',
    niceClassesNote: 'Recommended counsel review: Class 9 (software), Class 35 (business/marketing), Class 42 (SaaS, web & security engineering).'
  },
  {
    id: 'ip-chk-brand-assets',
    title: 'Dated Original Brand Design & Source Files',
    purpose: 'Documents independent creation and commercial adoption of UNIKORN360 visual marks.',
    acceptedProof: 'Original vector files, invoice/contract dates from designers, and dated published webpage archives.'
  },
  {
    id: 'ip-chk-historical-proof',
    title: 'Dated Proof for Any Historical Brand Name Claim',
    purpose: 'Required BEFORE publishing any statement about former brand names or asserting prior use.',
    acceptedProof: 'Dated invoices, archived pages (Wayback Machine), registrar receipts, or dated social posts showing prior commercial use.'
  },
  {
    id: 'ip-chk-confusion-log',
    title: 'Client Misdirection & SERP Confusion Log',
    purpose: 'Provides factual, timestamped evidence if customers or search engines confuse entities.',
    acceptedProof: 'Dated screenshots of SERP listings, client messages asking for clarification, and archived URLs stored in the Evidence Register.'
  }
];

export const BRAND_INCIDENT_PLAYBOOK: IncidentPlaybookStage[] = [
  {
    stage: 1,
    title: 'Capture & Preserve Objective Evidence',
    objective: 'Record verifiable facts before content changes or disappears.',
    actions: [
      'Capture full-page dated screenshots including browser URL bar and timestamp.',
      'Record exact URL, platform, listed phone/email/address, and service overlap in the Brand Evidence Register.',
      'Assign factual classification (Category A–E) without speculating on intent or legal liability.'
    ],
    guardrail: 'Never fabricate dates, alter screenshots, or accuse a third party publicly without legal advice.'
  },
  {
    stage: 2,
    title: 'Verify Customer or Search Impact',
    objective: 'Determine whether confusion is affecting real enquiries, payments, or branded search traffic.',
    actions: [
      'Check Google Search Console and Bing Webmaster branded queries for CTR or click drops.',
      'Review recent WhatsApp/email enquiries to confirm whether any client contacted the wrong entity.',
      'Check whether UNIKORN360 official pages and verified social profiles hold Top-10 branded SERP slots.'
    ],
    guardrail: 'Keep own-site GSC/Bing telemetry strictly separate from external manual SERP observations.'
  },
  {
    stage: 3,
    title: 'Publish Neutral Clarification & Strengthen Official Signals',
    objective: 'Make UNIKORN360 unmistakable to buyers, search engines, and AI systems.',
    actions: [
      'Share https://www.unikorn360.com/brand/official-identity with clients needing verification.',
      'Ensure consistent NAP (Name, Address, Phone), GSTIN, and verified sameAs links across LinkedIn, Google Business Profile, Instagram, YouTube, and X/Facebook.',
      'Publish authentic product documentation, case capabilities, and structured schema on official pages.'
    ],
    guardrail: 'Never create spam comparison pages, stuff third-party brand names, or run manipulative link/review campaigns.'
  },
  {
    stage: 4,
    title: 'Formal Platform Notice or IP Counsel Escalation',
    objective: 'Escalate substantiated impersonation or trademark conflicts through lawful channels only.',
    actions: [
      'Export the Evidence Register CSV dossier from Search & Brand Intelligence.',
      'For clear impersonation (e.g. unauthorized use of UNIKORN360 logo, GSTIN, or founder name), submit factual abuse/impersonation reports to the host, registrar, or social platform.',
      'For naming similarity or prior-use disputes, hand the compiled documentary dossier to a qualified Indian Trademark Attorney.'
    ],
    guardrail: 'All formal trademark oppositions, legal notices, and UDRP/INDRP actions must be reviewed and issued by qualified legal counsel.'
  }
];
