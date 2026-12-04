/**
 * UNIKORN360 — Automated Brand Governance & Structured Data Audit (Project 13.1)
 *
 * Deterministically validates brand spelling, WebSite & Organization JSON-LD,
 * og:site_name, Navbar/Footer/Logo alt alignment, Product publisher @id links,
 * Brand Identity page clarity, and Search Intelligence brand query separation.
 */

import {
  BRAND_IDENTITY_SEO_TITLE,
  BRAND_VERIFICATION_FAQS,
  OFFICIAL_BRAND_IDENTITY,
  getVerifiedSameAsUrls
} from '../data/brandIdentityData';
import { HOMEPAGE_SEO_TITLE } from './seo';
import { classifyBrandQueries, getDefaultBrandKeywordRules } from './searchIntelligenceEngines';

export interface BrandGovernanceMismatch {
  area: string;
  severity: 'critical' | 'warning';
  message: string;
}

export interface BrandGovernanceAuditResult {
  passed: boolean;
  checkedPages: string[];
  mismatches: BrandGovernanceMismatch[];
  summary: {
    criticalCount: number;
    warningCount: number;
  };
}

function extractJsonLdNodes(html: string): any[] {
  const nodes: any[] = [];
  const matches = html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g);
  for (const m of matches) {
    try {
      const parsed = JSON.parse(m[1]);
      if (Array.isArray(parsed['@graph'])) {
        nodes.push(...parsed['@graph']);
      } else if (Array.isArray(parsed)) {
        nodes.push(...parsed);
      } else if (parsed && typeof parsed === 'object') {
        nodes.push(parsed);
      }
    } catch {
      // Handled by JSON-LD validity check
    }
  }
  return nodes;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function hasSchemaType(node: any, targetType: string): boolean {
  const t = node?.['@type'];
  if (typeof t === 'string') return t === targetType;
  if (Array.isArray(t)) return t.includes(targetType);
  return false;
}

function extractMetaContent(html: string, attrName: 'property' | 'name', attrValue: string): string | null {
  const regex = new RegExp(
    `<meta[^>]*${attrName}="${attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*content="([^"]*)"[^>]*>`,
    'i'
  );
  const reverseRegex = new RegExp(
    `<meta[^>]*content="([^"]*)"[^>]*${attrName}="${attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`,
    'i'
  );
  const raw = html.match(regex)?.[1] ?? html.match(reverseRegex)?.[1] ?? null;
  return raw !== null ? decodeHtmlEntities(raw) : null;
}

function extractTitle(html: string): string | null {
  const raw = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim() ?? null;
  return raw !== null ? decodeHtmlEntities(raw) : null;
}

export function runBrandGovernanceAudit(pagesByPath: Record<string, string>): BrandGovernanceAuditResult {
  const mismatches: BrandGovernanceMismatch[] = [];
  const checkedPages = Object.keys(pagesByPath);

  // 1. Authoritative Brand Config invariants
  if (OFFICIAL_BRAND_IDENTITY.primaryBrandName !== 'UNIKORN360') {
    mismatches.push({
      area: 'brandIdentityData',
      severity: 'critical',
      message: `primaryBrandName must be "UNIKORN360", found "${OFFICIAL_BRAND_IDENTITY.primaryBrandName}".`
    });
  }
  if (OFFICIAL_BRAND_IDENTITY.businessDescriptor !== 'Business Intelligence') {
    mismatches.push({
      area: 'brandIdentityData',
      severity: 'critical',
      message: `businessDescriptor must be "Business Intelligence", found "${OFFICIAL_BRAND_IDENTITY.businessDescriptor}".`
    });
  }
  if (OFFICIAL_BRAND_IDENTITY.officialDisplayName !== 'UNIKORN360 Business Intelligence') {
    mismatches.push({
      area: 'brandIdentityData',
      severity: 'critical',
      message: `officialDisplayName must be "UNIKORN360 Business Intelligence".`
    });
  }
  const allApprovedAlternates = [
    ...OFFICIAL_BRAND_IDENTITY.approvedSiteAlternateNames,
    ...OFFICIAL_BRAND_IDENTITY.approvedOrganizationAlternateNames
  ];
  for (const alt of allApprovedAlternates) {
    if (/unicorn/i.test(alt)) {
      mismatches.push({
        area: 'brandIdentityData',
        severity: 'critical',
        message: `Forbidden confusion spelling "${alt}" detected in official alternateName registry.`
      });
    }
  }
  if (getVerifiedSameAsUrls().length > 0) {
    // Only warn if unverified slots were accidentally marked verified; valid https URLs are allowed when owner confirms
    for (const url of getVerifiedSameAsUrls()) {
      if (!/^https:\/\//i.test(url)) {
        mismatches.push({
          area: 'brandIdentityData',
          severity: 'critical',
          message: `Non-HTTPS sameAs URL detected: "${url}".`
        });
      }
    }
  }

  // 2. Homepage checks
  const homeHtml = pagesByPath['/'];
  if (!homeHtml) {
    mismatches.push({ area: 'homepage', severity: 'critical', message: 'Homepage HTML ("/") not provided to audit.' });
  } else {
    const title = extractTitle(homeHtml);
    if (title !== HOMEPAGE_SEO_TITLE) {
      mismatches.push({
        area: 'homepage:title',
        severity: 'critical',
        message: `Homepage <title> mismatch: expected "${HOMEPAGE_SEO_TITLE}", found "${title}".`
      });
    }
    const ogSiteName = extractMetaContent(homeHtml, 'property', 'og:site_name');
    if (ogSiteName !== OFFICIAL_BRAND_IDENTITY.preferredSiteName) {
      mismatches.push({
        area: 'homepage:og:site_name',
        severity: 'critical',
        message: `Homepage og:site_name expected "${OFFICIAL_BRAND_IDENTITY.preferredSiteName}", found "${ogSiteName}".`
      });
    }
    const nodes = extractJsonLdNodes(homeHtml);
    const webSiteNodes = nodes.filter((n) => hasSchemaType(n, 'WebSite'));
    if (webSiteNodes.length !== 1) {
      mismatches.push({
        area: 'homepage:WebSite',
        severity: 'critical',
        message: `Homepage must emit exactly 1 WebSite JSON-LD node; found ${webSiteNodes.length}.`
      });
    } else {
      const ws = webSiteNodes[0];
      if (ws.name !== 'UNIKORN360') {
        mismatches.push({
          area: 'homepage:WebSite',
          severity: 'critical',
          message: `WebSite.name must be "UNIKORN360", found "${ws.name}".`
        });
      }
      if (ws.url !== 'https://www.unikorn360.com/') {
        mismatches.push({
          area: 'homepage:WebSite',
          severity: 'critical',
          message: `WebSite.url must be "https://www.unikorn360.com/", found "${ws.url}".`
        });
      }
      const wsAlt = Array.isArray(ws.alternateName) ? ws.alternateName : [];
      if (!wsAlt.includes('UNIKORN 360') || !wsAlt.includes('unikorn360.com')) {
        mismatches.push({
          area: 'homepage:WebSite',
          severity: 'critical',
          message: `WebSite.alternateName must include "UNIKORN 360" and "unikorn360.com".`
        });
      }
      if (wsAlt.some((v: string) => /unicorn/i.test(String(v)))) {
        mismatches.push({
          area: 'homepage:WebSite',
          severity: 'critical',
          message: `WebSite.alternateName must never contain spelling-confusion "Unicorn" variants.`
        });
      }
    }

    if (!homeHtml.includes('UNIKORN360 Official Logo')) {
      mismatches.push({
        area: 'homepage:navbar',
        severity: 'critical',
        message: 'Navbar logo alt text must be "UNIKORN360 Official Logo".'
      });
    }
    if (!homeHtml.includes('UNIKORN360 Business Intelligence Official Logo')) {
      mismatches.push({
        area: 'homepage:footer',
        severity: 'critical',
        message: 'Footer logo alt text must be "UNIKORN360 Business Intelligence Official Logo".'
      });
    }
  }

  // 3. Cross-page checks (Organization deduplication, WebSite exclusivity, og:site_name, casing)
  for (const [routePath, html] of Object.entries(pagesByPath)) {
    const ogSiteName = extractMetaContent(html, 'property', 'og:site_name');
    if (ogSiteName !== OFFICIAL_BRAND_IDENTITY.preferredSiteName) {
      mismatches.push({
        area: `${routePath}:og:site_name`,
        severity: 'critical',
        message: `og:site_name on ${routePath} expected "UNIKORN360", found "${ogSiteName}".`
      });
    }

    const nodes = extractJsonLdNodes(html);
    const orgNodes = nodes.filter((n) => hasSchemaType(n, 'Organization'));
    if (orgNodes.length !== 1) {
      mismatches.push({
        area: `${routePath}:Organization`,
        severity: 'critical',
        message: `${routePath} must emit exactly 1 Organization node (no duplicate inline orgs); found ${orgNodes.length}.`
      });
    } else {
      const org = orgNodes[0];
      if (org.name !== 'UNIKORN360') {
        mismatches.push({
          area: `${routePath}:Organization`,
          severity: 'critical',
          message: `Organization.name on ${routePath} must be "UNIKORN360", found "${org.name}".`
        });
      }
      if (org.legalName !== 'UNIKORN360 Business Intelligence') {
        mismatches.push({
          area: `${routePath}:Organization`,
          severity: 'critical',
          message: `Organization.legalName on ${routePath} must remain "UNIKORN360 Business Intelligence".`
        });
      }
      const orgAlt = Array.isArray(org.alternateName) ? org.alternateName : [];
      if (orgAlt.some((v: string) => /unicorn/i.test(String(v)))) {
        mismatches.push({
          area: `${routePath}:Organization`,
          severity: 'critical',
          message: `Organization.alternateName on ${routePath} contains forbidden "Unicorn" spelling.`
        });
      }
    }

    if (routePath !== '/') {
      const webSiteNodes = nodes.filter((n) => hasSchemaType(n, 'WebSite'));
      if (webSiteNodes.length !== 0) {
        mismatches.push({
          area: `${routePath}:WebSite`,
          severity: 'critical',
          message: `Inner page ${routePath} must not duplicate WebSite JSON-LD (found ${webSiteNodes.length}).`
        });
      }
    }

    if (routePath.startsWith('/products/')) {
      const swNodes = nodes.filter((n) => hasSchemaType(n, 'SoftwareApplication'));
      if (swNodes.length < 1 || swNodes[0]?.publisher?.['@id'] !== OFFICIAL_BRAND_IDENTITY.schemaIds.organization) {
        mismatches.push({
          area: `${routePath}:SoftwareApplication`,
          severity: 'critical',
          message: `Product page ${routePath} SoftwareApplication must reference Organization @id as publisher.`
        });
      }
      if (!html.includes('href="/brand/official-identity"')) {
        mismatches.push({
          area: `${routePath}:internal-link`,
          severity: 'critical',
          message: `Product page ${routePath} must include an explicit internal link to /brand/official-identity.`
        });
      }
    }
  }

  // 4. Brand Official Identity Page checks
  const brandHtml = pagesByPath['/brand/official-identity'];
  if (brandHtml) {
    const brandTitle = extractTitle(brandHtml);
    if (brandTitle !== BRAND_IDENTITY_SEO_TITLE) {
      mismatches.push({
        area: '/brand/official-identity:title',
        severity: 'critical',
        message: `Brand Identity title mismatch: expected "${BRAND_IDENTITY_SEO_TITLE}", found "${brandTitle}".`
      });
    }
    if (!brandHtml.includes(OFFICIAL_BRAND_IDENTITY.spellingClarificationStatement)) {
      mismatches.push({
        area: '/brand/official-identity:spelling',
        severity: 'critical',
        message: 'Brand Identity page missing official K-spelling clarification statement.'
      });
    }
    if (BRAND_VERIFICATION_FAQS.length < 7) {
      mismatches.push({
        area: '/brand/official-identity:faqs',
        severity: 'critical',
        message: `Expected at least 7 Brand Verification FAQs, found ${BRAND_VERIFICATION_FAQS.length}.`
      });
    }
    if (/unicornnexus/i.test(brandHtml)) {
      mismatches.push({
        area: '/brand/official-identity:historical-claim',
        severity: 'critical',
        message: 'Brand Identity page must never publish unverified UnicornNexus360 historical claims.'
      });
    }
  }

  // 5. Search Query Classification separation invariant check
  const sampleClassification = classifyBrandQueries(
    [
      { query: 'UNIKORN360', provider: 'google', clicks: 10, impressions: 50, ctr: 0.2, position: 1.0, isBranded: false },
      { query: 'UNIKORN 360', provider: 'google', clicks: 5, impressions: 25, ctr: 0.2, position: 1.4, isBranded: false },
      { query: 'Unicorn360', provider: 'google', clicks: 3, impressions: 40, ctr: 0.075, position: 6.0, isBranded: false },
      { query: 'UnicornNexus360', provider: 'google', clicks: 2, impressions: 20, ctr: 0.1, position: 7.0, isBranded: false }
    ],
    getDefaultBrandKeywordRules()
  );

  if (sampleClassification.summary.exactBrandClicks !== 10) {
    mismatches.push({
      area: 'brandClassifier',
      severity: 'critical',
      message: `Expected exactBrandClicks=10, got ${sampleClassification.summary.exactBrandClicks}.`
    });
  }
  if (sampleClassification.summary.approvedVariationClicks !== 5) {
    mismatches.push({
      area: 'brandClassifier',
      severity: 'critical',
      message: `Expected approvedVariationClicks=5, got ${sampleClassification.summary.approvedVariationClicks}.`
    });
  }
  if (sampleClassification.summary.brandedClicks !== 15) {
    mismatches.push({
      area: 'brandClassifier',
      severity: 'critical',
      message: `Confusion queries leaked into brandedClicks: expected 15, got ${sampleClassification.summary.brandedClicks}.`
    });
  }
  if (sampleClassification.summary.possibleSpellingConfusionClicks !== 3) {
    mismatches.push({
      area: 'brandClassifier',
      severity: 'critical',
      message: `Expected possibleSpellingConfusionClicks=3, got ${sampleClassification.summary.possibleSpellingConfusionClicks}.`
    });
  }
  if (sampleClassification.summary.historicalConfusionClicks !== 2) {
    mismatches.push({
      area: 'brandClassifier',
      severity: 'critical',
      message: `Expected historicalConfusionClicks=2, got ${sampleClassification.summary.historicalConfusionClicks}.`
    });
  }

  const criticalCount = mismatches.filter((m) => m.severity === 'critical').length;
  const warningCount = mismatches.filter((m) => m.severity === 'warning').length;

  return {
    passed: criticalCount === 0,
    checkedPages,
    mismatches,
    summary: { criticalCount, warningCount }
  };
}
