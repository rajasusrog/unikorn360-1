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

export type BrandProfileGroup =
  | 'corporate'
  | 'social_visual'
  | 'technical'
  | 'community'
  | 'local_listings';

export interface OfficialSocialProfileSlot {
  id:
    | 'linkedin_company'
    | 'linkedin_founder'
    | 'instagram_business'
    | 'youtube_channel'
    | 'x_official'
    | 'facebook_official'
    | 'pinterest_official'
    | 'threads_official'
    | 'github_brand'
    | 'devto_official'
    | 'reddit_official'
    | 'quora_space'
    | 'google_business_profile'
    | 'bing_places';
  platform: string;
  category: 'social' | 'search_directory';
  profileGroup?: BrandProfileGroup;
  accountType?: 'organization' | 'founder' | 'publication' | 'community';
  sameAsTarget?: 'organization' | 'founder' | 'none';
  showInFooter?: boolean;
  url: string | null;
  handleDisplay: string | null;
  verified: boolean;
  verificationDate?: string;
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

export interface OfficialBrandIdentityConfig {
  primaryBrandName: 'UNIKORN360';
  exactSpelling: 'U-N-I-K-O-R-N-3-6-0';
  businessDescriptor: 'Business Intelligence';
  officialDisplayName: 'UNIKORN360 Business Intelligence';
  legalName: 'UNIKORN360 Business Intelligence';
  officialDomain: 'unikorn360.com';
  canonicalOrigin: 'https://www.unikorn360.com';
  canonicalWebsite: 'https://www.unikorn360.com/';
  preferredSiteName: 'UNIKORN360';
  approvedSpacedVariation: 'UNIKORN 360';
  approvedSiteAlternateNames: readonly ['UNIKORN 360', 'unikorn360.com'];
  approvedOrganizationAlternateNames: readonly ['UNIKORN360 Business Intelligence', 'UNIKORN 360'];
  spellingClarificationStatement: string;
  spellingConfusionMonitoringTerms: readonly string[];
  historicalInvestigationTerms: readonly string[];
  verifiedDescription: string;
  slogan: string;
  primaryMarket: string;
  secondaryObjective: string;
  schemaIds: {
    organization: string;
    website: string;
    founder: string;
  };
  officialLogo: {
    squareUrl: string;
    squareWebp: string;
    markWebp: string;
    bannerUrl: string;
    bannerWebp: string;
    faviconUrl: string;
    width: number;
    height: number;
    alt: string;
    fullAlt: string;
  };
  identifiers: {
    gstin: string;
    legalStructure: string;
    founder: string;
  };
  contact: {
    phone: string;
    phoneRaw: string;
    whatsappRaw: string;
    email: string;
    address: typeof BUSINESS_INFO.address;
  };
}

export const OFFICIAL_BRAND_IDENTITY: OfficialBrandIdentityConfig = {
  primaryBrandName: 'UNIKORN360',
  exactSpelling: 'U-N-I-K-O-R-N-3-6-0',
  businessDescriptor: 'Business Intelligence',
  officialDisplayName: 'UNIKORN360 Business Intelligence',
  legalName: 'UNIKORN360 Business Intelligence',
  officialDomain: 'unikorn360.com',
  canonicalOrigin: 'https://www.unikorn360.com',
  canonicalWebsite: 'https://www.unikorn360.com/',
  preferredSiteName: 'UNIKORN360',
  approvedSpacedVariation: 'UNIKORN 360',
  approvedSiteAlternateNames: ['UNIKORN 360', 'unikorn360.com'] as const,
  approvedOrganizationAlternateNames: ['UNIKORN360 Business Intelligence', 'UNIKORN 360'] as const,
  spellingClarificationStatement:
    'The official brand name is UNIKORN360. UNIKORN is spelled using the letter K, and the official website is unikorn360.com.',
  spellingConfusionMonitoringTerms: ['Unicorn360', 'Unicorn 360', 'Unicorn-360'] as const,
  historicalInvestigationTerms: ['UnicornNexus360', 'Unicorn Nexus 360'] as const,
  verifiedDescription:
    'UNIKORN360 Business Intelligence builds custom websites, SaaS platforms, cybersecurity systems, AI automation, and compliance setup for Indian businesses.',
  slogan: 'Intelligent Systems for Your Business.',
  primaryMarket: 'India',
  secondaryObjective: 'International brand recognition',
  schemaIds: {
    organization: 'https://www.unikorn360.com/#organization',
    website: 'https://www.unikorn360.com/#website',
    founder: 'https://www.unikorn360.com/#founder'
  },
  officialLogo: {
    squareUrl: 'https://www.unikorn360.com/assets/brand/unikorn360-bi-square-v1.png',
    squareWebp: '/assets/brand/unikorn360-bi-square-256.webp',
    markWebp: '/assets/brand/unikorn360-mark-128.webp',
    bannerUrl: 'https://www.unikorn360.com/assets/brand/unikorn360-bi-banner-v1.png',
    bannerWebp: '/assets/brand/unikorn360-bi-banner-1200.webp',
    faviconUrl: 'https://www.unikorn360.com/assets/brand/unikorn360-favicon-192.png',
    width: 1254,
    height: 1254,
    alt: 'UNIKORN360 Official Logo',
    fullAlt: 'UNIKORN360 Business Intelligence Official Logo'
  },
  identifiers: {
    gstin: BUSINESS_INFO.gstin,
    legalStructure: 'Sole Proprietorship',
    founder: BUSINESS_INFO.founder
  },
  contact: {
    phone: BUSINESS_INFO.phone,
    phoneRaw: BUSINESS_INFO.phoneRaw,
    whatsappRaw: BUSINESS_INFO.whatsappRaw,
    email: BUSINESS_INFO.email,
    address: BUSINESS_INFO.address
  }
};

export const SUGGESTED_AUTOCOMPLETE_TEST_PREFIXES: readonly string[] = [
  'unikorn',
  'uniko',
  'unikorn3',
  'unikorn36',
  'unikorn360',
  'unikorn 360',
  'unikorn360 business',
  'unikorn360 India'
] as const;

export const BRAND_IDENTITY_CANONICAL_PATH = '/brand/official-identity';
export const BRAND_IDENTITY_SEO_TITLE =
  'UNIKORN360 Official Website | Brand Identity & Business Information';
export const BRAND_IDENTITY_SEO_DESCRIPTION =
  'Official brand identity for UNIKORN360 (spelled with K) — UNIKORN360 Business Intelligence at unikorn360.com. Verify founder S. Rajkumar, GSTIN 33ANBPR6486P2Z7, divisions, products, and contact channels.';
export const BRAND_IDENTITY_H1 = 'UNIKORN360 — Official Brand Identity';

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
    profileGroup: 'corporate',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: true,
    url: 'https://www.linkedin.com/company/unikorn360/',
    handleDisplay: 'linkedin.com/company/unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'linkedin_founder',
    platform: 'Founder LinkedIn Profile (S. Rajkumar)',
    category: 'social',
    profileGroup: 'corporate',
    accountType: 'founder',
    sameAsTarget: 'founder',
    showInFooter: false,
    url: 'https://www.linkedin.com/in/unikorn360/',
    handleDisplay: 'linkedin.com/in/unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied personal profile; HTTP 999 anti-bot wall. Mapped strictly to Person.sameAs.'
  },
  {
    id: 'instagram_business',
    platform: 'Instagram Business Account',
    category: 'social',
    profileGroup: 'social_visual',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: true,
    url: 'https://www.instagram.com/unikorn360official/',
    handleDisplay: '@unikorn360official',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'facebook_official',
    platform: 'Facebook Official Page',
    category: 'social',
    profileGroup: 'social_visual',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: true,
    url: 'https://www.facebook.com/Unikorn360/',
    handleDisplay: 'facebook.com/Unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'youtube_channel',
    platform: 'YouTube Official Channel',
    category: 'social',
    profileGroup: 'social_visual',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: true,
    url: 'https://www.youtube.com/@Unikorn360',
    handleDisplay: '@Unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'x_official',
    platform: 'X (Twitter) Official Account',
    category: 'social',
    profileGroup: 'social_visual',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: true,
    url: 'https://x.com/Unikorn360',
    handleDisplay: '@Unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'pinterest_official',
    platform: 'Pinterest',
    category: 'social',
    profileGroup: 'social_visual',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: false,
    url: 'https://in.pinterest.com/unikorn360official/',
    handleDisplay: '@unikorn360official',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'threads_official',
    platform: 'Threads',
    category: 'social',
    profileGroup: 'social_visual',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: false,
    url: 'https://www.threads.com/@unikorn360official',
    handleDisplay: '@unikorn360official',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified.'
  },
  {
    id: 'github_brand',
    platform: 'GitHub (Public Brand)',
    category: 'social',
    profileGroup: 'technical',
    accountType: 'publication',
    sameAsTarget: 'none',
    showInFooter: false,
    url: 'https://github.com/unikorn360official',
    handleDisplay: 'github.com/unikorn360official',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified. Distinct from development repo owner github.com/rajasusrog.'
  },
  {
    id: 'devto_official',
    platform: 'DEV Community',
    category: 'social',
    profileGroup: 'technical',
    accountType: 'publication',
    sameAsTarget: 'none',
    showInFooter: false,
    url: 'https://dev.to/unikorn360',
    handleDisplay: 'dev.to/unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified. Published as official technical resource link.'
  },
  {
    id: 'reddit_official',
    platform: 'Reddit',
    category: 'social',
    profileGroup: 'community',
    accountType: 'community',
    sameAsTarget: 'none',
    showInFooter: false,
    url: 'https://www.reddit.com/user/unikorn360/',
    handleDisplay: 'u/unikorn360',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied & HTTP 200 verified. Published as community resource link.'
  },
  {
    id: 'quora_space',
    platform: 'Quora Space',
    category: 'social',
    profileGroup: 'community',
    accountType: 'publication',
    sameAsTarget: 'none',
    showInFooter: false,
    url: 'https://unikorn360.quora.com/',
    handleDisplay: 'unikorn360.quora.com',
    verified: true,
    verificationDate: '2027-01-01',
    notes: 'Founder-supplied; HTTP 403 anti-bot restriction. Published as knowledge Space resource link.'
  },
  {
    id: 'google_business_profile',
    platform: 'Google Business Profile (Vaniyambadi Office)',
    category: 'search_directory',
    profileGroup: 'local_listings',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: false,
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Not supplied yet.'
  },
  {
    id: 'bing_places',
    platform: 'Bing Places for Business',
    category: 'search_directory',
    profileGroup: 'local_listings',
    accountType: 'organization',
    sameAsTarget: 'organization',
    showInFooter: false,
    url: null,
    handleDisplay: null,
    verified: false,
    notes: 'Not supplied yet.'
  }
];

export function getVerifiedSameAsUrls(
  slots: OfficialSocialProfileSlot[] = OFFICIAL_SOCIAL_PROFILE_SLOTS
): string[] {
  return slots
    .filter((s) => s.verified && typeof s.url === 'string' && /^https:\/\/[^\s]+$/i.test(s.url.trim()))
    .map((s) => s.url!.trim());
}

export function getVerifiedOrganizationSameAsUrls(
  slots: OfficialSocialProfileSlot[] = OFFICIAL_SOCIAL_PROFILE_SLOTS
): string[] {
  return getVerifiedSameAsUrls(
    slots.filter((s) => s.sameAsTarget === 'organization')
  );
}

export function getVerifiedFounderSameAsUrls(
  slots: OfficialSocialProfileSlot[] = OFFICIAL_SOCIAL_PROFILE_SLOTS
): string[] {
  return getVerifiedSameAsUrls(
    slots.filter((s) => s.sameAsTarget === 'founder')
  );
}

export function getFooterPrimarySocialProfiles(
  slots: OfficialSocialProfileSlot[] = OFFICIAL_SOCIAL_PROFILE_SLOTS
): OfficialSocialProfileSlot[] {
  return slots.filter((s) => s.verified && Boolean(s.url) && Boolean(s.showInFooter));
}

export function getFooterCompanySocialProfiles(
  slots: OfficialSocialProfileSlot[] = OFFICIAL_SOCIAL_PROFILE_SLOTS
): OfficialSocialProfileSlot[] {
  return slots.filter(
    (s) => s.verified && Boolean(s.url) && s.id !== 'linkedin_founder'
  );
}

export const CLIENT_VERIFICATION_CHECKLIST = [
  {
    step: '01',
    title: 'Confirm the Exact Spelling & Website Domain',
    detail:
      'Verify the letter K in UNIKORN360 and confirm that every official service page, proposal link, and software portal operates exclusively under https://www.unikorn360.com or one of the four authorized *.unikorn360.com product subdomains.'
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
    question: 'What is the official name of the business?',
    answer: `The primary official brand name is UNIKORN360, presented publicly with its business descriptor as UNIKORN360 Business Intelligence. It is operated as an Indian sole proprietorship by Founder and Proprietor ${BUSINESS_INFO.founder} under GSTIN ${BUSINESS_INFO.gstin}.`
  },
  {
    question: 'How is UNIKORN360 spelled?',
    answer:
      'The official brand name is UNIKORN360, spelled U-N-I-K-O-R-N-3-6-0 using the letter K (not the letter C). The official website domain is unikorn360.com.'
  },
  {
    question: 'Is UNIKORN360 written as one word?',
    answer:
      'Yes. The primary official brand presentation is written as a single word: UNIKORN360. The spaced form "UNIKORN 360" is recognized only as a natural spacing variation referring to the same business.'
  },
  {
    question: 'What is the official UNIKORN360 website?',
    answer:
      'The only official primary website of UNIKORN360 is https://www.unikorn360.com. Its four authorized standalone software applications operate on subdomains of unikorn360.com: invoicepro360.unikorn360.com, deeds360.unikorn360.com, property360.unikorn360.com, and advocate360.unikorn360.com.'
  },
  {
    question: 'What does UNIKORN360 Business Intelligence do?',
    answer:
      'UNIKORN360 Business Intelligence designs and engineers custom websites, business software, SaaS platforms, cybersecurity hardening, AI workflow automation, business intelligence dashboards, digital marketing campaigns, and MSME business setup and statutory documentation for clients across India and internationally.'
  },
  {
    question: 'Which services and software products belong to UNIKORN360?',
    answer:
      'UNIKORN360 delivers client services across six divisions — Websites & Software, Security & Maintenance, Marketing & Creator Campaigns, AI, Automation & Business Systems, Research & Business Strategy, and Business Setup & Documentation — and operates four standalone software products: InvoicePro360, Deeds360, Property360, and Advocate360.'
  },
  {
    question: 'How can customers verify official communication from UNIKORN360?',
    answer: `Confirm that web links resolve to https://www.unikorn360.com (or an authorized *.unikorn360.com product subdomain), check that phone or email correspondence originates from ${BUSINESS_INFO.phone} or ${BUSINESS_INFO.email}, and verify that written quotations and GST tax invoices display UNIKORN360 Business Intelligence with Proprietor ${BUSINESS_INFO.founder} and GSTIN ${BUSINESS_INFO.gstin}.`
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
