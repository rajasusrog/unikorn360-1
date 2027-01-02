import {isEcosystemPath, ecosystemTitle} from '../data/ecosystem';
import { UNIKORN_FOUR_PRODUCTS, PRODUCTS_BY_SLUG, PRODUCT_FAQS_BY_SLUG } from '../data/productsData';
import {
  LEGACY_URL_REDIRECTS,
  SEED_DIVISIONS,
  getSeedDivisionBySlug,
  getSeedServiceByDivisionAndSlug
} from '../data/seedData';
import { SOLUTIONS_DATA } from '../data/solutionsData';
import { RESOURCE_GUIDES } from '../data/resourcesData';
import { BUSINESS_INFO } from '../data/servicesData';
import {
  BRAND_IDENTITY_CANONICAL_PATH,
  BRAND_IDENTITY_H1,
  BRAND_IDENTITY_SEO_DESCRIPTION,
  BRAND_IDENTITY_SEO_TITLE,
  BRAND_VERIFICATION_FAQS,
  OFFICIAL_BRAND_IDENTITY,
  getVerifiedSameAsUrls
} from '../data/brandIdentityData';
import { ServiceCatalogItem, ServiceDivision } from '../types/database';
import { parseRouteLocation } from './router';
import { getSitemapEntries } from './sitemap';
import {
  CREATOR_NETWORK_SEO,
  buildCreatorNetworkSchema
} from '../data/creatorNetworkSeoData';

export const CANONICAL_ORIGIN = OFFICIAL_BRAND_IDENTITY.canonicalOrigin;
export const DEFAULT_OG_IMAGE = OFFICIAL_BRAND_IDENTITY.officialLogo.bannerUrl;

export const HOMEPAGE_SEO_TITLE =
  'UNIKORN360 | Business Intelligence, Software & Technology';
export const HOMEPAGE_SEO_DESCRIPTION = OFFICIAL_BRAND_IDENTITY.verifiedDescription;

export const HOMEPAGE_WEBSITE_SCHEMA = {
  '@type': 'WebSite',
  '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.website,
  url: OFFICIAL_BRAND_IDENTITY.canonicalWebsite,
  name: OFFICIAL_BRAND_IDENTITY.preferredSiteName,
  alternateName: [...OFFICIAL_BRAND_IDENTITY.approvedSiteAlternateNames],
  publisher: {
    '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization
  }
};

export const HOMEPAGE_JSONLD_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    HOMEPAGE_WEBSITE_SCHEMA,
    {
      '@type': 'WebPage',
      '@id': `${CANONICAL_ORIGIN}/#webpage`,
      url: OFFICIAL_BRAND_IDENTITY.canonicalWebsite,
      name: HOMEPAGE_SEO_TITLE,
      description: HOMEPAGE_SEO_DESCRIPTION,
      isPartOf: { '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.website },
      about: { '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization }
    }
  ]
};

export interface RouteSeoMetadata {
  statusCode: 200 | 404;
  pathname: string;
  title: string;
  description: string;
  canonicalUrl: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  isIndexable: boolean;
  schema: Record<string, any> | Array<Record<string, any>> | null;
}

const DEFAULT_INDEX_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';

/**
 * Resolves any legacy slug, legacy division/service path, /creator-network alias,
 * or redundant trailing slash into its canonical relative URL (preserving query string).
 * Returns null if the URL is already canonical or is not a redirect rule.
 */
export function resolveCanonicalRedirect(rawUrl: string): string | null {
  const rawWithoutOrigin = (rawUrl || '/').trim() || '/';
  const queryIdx = rawWithoutOrigin.indexOf('?');
  const rawPathname = queryIdx >= 0 ? rawWithoutOrigin.slice(0, queryIdx) : rawWithoutOrigin;
  const rawSearch = queryIdx >= 0 ? rawWithoutOrigin.slice(queryIdx) : '';

  // Normalize trailing slash (e.g. /services/ -> /services) while preserving root '/'
  const hadTrailingSlash = rawPathname.length > 1 && rawPathname.endsWith('/');
  const parsed = parseRouteLocation(rawWithoutOrigin);
  const cleanLower = parsed.pathname.toLowerCase();

  // Direct legacy / alias mappings (case-insensitive)
  if (cleanLower === '/creator-network') {
    return `/creators${parsed.search}`;
  }

  const withoutLeading = cleanLower.replace(/^\/+/, '');
  let mappedTarget: string | null = null;

  if (LEGACY_URL_REDIRECTS[cleanLower]) {
    mappedTarget = LEGACY_URL_REDIRECTS[cleanLower];
  } else if (LEGACY_URL_REDIRECTS[withoutLeading]) {
    mappedTarget = LEGACY_URL_REDIRECTS[withoutLeading];
  } else if (cleanLower.startsWith('/services/')) {
    const remainder = cleanLower.slice('/services/'.length);
    if (LEGACY_URL_REDIRECTS[`/services/${remainder}`]) {
      mappedTarget = LEGACY_URL_REDIRECTS[`/services/${remainder}`];
    } else if (!remainder.includes('/') && LEGACY_URL_REDIRECTS[remainder]) {
      mappedTarget = LEGACY_URL_REDIRECTS[remainder];
    }
  }

  if (mappedTarget && mappedTarget !== cleanLower) {
    return `${mappedTarget}${parsed.search}`;
  }

  if (hadTrailingSlash && parsed.pathname !== rawPathname) {
    return `${parsed.pathname}${rawSearch === '?' ? '' : rawSearch}`;
  }

  if (rawPathname !== cleanLower && isKnownCaseSensitiveRoute(cleanLower)) {
    return `${cleanLower}${parsed.search}`;
  }

  return null;
}

function isKnownCaseSensitiveRoute(cleanLower: string): boolean {
  if (
    cleanLower === '/' ||
    cleanLower === '/services' ||
    cleanLower === '/products' ||
    cleanLower === '/marketing' ||
    cleanLower === '/industry360' ||
    cleanLower === '/profession360' ||
    cleanLower === '/influence360' ||
    cleanLower === '/setup360' ||
    cleanLower === '/research360' ||
    cleanLower === '/automate360' ||
    cleanLower === '/grow360' ||
    cleanLower === '/secure360' ||
    cleanLower === '/build360' ||
    cleanLower === '/life360' ||
    cleanLower === '/creators' ||
    cleanLower === '/creators/apply' ||
    cleanLower === '/creators/success' ||
    cleanLower === '/creators/status' ||
    cleanLower === '/quote-success' ||
    cleanLower === '/solutions' ||
    cleanLower === '/resources' ||
    cleanLower === '/about' ||
    cleanLower === '/brand/official-identity' ||
    cleanLower === '/contact' ||
    cleanLower === '/faq' ||
    cleanLower === '/privacy-policy' ||
    cleanLower === '/terms' ||
    cleanLower === '/disclaimer' ||
    cleanLower === '/cookie-policy' ||
    cleanLower === '/refund-policy' ||
    cleanLower === '/security' ||
    cleanLower === '/admin' ||
    cleanLower === '/admin/login' ||
    cleanLower === '/admin/search-intelligence'
  ) {
    return true;
  }
  if (cleanLower.startsWith('/products/')) {
    const slug = cleanLower.slice('/products/'.length);
    return Boolean(PRODUCTS_BY_SLUG[slug]);
  }
  if (cleanLower.startsWith('/solutions/')) {
    const slug = cleanLower.slice('/solutions/'.length);
    return Boolean(SOLUTIONS_DATA[slug]);
  }
  if (cleanLower.startsWith('/resources/')) {
    const slug = cleanLower.slice('/resources/'.length);
    return Boolean(RESOURCE_GUIDES[slug]);
  }
  if (cleanLower.startsWith('/services/')) {
    const parts = cleanLower.slice('/services/'.length).split('/');
    if (parts.length === 1) return Boolean(getSeedDivisionBySlug(parts[0]));
    if (parts.length === 2) return Boolean(getSeedServiceByDivisionAndSlug(parts[0], parts[1]));
  }
  return false;
}

/**
 * Resolves authoritative route SEO metadata, HTTP status code (200 vs 404),
 * canonical URL, robots directives, and Schema.org JSON-LD for SSR, prerendering, and client navigation.
 */
export function resolvePublicRouteMeta(
  rawPathname: string,
  options?: {
    divisions?: ServiceDivision[];
    services?: ServiceCatalogItem[];
  }
): RouteSeoMetadata {
  const parsed = parseRouteLocation(rawPathname || '/');
  const pathname = parsed.pathname.toLowerCase();

  if (pathname !== '/' && isEcosystemPath(pathname)) {
    return {statusCode:200,pathname,title:ecosystemTitle(pathname)+' | UNIKORN360',description:'Explore UNIKORN360 business services and software concepts, compare scope and request an itemised proposal.',canonicalUrl:CANONICAL_ORIGIN+pathname,robots:DEFAULT_INDEX_ROBOTS,ogType:'website',ogImage:DEFAULT_OG_IMAGE,isIndexable:true,schema:null};
  }
  const makeBreadcrumb = (items: Array<{ name: string; url: string }>) => ({
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url
    }))
  });

  // 1. Homepage
  if (pathname === '/') {
    return {
      statusCode: 200,
      pathname: '/',
      title: HOMEPAGE_SEO_TITLE,
      description: HOMEPAGE_SEO_DESCRIPTION,
      canonicalUrl: OFFICIAL_BRAND_IDENTITY.canonicalWebsite,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: HOMEPAGE_JSONLD_SCHEMA
    };
  }

  // 2. Services Directory
  if (pathname === '/services') {
    const divisions = options?.divisions || SEED_DIVISIONS.filter((d) => d.status === 'published');
    return {
      statusCode: 200,
      pathname: '/services',
      title: 'Services Directory | UNIKORN360 Business Intelligence & Systems',
      description:
        "Explore UNIKORN360's six specialized divisions: Websites & Software, Security & Maintenance, Marketing & Creator Campaigns, AI Automation, Research & Strategy, and Business Setup.",
      canonicalUrl: `${CANONICAL_ORIGIN}/services`,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${CANONICAL_ORIGIN}/services#webpage`,
            url: `${CANONICAL_ORIGIN}/services`,
            name: 'Services Directory | UNIKORN360 Business Intelligence & Systems',
            description:
              'Six specialized service divisions covering websites, custom software, cybersecurity, marketing, creator campaigns, AI automation, strategy, and business setup.',
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: divisions.length,
              itemListElement: divisions.map((div, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: div.name,
                url: `${CANONICAL_ORIGIN}/services/${div.slug}`
              }))
            }
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Services', url: `${CANONICAL_ORIGIN}/services` }
          ])
        ]
      }
    };
  }

  // 3. Division & Child Service Pages (/services/:division and /services/:division/:service)
  if (pathname.startsWith('/services/')) {
    const parts = pathname.slice('/services/'.length).split('/').filter(Boolean);
    if (parts.length === 1) {
      const divSlug = parts[0];
      const liveDivision = options?.divisions?.find(
        (d) => d.slug === divSlug && d.status === 'published'
      );
      const seedRes = getSeedDivisionBySlug(divSlug);
      const division = liveDivision || seedRes?.division;
      if (division) {
        const canonicalUrl = `${CANONICAL_ORIGIN}/services/${division.slug}`;
        return {
          statusCode: 200,
          pathname: `/services/${division.slug}`,
          title: division.seo_title || `${division.name} Services | UNIKORN360`,
          description: division.seo_description || division.short_description,
          canonicalUrl,
          robots: DEFAULT_INDEX_ROBOTS,
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          isIndexable: true,
          schema: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'CollectionPage',
                '@id': `${canonicalUrl}#webpage`,
                url: canonicalUrl,
                name: division.name,
                description: division.seo_description || division.short_description,
                isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` }
              },
              makeBreadcrumb([
                { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
                { name: 'Services', url: `${CANONICAL_ORIGIN}/services` },
                { name: division.name, url: canonicalUrl }
              ])
            ]
          }
        };
      }
    } else if (parts.length === 2) {
      const [divSlug, svcSlug] = parts;
      const liveDiv = options?.divisions?.find(
        (d) => d.slug === divSlug && d.status === 'published'
      );
      const liveSvc =
        liveDiv &&
        options?.services?.find(
          (s) => s.division_id === liveDiv.id && s.slug === svcSlug && s.status === 'published'
        );
      const seedRes = getSeedServiceByDivisionAndSlug(divSlug, svcSlug);
      const division = liveDiv || seedRes?.division;
      const service = liveSvc || seedRes?.service;

      if (division && service) {
        const canonicalUrl = `${CANONICAL_ORIGIN}/services/${division.slug}/${service.slug}`;
        const graph: Array<Record<string, any>> = [
          {
            '@type': 'Service',
            '@id': `${canonicalUrl}#service`,
            name: service.service_name,
            description: service.short_description,
            url: canonicalUrl,
            provider: { '@id': `${CANONICAL_ORIGIN}/#organization` }
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Services', url: `${CANONICAL_ORIGIN}/services` },
            { name: division.name, url: `${CANONICAL_ORIGIN}/services/${division.slug}` },
            { name: service.service_name, url: canonicalUrl }
          ])
        ];
        if (service.faqs && service.faqs.length > 0) {
          graph.push({
            '@type': 'FAQPage',
            mainEntity: service.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer
              }
            }))
          });
        }
        return {
          statusCode: 200,
          pathname: `/services/${division.slug}/${service.slug}`,
          title: service.seo_title || `${service.service_name} | UNIKORN360`,
          description: service.seo_description || service.short_description,
          canonicalUrl,
          robots: DEFAULT_INDEX_ROBOTS,
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          isIndexable: true,
          schema: {
            '@context': 'https://schema.org',
            '@graph': graph
          }
        };
      }
    }
  }

  // 4. Products Directory & Individual Product Pages
  if (pathname === '/products') {
    const canonicalUrl = `${CANONICAL_ORIGIN}/products`;
    return {
      statusCode: 200,
      pathname: '/products',
      title: 'UNIKORN360 Software Products | InvoicePro360 & Deeds360',
      description:
        'Explore UNIKORN360 standalone software applications: InvoicePro360, Deeds360, Property360, and Advocate360. View verified product details or open each web application.',
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: 'UNIKORN360 Software Products',
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` }
          },
          {
            '@type': 'ItemList',
            name: 'UNIKORN360 Software Products',
            url: canonicalUrl,
            numberOfItems: UNIKORN_FOUR_PRODUCTS.length,
            itemListElement: UNIKORN_FOUR_PRODUCTS.map((product, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: product.name,
              url: product.canonicalUrl,
              description: product.shortDescription
            }))
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Products', url: canonicalUrl }
          ])
        ]
      }
    };
  }

  if (pathname.startsWith('/products/')) {
    const slug = pathname.slice('/products/'.length);
    const product = PRODUCTS_BY_SLUG[slug];
    if (product) {
      const productFaqs = PRODUCT_FAQS_BY_SLUG[product.slug] || product.faqs;
      const graph: Array<Record<string, any>> = [
        {
          '@type': 'SoftwareApplication',
          '@id': `${product.canonicalUrl}#software`,
          name: product.name,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          url: product.canonicalUrl,
          sameAs: product.appUrl,
          description: product.fullDescription,
          publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` }
        },
        makeBreadcrumb([
          { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
          { name: 'Products', url: `${CANONICAL_ORIGIN}/products` },
          { name: product.name, url: product.canonicalUrl }
        ])
      ];
      if (productFaqs.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          mainEntity: productFaqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer
            }
          }))
        });
      }
      return {
        statusCode: 200,
        pathname: `/products/${product.slug}`,
        title: product.seoTitle,
        description: product.seoDescription,
        canonicalUrl: product.canonicalUrl,
        robots: DEFAULT_INDEX_ROBOTS,
        ogType: 'website',
        ogImage: DEFAULT_OG_IMAGE,
        isIndexable: true,
        schema: {
          '@context': 'https://schema.org',
          '@graph': graph
        }
      };
    }
  }

  if (pathname === '/automate360') {
    return {
      statusCode: 200, pathname,
      title: 'AUTOMATE360 | AI, WhatsApp & Business Process Automation | UNIKORN360',
      description: 'Compare five AUTOMATE360 AI and automation packages, from interactive WhatsApp enquiries and human handover to CRM, AI receptionist integration, departmental workflows and governed enterprise automation.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'AUTOMATE360',
        serviceType: 'Scoped AI, customer communication and business process automation',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/influence360') {
    return {
      statusCode: 200, pathname,
      title: 'INFLUENCE360 — Business Creator & Tamil Influencer Marketing | UNIKORN360',
      description: 'Business-facing creator marketing for brands in Tamil Nadu. Compare five INFLUENCE360 packages covering regional influencer discovery, Tamil UGC, campaign briefs, disclosures, and reporting.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'INFLUENCE360',
        serviceType: 'Creator discovery and influencer campaign coordination',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/setup360') {
    return {
      statusCode: 200, pathname,
      title: 'SETUP360 | Business Establishment & Launch Services | UNIKORN360',
      description: 'Compare five SETUP360 packages for business planning, registration coordination, digital setup, operations and launch preparation.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'SETUP360',
        serviceType: 'Business establishment and launch coordination',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/research360') {
    return {
      statusCode: 200, pathname,
      title: 'RESEARCH360 | Market Research & Business Strategy | UNIKORN360',
      description: 'Compare five RESEARCH360 packages for market research, competitor analysis, customer demand validation, feasibility studies and business strategy.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'RESEARCH360',
        serviceType: 'Market research, feasibility and business strategy',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/grow360') {
    return {
      statusCode: 200, pathname,
      title: 'GROW360 — Integrated Business Growth & Lead Generation | UNIKORN360',
      description: 'We grow by helping our customers grow. Compare five GROW360 packages connecting SEO, local search, social content, Meta & Google Ads management, conversion workflows, and automation.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'GROW360',
        serviceType: 'Digital marketing, customer acquisition and campaign management',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/secure360') {
    return {
      statusCode: 200, pathname,
      title: 'SECURE360 | Cybersecurity, Website Security & Maintenance | UNIKORN360',
      description: 'Compare five scoped SECURE360 security and maintenance packages for authorized website, application, API and cloud assessments, hardening, backup, monitoring and recovery readiness.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'SECURE360',
        serviceType: 'Authorized cybersecurity assessment, digital asset protection and maintenance',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/build360') {
    return {
      statusCode: 200, pathname,
      title: 'BUILD360 | Websites, Software & Digital Business Packages | UNIKORN360',
      description: 'Explore BASIC360, STANDARD360, PREMIUM360, ULTRA360 and ELITE360 website and software packages. Compare introductory setup prices, monthly management and scoped digital business solutions.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'BUILD360',
        serviceType: 'Website development, software engineering and digital business infrastructure',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/life360') {
    return {
      statusCode: 200, pathname,
      title: 'LIFE360 | Personal Administration, Property & Document Support | UNIKORN360',
      description: 'Organize personal documents, land records, legal and taxation paperwork, government applications and civic service requests with scoped administrative support in Tamil Nadu.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'LIFE360',
        serviceType: 'Personal administration and authorized document coordination support',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/profession360') {
    return {
      statusCode: 200, pathname,
      title: 'PROFESSION360 | Digital Practice Solutions for Professionals | UNIKORN360',
      description: 'Explore profession-specific digital practice services for accountants, advocates, healthcare, architects and 16 more professional verticals, with five scoped package levels.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service', name: 'PROFESSION360',
        serviceType: 'Professional practice technology and administrative workflow support',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/industry360') {
    return {
      statusCode: 200, pathname,
      title: 'INDUSTRY360 | Industrial Business Systems & Modernization | UNIKORN360',
      description: 'Industrial documentation support, corrective-action tracking, operations software and modernization for leather and manufacturing businesses in Tamil Nadu.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{
        '@context': 'https://schema.org', '@type': 'Service',
        name: 'INDUSTRY360',
        serviceType: 'Industrial business technology and documentation support',
        url: CANONICAL_ORIGIN + pathname,
        areaServed: { '@type': 'State', name: 'Tamil Nadu' },
        provider: { '@type': 'Organization', '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization, name: 'UNIKORN360 Business Intelligence' }
      }]
    };
  }

  if (pathname === '/marketing') {
    return {
      statusCode: 200, pathname, title: 'Marketing360 | UNIKORN360 Business Intelligence',
      description: 'Explore brand, content, growth, research and automation services. Build a marketing brief for your business in Tamil Nadu.',
      canonicalUrl: CANONICAL_ORIGIN + pathname, robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website', ogImage: DEFAULT_OG_IMAGE, isIndexable: true,
      schema: [{ '@context': 'https://schema.org', '@type': 'Service', name: 'Marketing360',
        provider: { '@type': 'Organization', name: 'UNIKORN360 Business Intelligence' } }]
    };
  }

  // 5. Creator Network Routes
  if (pathname === '/creators') {
    return {
      statusCode: 200,
      pathname: '/creators',
      title: CREATOR_NETWORK_SEO.title,
      description: CREATOR_NETWORK_SEO.description,
      canonicalUrl: CREATOR_NETWORK_SEO.canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: CREATOR_NETWORK_SEO.ogImage,
      isIndexable: true,
      schema: buildCreatorNetworkSchema()
    };
  }

  if (pathname === '/creators/apply') {
    return {
      statusCode: 200,
      pathname: '/creators/apply',
      title: 'Creator Registration Form | UNIKORN360 Creator Network',
      description: 'Apply to join the UNIKORN360 Creator Network for vetted regional and UGC brand collaborations.',
      canonicalUrl: `${CANONICAL_ORIGIN}/creators/apply`,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: false,
      schema: null
    };
  }

  if (pathname === '/creators/success') {
    return {
      statusCode: 200,
      pathname: '/creators/success',
      title: 'Application Received — UNIKORN360 Creator Network',
      description: 'Your creator network application has been recorded.',
      canonicalUrl: `${CANONICAL_ORIGIN}/creators/success`,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: false,
      schema: null
    };
  }

  if (pathname === '/quote-success') {
    return {
      statusCode: 200,
      pathname: '/quote-success',
      title: 'Quotation Request Confirmed — UNIKORN360',
      description: 'Confirmation page for submitted UNIKORN360 quotation and project enquiry requests.',
      canonicalUrl: `${CANONICAL_ORIGIN}/quote-success`,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: false,
      schema: null
    };
  }

  if (pathname === '/creators/status') {
    return {
      statusCode: 200,
      pathname: '/creators/status',
      title: 'Track Creator Application Status — UNIKORN360 Creator Network',
      description: 'Check your UNIKORN360 Creator Network application review stage using your reference number and registered contact details.',
      canonicalUrl: `${CANONICAL_ORIGIN}/creators/status`,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: false,
      schema: null
    };
  }

  // 6. Admin Portal (Utility / Restricted — always noindex)
  if (
    pathname === '/admin' ||
    pathname === '/admin/login' ||
    pathname === '/admin/search-intelligence'
  ) {
    return {
      statusCode: 200,
      pathname,
      title:
        pathname === '/admin/login'
          ? 'Admin Portal Login — UNIKORN360'
          : pathname === '/admin/search-intelligence'
            ? 'UNIKORN360 Search & Brand Intelligence | Admin'
            : 'Admin Services Manager | UNIKORN360',
      description: 'Restricted administrative portal for UNIKORN360 operations.',
      canonicalUrl: `${CANONICAL_ORIGIN}${pathname}`,
      robots: NOINDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: false,
      schema: null
    };
  }

  // 7. Solutions Hub & Child Pages
  if (pathname === '/solutions') {
    const canonicalUrl = `${CANONICAL_ORIGIN}/solutions`;
    return {
      statusCode: 200,
      pathname: '/solutions',
      title: 'Business Solutions | UNIKORN360 Business Intelligence',
      description:
        'Comprehensive solutions for enterprises: Start a Business, Run & Stay Compliant, Get Funding, Digitise, Automate, and Expand.',
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#webpage`,
            name: 'Integrated Enterprise Solutions | UNIKORN360',
            description:
              'Outcome-oriented business solutions for enterprises: Start, Run, Fund, Digitise, Automate, and Expand.',
            url: canonicalUrl,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` }
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Solutions', url: canonicalUrl }
          ])
        ]
      }
    };
  }

  if (pathname.startsWith('/solutions/')) {
    const slug = pathname.slice('/solutions/'.length);
    const solution = SOLUTIONS_DATA[slug];
    if (solution) {
      const canonicalUrl = `${CANONICAL_ORIGIN}/solutions/${solution.slug}`;
      return {
        statusCode: 200,
        pathname: `/solutions/${solution.slug}`,
        title: solution.metaTitle,
        description: solution.metaDescription,
        canonicalUrl,
        robots: DEFAULT_INDEX_ROBOTS,
        ogType: 'website',
        ogImage: DEFAULT_OG_IMAGE,
        isIndexable: true,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              '@id': `${canonicalUrl}#webpage`,
              name: solution.title,
              description: solution.metaDescription,
              url: canonicalUrl,
              publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` }
            },
            makeBreadcrumb([
              { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
              { name: 'Solutions', url: `${CANONICAL_ORIGIN}/solutions` },
              { name: solution.shortTitle, url: canonicalUrl }
            ]),
            {
              '@type': 'FAQPage',
              mainEntity: solution.faqs.map((f) => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: { '@type': 'Answer', text: f.answer }
              }))
            }
          ]
        }
      };
    }
  }

  // 8. Resources Hub & Guides
  if (pathname === '/resources') {
    const canonicalUrl = `${CANONICAL_ORIGIN}/resources`;
    return {
      statusCode: 200,
      pathname: '/resources',
      title: 'MSME Knowledge Base & Regulatory Guides | UNIKORN360',
      description:
        'Comprehensive guides for growing businesses on GST compliance, subsidies, DPR preparation for bank loans, factory licences, and business automation.',
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#webpage`,
            name: 'MSME Business Resources & Regulatory Guides | UNIKORN360',
            url: canonicalUrl
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Resources', url: canonicalUrl }
          ])
        ]
      }
    };
  }

  if (pathname.startsWith('/resources/')) {
    const slug = pathname.slice('/resources/'.length);
    const guide = RESOURCE_GUIDES[slug];
    if (guide) {
      const canonicalUrl = `${CANONICAL_ORIGIN}/resources/${guide.slug}`;
      return {
        statusCode: 200,
        pathname: `/resources/${guide.slug}`,
        title: guide.metaTitle,
        description: guide.metaDescription,
        canonicalUrl,
        robots: DEFAULT_INDEX_ROBOTS,
        ogType: 'article',
        ogImage: DEFAULT_OG_IMAGE,
        isIndexable: true,
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              '@id': `${canonicalUrl}#article`,
              headline: guide.title,
              description: guide.metaDescription,
              image: DEFAULT_OG_IMAGE,
              datePublished: '2026-01-15',
              dateModified: '2026-12-01',
              author: { '@id': `${CANONICAL_ORIGIN}/#founder` },
              publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
              mainEntityOfPage: {
                '@type': 'WebPage',
                '@id': canonicalUrl
              }
            },
            makeBreadcrumb([
              { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
              { name: 'Resources & Guides', url: `${CANONICAL_ORIGIN}/resources` },
              { name: guide.title, url: canonicalUrl }
            ])
          ]
        }
      };
    }
  }

  // 9. About Us
  if (pathname === '/about') {
    const canonicalUrl = `${CANONICAL_ORIGIN}/about`;
    return {
      statusCode: 200,
      pathname: '/about',
      title: 'About UNIKORN360 Business Intelligence | Technology & Systems Partner',
      description:
        'Learn about UNIKORN360 Business Intelligence: technology, custom applications, automation, and business intelligence partner founded by S. Rajkumar.',
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'AboutPage',
            '@id': `${canonicalUrl}#webpage`,
            name: 'About UNIKORN360 Business Intelligence',
            description:
              'Learn about UNIKORN360 Business Intelligence, founded by S. Rajkumar in Vaniyambadi, Tamil Nadu.',
            url: canonicalUrl,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            mainEntity: { '@id': `${CANONICAL_ORIGIN}/#organization` }
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'About Us', url: canonicalUrl }
          ])
        ]
      }
    };
  }

  // 9b. Official Brand Identity Hub (/brand/official-identity)
  if (pathname === BRAND_IDENTITY_CANONICAL_PATH) {
    const canonicalUrl = `${CANONICAL_ORIGIN}${BRAND_IDENTITY_CANONICAL_PATH}`;
    const verifiedSameAs = getVerifiedSameAsUrls();
    return {
      statusCode: 200,
      pathname: BRAND_IDENTITY_CANONICAL_PATH,
      title: BRAND_IDENTITY_SEO_TITLE,
      description: BRAND_IDENTITY_SEO_DESCRIPTION,
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': ['AboutPage', 'ProfilePage'],
            '@id': `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: BRAND_IDENTITY_SEO_TITLE,
            headline: BRAND_IDENTITY_H1,
            description: BRAND_IDENTITY_SEO_DESCRIPTION,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            mainEntity: { '@id': `${CANONICAL_ORIGIN}/#organization` },
            about: { '@id': `${CANONICAL_ORIGIN}/#organization` },
            publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
            ...(verifiedSameAs.length > 0 ? { sameAs: verifiedSameAs } : {})
          },
          {
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            mainEntity: BRAND_VERIFICATION_FAQS.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer
              }
            }))
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Official Brand Identity', url: canonicalUrl }
          ])
        ]
      }
    };
  }

  // 10. Contact Us
  if (pathname === '/contact') {
    const canonicalUrl = `${CANONICAL_ORIGIN}/contact`;
    return {
      statusCode: 200,
      pathname: '/contact',
      title: 'Contact UNIKORN360 | Business Intelligence & Technology Advisory',
      description: `Connect with UNIKORN360 Business Intelligence. Phone/WhatsApp: ${BUSINESS_INFO.phone}. Email: ${BUSINESS_INFO.email}. Online consultations and registered office visits available.`,
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'ContactPage',
            '@id': `${canonicalUrl}#webpage`,
            name: 'Contact UNIKORN360 Business Intelligence',
            url: canonicalUrl,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            mainEntity: { '@id': `${CANONICAL_ORIGIN}/#organization` }
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: 'Contact Us', url: canonicalUrl }
          ])
        ]
      }
    };
  }

  // 10b. Enterprise FAQ Hub & Legal / Trust Pages
  const governancePageMeta: Record<
    string,
    { title: string; description: string; breadcrumb: string; schemaType?: 'WebPage' | 'FAQPage' }
  > = {
    '/faq': {
      title: 'Frequently Asked Questions (FAQ) | UNIKORN360',
      description:
        'Answers to common questions about UNIKORN360 service divisions, GST quotations, InvoicePro360, Deeds360, Property360, Advocate360, Creator Network, and privacy.',
      breadcrumb: 'FAQ',
      schemaType: 'FAQPage'
    },
    '/privacy-policy': {
      title: 'Privacy Policy (DPDP Act 2023) | UNIKORN360',
      description:
        'Privacy notice for UNIKORN360 Business Intelligence covering enquiries, Creator Network applications, AI Receptionist, DPDP Act 2023 rights, and Grievance Officer contact.',
      breadcrumb: 'Privacy Policy'
    },
    '/terms': {
      title: 'Terms of Service | UNIKORN360 Business Intelligence',
      description:
        'Terms of Service governing unikorn360.com, agency quotations, standalone software applications, Creator Network, anti-scraping rules, and Indian legal jurisdiction.',
      breadcrumb: 'Terms of Service'
    },
    '/disclaimer': {
      title: 'Legal, Advisory & AI Disclaimer | UNIKORN360',
      description:
        'Important legal-tech, financial documentation, DPR/subsidy, and AI Receptionist disclaimers for UNIKORN360 Business Intelligence, Deeds360, Property360, and Advocate360.',
      breadcrumb: 'Disclaimer'
    },
    '/cookie-policy': {
      title: 'Cookie & Storage Policy | UNIKORN360 Business Intelligence',
      description:
        'Transparent disclosure of strictly necessary Cloudflare Turnstile cookies, receptionist session storage, and browser storage used on unikorn360.com.',
      breadcrumb: 'Cookie Policy'
    },
    '/refund-policy': {
      title: 'Refund & Engagement Policy | UNIKORN360 Business Intelligence',
      description:
        'Milestone refund, cancellation, third-party pass-through cost, and SaaS subscription billing policy for UNIKORN360 Business Intelligence.',
      breadcrumb: 'Refund Policy'
    },
    '/security': {
      title: 'Security & Responsible Disclosure | UNIKORN360',
      description:
        'Security architecture, edge anti-scraping, RBAC/RLS controls, and RFC 9116 responsible vulnerability disclosure policy for UNIKORN360 Business Intelligence.',
      breadcrumb: 'Security'
    }
  };

  if (governancePageMeta[pathname]) {
    const entry = governancePageMeta[pathname];
    const canonicalUrl = `${CANONICAL_ORIGIN}${pathname}`;
    return {
      statusCode: 200,
      pathname,
      title: entry.title,
      description: entry.description,
      canonicalUrl,
      robots: DEFAULT_INDEX_ROBOTS,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      isIndexable: true,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': entry.schemaType || 'WebPage',
            '@id': `${canonicalUrl}#webpage`,
            url: canonicalUrl,
            name: entry.title,
            description: entry.description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` }
          },
          makeBreadcrumb([
            { name: 'Home', url: `${CANONICAL_ORIGIN}/` },
            { name: entry.breadcrumb, url: canonicalUrl }
          ])
        ]
      }
    };
  }

  // 11. 404 Unknown Route
  return {
    statusCode: 404,
    pathname,
    title: 'Page Not Found | UNIKORN360 Business Intelligence',
    description:
      'The requested page could not be found on UNIKORN360 Business Intelligence. Explore our services, software products, solutions, and resources.',
    canonicalUrl: '',
    robots: NOINDEX_ROBOTS,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    isIndexable: false,
    schema: null
  };
}

/**
 * Returns every canonical indexable route path derived from the sitemap registry.
 */
export function getCanonicalPrerenderPaths(): string[] {
  const entries = getSitemapEntries({ baseUrl: CANONICAL_ORIGIN });
  return entries.map((entry) => {
    const path = entry.loc.slice(CANONICAL_ORIGIN.length) || '/';
    return path.startsWith('/') ? path : `/${path}`;
  });
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeJsonForScript(obj: any): string {
  return JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');
}

export function buildSsrHeadMarkup(meta: RouteSeoMetadata): string {
  const lines: string[] = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `    <meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
  ];

  if (meta.canonicalUrl) {
    lines.push(`    <link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl)}" />`);
  }

  lines.push(
    `    <meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`,
    `    <meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `    <meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `    <meta property="og:type" content="${meta.ogType}" />`
  );

  if (meta.canonicalUrl) {
    lines.push(`    <meta property="og:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`);
  }

  lines.push(
    `    <meta property="og:site_name" content="${escapeHtmlAttr(OFFICIAL_BRAND_IDENTITY.preferredSiteName)}" />`,
    `    <meta property="og:locale" content="en_IN" />`,
    `    <meta property="og:image" content="${escapeHtmlAttr(meta.ogImage)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImage)}" />`
  );

  if (meta.schema) {
    lines.push(
      `    <script id="page-jsonld-schema" type="application/ld+json">${escapeJsonForScript(meta.schema)}</script>`
    );
  }

  return lines.join('\n');
}

/**
 * Injects per-route SEO metadata, JSON-LD, and server-rendered React markup cleanly
 * into the built or source HTML template without duplicating tags.
 */
export function injectSsrIntoTemplate(
  templateHtml: string,
  meta: RouteSeoMetadata,
  appHtml: string
): string {
  const headMarkup = buildSsrHeadMarkup(meta);
  let output = templateHtml.replace(
    /<!--ssr-head-start-->[\s\S]*?<!--ssr-head-end-->/,
    `<!--ssr-head-start-->\n    ${headMarkup}\n    <!--ssr-head-end-->`
  );
  output = output.replace(
    /<div id="root">(?:<!--ssr-outlet-->)?<\/div>/,
    `<div id="root">${appHtml}</div>`
  );
  return output;
}
