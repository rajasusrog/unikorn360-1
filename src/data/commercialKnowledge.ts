import { BUILD360_PLANS } from './build360';
import { SECURE360 } from './secure360';
import { GROW360 } from './grow360';
import { AUTOMATE360 } from './automate360';
import { RESEARCH360 } from './research360';
import { SETUP360 } from './setup360';
import { INFLUENCE360 } from './influence360';
import { INDUSTRY360_PACKAGES } from './industry360';
import { PROFESSION360_PLANS, PROFESSION360_PROFILES } from './profession360';
import { LIFE360_DOMAINS, LIFE360_GROUPS } from './life360';
import type { CommercialPlan, CommercialDivision } from './commercialDivision';

export const COMMERCIAL_CATALOGUE_VERSION = 'commercial-catalogue-2026-12-21' as const;

export interface CommercialKnowledgePage {
  code: string;
  path: string;
  name: string;
  summary: string;
  kind: 'five-tier' | 'audience';
  pricingStatus: 'introductory' | 'indicative' | 'quotation';
  feeLabel: string;
  monthlyLabel: string;
  pricingNote: string;
  safeguards: string;
  packages: readonly CommercialPlan[];
  /** Separate audience-specific proposals, not additional five-tier catalogue packages. */
  audienceOffers?: readonly { name: string; price: string; monthly?: string; purpose: string; inclusions?: readonly string[] }[];
  areas?: readonly string[];
}

const build: CommercialKnowledgePage = {
  code: 'BUILD360', path: '/build360', name: 'Websites & Software',
  summary: 'Websites, e-commerce, custom software and digital business platforms.',
  kind: 'five-tier', pricingStatus: 'introductory', feeLabel: 'setup', monthlyLabel: 'monthly management',
  pricingNote: 'Introductory starting fees; GST, hosting, domains, subscriptions, payment gateway and AI/WhatsApp usage separate unless quoted.',
  safeguards: 'Scope, availability, support, quantities and timelines confirmed in writing. No free or immediate Inbox360 commitment.',
  packages: BUILD360_PLANS
};

function fromDivision(d: CommercialDivision): CommercialKnowledgePage {
  return {
    code: d.code, path: '/' + d.slug, name: d.directoryLabel, summary: d.heroDescription,
    kind: 'five-tier',
    pricingStatus: d.pricingMode === 'quotation' ? 'quotation' : d.priceNote.startsWith('Proposed preview pricing') ? 'indicative' : 'introductory',
    feeLabel: d.initialFeeLabel || 'setup',
    monthlyLabel: d.optionalMonthlySupport ? 'optional monthly support' : 'monthly management',
    pricingNote: d.priceNote, safeguards: d.safeguards, packages: d.plans
  };
}

export const COMMERCIAL_PAGES: readonly CommercialKnowledgePage[] = [
  build, ...[SECURE360, GROW360, AUTOMATE360, RESEARCH360, SETUP360, INFLUENCE360].map(fromDivision),
  {
    code: 'INDUSTRY360', path: '/industry360', name: 'Industrial intelligence & modernization',
    summary: 'Factory compliance documentation, corrective action tracking, authorized environmental data, operations, productivity and buyer workflows.',
    kind: 'audience', pricingStatus: 'indicative', feeLabel: 'starting professional service fee', monthlyLabel: 'by quotation',
    pricingNote: 'Indicative starting fees; defined scope, taxes and costs confirmed in writing.',
    safeguards: 'No guarantee of regulatory approval, reopening or power reconnection. Environmental engineering, legal advice, laboratory testing and certification require qualified specialists.',
    packages: [], audienceOffers: INDUSTRY360_PACKAGES.map(p => ({ name: p.name, price: p.price, purpose: p.purpose, inclusions: p.items })),
    areas: ['Compliance documentation', 'Recovery coordination', 'Environmental data', 'Factory operations', 'Buyer workflows', 'Data security']
  },
  {
    code: 'PROFESSION360', path: '/profession360', name: 'Professional practice enablement',
    summary: 'Digital practice systems, client workflows, records and administrative automation for professional practices.',
    kind: 'audience', pricingStatus: 'indicative', feeLabel: 'starting setup', monthlyLabel: 'monthly management',
    pricingNote: 'Indicative introductory starting fees and monthly management; written quotation, readiness and scope apply.',
    safeguards: 'Service proposals, not deployed software commitments or regulated professional advice. No bypass of official procedures or guaranteed approvals.',
    packages: [], audienceOffers: PROFESSION360_PLANS.map(p => ({ name: p.name, price: p.setup, monthly: p.monthly, purpose: p.purpose })),
    areas: PROFESSION360_PROFILES.map(p => p.name)
  },
  {
    code: 'LIFE360', path: '/life360', name: 'Personal administration & lawful coordination',
    summary: 'Personal records, property and land, legal documentation, taxation and government service navigation.',
    kind: 'audience', pricingStatus: 'quotation', feeLabel: 'written quotation', monthlyLabel: 'by quotation',
    pricingNote: 'Government charges, qualified professional costs, travel and third-party fees are separate unless quoted.',
    safeguards: 'Lawful administrative coordination only. No regulated advice, unofficial access, approval guarantees or requests for passwords, OTPs or identity numbers in initial enquiries.',
    packages: [], areas: [...LIFE360_DOMAINS, ...LIFE360_GROUPS.map(g => g.title)]
  }
];

export function commercialPackagePrice(page: CommercialKnowledgePage, plan: CommercialPlan): string {
  if (page.pricingStatus === 'quotation') return 'written quotation only';
  return [page.pricingStatus === 'indicative' ? 'Indicative only' : 'Introductory', plan.setup && plan.setup + ' ' + page.feeLabel, plan.monthly && plan.monthly + '/month' + (page.monthlyLabel.startsWith('optional') ? ' optional' : ''), plan.regular && 'regular fee ' + plan.regular].filter(Boolean).join('; ');
}

/**
 * Backward-compatible compact projection for the deployed Inbox360 Worker.
 * It only reads divisions[].shortDescription and enforces a 3,000-token request budget.
 * Exact full scope remains in commercialCatalogue.pages[].packages.
 */
export function commercialWorkerDescription(page: CommercialKnowledgePage): string {
  if (page.kind === 'five-tier') {
    const status = page.pricingStatus === 'quotation' ? 'Quote only' : page.pricingStatus === 'indicative' ? 'Indicative INR (not firm quote)' : 'Intro INR';
    const tiers = page.packages.map(p => {
      const fees = page.pricingStatus === 'quotation' ? '' : ' ' + [p.setup, p.monthly].filter(Boolean).map(v => v!.replace(/₹|,/g, '')).join('/');
      return p.id.toUpperCase() + fees + ' ' + p.title;
    }).join('; ');
    const notes: Record<string, string> = {
      BUILD360: 'Setup/month; GST, provider costs extra; no free Inbox360.',
      SECURE360: 'Setup/month; authorized testing; no absolute security.',
      GROW360: 'Setup/month; ads, creators extra; no guaranteed results.',
      AUTOMATE360: 'Setup/month; usage/provider extra; readiness and human approval required.',
      RESEARCH360: 'No numeric price or guaranteed outcomes.',
      SETUP360: 'Setup/optional month; official/pro fees extra; no approvals guarantee.',
      INFLUENCE360: 'Campaign/optional month; creator/ads extra; no guarantees.'
    };
    return status + ' ' + tiers + '. ' + notes[page.code] + ' GST extra; written scope.';
  }
  if (page.code === 'INDUSTRY360') return 'Factory records, recovery, environmental data, operations, buyers. Indicative INR: ' + page.audienceOffers!.map(p => p.name + ' ' + p.price.replace(/₹|,/g, '')).join('; ') + '. No clearance/reopening/reconnection guarantees; specialists handle statutory work.';
  if (page.code === 'PROFESSION360') return 'Digital practice systems; indicative BUILD360-level fees, scope/readiness by quote. No regulated advice or unofficial access.';
  return 'Personal records, land, legal, tax, civic coordination. Quote only; official/pro fees extra. No regulated advice, unofficial access or approval promises; no OTPs/passwords.';
}

export function findCommercialPage(message: string): CommercialKnowledgePage | undefined {
  return COMMERCIAL_PAGES.find(p => new RegExp('\\b' + p.code + '\\b', 'i').test(message))
    || (/\b(?:basic|standard|premium|ultra|elite)360\b/i.test(message) ? build : undefined);
}
