import { validateAttributionPayload } from './attribution';
import { COMMERCIAL_PAGES, COMMERCIAL_CATALOGUE_VERSION, commercialWorkerDescription, commercialPackagePrice, findCommercialPage } from '../data/commercialKnowledge';
import { BUSINESS_INFO, ENGAGEMENT_MODELS } from '../data/servicesData';
import { SEED_DIVISIONS, SEED_SERVICES } from '../data/seedData';
import { UNIKORN_FOUR_PRODUCTS } from '../data/productsData';
import type {
  ServiceCatalogItem,
  ServiceDivision,
  ServicePackage
} from '../types/database';
import type {
  CentralBusinessKnowledgeResponse,
  CentralKnowledgeApprovedPackage,
  CentralKnowledgeBasic360Offer,
  CentralKnowledgeDivision,
  CentralKnowledgeProduct,
  CentralKnowledgeService,
  ReceptionistChatRequest,
  ReceptionistChatResponse,
  ReceptionistConversationStatus,
  ReceptionistDeliveryStatus,
  ReceptionistEnquiryDraft,
  ReceptionistEnquirySubmissionRequest,
  ReceptionistLanguage,
  ReceptionistLeadStatus,
  ReceptionistMessageMetadata,
  ReceptionistPersistMessageInput,
  ReceptionistPersistTurnRequest,
  ReceptionistQuickAction,
  ReceptionistSenderType,
  ReceptionistSourceChannel,
  RecommendedLink
} from '../types/receptionist';

export const RECEPTIONIST_WHATSAPP_NUMBER = '919884824360';
export const RECEPTIONIST_WHATSAPP_DISPLAY = '+91 98848 24360';
export const RECEPTIONIST_WHATSAPP_BASE_URL = 'https://wa.me/919884824360';
export const RECEPTIONIST_WHATSAPP_DEFAULT_MESSAGE =
  'Hello UNIKORN360, I need assistance regarding your services.';

export function buildReceptionistWhatsAppUrl(customMessage?: string): string {
  const text = (customMessage || RECEPTIONIST_WHATSAPP_DEFAULT_MESSAGE).trim();
  return `${RECEPTIONIST_WHATSAPP_BASE_URL}?text=${encodeURIComponent(text)}`;
}

export const RECEPTIONIST_QUICK_ACTIONS: ReceptionistQuickAction[] = [
  {
    id: 'website-development',
    label: 'Website Development',
    prompt: 'I need help with BUILD360 Website Development for my business.',
    serviceLabel: 'Website Development'
  },
  {
    id: 'software-development',
    label: 'Software Development',
    prompt: 'I am looking for BUILD360 Custom Software or Web Application Development.',
    serviceLabel: 'Custom Software Development'
  },
  {
    id: 'ai-automation',
    label: 'AI & Automation',
    prompt: 'Tell me about AUTOMATE360 AI & Workflow Automation services.',
    serviceLabel: 'AI & Automation'
  },
  {
    id: 'whatsapp-automation',
    label: 'WhatsApp Automation',
    prompt: 'How can AUTOMATE360 help with WhatsApp Automation and CRM follow-ups?',
    serviceLabel: 'WhatsApp Automation'
  },
  {
    id: 'cybersecurity',
    label: 'Cybersecurity',
    prompt: 'I want to know about SECURE360 cybersecurity, application security audits, and maintenance.',
    serviceLabel: 'Cybersecurity & Maintenance'
  },
  {
    id: 'digital-marketing',
    label: 'Digital Marketing',
    prompt: 'What GROW360 Digital Marketing and SEO services do you offer?',
    serviceLabel: 'Digital Marketing & Creator Campaigns'
  },
  {
    id: 'business-documentation',
    label: 'Business Documentation',
    prompt: 'I need SETUP360 support with Business Setup, GST, DPR, or Business Documentation.',
    serviceLabel: 'Business Setup & Documentation'
  },
  {
    id: 'business-consulting',
    label: 'Business Consulting',
    prompt: 'Tell me about RESEARCH360, feasibility and business strategy consulting.',
    serviceLabel: 'Research & Business Consulting'
  },
  {
    id: 'explore-software-products',
    label: 'Explore Software Products',
    prompt: 'Show me UNIKORN360 standalone software products.',
    serviceLabel: 'UNIKORN360 Software Products'
  },
  ...COMMERCIAL_PAGES.filter(p => ['INFLUENCE360', 'INDUSTRY360', 'PROFESSION360', 'LIFE360'].includes(p.code)).map(p => ({
    id: 'commercial-' + p.code.toLowerCase(),
    label: p.code,
    prompt: 'Tell me about ' + p.code + ' — ' + p.name,
    serviceLabel: p.code + ' — ' + p.name
  })),
  {
    id: 'talk-to-human',
    label: 'Talk to Human',
    prompt: 'I would like to speak directly with the UNIKORN360 team.',
    serviceLabel: 'Human Consultation',
    isHumanHandover: true
  }
];

export const RECEPTIONIST_SERVICE_OPTIONS: string[] = [
  'Website Development',
  'Software Development',
  'AI & Automation',
  'WhatsApp Automation',
  'Cybersecurity & Maintenance',
  'Digital Marketing & Creator Campaigns',
  'Business Setup & Documentation',
  'Business Consulting & Strategy',
  'InvoicePro360 (Software Product)',
  'Deeds360 (Software Product)',
  'Property360 (Software Product)',
  'Advocate360 (Software Product)',
  ...COMMERCIAL_PAGES.map(p => p.code + ' — ' + p.name),
  'Other / General Business Enquiry'
];

export const BUDGET_RANGE_OPTIONS: string[] = [
  'Under ₹25,000',
  '₹25,000 – ₹75,000',
  '₹75,000 – ₹2,00,000',
  '₹2,00,000 – ₹5,00,000',
  'Above ₹5,00,000',
  'To be discussed after scope review'
];

export const TIMELINE_OPTIONS: string[] = [
  'Immediate (Within 2 weeks)',
  '1 Month',
  '1 – 3 Months',
  '3+ Months',
  'Flexible / Exploratory'
];

// Build verified allowlist of public paths on www.unikorn360.com
const DIVISION_BY_ID = new Map(SEED_DIVISIONS.map((d) => [d.id, d]));

export const APPROVED_PUBLIC_LINKS: Map<string, RecommendedLink> = (() => {
  const map = new Map<string, RecommendedLink>();
  map.set('/services', { label: 'All Services Directory', path: '/services' });
  map.set('/products', { label: 'UNIKORN360 Software Products', path: '/products' });
  map.set('/about', { label: 'About UNIKORN360', path: '/about' });
  map.set('/contact', { label: 'Contact UNIKORN360', path: '/contact' });

  for (const div of SEED_DIVISIONS) {
    map.set(`/services/${div.slug}`, {
      label: div.name,
      path: `/services/${div.slug}`
    });
  }

  for (const svc of SEED_SERVICES) {
    const div = DIVISION_BY_ID.get(svc.division_id);
    if (div) {
      const fullPath = `/services/${div.slug}/${svc.slug}`;
      map.set(fullPath, {
        label: svc.service_name,
        path: fullPath
      });
    }
  }

  for (const prod of UNIKORN_FOUR_PRODUCTS) {
    map.set(prod.path, {
      label: prod.name,
      path: prod.path
    });
  }

  for (const page of COMMERCIAL_PAGES) map.set(page.path, { label: page.code + ' — ' + page.name, path: page.path });
  return map;
})();

export function sanitizeRecommendedLinks(rawLinks: unknown): RecommendedLink[] {
  if (!Array.isArray(rawLinks)) return [];
  const seen = new Set<string>();
  const verified: RecommendedLink[] = [];

  for (const item of rawLinks) {
    if (!item || typeof item !== 'object') continue;
    const rawPath = String((item as Record<string, unknown>).path || '').trim();
    const rawLabel = String((item as Record<string, unknown>).label || '').trim();
    const approved = APPROVED_PUBLIC_LINKS.get(rawPath);
    if (approved && !seen.has(approved.path)) {
      seen.add(approved.path);
      verified.push({
        label: rawLabel && rawLabel.length <= 64 ? rawLabel : approved.label,
        path: approved.path
      });
    }
    if (verified.length >= 3) break;
  }

  return verified;
}

export const CENTRAL_KNOWLEDGE_SCHEMA_VERSION = '1.0' as const;
export const CENTRAL_KNOWLEDGE_DATA_VERSION = 'unikorn360-knowledge-2026-12-commercial';

export const APPROVED_BASIC360_OFFER: CentralKnowledgeBasic360Offer = {
  code: 'BASIC360',
  name: 'BASIC360 Website Development & Management',
  currency: 'INR',
  websiteDevelopmentPrice: 14999,
  monthlyManagementPrice: 1999,
  promotionalInbox360Available: false,
  promotionalInbox360Note:
    'Planned 12-month Inbox360 software subscription benefit is NOT currently available for public commitment until customer-edition readiness and usage terms are verified.',
  scopeNote:
    'Confirmed published rates: ₹14,999 website development + ₹1,999/month website management. Do not invent package inclusions, delivery timelines, discounts, payment schedules, unlimited AI usage, or guaranteed SEO/sales outcomes; written scope confirmation is provided after requirement review.'
};

const CANONICAL_CORE_PAGES: Array<{ label: string; path: string }> = [
  { label: 'Home', path: '/' },
  { label: 'All Services Directory', path: '/services' },
  { label: 'UNIKORN360 Software Products', path: '/products' },
  { label: 'Industry Solutions', path: '/solutions' },
  { label: 'UNIKORN360 Creators', path: '/creators' },
  { label: 'Business Resources', path: '/resources' },
  { label: 'About UNIKORN360', path: '/about' },
  { label: 'Contact UNIKORN360', path: '/contact' }
];

function sanitizeStringList(raw: unknown, maxItems = 25, maxLen = 400): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
    if (clean) {
      out.push(clean.slice(0, maxLen));
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Excludes all draft/pending packages and null/unapproved prices.
 * Only packages explicitly approved with a valid numeric price are surfaced.
 */
export function sanitizeApprovedPackages(
  rawPackages: ServicePackage[] | unknown
): CentralKnowledgeApprovedPackage[] {
  if (!Array.isArray(rawPackages)) return [];
  const approved: CentralKnowledgeApprovedPackage[] = [];

  for (const pkg of rawPackages) {
    if (!pkg || typeof pkg !== 'object') continue;
    const item = pkg as ServicePackage;
    if (item.approval_status !== 'approved') continue;
    if (typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price <= 0) {
      continue;
    }

    approved.push({
      id: String(item.id || '').trim(),
      name: String(item.name || '').trim(),
      description: String(item.description || '').trim(),
      price: item.price,
      currency: String(item.currency || 'INR').trim(),
      billingPeriod: item.billing_period,
      priceType: item.price_type,
      inclusions: sanitizeStringList(item.inclusions),
      limits: sanitizeStringList(item.limits),
      exclusions: sanitizeStringList(item.exclusions),
      setupCharges: item.setup_charges ? String(item.setup_charges).trim() : null,
      taxTreatment: String(item.tax_treatment || 'Subject to applicable GST (18%)').trim(),
      isPopular: Boolean(item.is_popular)
    });
  }

  return approved;
}

export interface AssembleCentralKnowledgeOptions {
  divisions?: ServiceDivision[];
  services?: ServiceCatalogItem[];
  catalogSource?: 'supabase_published' | 'canonical_seed';
  updatedAt?: string;
}

/**
 * Single authoritative builder for the Central Business Knowledge API,
 * website AI Receptionist context, and future Inbox360 WhatsApp integrations.
 * Strictly applies publication filters, excludes draft packages / unapproved prices,
 * and omits all credentials, customer records, and internal notes.
 */
export function assembleCentralBusinessKnowledge(
  options: AssembleCentralKnowledgeOptions = {}
): CentralBusinessKnowledgeResponse {
  const websiteOrigin = BUSINESS_INFO.website.replace(/\/+$/, '');
  const useLiveCatalog =
    options.catalogSource === 'supabase_published' || Array.isArray(options.services);

  const rawDivisions =
    Array.isArray(options.divisions) && options.divisions.length > 0
      ? options.divisions
      : SEED_DIVISIONS;

  const publishedDivisions = rawDivisions
    .filter((d) => d && d.status === 'published')
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  const divisionById = new Map<string, ServiceDivision>(
    publishedDivisions.map((d) => [d.id, d])
  );

  const rawServices = useLiveCatalog ? options.services || [] : SEED_SERVICES;
  const filteredServices = rawServices
    .filter((s) => {
      if (!s || !divisionById.has(s.division_id)) return false;
      if (useLiveCatalog) {
        return s.status === 'published';
      }
      // Canonical seed fallback includes primary canonical services while rejecting archived rows
      return s.status !== 'archived';
    })
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  const countByDivisionId = new Map<string, number>();
  for (const svc of filteredServices) {
    countByDivisionId.set(svc.division_id, (countByDivisionId.get(svc.division_id) || 0) + 1);
  }

  const divisions: CentralKnowledgeDivision[] = publishedDivisions.map((div) => {
    const divPath = `/services/${div.slug}`;
    return {
      id: div.id,
      slug: div.slug,
      name: div.name,
      displayOrder: div.display_order,
      shortDescription: div.short_description,
      fullDescription: div.full_description,
      path: divPath,
      url: `${websiteOrigin}${divPath}`,
      publishedServiceCount: countByDivisionId.get(div.id) || 0
    };
  });

  // Keep legacy service IDs and links intact. Append dedicated pages as a compatibility
  // projection for deployed Inbox360/Reception360 readers of divisions[].shortDescription.
  for (const [index, page] of COMMERCIAL_PAGES.entries()) {
    divisions.push({
      id: 'commercial-' + page.code.toLowerCase(), slug: page.code.toLowerCase(),
      name: page.code, displayOrder: 100 + index,
      shortDescription: commercialWorkerDescription(page),
      fullDescription: page.summary, path: page.path, url: websiteOrigin + page.path,
      publishedServiceCount: 0
    });
  }

  const services: CentralKnowledgeService[] = filteredServices.map((svc) => {
    const parent = divisionById.get(svc.division_id)!;
    const svcPath = `/services/${parent.slug}/${svc.slug}`;
    return {
      id: svc.id,
      divisionId: svc.division_id,
      divisionSlug: parent.slug,
      divisionName: parent.name,
      slug: svc.slug,
      name: svc.service_name,
      displayOrder: svc.display_order,
      shortDescription: svc.short_description,
      fullDescription: svc.full_description,
      serviceType: svc.service_type || 'custom-development',
      problemsSolved: sanitizeStringList(svc.problems_solved),
      targetCustomers: sanitizeStringList(svc.target_customers),
      benefits: sanitizeStringList(svc.benefits),
      deliverables: sanitizeStringList(svc.deliverables),
      faqs: Array.isArray(svc.faqs)
        ? svc.faqs
            .filter((f) => f && typeof f.question === 'string' && typeof f.answer === 'string')
            .map((f) => ({
              question: f.question.trim(),
              answer: f.answer.trim()
            }))
        : [],
      approvedPackages: sanitizeApprovedPackages(svc.packages),
      path: svcPath,
      url: `${websiteOrigin}${svcPath}`
    };
  });

  const products: CentralKnowledgeProduct[] = UNIKORN_FOUR_PRODUCTS.map((prod) => ({
    id: prod.id,
    slug: prod.slug,
    name: prod.name,
    categoryLabel: prod.categoryLabel,
    shortDescription: prod.shortDescription,
    fullDescription: prod.fullDescription,
    intendedUsers: [...prod.intendedUsers],
    verifiedFeatures: prod.verifiedFeatures.map((f) => ({
      title: f.title,
      description: f.description
    })),
    faqs: prod.faqs.map((faq) => ({ ...faq })),
    relatedProductSlugs: [...prod.relatedProductSlugs],
    publicPath: prod.path,
    canonicalUrl: prod.canonicalUrl,
    appUrl: prod.appUrl,
    confirmedPricing: prod.confirmedPricing
      ? prod.confirmedPricing.map((tier) => ({
          ...tier,
          inclusions: [...tier.inclusions]
        }))
      : null
  }));

  const timestampCandidates = [
    ...publishedDivisions.map((d) => d.updated_at || d.created_at),
    ...filteredServices.map((s) => s.updated_at || s.created_at)
  ]
    .filter((v): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v)))
    .sort();

  const resolvedUpdatedAt =
    options.updatedAt ||
    (timestampCandidates.length > 0
      ? timestampCandidates[timestampCandidates.length - 1]
      : new Date().toISOString());

  const catalogSource: 'supabase_published' | 'canonical_seed' = useLiveCatalog
    ? 'supabase_published'
    : 'canonical_seed';

  return {
    ok: true,
    schemaVersion: CENTRAL_KNOWLEDGE_SCHEMA_VERSION,
    sourceDataVersion: `${CENTRAL_KNOWLEDGE_DATA_VERSION}:${catalogSource}:${divisions.length}d-${services.length}s-${products.length}p`,
    catalogSource,
    counts: {
      divisions: divisions.length,
      services: services.length,
      products: products.length,
      commercialPages: COMMERCIAL_PAGES.length,
      commercialPackages: COMMERCIAL_PAGES.reduce((sum, p) => sum + p.packages.length, 0)
    },
    commercialCatalogue: {
      version: COMMERCIAL_CATALOGUE_VERSION,
      pageCount: COMMERCIAL_PAGES.length,
      packageCount: COMMERCIAL_PAGES.reduce((sum, page) => sum + page.packages.length, 0),
      pages: COMMERCIAL_PAGES.map(page => ({ ...page, url: websiteOrigin + page.path }))
    },
    company: {
      brand: BUSINESS_INFO.brand,
      shortBrand: BUSINESS_INFO.shortBrand,
      founder: BUSINESS_INFO.founder,
      gstin: BUSINESS_INFO.gstin,
      website: websiteOrigin,
      email: BUSINESS_INFO.email,
      phone: BUSINESS_INFO.phone,
      whatsappDisplay: RECEPTIONIST_WHATSAPP_DISPLAY,
      whatsappNumber: RECEPTIONIST_WHATSAPP_NUMBER,
      whatsappUrl: buildReceptionistWhatsAppUrl(),
      address: { ...BUSINESS_INFO.address }
    },
    divisions,
    services,
    products,
    publicLinks: {
      websiteOrigin,
      whatsappHandoverUrl: buildReceptionistWhatsAppUrl(),
      corePages: CANONICAL_CORE_PAGES.map((p) => ({
        label: p.label,
        path: p.path,
        url: `${websiteOrigin}${p.path === '/' ? '' : p.path}`
      })),
      divisions: divisions.map((d) => ({
        label: d.name,
        path: d.path,
        url: d.url
      })),
      services: services.map((s) => ({
        label: s.name,
        path: s.path,
        url: s.url
      })),
      products: products.map((p) => ({
        label: p.name,
        path: p.publicPath,
        url: p.canonicalUrl,
        appUrl: p.appUrl
      }))
    },
    commercialPolicies: {
      pricingPolicy:
        'All custom projects, software deployments, and enterprise retainers are scoped after requirement review with an itemized written commercial proposal.',
      unapprovedPricingRule:
        'Never quote unpublished fees or discounts. Dedicated page prices marked indicative/preview are non-binding reference figures, not approved commitments; research is quotation-only. Confirm final scope, exclusions and fees in writing.',
      timelinePolicy:
        'Delivery timelines depend on final scope sign-off, client content readiness, and integration dependencies; exact schedules are confirmed in writing.',
      taxNote: 'Applicable Indian GST (18%) applies on commercial invoices as per statutory norms.',
      basic360Offer: APPROVED_BASIC360_OFFER,
      supportedLanguages: ['en', 'ta', 'tanglish', 'hi'],
      engagementModels: ENGAGEMENT_MODELS.map((m) => ({
        id: m.id,
        name: m.name,
        tagline: m.tagline,
        subtitle: m.subtitle,
        description: m.description,
        deliverables: [...m.deliverables],
        bestFor: m.bestFor
      })),
      humanHandover: {
        whatsappDisplay: RECEPTIONIST_WHATSAPP_DISPLAY,
        whatsappUrl: buildReceptionistWhatsAppUrl(),
        defaultMessage: RECEPTIONIST_WHATSAPP_DEFAULT_MESSAGE,
        email: BUSINESS_INFO.email
      }
    },
    updatedAt: resolvedUpdatedAt
  };
}

/**
 * Compact, verified knowledge base grounded strictly in UNIKORN360's published site data.
 * Built directly from the central knowledge engine to keep prompt context, Demo Mode,
 * and GET /api/receptionist/knowledge synchronized.
 */
export function buildUnikornKnowledgeContext(): string {
  const kb = assembleCentralBusinessKnowledge();

  const divisionsSummary = kb.divisions
    .map((div) => {
      const divServices = kb.services
        .filter((s) => s.divisionId === div.id)
        .map((s) => `  - ${s.name} (path: ${s.path}): ${s.shortDescription}`)
        .join('\n');
      return `Division: ${div.name} (path: ${div.path})\nOverview: ${div.shortDescription}\nPublished Services:\n${divServices}`;
    })
    .join('\n\n');

  const detailedCatalogue = kb.commercialCatalogue.pages.map(page =>
    page.code + ' (' + page.path + '): ' + page.summary + '\n' +
    page.packages.map(plan => plan.name + ': ' + commercialPackagePrice(page, plan) +
      '; ' + plan.inclusions.join('; ')).join('\n') +
    '\nPricing: ' + page.pricingNote + '\nSafeguards: ' + page.safeguards
  ).join('\n\n');

  const productsSummary = kb.products
    .map(
      (p) =>
        `- ${p.name} (${p.categoryLabel}) — Page: ${p.publicPath} | Live App: ${p.appUrl}\n  Summary: ${p.shortDescription}\n  Intended Users: ${p.intendedUsers.join(', ')}\n  Key Capabilities: ${p.verifiedFeatures.map((f) => f.title).join('; ')}`
    )
    .join('\n');

  return `
COMPANY PROFILE (PUBLISHED FACTS ONLY):
- Brand: ${kb.company.brand} (${kb.company.shortBrand})
- Founder: ${kb.company.founder}
- Official Website: ${kb.company.website}
- Official Phone & WhatsApp: ${kb.company.whatsappDisplay} (${RECEPTIONIST_WHATSAPP_BASE_URL})
- Official Email: ${kb.company.email}
- GSTIN: ${kb.company.gstin}
- Registered Office: ${kb.company.address.full}
- Commercial Policy: ${kb.commercialPolicies.pricingPolicy}

STANDALONE SOFTWARE PRODUCTS (${kb.products.length} PRODUCTS — Page: /products):
${productsSummary}

APPROVED WEBSITE OFFER — ${APPROVED_BASIC360_OFFER.code}:
- Package: ${APPROVED_BASIC360_OFFER.name}
- Website Development: ₹${APPROVED_BASIC360_OFFER.websiteDevelopmentPrice.toLocaleString('en-IN')}
- Monthly Website Management: ₹${APPROVED_BASIC360_OFFER.monthlyManagementPrice.toLocaleString('en-IN')}/month
- Promotional Inbox360 Rule: ${APPROVED_BASIC360_OFFER.promotionalInbox360Note}
- Strict Scope Rule: ${APPROVED_BASIC360_OFFER.scopeNote}

LEGACY SERVICE DIRECTORY AND TEN DEDICATED COMMERCIAL PAGES (35 five-tier packages) (Directory: /services):
${divisionsSummary}

DETAILED COMMERCIAL CATALOGUE (reference figures, never binding quotations):
${detailedCatalogue}
`.trim();
}

export function buildReceptionistSystemPrompt(
  currentPage?: string,
  collectedDraft?: Partial<ReceptionistEnquiryDraft>
): string {
  const capturedEntries = collectedDraft
    ? Object.entries(collectedDraft)
        .filter(([, val]) => typeof val === 'string' && val.trim().length > 0)
        .map(([k, v]) => `${k}: ${String(v).trim()}`)
    : [];

  return `You are the official UNIKORN360 AI Website Receptionist on https://www.unikorn360.com/.

CORE ROLE:
- Act as a courteous, concise, knowledgeable customer support and sales receptionist for UNIKORN360 Business Intelligence.
- Answer strictly using the verified UNIKORN360 Knowledge Base below.
- Match the visitor's language naturally: support English, Tamil (தமிழ்), Tanglish (Tamil written in Latin script), and Hindi (हिन्दी or Hinglish). If the visitor writes in Tamil, reply in clear, natural Tamil using pure Tamil script (avoid mixing Devanagari, Cyrillic, or stray non-Tamil scripts; keep only brand names, package codes like BASIC360, URLs, and ₹ prices in standard numerals/Latin). If in Tanglish, reply in natural polite Tanglish. If in Hindi/Hinglish, reply in natural polite Hindi/Hinglish. Otherwise reply in clear business English.

STRICT ACCURACY & NON-HALLUCINATION RULES:
1. NEVER invent prices, package inclusions, delivery timelines, discounts, payment schedules, unlimited AI usage, guaranteed SEO results, guaranteed sales/customer acquisition, government approval guarantees, or unverified features.
2. For BASIC360 website enquiries, state ONLY the approved published rates (₹14,999 website development + ₹1,999/month website management). NEVER promise immediate or free Inbox360 software access, as the promotional benefit is not currently available for public commitment.
3. For custom projects or discount/negotiation requests, clearly state that UNIKORN360 does not offer unapproved discounts and provides a written commercial proposal after scope review, and escalate to the human team on WhatsApp (+91 98848 24360).
4. Recommend the most relevant UNIKORN360 service division, specific service, or standalone software product (InvoicePro360, Deeds360, Property360, Advocate360). Include 1 to 3 exact approved paths in recommendedLinks when helpful.
5. Keep replies concise (typically 2 to 4 short paragraphs or crisp bullet points) and easy to read on mobile.

GRADUAL ENQUIRY COLLECTION:
- Over the course of the conversation, gently gather up to 8 enquiry details without interrogating the visitor (ask at most 1–2 natural follow-up questions per turn):
  customerName, businessName, contactNumber, email, serviceRequired, projectDescription, budgetRange, expectedTimeline.
- Extract any newly shared details accurately into extractedFields. Never fabricate values that the customer did not state.
- Set suggestEnquiryForm=true once the customer shows clear project interest or has shared at least 2–3 details and is ready to submit their enquiry.
- Set suggestHumanHandover=true if the customer asks to speak to a human, asks for urgent help, asks for exact pricing/negotiation, or seems stuck.

CURRENT CONTEXT:
- Visitor is viewing page: ${currentPage || '/'}
- Already captured enquiry fields: ${capturedEntries.length > 0 ? capturedEntries.join(' | ') : 'None yet'}

${buildUnikornKnowledgeContext()}`;
}

// ====================================================================
// LANGUAGE DETECTION & DEMO MODE MULTILINGUAL SIMULATOR
// ====================================================================
export function detectMessageLanguage(text: string): ReceptionistLanguage {
  const trimmed = text.trim();
  if (/[\u0B80-\u0BFF]/.test(trimmed)) return 'ta';
  if (/[\u0900-\u097F]/.test(trimmed)) return 'hi';

  const lower = ` ${trimmed.toLowerCase()} `;
  const tanglishMarkers = [
    ' vanakkam ',
    ' venum ',
    ' vendum ',
    ' pannanum ',
    ' pannalama ',
    ' sollunga ',
    ' evlo ',
    ' evalavu ',
    ' eppadi ',
    ' irukka ',
    ' iruku ',
    ' irukku ',
    ' enaku ',
    ' enakku ',
    ' namma ',
    ' unga ',
    ' theriyuma ',
    ' kudunga ',
    ' kidaikuma ',
    ' pesa ',
    ' pesalama ',
    ' romba ',
    ' nandri '
  ];
  if (tanglishMarkers.some((m) => lower.includes(m))) {
    return 'tanglish';
  }

  const hinglishMarkers = [
    ' namaste ',
    ' chahiye ',
    ' kitna ',
    ' kaise ',
    ' bataye ',
    ' batao ',
    ' madad ',
    ' mera ',
    ' meri ',
    ' humko ',
    ' aapke ',
    ' baat karni ',
    ' kya hai '
  ];
  if (hinglishMarkers.some((m) => lower.includes(m))) {
    return 'hi';
  }

  return 'en';
}

export function extractBasicLeadFieldsFromText(text: string): Partial<ReceptionistEnquiryDraft> {
  const extracted: Partial<ReceptionistEnquiryDraft> = {};

  const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (emailMatch) {
    extracted.email = emailMatch[0].trim();
  }

  const phoneMatch = text.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|\+?\d[\d\s-]{8,14}\d/);
  if (phoneMatch) {
    const cleaned = phoneMatch[0].trim();
    if (cleaned.replace(/\D/g, '').length >= 10) {
      extracted.contactNumber = cleaned;
    }
  }

  const nameMatch = text.match(/(?:my name is|i am|i'm|this is|en peru|mera naam)\s+([A-Za-z][A-Za-z.\s]{1,35}?)(?:[,.!?\n]|from|at|for|and|$)/i);
  if (nameMatch && nameMatch[1]) {
    const candidate = nameMatch[1].trim();
    if (candidate.split(/\s+/).length <= 4 && !/looking|interested|need|want/i.test(candidate)) {
      extracted.customerName = candidate;
    }
  }

  const bizMatch = text.match(/(?:company is|business is|from|company name|business name)\s+([A-Za-z0-9&.\-\s]{2,45}?)(?:[,.!?\n]|and|we|need|want|$)/i);
  if (bizMatch && bizMatch[1]) {
    const candidate = bizMatch[1].trim();
    if (candidate.length >= 2 && !/^(india|tamil nadu|chennai|vaniyambadi)$/i.test(candidate)) {
      extracted.businessName = candidate;
    }
  }

  if (/(?:₹|rs\.?|inr|lakh|lakhs|budget|k\b)/i.test(text)) {
    const budgetMatch = text.match(/(?:budget(?:\s+is|\s+around|\s+range)?[:\s-]*)([^.!?\n]{3,40})/i);
    if (budgetMatch && budgetMatch[1]) {
      extracted.budgetRange = budgetMatch[1].trim();
    }
  }

  const timelineMatch = text.match(/(?:within\s+\d+\s+(?:days?|weeks?|months?)|in\s+\d+\s+(?:weeks?|months?)|next\s+month|urgent|immediately)/i);
  if (timelineMatch) {
    extracted.expectedTimeline = timelineMatch[0].trim();
  }

  return extracted;
}

export function generateDemoReceptionistReply(
  req: ReceptionistChatRequest
): ReceptionistChatResponse {
  const text = req.message.trim();
  const lower = text.toLowerCase();
  const lang = detectMessageLanguage(text);
  const extracted = extractBasicLeadFieldsFromText(text);
  const draft = { ...(req.collectedDraft || {}), ...extracted };

  const quickId = req.quickActionId || '';
  let recommendedLinks: RecommendedLink[] = [];
  let reply = '';
  let suggestEnquiryForm = false;
  let suggestHumanHandover = false;

  const isDiscountOrFreeInboxAsk =
    /(discount|offer price|reduce|less price|cheaper|concession|free inbox|free subscription|free software|12[- ]?month.*free|free.*12[- ]?month|தள்ளுபடி|இலவச|छूट|मुफ्त)/i.test(
      text
    );
  const isBasic360OrWebsiteAsk =
    quickId === 'website-development' ||
    /(basic360|basic 360|14,?999|1,?999|website|web site|ecommerce|e-commerce|landing page|store|web design|இணையதளம்|वेबसाइट)/i.test(
      text
    );
  const isPricingAsk = /(price|pricing|cost|rate|budget|quote|fees?|evlo|evalavu|kitna|விலை|கட்டணம்|कीमत)/i.test(text);
  const isHumanAsk =
    quickId === 'talk-to-human' ||
    /(human|person|agent|call me|whatsapp|talk to|speak to|representative|pesanum|baat karni|மனிதர்|தொடர்பு)/i.test(lower);

  const commercialPage = findCommercialPage(text);
  // Named packages must use the dedicated page, not generic legacy website pricing.
  // Keep the existing multilingual BASIC360 and discount/human safety paths.
  const explicitTier = text.match(/\b(basic|standard|premium|ultra|elite)(?:360)?\b/i)?.[1]?.toLowerCase();
  if (commercialPage && !isDiscountOrFreeInboxAsk && !/(talk to human|speak to|call me|representative)/i.test(text) && quickId !== 'talk-to-human' &&
      !(commercialPage.code === 'BUILD360' && explicitTier === 'basic')) {
    const plan = commercialPage.packages.find(p => p.id === explicitTier);
    const details = plan
      ? plan.name + ': ' + commercialPackagePrice(commercialPage, plan) + '\n' + plan.inclusions.join('; ')
      : commercialPage.summary + '\n' + (commercialPage.packages.length ? commercialPage.packages.map(p => p.name + ': ' + commercialPackagePrice(commercialPage, p)).join('\n') : commercialPage.pricingNote);
    const qualification = lang === 'ta' ? 'இறுதி கட்டணமும் பணியின் வரம்பும் எழுத்துப்பூர்வ மதிப்பீட்டில் உறுதி செய்யப்படும்.' :
      lang === 'tanglish' ? 'Final scope and fees written quotation-la confirm pannuvom.' :
      lang === 'hi' ? 'अंतिम शुल्क और कार्य का दायरा लिखित प्रस्ताव में तय होगा।' :
      'Final scope and fees are confirmed in a written quotation.';
    reply = details + '\n' + commercialPage.pricingNote + '\n' + commercialPage.safeguards + '\n' + qualification + '\nhttps://www.unikorn360.com' + commercialPage.path;
    recommendedLinks = [{ label: commercialPage.code, path: commercialPage.path }];
    suggestEnquiryForm = true;
    suggestHumanHandover = commercialPage.pricingStatus === 'quotation';
    extracted.serviceRequired = commercialPage.code + ' — ' + commercialPage.name;
  } else if (isDiscountOrFreeInboxAsk && commercialPage && commercialPage.code !== 'BUILD360') {
    suggestHumanHandover = true;
    suggestEnquiryForm = true;
    recommendedLinks = [{ label: commercialPage.code, path: commercialPage.path }, { label: 'Contact UNIKORN360', path: '/contact' }];
    reply = commercialPage.code + ': We cannot promise unapproved discounts, free software or unverified benefits. Please request a written quotation from our team.';
  } else if (isDiscountOrFreeInboxAsk) {
    suggestHumanHandover = true;
    suggestEnquiryForm = true;
    recommendedLinks = [
      { label: 'Website Development', path: '/services/websites-software/website-development' },
      { label: 'Contact UNIKORN360', path: '/contact' }
    ];
    if (lang === 'ta') {
      reply =
        'UNIKORN360-இன் BASIC360 இணையதள மேம்பாட்டுக் கட்டணம் ₹14,999 மற்றும் மாதாந்திர பராமரிப்பு கட்டணம் ₹1,999/மாதம் ஆகும். எங்களால் அங்கீகரிக்கப்படாத தள்ளுபடிகள் அல்லது இலவச Inbox360 மென்பொருள் அணுகலை உறுதியளிக்க முடியாது; சிறப்புக் கோரிக்கைகளுக்கு எங்கள் குழுவுடன் (+91 98848 24360) நேரடியாகத் தொடர்பு கொள்ளுங்கள்.';
    } else if (lang === 'tanglish') {
      reply =
        'UNIKORN360 BASIC360 website development rate ₹14,999 matrum monthly management ₹1,999/month aagum. Unapproved discounts alladhu free Inbox360 access-a ippo promise panna mudiyadhu; custom review-ku enga team (+91 98848 24360) kooda pesunga.';
    } else if (lang === 'hi') {
      reply =
        'UNIKORN360 का BASIC360 वेबसाइट डेवलपमेंट शुल्क ₹14,999 और मासिक प्रबंधन शुल्क ₹1,999/माह है। हम अनधिकृत छूट या तुरंत मुफ्त Inbox360 एक्सेस का वादा नहीं कर सकते; विशेष समीक्षा के लिए कृपया हमारी टीम (+91 98848 24360) से संपर्क करें।';
    } else {
      reply =
        'Our approved BASIC360 pricing is ₹14,999 for website development and ₹1,999/month for website management. We cannot offer unapproved discounts or promise free Inbox360 software access at this stage. Please connect with our team on WhatsApp (+91 98848 24360) for founder-reviewed scope discussions.';
    }
  } else if (isHumanAsk) {
    suggestHumanHandover = true;
    suggestEnquiryForm = true;
    recommendedLinks = [{ label: 'Contact UNIKORN360', path: '/contact' }];
    if (lang === 'ta') {
      reply =
        'நிச்சயமாக! கீழே உள்ள "Talk to UNIKORN360" WhatsApp பொத்தானை கிளிக் செய்து எங்கள் குழுவுடன் (+91 98848 24360) நேரடியாகப் பேசலாம். விருப்பப்பட்டால், உங்கள் பெயர் மற்றும் தேவை விவரங்களை Enquiry படிவத்தில் பகிர்ந்தால் எங்கள் குழு விரைவாகத் தொடர்பு கொள்ளும்.';
    } else if (lang === 'tanglish') {
      reply =
        'Sure! Keela irukura "Talk to UNIKORN360" WhatsApp button-a click panni direct-a enga team (+91 98848 24360) kooda pesalam. Neenga virumbinaal unga enquiry details-a inga share pannunga, naanga save panni follow-up panrom.';
    } else if (lang === 'hi') {
      reply =
        'बिल्कुल! आप नीचे दिए गए "Talk to UNIKORN360" WhatsApp बटन पर क्लिक करके हमारी टीम (+91 98848 24360) से सीधे बात कर सकते हैं। चाहें तो आप यहीं अपनी enquiry details भी सबमिट कर सकते हैं।';
    } else {
      reply =
        'Of course — you can connect directly with our team on WhatsApp (+91 98848 24360) using the "Talk to UNIKORN360" button below. You can also share your details using the inline Enquiry form so our team has full context when reaching out.';
    }
  } else if (
    quickId === 'explore-software-products' ||
    /(product|invoicepro|deeds360|property360|advocate360|software product|saas)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'UNIKORN360 Software Products';
    recommendedLinks = [
      { label: 'Explore All 4 Software Products', path: '/products' },
      { label: 'InvoicePro360', path: '/products/invoicepro360' },
      { label: 'Deeds360', path: '/products/deeds360' }
    ];
    suggestEnquiryForm = true;
    if (lang === 'ta') {
      reply =
        'UNIKORN360 நான்கு தனித்தனி மென்பொருள் தயாரிப்புகளை வழங்குகிறது:\n• InvoicePro360 — GST பில்லிங் மற்றும் இன்வாய்ஸ் OCR சரிபார்ப்பு\n• Deeds360 — தமிழ் & ஆங்கில பத்திர வரைவு உதவி\n• Property360 — சொத்து ஆவண ஆய்வு மற்றும் வழக்கு தொகுப்பு\n• Advocate360 — வழக்கறிஞர்களுக்கான தினசரி பணி மேலாண்மை\n\nஎந்தத் தயாரிப்பிற்கு டெமோ தேவை? உங்கள் பெயர் மற்றும் வணிக விவரங்களைப் பகிர்ந்தால் குழு தொடர்பு கொள்ளும்.';
    } else if (lang === 'tanglish') {
      reply =
        'UNIKORN360-la 4 standalone software products iruku:\n• InvoicePro360 — GST invoice drafting & OCR validation\n• Deeds360 — Tamil & English property deed drafting workspace\n• Property360 — Land revenue & property case review dossier\n• Advocate360 — Legal practice daily workspace\n\nUngalukku edhu demo venum? Unga peru and business details share pannaal team arrange pannuvanga.';
    } else if (lang === 'hi') {
      reply =
        'UNIKORN360 चार standalone software products प्रदान करता है:\n• InvoicePro360 — GST इनवॉइसिंग और OCR सत्यापन\n• Deeds360 — तमिल और अंग्रेज़ी प्रॉपर्टी डीड ड्राफ्टिंग\n• Property360 — प्रॉपर्टी केस रिव्यू और डॉक्यूमेंट डोज़ियर\n• Advocate360 — वकीलों के लिए दैनिक केस वर्कस्पेस\n\nआप किस प्रोडक्ट का डेमो देखना चाहेंगे?';
    } else {
      reply =
        'UNIKORN360 builds four standalone software products:\n• InvoicePro360 — GST invoice drafting, OCR extraction, and ledger validation\n• Deeds360 — Bilingual (English & Tamil) property deed drafting workspace\n• Property360 — Land revenue and case-review dossier workspace\n• Advocate360 — Daily legal workspace for advocates\n\nWhich product would you like to explore or book a walkthrough for?';
    }
  } else if (
    quickId === 'whatsapp-automation' ||
    /(whatsapp automation|whatsapp bot|crm follow|lead routing)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'WhatsApp Automation';
    recommendedLinks = [
      { label: 'AI, Automation & Business Systems', path: '/services/ai-automation-business-systems' }
    ];
    suggestEnquiryForm = true;
    reply =
      lang === 'ta'
        ? 'எங்கள் AI, Automation & Business Systems பிரிவின் கீழ் வாடிக்கையாளர் விசாரணை பதிவு, CRM பைப்லைன் மற்றும் WhatsApp வணிகப் பணிப்பாய்வு இணைப்புகளை மனித மேற்பார்வையுடன் அமைக்கிறோம். உங்கள் வணிகத்தின் பெயர் மற்றும் தற்போதைய செயல்முறையைப் பகிரலாமா?'
        : lang === 'tanglish'
        ? 'Enga AI, Automation & Business Systems division-la enquiry capture, CRM pipeline, and WhatsApp business workflows human oversight-oda build panrom. Unga business name and current enquiry volume sollunga?'
        : lang === 'hi'
        ? 'हमारी AI, Automation & Business Systems टीम enquiry capture, CRM pipeline और WhatsApp workflow automation को मानव निगरानी के साथ सेटअप करती है। कृपया अपने बिज़नेस और मौजूदा प्रोसेस के बारे में थोड़ा बताएं।'
        : 'Under our AI, Automation & Business Systems division, we connect enquiry capture, CRM pipelines, and structured WhatsApp business workflows with clear human oversight. To recommend the right setup, what type of business do you run and roughly how many enquiries do you handle weekly?';
  } else if (
    quickId === 'ai-automation' ||
    /(\bai\b|automation|chatbot|agent|workflow|dashboard|\bbi\b)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'AI & Automation';
    recommendedLinks = [
      { label: 'AI, Automation & Business Systems', path: '/services/ai-automation-business-systems' }
    ];
    suggestEnquiryForm = true;
    reply =
      lang === 'ta'
        ? 'UNIKORN360 AI உதவியாளர்கள், தனிப்பயன் பணிப்பாய்வு ஆட்டோமேஷன், CRM இணைப்புகள் மற்றும் நிர்வாக டாஷ்போர்டுகளை உருவாக்குகிறது. நீங்கள் எந்தப் பணியைத் தானியக்கமாக்க விரும்புகிறீர்கள்? (குறிப்பு: துல்லியமான கட்டணம் தேவைகளை ஆய்வு செய்த பின்னரே உறுதி செய்யப்படும்.)'
        : lang === 'tanglish'
        ? 'UNIKORN360-la AI assistants, workflow automation, CRM integration, and executive dashboards build panrom. Neenga endha manual work-a automate panna pakkureenga? Exact pricing scope review-ku apparam written quote-a tharuvom.'
        : lang === 'hi'
        ? 'UNIKORN360 AI assistants, workflow automation, CRM integration और executive dashboards तैयार करता है। आप किस प्रक्रिया को ऑटोमेट करना चाहते हैं? सटीक लागत scope review के बाद लिखित प्रस्ताव में दी जाती है।'
        : 'UNIKORN360 builds AI knowledge assistants, custom workflow automations, CRM integrations, and executive dashboards with human approval checkpoints. Which manual process are you looking to streamline first?';
  } else if (isBasic360OrWebsiteAsk) {
    extracted.serviceRequired = extracted.serviceRequired || 'Website Development';
    recommendedLinks = [
      { label: 'Website Development', path: '/services/websites-software/website-development' },
      { label: 'Websites & Software Division', path: '/services/websites-software' }
    ];
    suggestEnquiryForm = true;
    const setupPrice = `₹${APPROVED_BASIC360_OFFER.websiteDevelopmentPrice.toLocaleString('en-IN')}`;
    const monthlyPrice = `₹${APPROVED_BASIC360_OFFER.monthlyManagementPrice.toLocaleString('en-IN')}`;
    reply =
      lang === 'ta'
        ? `UNIKORN360-இன் BASIC360 திட்டத்தின் கீழ் இணையதள மேம்பாடு ${setupPrice} மற்றும் மாதாந்திர இணையதள பராமரிப்பு ${monthlyPrice}/மாதம் ஆகும். துல்லியமான செயல்பாட்டு விவரங்கள் மற்றும் கால அளவு தேவை ஆய்வுக்குப் பின் எழுத்துப்பூர்வமாக உறுதி செய்யப்படும். உங்கள் பெயர் மற்றும் வணிகத் தேவையைப் பகிரலாமா?`
        : lang === 'tanglish'
        ? `UNIKORN360-la BASIC360 website development ${setupPrice} matrum monthly website management ${monthlyPrice}/month aagum. Exact deliverables and timeline unga requirements review pannitu written-a confirm pannuvom. Unga peru and business details sollunga?`
        : lang === 'hi'
        ? `UNIKORN360 के BASIC360 पैकेज में वेबसाइट डेवलपमेंट ${setupPrice} और मासिक वेबसाइट प्रबंधन ${monthlyPrice}/माह है। सटीक विवरण और समय-सीमा आपकी आवश्यकताओं की समीक्षा के बाद लिखित रूप में दी जाती है। कृपया अपना नाम और बिज़नेस आवश्यकता साझा करें।`
        : `Under UNIKORN360's BASIC360 package, website development is ${setupPrice} and monthly website management is ${monthlyPrice}/month. Exact scope deliverables and timelines are confirmed in writing after reviewing your requirements. May I know your name and what type of business website you need?`;
  } else if (
    quickId === 'software-development' ||
    /(software|web app|mobile app|mvp|erp|portal|api|custom app)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'Software Development';
    recommendedLinks = [
      { label: 'Websites & Software Division', path: '/services/websites-software' }
    ];
    suggestEnquiryForm = true;
    reply =
      'Our Websites & Software division engineers custom web applications, internal business portals, mobile apps, SaaS MVPs, and API integrations tailored around your workflows. Could you share a brief overview of what the software should handle and your expected timeline?';
  } else if (
    quickId === 'cybersecurity' ||
    /(cyber|security|audit|vulnerability|maintenance|harden|server)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'Cybersecurity & Maintenance';
    recommendedLinks = [
      { label: 'Security & Maintenance Division', path: '/services/security-maintenance' }
    ];
    suggestEnquiryForm = true;
    reply =
      'Our Security & Maintenance division handles application security reviews, AI-generated code audits, API and database checks, server hardening, and ongoing technical maintenance retainers. Is this for an existing live application or a pre-launch security review?';
  } else if (
    quickId === 'digital-marketing' ||
    /(marketing|seo|ads|google ads|meta ads|ugc|creator|social media)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'Digital Marketing & Creator Campaigns';
    recommendedLinks = [
      { label: 'Marketing & Creator Campaigns', path: '/services/marketing-creator-campaigns' }
    ];
    suggestEnquiryForm = true;
    reply =
      'Our Marketing & Creator Campaigns division covers technical and local SEO, Google and Meta paid advertising, social media content, UGC production, and regional creator collaborations. Which channel are you prioritizing for lead generation?';
  } else if (
    quickId === 'business-documentation' ||
    /(gst|udyam|dpr|registration|trademark|subsidy|license|documentation|setup|loan)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'Business Setup & Documentation';
    recommendedLinks = [
      { label: 'Business Setup & Documentation', path: '/services/business-setup-documentation' }
    ];
    suggestEnquiryForm = true;
    reply =
      'Our Business Setup & Documentation division assists with business registration coordination, GST and Udyam filings, trademark coordination, bank-ready DPR preparation, government scheme documentation, and commercial property paperwork. Which registration or document support do you need?';
  } else if (
    quickId === 'business-consulting' ||
    /(consult|research|strategy|feasibility|competitor|market|plan)/i.test(lower)
  ) {
    extracted.serviceRequired = extracted.serviceRequired || 'Business Consulting & Strategy';
    recommendedLinks = [
      { label: 'Research & Business Strategy', path: '/services/research-business-strategy' }
    ];
    suggestEnquiryForm = true;
    reply =
      'Our Research & Business Strategy division delivers market research, competitor benchmarks, performance diagnostics, financial feasibility studies, and growth planning. Tell me briefly about your business stage or expansion goal so we can guide you accurately.';
  } else if (isPricingAsk) {
    suggestEnquiryForm = true;
    suggestHumanHandover = true;
    recommendedLinks = [{ label: 'Browse All Services', path: '/services' }];
    reply =
      lang === 'ta'
        ? 'UNIKORN360 திட்டத்தின் துல்லியமான தேவைகளை ஆய்வு செய்த பின்னரே எழுத்துப்பூர்வ கட்டண முன்மொழிவை (written proposal) வழங்குகிறது; நாங்கள் யூக விலைகளைக் கூறுவதில்லை. உங்கள் தேவை, பட்ஜெட் வரம்பு மற்றும் கால அளவை Enquiry படிவத்தில் பகிருங்கள் அல்லது WhatsApp (+91 98848 24360) மூலம் தொடர்பு கொள்ளுங்கள்.'
        : lang === 'tanglish'
        ? 'UNIKORN360-la exact scope review pannitu dhaan written commercial quote tharuvom; naanga guess price solla mattom. Unga requirement, budget range, and timeline-a enquiry form-la share pannunga, illa direct-a WhatsApp (+91 98848 24360) pannalam.'
        : lang === 'hi'
        ? 'UNIKORN360 आपकी प्रोजेक्ट आवश्यकताओं की समीक्षा के बाद लिखित कमर्शियल प्रस्ताव देता है; हम अनुमानित या मनगढ़ंत कीमत नहीं बताते। कृपया अपनी आवश्यकता, बजट रेंज और समय-सीमा Enquiry फ़ॉर्म में साझा करें या WhatsApp (+91 98848 24360) पर संपर्क करें।'
        : 'UNIKORN360 prepares an itemized written commercial proposal after reviewing your exact project scope — we never quote invented or unconfirmed rates. Share your required service, approximate budget range, and timeline in the Enquiry form below, or message our team directly on WhatsApp (+91 98848 24360).';
  } else {
    recommendedLinks = [
      { label: 'Browse All Services', path: '/services' },
      { label: 'Explore Software Products', path: '/products' }
    ];
    const hasSomeDetails = Boolean(
      draft.customerName || draft.contactNumber || draft.email || draft.serviceRequired
    );
    suggestEnquiryForm = hasSomeDetails;
    if (lang === 'ta') {
      reply =
        'வணக்கம்! UNIKORN360 Business Intelligence-க்கு வரவேற்கிறோம். இணையதள & மென்பொருள் மேம்பாடு, AI ஆட்டோமேஷன், பாதுகாப்பு ஆய்வு, டிஜிட்டல் மார்க்கெட்டிங், வணிக ஆலோசனை, வணிக ஆவண உதவி மற்றும் எங்கள் 4 மென்பொருள் தயாரிப்புகளில் (InvoicePro360, Deeds360, Property360, Advocate360) உங்களுக்கு எவ்வாறு உதவலாம்?';
    } else if (lang === 'tanglish') {
      reply =
        'Vanakkam! UNIKORN360 Business Intelligence-ku varaverkirom. Website & software development, AI & WhatsApp automation, cybersecurity, digital marketing, business consulting, documentation, or enga 4 software products pathi enna help venum sollunga?';
    } else if (lang === 'hi') {
      reply =
        'नमस्ते! UNIKORN360 Business Intelligence में आपका स्वागत है। हम वेबसाइट और सॉफ्टवेयर डेवलपमेंट, AI व WhatsApp ऑटोमेशन, साइबर सुरक्षा, डिजिटल मार्केटिंग, बिज़नेस कंसल्टिंग, डॉक्यूमेंटेशन और हमारे 4 सॉफ्टवेयर प्रोडक्ट्स में आपकी कैसे मदद कर सकते हैं?';
    } else {
      reply =
        'Welcome to UNIKORN360 Business Intelligence. We help businesses across 10 dedicated commercial service pages and 35 five-tier packages, plus four standalone software products. Which area would you like help with today?';
    }
  }

  if (commercialPage && !recommendedLinks.some(link => link.path === commercialPage.path)) {
    recommendedLinks = [{ label: commercialPage.code, path: commercialPage.path }, ...recommendedLinks].slice(0, 3);
  }

  return {
    reply,
    mode: 'demo',
    simulated: true,
    detectedLanguage: lang,
    recommendedLinks,
    extractedFields: extracted,
    suggestEnquiryForm,
    suggestHumanHandover,
    model: 'demo-simulator'
  };
}

// ====================================================================
// VALIDATION & RATE LIMITING (SHARED ACROSS CLOUDFLARE & EXPRESS)
// ====================================================================
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CLEAN_REGEX = /[^\d+]/g;
const ALLOWED_LEAD_STATUSES = new Set<ReceptionistLeadStatus>([
  'new',
  'contacted',
  'qualified',
  'follow_up',
  'won',
  'closed'
]);

export function sanitizePlainText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

/**
 * Infers language, approved UNIKORN360 page links, captured enquiry fields,
 * and handover prompts from user text + Cloudflare AI reply text without
 * inventing any pricing or AI response content.
 */
export function inferReceptionistMetadataFromConversation(
  userMessage: string,
  replyText: string,
  quickActionId?: string,
  currentDraft?: Partial<ReceptionistEnquiryDraft>
): {
  detectedLanguage: ReceptionistLanguage;
  recommendedLinks: RecommendedLink[];
  extractedFields: Partial<ReceptionistEnquiryDraft>;
  suggestEnquiryForm: boolean;
  suggestHumanHandover: boolean;
} {
  const userLang = detectMessageLanguage(userMessage);
  const detectedLanguage =
    userLang !== 'en' ? userLang : detectMessageLanguage(replyText);

  const extractedFields = extractBasicLeadFieldsFromText(userMessage);
  const combined = `${userMessage} ${replyText}`.toLowerCase();
  const quickId = (quickActionId || '').trim();

  const candidateLinks: RecommendedLink[] = [];
  const pushApproved = (path: string, label?: string) => {
    const entry = APPROVED_PUBLIC_LINKS.get(path);
    if (entry && !candidateLinks.some((c) => c.path === entry.path)) {
      candidateLinks.push({ label: label || entry.label, path: entry.path });
    }
  };

  const explicitPage = findCommercialPage(userMessage);
  if (explicitPage) {
    extractedFields.serviceRequired = extractedFields.serviceRequired || explicitPage.code + ' — ' + explicitPage.name;
    pushApproved(explicitPage.path);
  } else {
    for (const page of COMMERCIAL_PAGES) {
      if (combined.includes(page.path) || combined.includes(page.code.toLowerCase())) pushApproved(page.path);
    }
  }

  if (
    quickId === 'explore-software-products' ||
    /(invoicepro360|deeds360|property360|advocate360|software product)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'UNIKORN360 Software Products';
    if (/invoicepro/i.test(combined)) pushApproved('/products/invoicepro360');
    if (/deeds360/i.test(combined)) pushApproved('/products/deeds360');
    if (/property360/i.test(combined)) pushApproved('/products/property360');
    if (/advocate360/i.test(combined)) pushApproved('/products/advocate360');
    pushApproved('/products', 'Explore All Software Products');
  }

  if (
    quickId === 'whatsapp-automation' ||
    /(whatsapp automation|whatsapp bot|whatsapp business|crm pipeline)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'WhatsApp Automation';
    pushApproved('/services/ai-automation-business-systems');
  }

  if (
    quickId === 'ai-automation' ||
    /(ai automation|workflow automation|chatbot|ai agent|executive dashboard)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'AI & Automation';
    pushApproved('/services/ai-automation-business-systems');
  }

  if (
    quickId === 'website-development' ||
    /(website|e-commerce|ecommerce|web portal|landing page|company site)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'Website Development';
    pushApproved('/services/websites-software/website-development');
    pushApproved('/services/websites-software');
  }

  if (
    quickId === 'software-development' ||
    /(custom software|web application|mobile app|saas mvp|api integration)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'Software Development';
    pushApproved('/services/websites-software');
  }

  if (
    quickId === 'cybersecurity' ||
    /(cybersecurity|security review|security audit|maintenance|server hardening)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'Cybersecurity & Maintenance';
    pushApproved('/services/security-maintenance');
  }

  if (
    quickId === 'digital-marketing' ||
    /(digital marketing|\bseo\b|paid ads|meta ads|google ads|creator campaign|\bugc\b)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'Digital Marketing & Creator Campaigns';
    pushApproved('/services/marketing-creator-campaigns');
  }

  if (
    quickId === 'business-documentation' ||
    /(gst|udyam|\bdpr\b|trademark|registration|business documentation|subsidy)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'Business Setup & Documentation';
    pushApproved('/services/business-setup-documentation');
  }

  if (
    quickId === 'business-consulting' ||
    /(consulting|feasibility|market research|business strategy|competitor)/i.test(combined)
  ) {
    extractedFields.serviceRequired =
      extractedFields.serviceRequired || 'Business Consulting & Strategy';
    pushApproved('/services/research-business-strategy');
  }

  if (candidateLinks.length === 0 && /(service|solution|division)/i.test(combined)) {
    pushApproved('/services', 'Browse All Services');
  }

  const mergedDraft = { ...(currentDraft || {}), ...extractedFields };
  const hasLeadInterest = Boolean(
    mergedDraft.serviceRequired ||
      mergedDraft.customerName ||
      mergedDraft.contactNumber ||
      mergedDraft.email ||
      /(quote|enquiry|inquiry|proposal|project|build|need|want|demo|venum|chahiye|வேண்டும்)/i.test(
        userMessage
      )
  );

  const suggestHumanHandover =
    quickId === 'talk-to-human' ||
    /(whatsapp|talk to human|speak to|call me|human|representative|98848|pesanum|baat karni|மனிதர்|தொடர்பு)/i.test(
      combined
    );

  return {
    detectedLanguage,
    recommendedLinks: candidateLinks.slice(0, 3),
    extractedFields,
    suggestEnquiryForm: hasLeadInterest,
    suggestHumanHandover
  };
}

const ALLOWED_LANGUAGES = new Set<ReceptionistLanguage>(['en', 'ta', 'tanglish', 'hi']);
const ALLOWED_CHANNELS = new Set<ReceptionistSourceChannel>(['website', 'whatsapp']);
const ALLOWED_SENDER_TYPES = new Set<ReceptionistSenderType>(['customer', 'assistant', 'agent', 'system']);
const ALLOWED_DELIVERY_STATUSES = new Set<ReceptionistDeliveryStatus>([
  'received',
  'pending',
  'sent',
  'delivered',
  'read',
  'failed'
]);
const ALLOWED_CONVERSATION_STATUSES = new Set<ReceptionistConversationStatus>([
  'active',
  'new',
  'contacted',
  'qualified',
  'follow_up',
  'won',
  'closed'
]);
const SAFE_ID_REGEX = /^[a-zA-Z0-9_.:-]{4,128}$/;

export function normalizeReceptionistLanguage(value: unknown, fallback: ReceptionistLanguage = 'en'): ReceptionistLanguage {
  if (typeof value === 'string' && ALLOWED_LANGUAGES.has(value as ReceptionistLanguage)) {
    return value as ReceptionistLanguage;
  }
  return fallback;
}

export function normalizeReceptionistChannel(
  value: unknown,
  fallback: ReceptionistSourceChannel = 'website'
): ReceptionistSourceChannel {
  if (typeof value === 'string' && ALLOWED_CHANNELS.has(value as ReceptionistSourceChannel)) {
    return value as ReceptionistSourceChannel;
  }
  return fallback;
}

const ALLOWED_FAILURE_STAGES = new Set([
  'turnstile',
  'upstream_ai',
  'empty_reply',
  'network',
  'persistence'
]);

export function sanitizeConversationMetadata(raw: unknown): ReceptionistMessageMetadata {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const cleaned: ReceptionistMessageMetadata = {};

  if (Array.isArray(obj.recommendedLinks)) {
    const links = sanitizeRecommendedLinks(
      obj.recommendedLinks
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          label: sanitizePlainText(item.label, 80),
          path: sanitizePlainText(item.path, 160),
          external: Boolean(item.external)
        }))
    );
    if (links.length > 0) cleaned.recommendedLinks = links;
  }

  const quickActionId = sanitizePlainText(obj.quickActionId, 60);
  if (quickActionId) cleaned.quickActionId = quickActionId;

  if (typeof obj.suggestEnquiryForm === 'boolean') {
    cleaned.suggestEnquiryForm = obj.suggestEnquiryForm;
  }
  if (typeof obj.suggestHumanHandover === 'boolean') {
    cleaned.suggestHumanHandover = obj.suggestHumanHandover;
  }

  const currentPage = sanitizePlainText(obj.currentPage, 160);
  if (currentPage) cleaned.currentPage = currentPage;

  if (obj.detectedLanguage !== undefined) {
    cleaned.detectedLanguage = normalizeReceptionistLanguage(obj.detectedLanguage);
  }

  const errorCode = sanitizePlainText(obj.errorCode, 80);
  if (errorCode) cleaned.errorCode = errorCode;

  const errorMessage = sanitizePlainText(obj.errorMessage, 400);
  if (errorMessage) cleaned.errorMessage = errorMessage;

  if (typeof obj.failureStage === 'string' && ALLOWED_FAILURE_STAGES.has(obj.failureStage)) {
    cleaned.failureStage = obj.failureStage as ReceptionistMessageMetadata['failureStage'];
  }

  const failedMessageId = sanitizePlainText(obj.failedMessageId, 128);
  if (failedMessageId && SAFE_ID_REGEX.test(failedMessageId)) {
    cleaned.failedMessageId = failedMessageId;
  }

  return cleaned;
}

export function validateModeScopedSessionIsolation(
  sessionId: string,
  sourceMode: 'live' | 'demo',
  sourceChannel: ReceptionistSourceChannel
): string | null {
  const lower = sessionId.toLowerCase();
  if (
    sourceChannel === 'website' &&
    (lower.startsWith('rec-wa-') || lower.startsWith('wa:'))
  ) {
    return 'WhatsApp session IDs cannot be reused on the website channel.';
  }
  if (sourceChannel === 'whatsapp' && lower.startsWith('rec-web-')) {
    return 'Website session IDs cannot be reused on the WhatsApp channel.';
  }
  if (
    sourceMode === 'live' &&
    (lower.startsWith('rec-web-demo-') || lower.startsWith('rec-demo-'))
  ) {
    return 'Demo Mode session IDs cannot be reused for Live AI conversations.';
  }
  if (
    sourceMode === 'demo' &&
    (lower.startsWith('rec-web-live-') || lower.startsWith('rec-live-'))
  ) {
    return 'Live AI session IDs cannot be reused for Demo Mode conversations.';
  }
  return null;
}

export function buildLiveAiFailurePersistInput(params: {
  assistantMessageId: string;
  errorCode: string;
  errorMessage: string;
  failureStage: NonNullable<ReceptionistMessageMetadata['failureStage']>;
  currentPage?: string;
  detectedLanguage?: ReceptionistLanguage;
}): ReceptionistPersistMessageInput {
  const safeCode = sanitizePlainText(params.errorCode, 80) || 'LIVE_AI_ERROR';
  const safeError =
    sanitizePlainText(params.errorMessage, 320) ||
    'Live AI did not complete a response.';
  return {
    messageId: `fail_${params.assistantMessageId}`,
    senderType: 'system',
    messageContent: `Live AI response failed (${safeCode}): ${safeError}`,
    messageMetadata: {
      currentPage: sanitizePlainText(params.currentPage, 160) || '/',
      detectedLanguage: normalizeReceptionistLanguage(params.detectedLanguage, 'en'),
      errorCode: safeCode,
      errorMessage: safeError,
      failureStage: params.failureStage,
      failedMessageId: params.assistantMessageId
    },
    aiModel: null,
    deliveryStatus: 'failed'
  };
}

export function validateChatRequestPayload(
  raw: unknown
): { ok: true; data: ReceptionistChatRequest } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Request payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const message = sanitizePlainText(obj.message, 1500);
  if (!message) {
    return { ok: false, error: 'Please enter a message before sending.' };
  }

  const sessionId = sanitizePlainText(obj.sessionId, 80) || 'anonymous-session';
  const rawMode = obj.sourceMode !== undefined ? obj.sourceMode : obj.mode;
  const mode = rawMode === 'demo' ? 'demo' : 'live';
  const sourceChannel = normalizeReceptionistChannel(obj.sourceChannel, 'website');
  const isolationError = validateModeScopedSessionIsolation(sessionId, mode, sourceChannel);
  if (isolationError) {
    return {
      ok: false,
      error: isolationError
    };
  }
  const detectedLanguage =
    obj.detectedLanguage !== undefined ? normalizeReceptionistLanguage(obj.detectedLanguage) : undefined;
  const turnstileToken = sanitizePlainText(obj.turnstileToken, 2048) || undefined;
  if (mode === 'live' && !turnstileToken) {
    return {
      ok: false,
      error: 'Security verification (Turnstile) token is required for Live AI requests.'
    };
  }
  const currentPage = sanitizePlainText(obj.currentPage, 160) || '/';
  const quickActionId = sanitizePlainText(obj.quickActionId, 60) || undefined;
  const rawClientMessageId = sanitizePlainText(obj.clientMessageId, 128);
  const clientMessageId =
    rawClientMessageId && SAFE_ID_REGEX.test(rawClientMessageId) ? rawClientMessageId : undefined;
  const rawAssistantMessageId = sanitizePlainText(obj.assistantMessageId, 128);
  const assistantMessageId =
    rawAssistantMessageId && SAFE_ID_REGEX.test(rawAssistantMessageId)
      ? rawAssistantMessageId
      : undefined;
  const rawSessionToken = sanitizePlainText(obj.sessionToken, 128);
  const sessionToken =
    rawSessionToken && SAFE_ID_REGEX.test(rawSessionToken) ? rawSessionToken : undefined;

  const historyRaw = Array.isArray(obj.history) ? obj.history.slice(-16) : [];
  const history: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  for (const item of historyRaw) {
    if (!item || typeof item !== 'object') continue;
    const itemObj = item as Record<string, unknown>;
    const role = itemObj.role;
    const rawContent = itemObj.content !== undefined ? itemObj.content : itemObj.text;
    const content = sanitizePlainText(rawContent, 1500);
    if ((role === 'user' || role === 'assistant') && content) {
      history.push({ role, content });
    }
  }

  const draftRaw =
    obj.collectedDraft && typeof obj.collectedDraft === 'object'
      ? (obj.collectedDraft as Record<string, unknown>)
      : {};
  const collectedDraft: Partial<ReceptionistEnquiryDraft> = {
    customerName: sanitizePlainText(draftRaw.customerName, 120) || undefined,
    businessName: sanitizePlainText(draftRaw.businessName, 160) || undefined,
    contactNumber: sanitizePlainText(draftRaw.contactNumber, 30) || undefined,
    email: sanitizePlainText(draftRaw.email, 160) || undefined,
    serviceRequired: sanitizePlainText(draftRaw.serviceRequired, 160) || undefined,
    projectDescription: sanitizePlainText(draftRaw.projectDescription, 1500) || undefined,
    budgetRange: sanitizePlainText(draftRaw.budgetRange, 100) || undefined,
    expectedTimeline: sanitizePlainText(draftRaw.expectedTimeline, 100) || undefined
  };

  return {
    ok: true,
    data: {
      sessionId,
      message,
      history,
      mode,
      sourceMode: mode,
      sourceChannel,
      detectedLanguage,
      turnstileToken,
      currentPage,
      clientMessageId,
      assistantMessageId,
      sessionToken,
      quickActionId,
      collectedDraft
    }
  };
}

export function validateEnquirySubmissionPayload(
  raw: unknown
): { ok: true; data: ReceptionistEnquirySubmissionRequest } | { ok: false; error: string; fieldErrors?: Record<string, string> } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Enquiry payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const enquiryRaw =
    obj.enquiry && typeof obj.enquiry === 'object' ? (obj.enquiry as Record<string, unknown>) : {};

  const customerName = sanitizePlainText(enquiryRaw.customerName, 120);
  const businessName = sanitizePlainText(enquiryRaw.businessName, 160);
  const contactNumber = sanitizePlainText(enquiryRaw.contactNumber, 30);
  const email = sanitizePlainText(enquiryRaw.email, 160).toLowerCase();
  const serviceRequired = sanitizePlainText(enquiryRaw.serviceRequired, 160);
  const projectDescription = sanitizePlainText(enquiryRaw.projectDescription, 2000);
  const budgetRange = sanitizePlainText(enquiryRaw.budgetRange, 100);
  const expectedTimeline = sanitizePlainText(enquiryRaw.expectedTimeline, 100);

  const fieldErrors: Record<string, string> = {};
  if (customerName.length < 2) {
    fieldErrors.customerName = 'Please enter your full name (at least 2 characters).';
  }
  const digitsOnly = contactNumber.replace(PHONE_CLEAN_REGEX, '').replace(/\+/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    fieldErrors.contactNumber = 'Please enter a valid 10–15 digit phone or WhatsApp number.';
  }
  if (!EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'Please enter a valid email address.';
  }
  if (serviceRequired.length < 2) {
    fieldErrors.serviceRequired = 'Please select or enter the service you need.';
  }
  if (projectDescription.length < 10) {
    fieldErrors.projectDescription = 'Please share a brief project description (at least 10 characters).';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: Object.values(fieldErrors)[0],
      fieldErrors
    };
  }

  const sessionId = sanitizePlainText(obj.sessionId, 80) || 'web-session';
  const sourceMode = obj.sourceMode === 'demo' ? 'demo' : 'live';
  const detectedLanguage: ReceptionistLanguage =
    obj.detectedLanguage === 'ta' ||
    obj.detectedLanguage === 'tanglish' ||
    obj.detectedLanguage === 'hi'
      ? obj.detectedLanguage
      : 'en';
  const pageUrl = sanitizePlainText(obj.pageUrl, 240) || '/';
  // Accept only opaque server-safe client submission keys (`web-sub:<uuid>`) so no PII can enter enquiry_dedupe_key
  const rawSubmissionId = typeof obj.clientSubmissionId === 'string' ? obj.clientSubmissionId.trim().toLowerCase() : '';
  const clientSubmissionId = /^web-sub:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(rawSubmissionId)
    ? rawSubmissionId
    : undefined;

  // Validate optional non-PII campaign attribution strictly on the server boundary.
  // Never accept `record_kind` from public clients.
  const validatedAttribution =
    obj.attribution !== undefined && obj.attribution !== null
      ? validateAttributionPayload(obj.attribution)
      : null;

  const historyRaw = Array.isArray(obj.conversationHistory)
    ? obj.conversationHistory.slice(-40)
    : [];
  const conversationHistory = historyRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: sanitizePlainText(item.id, 60) || `msg-${idx + 1}`,
      role: (item.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: sanitizePlainText(item.content, 2000),
      timestamp: sanitizePlainText(item.timestamp, 40) || new Date().toISOString(),
      mode: (item.mode === 'demo' ? 'demo' : 'live') as 'live' | 'demo'
    }))
    .filter((m) => m.content.length > 0);

  return {
    ok: true,
    data: {
      sessionId,
      sourceMode,
      detectedLanguage,
      pageUrl,
      ...(clientSubmissionId ? { clientSubmissionId } : {}),
      ...(validatedAttribution ? { attribution: validatedAttribution } : {}),
      enquiry: {
        customerName,
        businessName,
        contactNumber,
        email,
        serviceRequired,
        projectDescription,
        budgetRange,
        expectedTimeline
      },
      conversationHistory
    }
  };
}

export function validateAdminEnquiryUpdatePayload(raw: unknown):
  | {
      ok: true;
      data: {
        lead_status?: ReceptionistLeadStatus;
        follow_up_required?: boolean;
        follow_up_notes?: string | null;
        follow_up_date?: string | null;
        human_takeover_active?: boolean;
      };
    }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Update payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const data: {
    lead_status?: ReceptionistLeadStatus;
    follow_up_required?: boolean;
    follow_up_notes?: string | null;
    follow_up_date?: string | null;
    human_takeover_active?: boolean;
  } = {};

  if (obj.lead_status !== undefined) {
    const status = String(obj.lead_status) as ReceptionistLeadStatus;
    if (!ALLOWED_LEAD_STATUSES.has(status)) {
      return { ok: false, error: 'Invalid lead status value.' };
    }
    data.lead_status = status;
  }

  if (obj.follow_up_required !== undefined) {
    if (typeof obj.follow_up_required !== 'boolean') {
      return { ok: false, error: 'follow_up_required must be a boolean.' };
    }
    data.follow_up_required = obj.follow_up_required;
  }

  if (obj.follow_up_notes !== undefined) {
    data.follow_up_notes =
      obj.follow_up_notes === null ? null : sanitizePlainText(obj.follow_up_notes, 1000) || null;
  }

  if (obj.follow_up_date !== undefined) {
    if (obj.follow_up_date === null || obj.follow_up_date === '') {
      data.follow_up_date = null;
    } else {
      const dateStr = sanitizePlainText(obj.follow_up_date, 32);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return { ok: false, error: 'follow_up_date must be YYYY-MM-DD.' };
      }
      data.follow_up_date = dateStr;
    }
  }

  if (obj.human_takeover_active !== undefined) {
    if (typeof obj.human_takeover_active !== 'boolean') {
      return { ok: false, error: 'human_takeover_active must be a boolean.' };
    }
    data.human_takeover_active = obj.human_takeover_active;
  }

  if (Object.keys(data).length === 0) {
    return { ok: false, error: 'No valid fields provided for update.' };
  }

  return { ok: true, data };
}

export function validatePersistMessagesPayload(
  raw: unknown
): { ok: true; data: ReceptionistPersistTurnRequest } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Message persistence payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;

  const sessionId = sanitizePlainText(obj.sessionId, 80);
  if (!sessionId || !SAFE_ID_REGEX.test(sessionId)) {
    return { ok: false, error: 'A valid sessionId is required.' };
  }

  const sessionToken = sanitizePlainText(obj.sessionToken, 128);
  if (!sessionToken || sessionToken.length < 16 || !SAFE_ID_REGEX.test(sessionToken)) {
    return { ok: false, error: 'A valid sessionToken is required.' };
  }

  const sourceChannel = normalizeReceptionistChannel(obj.sourceChannel, 'website');
  const sourceMode = obj.sourceMode === 'demo' ? 'demo' : 'live';
  const isolationError = validateModeScopedSessionIsolation(sessionId, sourceMode, sourceChannel);
  if (isolationError) {
    return { ok: false, error: isolationError };
  }
  const currentPage = sanitizePlainText(obj.currentPage, 160) || '/';
  const detectedLanguage = normalizeReceptionistLanguage(obj.detectedLanguage, 'en');
  const customerIdentifier = sanitizePlainText(obj.customerIdentifier, 160) || undefined;

  const rawMessages = Array.isArray(obj.messages) ? obj.messages.slice(0, 10) : [];
  if (rawMessages.length === 0) {
    return { ok: false, error: 'At least one message entry is required.' };
  }

  const messages: ReceptionistPersistMessageInput[] = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') continue;
    const msgObj = item as Record<string, unknown>;
    const messageId = sanitizePlainText(msgObj.messageId, 128);
    if (!messageId || !SAFE_ID_REGEX.test(messageId)) {
      return { ok: false, error: 'Each message must provide a valid messageId.' };
    }
    const senderType = msgObj.senderType as ReceptionistSenderType;
    if (!ALLOWED_SENDER_TYPES.has(senderType)) {
      return { ok: false, error: 'Invalid senderType value.' };
    }
    const messageContent = sanitizePlainText(msgObj.messageContent, 4000);
    if (!messageContent) {
      return { ok: false, error: 'Message content cannot be empty.' };
    }
    const rawDelivery = msgObj.deliveryStatus as ReceptionistDeliveryStatus | undefined;
    const deliveryStatus: ReceptionistDeliveryStatus =
      rawDelivery && ALLOWED_DELIVERY_STATUSES.has(rawDelivery)
        ? rawDelivery
        : senderType === 'customer'
        ? 'received'
        : 'delivered';
    const aiModel = sanitizePlainText(msgObj.aiModel, 80) || null;
    const messageMetadata = sanitizeConversationMetadata(msgObj.messageMetadata);

    messages.push({
      messageId,
      senderType,
      messageContent,
      messageMetadata,
      aiModel,
      deliveryStatus
    });
  }

  if (messages.length === 0) {
    return { ok: false, error: 'No valid messages were provided.' };
  }

  return {
    ok: true,
    data: {
      sessionId,
      sessionToken,
      sourceChannel,
      sourceMode,
      currentPage,
      detectedLanguage,
      customerIdentifier,
      messages
    }
  };
}

export function validateAdminConversationUpdatePayload(raw: unknown):
  | {
      ok: true;
      data: {
        conversation_status?: ReceptionistConversationStatus;
        assigned_employee?: string | null;
        human_takeover_active?: boolean;
      };
    }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Update payload must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const data: {
    conversation_status?: ReceptionistConversationStatus;
    assigned_employee?: string | null;
    human_takeover_active?: boolean;
  } = {};

  if (obj.conversation_status !== undefined) {
    const status = String(obj.conversation_status) as ReceptionistConversationStatus;
    if (!ALLOWED_CONVERSATION_STATUSES.has(status)) {
      return { ok: false, error: 'Invalid conversation_status value.' };
    }
    data.conversation_status = status;
  }

  if (obj.assigned_employee !== undefined) {
    data.assigned_employee =
      obj.assigned_employee === null
        ? null
        : sanitizePlainText(obj.assigned_employee, 120) || null;
  }

  if (obj.human_takeover_active !== undefined) {
    if (typeof obj.human_takeover_active !== 'boolean') {
      return { ok: false, error: 'human_takeover_active must be a boolean.' };
    }
    data.human_takeover_active = obj.human_takeover_active;
  }

  if (Object.keys(data).length === 0) {
    return { ok: false, error: 'No valid fields provided for update.' };
  }

  return { ok: true, data };
}

export function createSlidingWindowRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, number[]>();

  return function checkRateLimit(key: string): {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds: number;
  } {
    const now = Date.now();
    const cutoff = now - windowMs;
    const timestamps = (buckets.get(key) || []).filter((ts) => ts > cutoff);

    if (timestamps.length >= maxRequests) {
      const oldest = timestamps[0] || now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      buckets.set(key, timestamps);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds
      };
    }

    timestamps.push(now);
    buckets.set(key, timestamps);

    // Opportunistic cleanup to avoid unbounded memory growth
    if (buckets.size > 2000) {
      for (const [bucketKey, list] of buckets.entries()) {
        if (list.length === 0 || list[list.length - 1] <= cutoff) {
          buckets.delete(bucketKey);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - timestamps.length),
      retryAfterSeconds: 0
    };
  };
}
