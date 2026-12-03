/**
 * UNIKORN360 Search & Brand Intelligence — Deterministic Intelligence Engines
 *
 * Includes:
 * - Configurable Branded vs. Non-Branded Query Classification Engine (safe regex + alias matching)
 * - Verified UNIKORN360 Brand Entity Profile
 * - Canonical Public Sitemap Inventory & Page/Division Mapper
 * - Rate-Limited, Host-Locked Technical SEO Sitemap Crawler
 * - Evidence-Backed Content Opportunity Engine (never auto-rewrites published pages)
 * - Configurable Alerting Engine
 * - 8 RFC-4180 CSV Report Generators with Spreadsheet Formula Injection Neutralization
 */

import {
  AlertThresholdsConfig,
  AiCrawlerEventRow,
  BrandEntityProfile,
  BrandKeywordRule,
  CloudflareSecuritySnapshot,
  ContentOpportunityItem,
  DailySearchPoint,
  Ga4PerformanceSnapshot,
  IntelligenceAlert,
  SearchPageRow,
  SearchQueryRow,
  SitemapStatusRow,
  TechnicalSeoAuditReport,
  TechnicalSeoIssue,
  TechnicalSeoPageAudit,
  UrlInspectionRecord
} from '../types/searchIntelligence';
import { BUSINESS_INFO } from '../data/servicesData';
import { UNIKORN_FOUR_PRODUCTS } from '../data/productsData';
import { getSeedDivisionsWithCounts } from '../data/seedData';
import { CANONICAL_ORIGIN, getCanonicalPrerenderPaths, resolvePublicRouteMeta } from './seo';
import { sanitizeCsvCell } from './securityPolicy';
import { validateCanonicalSiteUrl } from './searchIntelligenceVault';
import type { FetchLike } from './searchIntelligenceConnectors';

export const DEFAULT_ALERT_THRESHOLDS: AlertThresholdsConfig = {
  clickDeclinePctThreshold: 25,
  impressionDeclinePctThreshold: 30,
  ctrDeclinePctPointsThreshold: 1.5,
  http5xxCountThreshold: 20,
  blockedBotSpikeCountThreshold: 250,
  auditCrawlMaxUrlsPerRun: 25,
  auditCrawlDelayMs: 250
};

export function getDefaultBrandKeywordRules(): BrandKeywordRule[] {
  const now = '2026-12-02T00:00:00.000Z';
  const base: Array<{ id: string; pattern: string; matchType: BrandKeywordRule['matchType']; groupName: string; notes: string }> = [
    { id: 'seed-brand-1', pattern: 'unikorn360', matchType: 'contains', groupName: 'Core Brand', notes: 'Primary brand identifier' },
    { id: 'seed-brand-2', pattern: 'unikorn 360', matchType: 'contains', groupName: 'Core Brand', notes: 'Spaced brand query' },
    { id: 'seed-brand-3', pattern: 'unikorn360 business intelligence', matchType: 'contains', groupName: 'Core Brand', notes: 'Full entity name' },
    { id: 'seed-brand-4', pattern: 'unikorn360 india', matchType: 'contains', groupName: 'Brand Geo', notes: 'India navigational search' },
    { id: 'seed-brand-5', pattern: 'unikorn360 official website', matchType: 'contains', groupName: 'Brand Navigational', notes: 'Official website intent' },
    { id: 'seed-brand-6', pattern: 'unikorn360 services', matchType: 'contains', groupName: 'Brand Services', notes: 'Branded services discovery' },
    { id: 'seed-brand-7', pattern: 'unikorn360 software', matchType: 'contains', groupName: 'Brand Products', notes: 'Branded software discovery' },
    { id: 'seed-brand-8', pattern: 'unikorn360\\.com', matchType: 'regex', groupName: 'Brand Domain', notes: 'Domain-targeted query' }
  ];

  const productRules = UNIKORN_FOUR_PRODUCTS.map((p, idx) => ({
    id: `seed-product-${idx + 1}`,
    pattern: p.name.toLowerCase(),
    matchType: 'contains' as const,
    groupName: 'Verified Products',
    notes: `Software product: ${p.name}`
  }));

  return [...base, ...productRules].map((r) => ({
    ...r,
    isActive: true,
    createdAt: now
  }));
}

/**
 * Safely compiles a user-defined brand regex with basic ReDoS protection.
 */
export function isSafeBrandRegexPattern(pattern: string): { safe: boolean; error?: string } {
  const trimmed = (pattern || '').trim();
  if (!trimmed || trimmed.length > 120) {
    return { safe: false, error: 'Regex pattern must be between 1 and 120 characters.' };
  }
  // Reject nested quantifiers such as (a+)+ or (.*)*
  if (/(\([^)]*[+*][^)]*\))[+*?]/.test(trimmed) || /(\.\*){2,}/.test(trimmed)) {
    return { safe: false, error: 'Nested quantifiers are rejected to prevent unsafe regex backtracking.' };
  }
  try {
    new RegExp(trimmed, 'i');
    return { safe: true };
  } catch (err: any) {
    return { safe: false, error: `Invalid regular expression: ${err?.message || 'syntax error'}` };
  }
}

export function classifyBrandQueries(
  queries: SearchQueryRow[],
  rules: BrandKeywordRule[]
): {
  classified: SearchQueryRow[];
  summary: {
    brandedClicks: number;
    brandedImpressions: number;
    brandedCtr: number;
    nonBrandedClicks: number;
    nonBrandedImpressions: number;
    nonBrandedCtr: number;
    brandedQueryCount: number;
    nonBrandedQueryCount: number;
  };
} {
  const activeRules = rules.filter((r) => r.isActive);
  const compiledRegexes = new Map<string, RegExp>();
  for (const r of activeRules) {
    if (r.matchType === 'regex' && isSafeBrandRegexPattern(r.pattern).safe) {
      compiledRegexes.set(r.id, new RegExp(r.pattern, 'i'));
    }
  }

  let brandedClicks = 0;
  let brandedImpressions = 0;
  let nonBrandedClicks = 0;
  let nonBrandedImpressions = 0;
  let brandedQueryCount = 0;
  let nonBrandedQueryCount = 0;

  const classified = queries.map((q) => {
    const normalized = q.query.trim().toLowerCase();
    let matchedRule: string | null = null;
    for (const rule of activeRules) {
      const target = rule.pattern.trim().toLowerCase();
      if (!target) continue;
      if (rule.matchType === 'exact' && normalized === target) {
        matchedRule = `${rule.groupName}: ${rule.pattern}`;
        break;
      }
      if (rule.matchType === 'contains' && normalized.includes(target)) {
        matchedRule = `${rule.groupName}: ${rule.pattern}`;
        break;
      }
      if (rule.matchType === 'regex') {
        const re = compiledRegexes.get(rule.id);
        if (re && re.test(q.query)) {
          matchedRule = `${rule.groupName}: /${rule.pattern}/i`;
          break;
        }
      }
    }
    const isBranded = Boolean(matchedRule);
    if (isBranded) {
      brandedClicks += q.clicks;
      brandedImpressions += q.impressions;
      brandedQueryCount += 1;
    } else {
      nonBrandedClicks += q.clicks;
      nonBrandedImpressions += q.impressions;
      nonBrandedQueryCount += 1;
    }
    return {
      ...q,
      isBranded,
      matchedBrandRule: matchedRule
    };
  });

  return {
    classified,
    summary: {
      brandedClicks,
      brandedImpressions,
      brandedCtr: brandedImpressions > 0 ? brandedClicks / brandedImpressions : 0,
      nonBrandedClicks,
      nonBrandedImpressions,
      nonBrandedCtr: nonBrandedImpressions > 0 ? nonBrandedClicks / nonBrandedImpressions : 0,
      brandedQueryCount,
      nonBrandedQueryCount
    }
  };
}

export function getVerifiedBrandEntityProfile(): BrandEntityProfile {
  const divisions = getSeedDivisionsWithCounts();
  return {
    companyName: 'UNIKORN360 Business Intelligence',
    officialDomain: 'unikorn360.com',
    canonicalOrigin: CANONICAL_ORIGIN,
    approvedLogoUrl: `${CANONICAL_ORIGIN}/assets/brand/unikorn360-mark-192.png`,
    description:
      'Enterprise websites, business software, AI automation, security maintenance, creator campaigns, and business setup documentation for MSMEs and growing enterprises across India.',
    gstin: BUSINESS_INFO.gstin,
    phone: BUSINESS_INFO.phone,
    email: BUSINESS_INFO.email,
    registeredOffice: BUSINESS_INFO.address.full,
    socialProfiles: [
      { platform: 'Official Website', url: CANONICAL_ORIGIN, verifiedByEvidence: true },
      { platform: 'WhatsApp Advisory Desk', url: `https://wa.me/${BUSINESS_INFO.phoneRaw.replace(/[^\d]/g, '')}`, verifiedByEvidence: true }
    ],
    divisions: divisions.map((d) => d.name),
    products: UNIKORN_FOUR_PRODUCTS.map((p) => p.name)
  };
}

export interface CanonicalPageCatalogItem {
  url: string;
  path: string;
  title: string;
  pageType: string;
  divisionSlug: string | null;
  divisionName: string;
}

export function getCanonicalSitemapInventory(): CanonicalPageCatalogItem[] {
  const divisionsBySlug = new Map(getSeedDivisionsWithCounts().map((d) => [d.slug, d.name]));
  const paths = getCanonicalPrerenderPaths();

  return paths.map((path) => {
    const meta = resolvePublicRouteMeta(path);
    let pageType = 'Core Page';
    let divisionSlug: string | null = null;
    let divisionName = 'Corporate & Core';

    if (path === '/') {
      pageType = 'Homepage';
    } else if (path === '/services') {
      pageType = 'Services Hub';
      divisionName = 'All Divisions';
    } else if (path.startsWith('/services/')) {
      const parts = path.slice('/services/'.length).split('/');
      divisionSlug = parts[0] || null;
      divisionName = (divisionSlug && divisionsBySlug.get(divisionSlug)) || 'Service Division';
      pageType = parts.length === 1 ? 'Division Hub' : 'Service Detail';
    } else if (path === '/products') {
      pageType = 'Products Hub';
      divisionName = 'Software Products';
    } else if (path.startsWith('/products/')) {
      pageType = 'Software Product';
      divisionName = 'Software Products';
    } else if (path.startsWith('/solutions')) {
      pageType = path === '/solutions' ? 'Solutions Hub' : 'Solution Pathway';
      divisionName = 'Integrated Solutions';
    } else if (path.startsWith('/resources')) {
      pageType = path === '/resources' ? 'Resources Hub' : 'Practical Guide';
      divisionName = 'Resources & Guides';
    } else if (path.startsWith('/creators')) {
      pageType = 'Creator Network';
      divisionName = 'Marketing & Creator Campaigns';
    } else if (
      ['/privacy-policy', '/terms', '/disclaimer', '/cookie-policy', '/refund-policy', '/security'].includes(path)
    ) {
      pageType = 'Legal & Trust';
      divisionName = 'Governance & Legal';
    } else if (path === '/faq') {
      pageType = 'FAQ Hub';
    }

    return {
      url: `${CANONICAL_ORIGIN}${path === '/' ? '/' : path}`,
      path,
      title: meta.title,
      pageType,
      divisionSlug,
      divisionName
    };
  });
}

// ============================================================================
// TECHNICAL SEO SITEMAP CRAWLER (Rate-Limited, Host-Locked to www.unikorn360.com)
// ============================================================================

function extractTagContent(html: string, re: RegExp): string | null {
  const m = html.match(re);
  return m?.[1] ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : null;
}

function extractAttr(html: string, re: RegExp): string | null {
  const m = html.match(re);
  return m?.[1] ? m[1].trim() : null;
}

export async function runTechnicalSeoSitemapAudit(
  options: {
    maxUrls?: number;
    delayMs?: number;
    targetPaths?: string[];
  } = {},
  fetchImpl: FetchLike = fetch
): Promise<TechnicalSeoAuditReport> {
  const inventory = getCanonicalSitemapInventory();
  const maxUrls = Math.min(Math.max(1, options.maxUrls ?? 20), inventory.length);
  const delayMs = Math.min(Math.max(0, options.delayMs ?? 150), 2000);
  const startedAt = new Date().toISOString();
  const runId = `audit_${Date.now()}`;

  const selected = options.targetPaths?.length
    ? inventory.filter((item) => options.targetPaths!.includes(item.path)).slice(0, maxUrls)
    : inventory.slice(0, maxUrls);

  const pages: TechnicalSeoPageAudit[] = [];
  const issues: TechnicalSeoIssue[] = [];
  const seenTitles = new Map<string, string[]>();
  const seenDescs = new Map<string, string[]>();

  for (let i = 0; i < selected.length; i += 1) {
    const item = selected[i];
    const validated = validateCanonicalSiteUrl(item.url);
    if (validated.valid === false) continue;

    if (i > 0 && delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    const auditedAt = new Date().toISOString();
    let httpStatus = 0;
    let redirectChainLength = 0;
    let html = '';

    try {
      let currentUrl = validated.normalizedUrl;
      let res = await fetchImpl(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': 'UNIKORN360-Internal-SEO-Auditor/1.0 (+https://www.unikorn360.com)',
          Accept: 'text/html'
        }
      });
      while (res.status >= 300 && res.status < 400 && redirectChainLength < 5) {
        const loc = res.headers.get('location');
        if (!loc) break;
        redirectChainLength += 1;
        const resolvedLoc = new URL(loc, currentUrl).toString();
        const checkLoc = validateCanonicalSiteUrl(resolvedLoc);
        if (checkLoc.valid === false) break;
        currentUrl = checkLoc.normalizedUrl;
        res = await fetchImpl(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'UNIKORN360-Internal-SEO-Auditor/1.0 (+https://www.unikorn360.com)',
            Accept: 'text/html'
          }
        });
      }
      httpStatus = res.status;
      html = await res.text();
    } catch (err: any) {
      issues.push({
        id: `${runId}-fetch-${i}`,
        url: item.url,
        severity: 'critical',
        category: 'http_status',
        title: 'Page Unreachable During Technical Crawl',
        evidence: err?.message || 'Network request failed',
        recommendedFix: 'Verify origin availability, TLS certificate, and Cloudflare edge routing for this path.',
        detectedAt: auditedAt
      });
      pages.push({
        url: item.url,
        path: item.path,
        httpStatus: 0,
        redirectChainLength,
        canonicalUrl: null,
        canonicalMatches: false,
        metaTitle: null,
        metaDescription: null,
        h1Count: 0,
        h1Text: null,
        robotsMeta: null,
        hasStructuredData: false,
        structuredDataTypes: [],
        internalLinkCount: 0,
        imagesMissingAlt: 0,
        inSitemap: true,
        auditedAt
      });
      continue;
    }

    const metaTitle = extractTagContent(html, /<title[^>]*>([\s\S]*?)<\/title>/i);
    const metaDescription =
      extractAttr(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
      extractAttr(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const canonicalUrl =
      extractAttr(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i) ||
      extractAttr(html, /<link[^>]+href=["']([^"']*)["'][^>]+rel=["']canonical["']/i);
    const robotsMeta =
      extractAttr(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i) ||
      extractAttr(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']robots["']/i);

    const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
    const h1Text = h1Matches[0] ? extractTagContent(h1Matches[0], /<h1[^>]*>([\s\S]*?)<\/h1>/i) : null;

    const ldMatches = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    const structuredDataTypes: string[] = [];
    for (const m of ldMatches) {
      try {
        const parsed = JSON.parse(m[1]);
        const collect = (node: any) => {
          if (!node || typeof node !== 'object') return;
          if (typeof node['@type'] === 'string') structuredDataTypes.push(node['@type']);
          if (Array.isArray(node['@graph'])) node['@graph'].forEach(collect);
        };
        collect(parsed);
      } catch {
        // invalid JSON-LD reported below
      }
    }

    const internalLinks = (html.match(/<a\b[^>]+href=["'](\/[^"']*|https:\/\/www\.unikorn360\.com[^"']*)["']/gi) || []).length;
    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    const imagesMissingAlt = imgTags.filter((tag) => !/\balt=["'][^"']+["']/i.test(tag)).length;

    const expectedCanonicalNormalized = item.url.replace(/\/$/, '') || CANONICAL_ORIGIN;
    const actualCanonicalNormalized = (canonicalUrl || '').replace(/\/$/, '');
    const canonicalMatches =
      Boolean(canonicalUrl) &&
      (actualCanonicalNormalized === expectedCanonicalNormalized ||
        (item.path === '/' && canonicalUrl === `${CANONICAL_ORIGIN}/`));

    if (metaTitle) {
      const list = seenTitles.get(metaTitle.toLowerCase()) || [];
      list.push(item.url);
      seenTitles.set(metaTitle.toLowerCase(), list);
    }
    if (metaDescription) {
      const list = seenDescs.get(metaDescription.toLowerCase()) || [];
      list.push(item.url);
      seenDescs.set(metaDescription.toLowerCase(), list);
    }

    // Issue evaluation
    if (httpStatus >= 500 || httpStatus === 404) {
      issues.push({
        id: `${runId}-status-${i}`,
        url: item.url,
        severity: 'critical',
        category: 'http_status',
        title: `Non-200 HTTP Status (${httpStatus}) on Sitemap URL`,
        evidence: `HTTP ${httpStatus} returned for canonical sitemap URL ${item.url}`,
        recommendedFix: 'Restore a 200 OK prerendered response or remove invalid URL from sitemap.',
        detectedAt: auditedAt
      });
    } else if (redirectChainLength > 0) {
      issues.push({
        id: `${runId}-redir-${i}`,
        url: item.url,
        severity: redirectChainLength > 1 ? 'high' : 'medium',
        category: 'redirect_chain',
        title: `Redirect Chain (${redirectChainLength} hop${redirectChainLength > 1 ? 's' : ''}) on Canonical URL`,
        evidence: `${item.url} triggered ${redirectChainLength} HTTP redirect(s)`,
        recommendedFix: 'Serve canonical sitemap URLs directly with HTTP 200 without redirect hops.',
        detectedAt: auditedAt
      });
    }

    if (!canonicalMatches) {
      issues.push({
        id: `${runId}-canon-${i}`,
        url: item.url,
        severity: 'critical',
        category: 'canonical',
        title: canonicalUrl ? 'Canonical URL Mismatch' : 'Missing Canonical Link Tag',
        evidence: `Expected ${item.url}; found ${canonicalUrl || 'none'}`,
        recommendedFix: 'Ensure the page emits an exact self-referencing canonical URL on https://www.unikorn360.com.',
        detectedAt: auditedAt
      });
    }

    if (robotsMeta && /noindex/i.test(robotsMeta)) {
      issues.push({
        id: `${runId}-robots-${i}`,
        url: item.url,
        severity: 'critical',
        category: 'robots',
        title: 'Noindex Directive on Public Sitemap URL',
        evidence: `robots meta tag contains "${robotsMeta}"`,
        recommendedFix: 'Remove noindex from indexable public pages or exclude the URL from sitemap.xml.',
        detectedAt: auditedAt
      });
    }

    if (!metaTitle) {
      issues.push({
        id: `${runId}-title-${i}`,
        url: item.url,
        severity: 'high',
        category: 'meta_title',
        title: 'Missing <title> Tag',
        evidence: 'No HTML <title> tag was found in the rendered document.',
        recommendedFix: 'Add a unique, descriptive 50–60 character <title> tag in seo.ts metadata.',
        detectedAt: auditedAt
      });
    } else if (metaTitle.length < 25 || metaTitle.length > 68) {
      issues.push({
        id: `${runId}-titlelen-${i}`,
        url: item.url,
        severity: 'improvement',
        category: 'meta_title',
        title: 'Title Length Outside Recommended Range',
        evidence: `Title is ${metaTitle.length} chars ("${metaTitle.slice(0, 70)}")`,
        recommendedFix: 'Target 45–60 characters so Google and Bing display the full title without truncation.',
        detectedAt: auditedAt
      });
    }

    if (!metaDescription) {
      issues.push({
        id: `${runId}-desc-${i}`,
        url: item.url,
        severity: 'high',
        category: 'meta_description',
        title: 'Missing Meta Description',
        evidence: 'No <meta name="description"> element was found.',
        recommendedFix: 'Write a unique 130–160 character meta description focused on user intent and CTA clarity.',
        detectedAt: auditedAt
      });
    }

    if (h1Matches.length === 0) {
      issues.push({
        id: `${runId}-h1-${i}`,
        url: item.url,
        severity: 'high',
        category: 'h1_hierarchy',
        title: 'Missing Primary H1 Heading',
        evidence: 'Zero <h1> tags found in HTML response.',
        recommendedFix: 'Include a single clear <h1> heading matching the primary page topic.',
        detectedAt: auditedAt
      });
    } else if (h1Matches.length > 1) {
      issues.push({
        id: `${runId}-h1multi-${i}`,
        url: item.url,
        severity: 'medium',
        category: 'h1_hierarchy',
        title: `Multiple H1 Headings (${h1Matches.length})`,
        evidence: `${h1Matches.length} <h1> elements detected on ${item.path}`,
        recommendedFix: 'Keep one primary <h1> per page and demote secondary headings to <h2>.',
        detectedAt: auditedAt
      });
    }

    if (structuredDataTypes.length === 0) {
      issues.push({
        id: `${runId}-ld-${i}`,
        url: item.url,
        severity: 'medium',
        category: 'structured_data',
        title: 'No JSON-LD Structured Data Detected',
        evidence: 'Zero valid application/ld+json blocks parsed.',
        recommendedFix: 'Emit appropriate Schema.org JSON-LD (WebPage, Service, SoftwareApplication, BreadcrumbList).',
        detectedAt: auditedAt
      });
    }

    if (imagesMissingAlt > 0) {
      issues.push({
        id: `${runId}-alt-${i}`,
        url: item.url,
        severity: 'improvement',
        category: 'image_alt',
        title: `${imagesMissingAlt} Image(s) Missing Descriptive Alt Text`,
        evidence: `${imagesMissingAlt} of ${imgTags.length} <img> elements lacked non-empty alt attributes.`,
        recommendedFix: 'Provide concise, descriptive alt attributes for accessibility and image search clarity.',
        detectedAt: auditedAt
      });
    }

    if (internalLinks < 3) {
      issues.push({
        id: `${runId}-links-${i}`,
        url: item.url,
        severity: 'medium',
        category: 'internal_links',
        title: 'Low Internal Link Connectivity',
        evidence: `Only ${internalLinks} internal link(s) detected in HTML response.`,
        recommendedFix: 'Add contextual internal links to related divisions, services, and conversion pages.',
        detectedAt: auditedAt
      });
    }

    pages.push({
      url: item.url,
      path: item.path,
      httpStatus,
      redirectChainLength,
      canonicalUrl,
      canonicalMatches,
      metaTitle,
      metaDescription,
      h1Count: h1Matches.length,
      h1Text,
      robotsMeta,
      hasStructuredData: structuredDataTypes.length > 0,
      structuredDataTypes: Array.from(new Set(structuredDataTypes)),
      internalLinkCount: internalLinks,
      imagesMissingAlt,
      inSitemap: true,
      auditedAt
    });
  }

  // Duplicate title / description cross-page check
  let dupCounter = 0;
  for (const [title, urls] of seenTitles.entries()) {
    if (urls.length > 1) {
      dupCounter += 1;
      issues.push({
        id: `${runId}-duptitle-${dupCounter}`,
        url: urls[0],
        severity: 'high',
        category: 'duplicate_metadata',
        title: `Duplicate Meta Title Across ${urls.length} Pages`,
        evidence: `"${title.slice(0, 65)}" shared by ${urls.slice(0, 3).join(', ')}`,
        recommendedFix: 'Assign unique, intent-specific <title> tags to each canonical URL.',
        detectedAt: new Date().toISOString()
      });
    }
  }
  for (const [desc, urls] of seenDescs.entries()) {
    if (urls.length > 1) {
      dupCounter += 1;
      issues.push({
        id: `${runId}-dupdesc-${dupCounter}`,
        url: urls[0],
        severity: 'medium',
        category: 'duplicate_metadata',
        title: `Duplicate Meta Description Across ${urls.length} Pages`,
        evidence: `"${desc.slice(0, 65)}..." shared by ${urls.slice(0, 3).join(', ')}`,
        recommendedFix: 'Write distinct meta descriptions highlighting each page’s specific deliverables.',
        detectedAt: new Date().toISOString()
      });
    }
  }

  const completedAt = new Date().toISOString();
  const urlsWithCritOrHigh = new Set(
    issues.filter((iss) => iss.severity === 'critical' || iss.severity === 'high').map((iss) => iss.url)
  );

  return {
    runId,
    startedAt,
    completedAt,
    totalSitemapUrls: inventory.length,
    auditedUrlCount: pages.length,
    summary: {
      critical: issues.filter((x) => x.severity === 'critical').length,
      high: issues.filter((x) => x.severity === 'high').length,
      medium: issues.filter((x) => x.severity === 'medium').length,
      improvement: issues.filter((x) => x.severity === 'improvement').length,
      healthyPages: pages.filter((p) => p.httpStatus === 200 && !urlsWithCritOrHigh.has(p.url)).length
    },
    pages,
    issues,
    provenance: {
      source: 'UNIKORN360 Technical Sitemap Crawler (Live HTTP Inspection)',
      provider: 'technical_crawler',
      state: 'live',
      reportingPeriod: {
        startDate: startedAt.slice(0, 10),
        endDate: completedAt.slice(0, 10)
      },
      lastSyncedAt: completedAt,
      note: 'Technical crawl inspects live HTTP/HTML health of public sitemap URLs. Crawl health is NOT an official Google/Bing indexing verdict.'
    }
  };
}

// ============================================================================
// CONTENT OPPORTUNITY ENGINE (Evidence-Backed, Read-Only Recommendations)
// ============================================================================

export function computeContentOpportunities(params: {
  googlePages: SearchPageRow[];
  previousGooglePages?: SearchPageRow[];
  ga4Snapshot?: Ga4PerformanceSnapshot | null;
  latestAudit?: TechnicalSeoAuditReport | null;
}): ContentOpportunityItem[] {
  const inventory = getCanonicalSitemapInventory();
  const gscMap = new Map<string, SearchPageRow>();
  for (const p of params.googlePages) {
    gscMap.set(p.path.replace(/\/$/, '') || '/', p);
  }
  const prevMap = new Map<string, SearchPageRow>();
  for (const p of params.previousGooglePages || []) {
    prevMap.set(p.path.replace(/\/$/, '') || '/', p);
  }
  const ga4Map = new Map<string, { sessions: number; keyEvents: number }>();
  for (const lp of params.ga4Snapshot?.landingPages || []) {
    const cleanPath = lp.path.split('?')[0].replace(/\/$/, '') || '/';
    ga4Map.set(cleanPath, { sessions: lp.sessions, keyEvents: lp.keyEvents });
  }
  const auditMap = new Map<string, TechnicalSeoPageAudit>();
  for (const ap of params.latestAudit?.pages || []) {
    auditMap.set(ap.path.replace(/\/$/, '') || '/', ap);
  }

  return inventory.map((item) => {
    const key = item.path.replace(/\/$/, '') || '/';
    const metric = gscMap.get(key);
    const prev = prevMap.get(key);
    const ga4 = ga4Map.get(key);
    const audit = auditMap.get(key);

    const clicks = metric ? metric.clicks : null;
    const impressions = metric ? metric.impressions : null;
    const ctr = metric ? metric.ctr : null;
    const position = metric ? metric.position : null;
    const ga4Sessions = ga4 ? ga4.sessions : null;
    const ga4Conversions = ga4 ? ga4.keyEvents : null;

    const opportunities: ContentOpportunityItem['opportunities'] = [];

    if (impressions !== null && ctr !== null && impressions >= 250 && ctr < 0.025) {
      opportunities.push({
        category: 'high_impressions_low_ctr',
        priority: 'high',
        summary: 'High Impressions + Low CTR',
        evidence: `${impressions.toLocaleString()} impressions with ${(ctr * 100).toFixed(2)}% CTR (avg pos ${position?.toFixed(1) ?? 'N/A'}).`,
        recommendedAction:
          'Review search-result title and meta description to sharpen value proposition, differentiators, and intent alignment.'
      });
    }

    if (impressions !== null && position !== null && impressions >= 100 && position >= 8 && position <= 20) {
      opportunities.push({
        category: 'position_8_to_20',
        priority: 'high',
        summary: 'Page-2 Striking Distance (Position 8–20)',
        evidence: `Ranking at average position ${position.toFixed(1)} across ${impressions.toLocaleString()} impressions.`,
        recommendedAction:
          'Expand topical depth, add supporting FAQs, and strengthen internal links from hub pages to push into top-5 positions.'
      });
    }

    if (prev && clicks !== null && prev.clicks >= 20 && clicks < prev.clicks * 0.75) {
      const dropPct = Math.round(((prev.clicks - clicks) / prev.clicks) * 100);
      opportunities.push({
        category: 'declining_performance',
        priority: 'high',
        summary: `Declining Organic Performance (-${dropPct}% clicks)`,
        evidence: `Clicks dropped from ${prev.clicks} to ${clicks} vs. prior reporting window.`,
        recommendedAction:
          'Inspect query-level rank shifts, verify canonical/indexing status, and refresh outdated sections.'
      });
    }

    if (impressions !== null && impressions < 30 && item.pageType !== 'Legal & Trust') {
      opportunities.push({
        category: 'low_impressions',
        priority: 'low',
        summary: 'Low Search Visibility',
        evidence: `Only ${impressions} search impressions recorded in the selected window.`,
        recommendedAction:
          'Validate target keyword demand, enrich on-page detail, and verify the URL via Google URL Inspection.'
      });
    }

    if (ga4Sessions !== null && ga4Conversions !== null && ga4Sessions >= 50 && ga4Conversions === 0) {
      opportunities.push({
        category: 'high_traffic_low_conversions',
        priority: 'medium',
        summary: 'High Organic Traffic + Zero Recorded Key Events',
        evidence: `${ga4Sessions} GA4 organic sessions with 0 recorded key events/enquiries.`,
        recommendedAction:
          'Review CTA placement, service deliverables clarity, enquiry friction, and GA4 key event tracking configuration.'
      });
    }

    const canonicalStatus: ContentOpportunityItem['canonicalStatus'] = !audit
      ? 'unchecked'
      : !audit.canonicalUrl
        ? 'missing'
        : audit.canonicalMatches
          ? 'valid'
          : 'mismatch';

    return {
      url: item.url,
      path: item.path,
      pageTitle: audit?.metaTitle || item.title,
      pageType: item.pageType,
      divisionName: item.divisionName,
      clicks,
      impressions,
      ctr,
      position,
      ga4Sessions,
      ga4Conversions,
      httpStatus: audit?.httpStatus ?? null,
      canonicalStatus,
      robotsStatus: audit?.robotsMeta || (audit ? 'index, follow (default)' : 'Not crawled yet'),
      lastUpdatedAt: audit?.auditedAt ?? null,
      opportunities
    };
  });
}

// ============================================================================
// CONFIGURABLE ALERTING ENGINE
// ============================================================================

export function evaluateIntelligenceAlerts(params: {
  thresholds: AlertThresholdsConfig;
  googleDaily: DailySearchPoint[];
  sitemaps: SitemapStatusRow[];
  inspections: UrlInspectionRecord[];
  latestAudit: TechnicalSeoAuditReport | null;
  cloudflare: CloudflareSecuritySnapshot;
  connectorErrors: Array<{ provider: string; error: string; attemptedAt: string | null }>;
}): { seoAlerts: IntelligenceAlert[]; securityAlerts: IntelligenceAlert[] } {
  const seoAlerts: IntelligenceAlert[] = [];
  const securityAlerts: IntelligenceAlert[] = [];
  const nowIso = new Date().toISOString();

  // Compare recent half vs prior half of Google daily series if >= 14 days present
  if (params.googleDaily.length >= 14) {
    const mid = Math.floor(params.googleDaily.length / 2);
    const prior = params.googleDaily.slice(0, mid);
    const recent = params.googleDaily.slice(mid);
    const priorClicks = prior.reduce((s, d) => s + d.clicks, 0);
    const recentClicks = recent.reduce((s, d) => s + d.clicks, 0);
    const priorImpr = prior.reduce((s, d) => s + d.impressions, 0);
    const recentImpr = recent.reduce((s, d) => s + d.impressions, 0);

    if (priorClicks >= 20) {
      const clickDropPct = ((priorClicks - recentClicks) / priorClicks) * 100;
      if (clickDropPct >= params.thresholds.clickDeclinePctThreshold) {
        seoAlerts.push({
          id: 'alert-click-decline',
          domain: 'seo',
          severity: 'high',
          title: `Organic Click Decline (-${clickDropPct.toFixed(1)}%)`,
          evidence: `Recent window clicks (${recentClicks}) declined vs. prior window (${priorClicks}), exceeding ${params.thresholds.clickDeclinePctThreshold}% threshold.`,
          detectedAt: nowIso,
          suggestedAction: 'Inspect top declining queries and landing pages in Google Search Intelligence.',
          source: 'Google Search Console API'
        });
      }
    }

    if (priorImpr >= 200) {
      const imprDropPct = ((priorImpr - recentImpr) / priorImpr) * 100;
      if (imprDropPct >= params.thresholds.impressionDeclinePctThreshold) {
        seoAlerts.push({
          id: 'alert-impr-decline',
          domain: 'seo',
          severity: 'high',
          title: `Organic Impression Drop (-${imprDropPct.toFixed(1)}%)`,
          evidence: `Recent window impressions (${recentImpr}) fell vs. prior window (${priorImpr}).`,
          detectedAt: nowIso,
          suggestedAction: 'Check indexing status, sitemaps, and technical crawl health for coverage drops.',
          source: 'Google Search Console API'
        });
      }
    }

    const priorCtr = priorImpr > 0 ? (priorClicks / priorImpr) * 100 : 0;
    const recentCtr = recentImpr > 0 ? (recentClicks / recentImpr) * 100 : 0;
    if (priorImpr >= 200 && priorCtr - recentCtr >= params.thresholds.ctrDeclinePctPointsThreshold) {
      seoAlerts.push({
        id: 'alert-ctr-drop',
        domain: 'seo',
        severity: 'medium',
        title: `CTR Deterioration (-${(priorCtr - recentCtr).toFixed(2)} pts)`,
        evidence: `Average CTR moved from ${priorCtr.toFixed(2)}% to ${recentCtr.toFixed(2)}%.`,
        detectedAt: nowIso,
        suggestedAction: 'Audit SERP titles, meta descriptions, and rich-result appearance on high-impression pages.',
        source: 'Google Search Console API'
      });
    }
  }

  for (const sm of params.sitemaps) {
    if (sm.errors > 0) {
      seoAlerts.push({
        id: `alert-sitemap-${sm.provider}-${sm.path}`,
        domain: 'indexing',
        severity: 'critical',
        title: `Sitemap Processing Errors (${sm.errors}) on ${sm.provider.toUpperCase()}`,
        evidence: `Sitemap ${sm.path} reports ${sm.errors} error(s) and ${sm.warnings} warning(s).`,
        detectedAt: sm.lastDownloaded || nowIso,
        suggestedAction: 'Validate XML sitemap format and check affected URLs in Indexing & Technical SEO.',
        source: sm.provider === 'google' ? 'Google Search Console API' : 'Bing Webmaster REST API'
      });
    }
  }

  for (const insp of params.inspections.slice(0, 10)) {
    if (insp.verdict && insp.verdict !== 'PASS' && insp.verdict !== 'VERDICT_UNSPECIFIED') {
      seoAlerts.push({
        id: `alert-inspect-${insp.url}`,
        domain: 'indexing',
        severity: 'high',
        title: `URL Inspection Verdict: ${insp.verdict}`,
        evidence: `${insp.url} — ${insp.coverageState} (robots: ${insp.robotsTxtState || 'N/A'}).`,
        detectedAt: insp.inspectedAt,
        suggestedAction: 'Resolve canonical, fetch, or coverage issues and re-run URL Inspection.',
        source: 'Google URL Inspection API'
      });
    }
  }

  if (params.latestAudit) {
    const brokenCanonicals = params.latestAudit.issues.filter((i) => i.category === 'canonical');
    if (brokenCanonicals.length > 0) {
      seoAlerts.push({
        id: 'alert-canonical-audit',
        domain: 'seo',
        severity: 'critical',
        title: `${brokenCanonicals.length} Broken or Mismatched Canonical URL(s)`,
        evidence: brokenCanonicals.slice(0, 3).map((b) => b.url).join(', '),
        detectedAt: params.latestAudit.completedAt,
        suggestedAction: 'Fix canonical link output in seo.ts and rebuild prerendered pages.',
        source: 'Technical Sitemap Crawler'
      });
    }
  }

  // Cloudflare security alerts
  if (
    params.cloudflare.totals.http5xxCount !== null &&
    params.cloudflare.totals.http5xxCount >= params.thresholds.http5xxCountThreshold
  ) {
    securityAlerts.push({
      id: 'alert-cf-5xx',
      domain: 'security',
      severity: 'critical',
      title: `Elevated HTTP 5xx Responses (${params.cloudflare.totals.http5xxCount})`,
      evidence: `${params.cloudflare.totals.http5xxCount} edge/origin 5xx responses recorded, exceeding threshold (${params.thresholds.http5xxCountThreshold}).`,
      detectedAt: params.cloudflare.provenance.lastSyncedAt || nowIso,
      suggestedAction: 'Inspect Cloudflare Pages Functions error logs and origin uptime immediately.',
      source: 'Cloudflare Analytics GraphQL API'
    });
  }

  if (
    params.cloudflare.totals.blockedRequests !== null &&
    params.cloudflare.totals.blockedRequests >= params.thresholds.blockedBotSpikeCountThreshold
  ) {
    securityAlerts.push({
      id: 'alert-cf-blocked-spike',
      domain: 'security',
      severity: 'high',
      title: `Blocked Bot / WAF Spike (${params.cloudflare.totals.blockedRequests.toLocaleString()})`,
      evidence: `${params.cloudflare.totals.blockedRequests.toLocaleString()} blocked requests exceeded threshold (${params.thresholds.blockedBotSpikeCountThreshold}).`,
      detectedAt: params.cloudflare.provenance.lastSyncedAt || nowIso,
      suggestedAction: 'Review Security Intelligence firewall breakdown to confirm legitimate search crawlers are unaffected.',
      source: 'Cloudflare Analytics GraphQL API'
    });
  }

  for (const sig of params.cloudflare.scraperSignals.filter((s) => s.severity === 'high' || s.severity === 'critical').slice(0, 3)) {
    securityAlerts.push({
      id: `alert-scraper-${sig.signalType}-${sig.affectedPathOrAgent}`,
      domain: 'security',
      severity: sig.severity,
      title: `Suspicious Scraping Pattern: ${sig.signalType.replace(/_/g, ' ')}`,
      evidence: sig.evidence,
      detectedAt: params.cloudflare.provenance.lastSyncedAt || nowIso,
      suggestedAction: 'Review WAF custom rules and rate-limiting thresholds in Cloudflare Dashboard.',
      source: 'Cloudflare Analytics GraphQL API'
    });
  }

  for (const ce of params.connectorErrors) {
    seoAlerts.push({
      id: `alert-sync-err-${ce.provider}`,
      domain: 'integration',
      severity: 'medium',
      title: `Integration Sync Failure: ${ce.provider}`,
      evidence: ce.error,
      detectedAt: ce.attemptedAt || nowIso,
      suggestedAction: 'Open Integrations & Settings to test credentials or reconnect OAuth.',
      source: 'Synchronization Engine'
    });
  }

  return { seoAlerts, securityAlerts };
}

// ============================================================================
// RFC-4180 CSV EXPORT BUILDER (Spreadsheet Formula Injection Neutralized)
// ============================================================================

export type ReportExportType =
  | 'executive-seo'
  | 'google-performance'
  | 'bing-performance'
  | 'brand-authority'
  | 'technical-seo-audit'
  | 'ai-crawler-activity'
  | 'security-intelligence'
  | 'monthly-bi';

function toCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

export function buildSearchIntelligenceCsvReport(
  reportType: ReportExportType,
  context: {
    startDate: string;
    endDate: string;
    googleQueries: SearchQueryRow[];
    googlePages: SearchPageRow[];
    googleDaily: DailySearchPoint[];
    bingQueries: SearchQueryRow[];
    bingDaily: DailySearchPoint[];
    cloudflare: CloudflareSecuritySnapshot;
    aiCrawlers: AiCrawlerEventRow[];
    audit: TechnicalSeoAuditReport | null;
    opportunities: ContentOpportunityItem[];
  }
): { filename: string; csv: string } {
  const stamp = `${context.startDate}_to_${context.endDate}`;

  switch (reportType) {
    case 'google-performance':
      return {
        filename: `unikorn360-google-performance-${stamp}.csv`,
        csv: toCsv(
          ['Query', 'Clicks', 'Impressions', 'CTR (%)', 'Avg Position', 'Branded', 'Matched Brand Rule', 'Source'],
          context.googleQueries.map((q) => [
            q.query,
            q.clicks,
            q.impressions,
            (q.ctr * 100).toFixed(2),
            q.position.toFixed(2),
            q.isBranded ? 'Branded' : 'Non-Branded',
            q.matchedBrandRule || '',
            'Google Search Console API'
          ])
        )
      };

    case 'bing-performance':
      return {
        filename: `unikorn360-bing-performance-${stamp}.csv`,
        csv: toCsv(
          ['Query', 'Clicks', 'Impressions', 'CTR (%)', 'Avg Position', 'Branded', 'Source'],
          context.bingQueries.map((q) => [
            q.query,
            q.clicks,
            q.impressions,
            (q.ctr * 100).toFixed(2),
            q.position.toFixed(2),
            q.isBranded ? 'Branded' : 'Non-Branded',
            'Bing Webmaster REST API'
          ])
        )
      };

    case 'brand-authority':
      return {
        filename: `unikorn360-brand-authority-${stamp}.csv`,
        csv: toCsv(
          ['Query', 'Platform', 'Classification', 'Matched Rule', 'Clicks', 'Impressions', 'CTR (%)', 'Position'],
          [...context.googleQueries, ...context.bingQueries]
            .filter((q) => q.isBranded)
            .map((q) => [
              q.query,
              q.provider,
              'Branded',
              q.matchedBrandRule || '',
              q.clicks,
              q.impressions,
              (q.ctr * 100).toFixed(2),
              q.position.toFixed(2)
            ])
        )
      };

    case 'technical-seo-audit':
      return {
        filename: `unikorn360-technical-seo-audit-${stamp}.csv`,
        csv: toCsv(
          ['URL', 'Severity', 'Category', 'Issue Title', 'Evidence', 'Recommended Fix', 'Detected At'],
          (context.audit?.issues || []).map((iss) => [
            iss.url,
            iss.severity,
            iss.category,
            iss.title,
            iss.evidence,
            iss.recommendedFix,
            iss.detectedAt
          ])
        )
      };

    case 'ai-crawler-activity':
      return {
        filename: `unikorn360-ai-crawler-activity-${stamp}.csv`,
        csv: toCsv(
          ['Crawler Name', 'Category', 'Requested URL', 'Requests', 'Action', 'Status Code', 'Identification Method', 'Last Seen', 'Source'],
          context.aiCrawlers.map((ev) => [
            ev.crawlerName,
            ev.category,
            ev.requestedUrl,
            ev.requests,
            ev.action,
            ev.statusCode ?? '',
            ev.identificationMethod,
            ev.lastSeenAt,
            ev.source
          ])
        )
      };

    case 'security-intelligence':
      return {
        filename: `unikorn360-security-intelligence-${stamp}.csv`,
        csv: toCsv(
          ['Date', 'Total Requests', 'Cached Requests', 'Bandwidth (Bytes)', 'Threats', 'HTTP 4xx', 'HTTP 5xx', 'Source'],
          context.cloudflare.dailySeries.map((d) => [
            d.date,
            d.requests,
            d.cachedRequests,
            d.bandwidthBytes,
            d.threats,
            d.http4xx,
            d.http5xx,
            'Cloudflare Analytics GraphQL API'
          ])
        )
      };

    case 'monthly-bi':
      return {
        filename: `unikorn360-monthly-business-intelligence-${stamp}.csv`,
        csv: toCsv(
          ['URL', 'Page Type', 'Division', 'Clicks', 'Impressions', 'CTR (%)', 'Avg Position', 'GA4 Sessions', 'GA4 Conversions', 'Top Opportunity'],
          context.opportunities.map((op) => [
            op.url,
            op.pageType,
            op.divisionName,
            op.clicks ?? 'N/A',
            op.impressions ?? 'N/A',
            op.ctr !== null ? (op.ctr * 100).toFixed(2) : 'N/A',
            op.position !== null ? op.position.toFixed(2) : 'N/A',
            op.ga4Sessions ?? 'N/A',
            op.ga4Conversions ?? 'N/A',
            op.opportunities[0]?.summary || 'Healthy / No Urgent Flag'
          ])
        )
      };

    case 'executive-seo':
    default:
      return {
        filename: `unikorn360-executive-seo-report-${stamp}.csv`,
        csv: toCsv(
          ['Date', 'Platform', 'Clicks', 'Impressions', 'CTR (%)', 'Avg Position', 'Reporting Window'],
          [...context.googleDaily, ...context.bingDaily].map((d) => [
            d.date,
            d.provider,
            d.clicks,
            d.impressions,
            (d.ctr * 100).toFixed(2),
            d.position.toFixed(2),
            `${context.startDate} to ${context.endDate}`
          ])
        )
      };
  }
}
