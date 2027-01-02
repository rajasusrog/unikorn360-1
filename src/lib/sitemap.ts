import {ecosystemPaths} from '../data/ecosystem';
import { UNIKORN_FOUR_PRODUCTS, UnikornProduct } from '../data/productsData';
import { SEED_DIVISIONS, SEED_SERVICES } from '../data/seedData';
import { SOLUTIONS_DATA } from '../data/solutionsData';
import { RESOURCE_GUIDES } from '../data/resourcesData';
import { ServiceDivision, ServiceCatalogItem } from '../types/database';

export interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  section?: string;
}

export interface GenerateSitemapOptions {
  baseUrl?: string;
  lastmodDate?: string;
  products?: UnikornProduct[];
  divisions?: ServiceDivision[];
  services?: ServiceCatalogItem[];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDateOnly(isoOrDate?: string, fallback?: string): string | undefined {
  if (!isoOrDate) return fallback;
  const match = isoOrDate.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : fallback;
}

/**
 * Builds the canonical list of indexable URL entries for UNIKORN360,
 * covering only canonical HTTP 200 indexable routes (no admin, login,
 * form/success routes, legacy redirect URLs, 404s, or external subdomains).
 *
 * When `options.services` is omitted (seed fallback mode), includes all seed services
 * belonging to published divisions; when `options.services` is explicitly supplied
 * from Supabase, includes only `status === 'published'` services.
 */
export function getSitemapEntries(options: GenerateSitemapOptions = {}): SitemapUrlEntry[] {
  const baseUrl = (options.baseUrl || 'https://www.unikorn360.com').replace(/\/+$/, '');
  const optionalDefaultDate = options.lastmodDate;
  const products = options.products || UNIKORN_FOUR_PRODUCTS;
  const divisions = (options.divisions || SEED_DIVISIONS)
    .filter((d) => d.status === 'published')
    .sort((a, b) => a.display_order - b.display_order);
  const divisionById = new Map<string, ServiceDivision>(divisions.map((d) => [d.id, d]));

  const hasLiveServices = Array.isArray(options.services);
  const services = (
    hasLiveServices
      ? options.services!.filter((s) => s.status === 'published')
      : SEED_SERVICES
  )
    .filter((s) => divisionById.has(s.division_id))
    .sort((a, b) => a.display_order - b.display_order);

  const entries: SitemapUrlEntry[] = [
    // 1. Core Hub Pages
    {
      loc: `${baseUrl}/`,
      lastmod: optionalDefaultDate,
      changefreq: 'weekly',
      priority: '1.0',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/services`,
      lastmod: optionalDefaultDate,
      changefreq: 'weekly',
      priority: '0.95',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/products`,
      lastmod: optionalDefaultDate,
      changefreq: 'weekly',
      priority: '0.9',
      section: 'Core Hub Pages'
    }
  ];

  // 2. Product Introduction Pages
  for (const product of products) {
    const cleanPath = product.path.startsWith('/') ? product.path : `/products/${product.slug}`;
    entries.push({
      loc: `${baseUrl}${cleanPath}`,
      lastmod: optionalDefaultDate,
      changefreq: 'weekly',
      priority: '0.9',
      section: 'Published Product Introduction Pages'
    });
  }

  // 3. Remaining Canonical Core Hub Pages (/creators canonical; /creator-network redirects to /creators)
  entries.push(
    {
      loc: `${baseUrl}/marketing`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/automate360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/influence360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/setup360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/research360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/grow360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/secure360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/build360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/life360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/profession360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/industry360`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/creators`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/solutions`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/about`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.8',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/brand/official-identity`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.9',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/resources`,
      lastmod: optionalDefaultDate,
      changefreq: 'weekly',
      priority: '0.8',
      section: 'Core Hub Pages'
    },
    {
      loc: `${baseUrl}/contact`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.8',
      section: 'Core Hub Pages'
    }
  );

  // 4. Published Division Pages
  for (const division of divisions) {
    entries.push({
      loc: `${baseUrl}/services/${division.slug}`,
      lastmod: options.divisions ? toIsoDateOnly(division.updated_at, optionalDefaultDate) : optionalDefaultDate,
      changefreq: 'weekly',
      priority: '0.9',
      section: '6 Canonical Division Pages'
    });
  }

  // 5. Published Service Child Pages
  for (const service of services) {
    const parentDivision = divisionById.get(service.division_id);
    if (!parentDivision) continue;
    entries.push({
      loc: `${baseUrl}/services/${parentDivision.slug}/${service.slug}`,
      lastmod: hasLiveServices ? toIsoDateOnly(service.updated_at, optionalDefaultDate) : optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Published Service Child Pages'
    });
  }

  // 6. Solution Pages
  for (const solution of Object.values(SOLUTIONS_DATA)) {
    entries.push({
      loc: `${baseUrl}/solutions/${solution.slug}`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.85',
      section: 'Published Solution Pages'
    });
  }

  // 7. Resource Guide Pages
  for (const guide of Object.values(RESOURCE_GUIDES)) {
    entries.push({
      loc: `${baseUrl}/resources/${guide.slug}`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: '0.8',
      section: 'Published Resource Guides'
    });
  }

  // 8. Legal, Trust & Support Pages
  const governanceRoutes: Array<{ path: string; priority: string }> = [
    { path: '/faq', priority: '0.8' },
    { path: '/privacy-policy', priority: '0.5' },
    { path: '/terms', priority: '0.5' },
    { path: '/disclaimer', priority: '0.5' },
    { path: '/cookie-policy', priority: '0.4' },
    { path: '/refund-policy', priority: '0.5' },
    { path: '/security', priority: '0.6' }
  ];
  for (const route of governanceRoutes) {
    entries.push({
      loc: `${baseUrl}${route.path}`,
      lastmod: optionalDefaultDate,
      changefreq: 'monthly',
      priority: route.priority,
      section: 'Legal, Trust & Support Pages'
    });
  }

  // Deduplicate by loc while preserving order
  const seen = new Set<string>();
  entries.push(...ecosystemPaths.map(p=>({loc:baseUrl+p,changefreq:'monthly' as const,priority:'0.7',section:'Ecosystem catalogue'})));
  return entries.filter((entry) => {
    if (seen.has(entry.loc)) return false;
    seen.add(entry.loc);
    return true;
  });
}

/**
 * Generates standard Sitemap 0.9 XML string for all canonical indexable pages.
 */
export function generateSitemapXml(options: GenerateSitemapOptions = {}): string {
  const entries = getSitemapEntries(options);
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  ];

  let lastSection = '';
  for (const entry of entries) {
    if (entry.section && entry.section !== lastSection) {
      lines.push(`  <!-- ${escapeXml(entry.section)} -->`);
      lastSection = entry.section;
    }
    lines.push('  <url>');
    lines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    if (entry.lastmod) {
      lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    }
    lines.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
    lines.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
    lines.push('  </url>');
  }

  lines.push('</urlset>');
  lines.push('');
  return lines.join('\n');
}
