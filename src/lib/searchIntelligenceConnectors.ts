/**
 * UNIKORN360 Search & Brand Intelligence — Real Server-Side External API Connectors
 *
 * Connectors implemented:
 * 1. Google Search Console API v3 (REST) + URL Inspection API v1 + OAuth 2.0 (webmasters.readonly)
 * 2. Bing Webmaster REST API (JSON endpoint — zero deprecated SOAP/POX)
 * 3. Cloudflare Analytics GraphQL API (read-only zone HTTP & Firewall telemetry)
 * 4. Google Analytics 4 Data API v1beta (optional organic sessions & conversions)
 *
 * Security:
 * - All requests execute strictly server-side (Cloudflare Pages Functions / Express).
 * - Never logs or exposes OAuth tokens, refresh tokens, client secrets, or API keys.
 * - Injectable fetchImpl allows deterministic unit testing with explicitly labeled TEST DATA mocks.
 */

import {
  AiCrawlerEventRow,
  BacklinkSummaryRow,
  BingCrawlStatsRow,
  CloudflareSecuritySnapshot,
  CrawlerCategory,
  DailySearchPoint,
  Ga4PerformanceSnapshot,
  SearchDimensionRow,
  SearchPageRow,
  SearchQueryRow,
  SitemapStatusRow,
  UrlInspectionRecord
} from '../types/searchIntelligence';
import { CANONICAL_SITE_ORIGIN } from './securityPolicy';
import { redactSecretsFromError, validateCanonicalSiteUrl } from './searchIntelligenceVault';

export const GSC_READONLY_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
export const GA4_READONLY_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';

export type FetchLike = typeof fetch;

export function resolveDateRange(
  preset: string | null | undefined,
  customStart?: string | null,
  customEnd?: string | null
): { preset: '7d' | '28d' | '3m' | '6m' | '12m' | 'custom'; startDate: string; endDate: string } {
  const isoDate = (d: Date) => d.toISOString().slice(0, 10);
  const today = new Date();
  // GSC & Bing typically lag by 2 days for finalized reporting; endDate = yesterday
  const end = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const validIso = /^\d{4}-\d{2}-\d{2}$/;

  if (preset === 'custom' && customStart && customEnd && validIso.test(customStart) && validIso.test(customEnd)) {
    const startMs = Date.parse(customStart);
    const endMs = Date.parse(customEnd);
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && startMs <= endMs) {
      return { preset: 'custom', startDate: customStart, endDate: customEnd };
    }
  }

  const normalizedPreset =
    preset === '7d' || preset === '28d' || preset === '3m' || preset === '6m' || preset === '12m'
      ? preset
      : '28d';

  const daysMap: Record<'7d' | '28d' | '3m' | '6m' | '12m', number> = {
    '7d': 7,
    '28d': 28,
    '3m': 90,
    '6m': 180,
    '12m': 365
  };
  const start = new Date(end.getTime() - (daysMap[normalizedPreset] - 1) * 24 * 60 * 60 * 1000);
  return {
    preset: normalizedPreset,
    startDate: isoDate(start),
    endDate: isoDate(end)
  };
}

export function getPreviousDateRange(startDate: string, endDate: string): { startDate: string; endDate: string } {
  const startMs = Date.parse(startDate);
  const endMs = Date.parse(endDate);
  const spanDays = Math.max(1, Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)) + 1);
  const prevEnd = new Date(startMs - 24 * 60 * 60 * 1000);
  const prevStart = new Date(prevEnd.getTime() - (spanDays - 1) * 24 * 60 * 60 * 1000);
  return {
    startDate: prevStart.toISOString().slice(0, 10),
    endDate: prevEnd.toISOString().slice(0, 10)
  };
}

// ============================================================================
// 1. GOOGLE SEARCH CONSOLE (OAuth 2.0 + REST API v3 + URL Inspection API v1)
// ============================================================================

export function buildGoogleOAuthAuthorizationUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  includeGa4Scope?: boolean;
}): string {
  const scopes = [GSC_READONLY_SCOPE];
  if (params.includeGa4Scope) {
    scopes.push(GA4_READONLY_SCOPE);
  }
  const qs = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    response_type: 'code',
    scope: scopes.join(' '),
    access_type: 'offline',
    include_granted_scopes: 'true',
    prompt: 'consent',
    state: params.state
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${qs.toString()}`;
}

export interface GoogleOAuthTokenResult {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  scope: string;
  tokenType: string;
}

export async function exchangeGoogleOAuthCode(
  params: {
    code: string;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<GoogleOAuthTokenResult> {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code'
  });
  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  const data = (await res.json().catch(() => null)) as Record<string, any> | null;
  if (!res.ok || !data?.access_token) {
    const errText = data?.error_description || data?.error || `Google token exchange failed (${res.status})`;
    throw new Error(redactSecretsFromError(String(errText)));
  }
  return {
    accessToken: String(data.access_token),
    refreshToken: data.refresh_token ? String(data.refresh_token) : undefined,
    expiresIn: Number(data.expires_in) || 3600,
    scope: String(data.scope || GSC_READONLY_SCOPE),
    tokenType: String(data.token_type || 'Bearer')
  };
}

export async function refreshGoogleAccessToken(
  params: {
    refreshToken: string;
    clientId: string;
    clientSecret: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<GoogleOAuthTokenResult> {
  const body = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    grant_type: 'refresh_token'
  });
  const res = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  const data = (await res.json().catch(() => null)) as Record<string, any> | null;
  if (!res.ok || !data?.access_token) {
    const errText = data?.error_description || data?.error || `Google OAuth token refresh failed (${res.status})`;
    throw new Error(redactSecretsFromError(String(errText)));
  }
  return {
    accessToken: String(data.access_token),
    refreshToken: params.refreshToken,
    expiresIn: Number(data.expires_in) || 3600,
    scope: String(data.scope || GSC_READONLY_SCOPE),
    tokenType: String(data.token_type || 'Bearer')
  };
}

async function queryGscSearchAnalytics(
  params: {
    accessToken: string;
    siteUrl: string;
    startDate: string;
    endDate: string;
    dimensions: ('date' | 'query' | 'page' | 'country' | 'device' | 'searchAppearance')[];
    rowLimit?: number;
  },
  fetchImpl: FetchLike = fetch
): Promise<Array<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }>> {
  const encodedSite = encodeURIComponent(params.siteUrl);
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`;
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      startDate: params.startDate,
      endDate: params.endDate,
      dimensions: params.dimensions,
      rowLimit: params.rowLimit ?? 250,
      type: 'web'
    })
  });
  const data = (await res.json().catch(() => null)) as Record<string, any> | null;
  if (!res.ok) {
    const msg = data?.error?.message || `GSC Search Analytics error (${res.status})`;
    throw new Error(redactSecretsFromError(String(msg)));
  }
  return Array.isArray(data?.rows) ? data.rows : [];
}

export async function fetchGoogleSearchPerformance(
  params: {
    accessToken: string;
    siteUrl: string;
    startDate: string;
    endDate: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<{
  daily: DailySearchPoint[];
  queries: SearchQueryRow[];
  pages: SearchPageRow[];
  countries: SearchDimensionRow[];
  devices: SearchDimensionRow[];
  searchAppearances: SearchDimensionRow[];
  totals: { clicks: number; impressions: number; ctr: number; position: number };
}> {
  const [dateRows, queryRows, pageRows, countryRows, deviceRows, appearanceRows] = await Promise.all([
    queryGscSearchAnalytics({ ...params, dimensions: ['date'], rowLimit: 400 }, fetchImpl),
    queryGscSearchAnalytics({ ...params, dimensions: ['query'], rowLimit: 250 }, fetchImpl),
    queryGscSearchAnalytics({ ...params, dimensions: ['page'], rowLimit: 250 }, fetchImpl),
    queryGscSearchAnalytics({ ...params, dimensions: ['country'], rowLimit: 50 }, fetchImpl),
    queryGscSearchAnalytics({ ...params, dimensions: ['device'], rowLimit: 10 }, fetchImpl),
    queryGscSearchAnalytics({ ...params, dimensions: ['searchAppearance'], rowLimit: 30 }, fetchImpl).catch(
      () => []
    )
  ]);

  const daily: DailySearchPoint[] = dateRows
    .filter((r) => r.keys?.[0])
    .map((r) => ({
      date: String(r.keys![0]),
      provider: 'google' as const,
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(r.ctr || 0),
      position: Number(r.position || 0)
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalClicks = daily.reduce((sum, d) => sum + d.clicks, 0);
  const totalImpressions = daily.reduce((sum, d) => sum + d.impressions, 0);
  const weightedPosNumerator = daily.reduce((sum, d) => sum + d.position * Math.max(1, d.impressions), 0);
  const weightedPosDenominator = daily.reduce((sum, d) => sum + Math.max(1, d.impressions), 0);

  const queries: SearchQueryRow[] = queryRows
    .filter((r) => r.keys?.[0])
    .map((r) => ({
      query: String(r.keys![0]),
      provider: 'google',
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(r.ctr || 0),
      position: Number(r.position || 0),
      isBranded: false
    }));

  const pages: SearchPageRow[] = pageRows
    .filter((r) => r.keys?.[0])
    .map((r) => {
      const url = String(r.keys![0]);
      let path = url;
      try {
        path = new URL(url).pathname || '/';
      } catch {
        // leave as-is
      }
      return {
        url,
        path,
        provider: 'google',
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
        ctr: Number(r.ctr || 0),
        position: Number(r.position || 0)
      };
    });

  const mapDim = (
    dimension: 'country' | 'device' | 'searchAppearance',
    rows: Array<{ keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number }>
  ): SearchDimensionRow[] =>
    rows
      .filter((r) => r.keys?.[0])
      .map((r) => ({
        dimension,
        key: String(r.keys![0]),
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
        ctr: Number(r.ctr || 0),
        position: Number(r.position || 0)
      }));

  return {
    daily,
    queries,
    pages,
    countries: mapDim('country', countryRows),
    devices: mapDim('device', deviceRows),
    searchAppearances: mapDim('searchAppearance', appearanceRows),
    totals: {
      clicks: totalClicks,
      impressions: totalImpressions,
      ctr: totalImpressions > 0 ? totalClicks / totalImpressions : 0,
      position: weightedPosDenominator > 0 ? weightedPosNumerator / weightedPosDenominator : 0
    }
  };
}

export async function fetchGoogleSitemaps(
  params: { accessToken: string; siteUrl: string },
  fetchImpl: FetchLike = fetch
): Promise<SitemapStatusRow[]> {
  const encodedSite = encodeURIComponent(params.siteUrl);
  const res = await fetchImpl(
    `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps`,
    {
      headers: { Authorization: `Bearer ${params.accessToken}` }
    }
  );
  const data = (await res.json().catch(() => null)) as Record<string, any> | null;
  if (!res.ok) {
    throw new Error(redactSecretsFromError(String(data?.error?.message || `GSC sitemaps error (${res.status})`)));
  }
  const sitemaps = Array.isArray(data?.sitemap) ? data.sitemap : [];
  return sitemaps.map((sm: any) => {
    const webContent = Array.isArray(sm.contents)
      ? sm.contents.find((c: any) => c.type === 'web') || sm.contents[0]
      : null;
    return {
      provider: 'google' as const,
      path: String(sm.path || ''),
      isPending: Boolean(sm.isPending),
      isSitemapsIndex: Boolean(sm.isSitemapsIndex),
      lastSubmitted: sm.lastSubmitted ? String(sm.lastSubmitted) : null,
      lastDownloaded: sm.lastDownloaded ? String(sm.lastDownloaded) : null,
      warnings: Number(sm.warnings || 0),
      errors: Number(sm.errors || 0),
      submittedUrls: webContent?.submitted !== undefined ? Number(webContent.submitted) : null,
      indexedUrls: webContent?.indexed !== undefined ? Number(webContent.indexed) : null
    };
  });
}

export async function inspectGoogleUrl(
  params: {
    accessToken: string;
    siteUrl: string;
    inspectionUrl: string;
    languageCode?: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<UrlInspectionRecord> {
  const validated = validateCanonicalSiteUrl(params.inspectionUrl);
  if (validated.valid === false) {
    throw new Error(validated.error);
  }
  const nowIso = new Date().toISOString();
  const res = await fetchImpl('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      inspectionUrl: validated.normalizedUrl,
      siteUrl: params.siteUrl,
      languageCode: params.languageCode || 'en-US'
    })
  });
  const data = (await res.json().catch(() => null)) as Record<string, any> | null;
  if (!res.ok) {
    const errMsg = data?.error?.message || `Google URL Inspection API failed (${res.status})`;
    throw new Error(redactSecretsFromError(String(errMsg)));
  }

  const idx = data?.inspectionResult?.indexStatusResult || {};
  return {
    url: validated.normalizedUrl,
    inspectedAt: nowIso,
    verdict: String(idx.verdict || 'VERDICT_UNSPECIFIED'),
    coverageState: String(idx.coverageState || 'Unknown'),
    indexingState: idx.indexingState ? String(idx.indexingState) : null,
    robotsTxtState: idx.robotsTxtState ? String(idx.robotsTxtState) : null,
    pageFetchState: idx.pageFetchState ? String(idx.pageFetchState) : null,
    lastCrawlTime: idx.lastCrawlTime ? String(idx.lastCrawlTime) : null,
    crawledAs: idx.crawledAs ? String(idx.crawledAs) : null,
    googleCanonical: idx.googleCanonical ? String(idx.googleCanonical) : null,
    userCanonical: idx.userCanonical ? String(idx.userCanonical) : null,
    referringUrls: Array.isArray(idx.referringUrls) ? idx.referringUrls.map(String) : [],
    inspectionResultLink: data?.inspectionResult?.inspectionResultLink
      ? String(data.inspectionResult.inspectionResultLink)
      : null,
    provenance: {
      source: 'Google Search Console URL Inspection API v1',
      provider: 'google_search_console',
      state: 'live',
      reportingPeriod: {
        startDate: nowIso.slice(0, 10),
        endDate: nowIso.slice(0, 10)
      },
      lastSyncedAt: nowIso,
      note: 'Single-URL live inspection result. Respects Google URL Inspection API daily quotas; does not extrapolate indexing to uninspected pages.'
    }
  };
}

// ============================================================================
// 2. BING WEBMASTER MODERN REST API (JSON — zero legacy SOAP/POX)
// ============================================================================

function parseBingDotNetDate(raw: unknown): string {
  if (typeof raw !== 'string') return new Date().toISOString().slice(0, 10);
  const match = raw.match(/\/Date\((\d+)/);
  if (match) {
    return new Date(Number(match[1])).toISOString().slice(0, 10);
  }
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return raw.slice(0, 10);
}

async function callBingRestMethod(
  params: {
    method: string;
    siteUrl: string;
    apiKey?: string;
    oauthToken?: string;
    extraParams?: Record<string, string>;
  },
  fetchImpl: FetchLike = fetch
): Promise<any> {
  const qs = new URLSearchParams({
    siteUrl: params.siteUrl,
    ...(params.extraParams || {})
  });
  const headers: Record<string, string> = {
    Accept: 'application/json'
  };
  if (params.oauthToken) {
    headers.Authorization = `Bearer ${params.oauthToken}`;
  } else if (params.apiKey) {
    qs.set('apikey', params.apiKey);
  } else {
    throw new Error('Bing Webmaster credentials are not configured.');
  }

  const endpoint = `https://ssl.bing.com/webmaster/api.svc/json/${params.method}?${qs.toString()}`;
  const res = await fetchImpl(endpoint, { method: 'GET', headers });
  const data = (await res.json().catch(() => null)) as Record<string, any> | null;
  if (!res.ok) {
    const msg = data?.Message || data?.ErrorCode || `Bing Webmaster REST API error (${res.status})`;
    throw new Error(redactSecretsFromError(String(msg)));
  }
  return data?.d ?? data;
}

export async function fetchBingWebmasterData(
  params: {
    siteUrl: string;
    apiKey?: string;
    oauthToken?: string;
    startDate: string;
    endDate: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<{
  daily: DailySearchPoint[];
  queries: SearchQueryRow[];
  pages: SearchPageRow[];
  crawlStats: BingCrawlStatsRow[];
  sitemaps: SitemapStatusRow[];
  backlinks: BacklinkSummaryRow[];
  totals: { clicks: number; impressions: number; avgPosition: number };
  limitations: string[];
}> {
  const limitations: string[] = [];
  const auth = { siteUrl: params.siteUrl, apiKey: params.apiKey, oauthToken: params.oauthToken };

  const [rankStatsRaw, queryStatsRaw, pageStatsRaw, crawlStatsRaw, feedsRaw, linkCountsRaw] =
    await Promise.all([
      callBingRestMethod({ ...auth, method: 'GetRankAndTrafficStats' }, fetchImpl).catch((e) => {
        limitations.push(`Rank & Traffic Stats unavailable: ${redactSecretsFromError(e.message)}`);
        return [];
      }),
      callBingRestMethod({ ...auth, method: 'GetQueryStats' }, fetchImpl).catch((e) => {
        limitations.push(`Query Stats unavailable: ${redactSecretsFromError(e.message)}`);
        return [];
      }),
      callBingRestMethod({ ...auth, method: 'GetPageStats' }, fetchImpl).catch((e) => {
        limitations.push(`Page Stats unavailable: ${redactSecretsFromError(e.message)}`);
        return [];
      }),
      callBingRestMethod({ ...auth, method: 'GetCrawlStats' }, fetchImpl).catch((e) => {
        limitations.push(`Crawl Stats unavailable: ${redactSecretsFromError(e.message)}`);
        return [];
      }),
      callBingRestMethod({ ...auth, method: 'GetFeeds' }, fetchImpl).catch((e) => {
        limitations.push(`Sitemaps / Feeds unavailable: ${redactSecretsFromError(e.message)}`);
        return [];
      }),
      callBingRestMethod({ ...auth, method: 'GetLinkCounts', extraParams: { page: '0' } }, fetchImpl).catch(
        (e) => {
          limitations.push(`Backlink Counts unavailable: ${redactSecretsFromError(e.message)}`);
          return null;
        }
      )
    ]);

  const rankArray = Array.isArray(rankStatsRaw) ? rankStatsRaw : [];
  const daily: DailySearchPoint[] = rankArray
    .map((row: any) => {
      const date = parseBingDotNetDate(row.Date);
      const clicks = Number(row.Clicks || 0);
      const impressions = Number(row.Impressions || 0);
      return {
        date,
        provider: 'bing' as const,
        clicks,
        impressions,
        ctr: impressions > 0 ? clicks / impressions : 0,
        position: Number(row.AvgClickPosition || row.AvgImpressionPosition || 0)
      };
    })
    .filter((d) => d.date >= params.startDate && d.date <= params.endDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const queryAgg = new Map<string, { clicks: number; impressions: number; posSum: number; count: number }>();
  for (const row of Array.isArray(queryStatsRaw) ? queryStatsRaw : []) {
    const date = parseBingDotNetDate(row.Date);
    if (date < params.startDate || date > params.endDate) continue;
    const q = String(row.Query || '').trim();
    if (!q) continue;
    const cur = queryAgg.get(q) || { clicks: 0, impressions: 0, posSum: 0, count: 0 };
    cur.clicks += Number(row.Clicks || 0);
    cur.impressions += Number(row.Impressions || 0);
    const pos = Number(row.AvgClickPosition || row.AvgImpressionPosition || 0);
    if (pos > 0) {
      cur.posSum += pos;
      cur.count += 1;
    }
    queryAgg.set(q, cur);
  }
  const queries: SearchQueryRow[] = Array.from(queryAgg.entries())
    .map(([query, v]) => ({
      query,
      provider: 'bing' as const,
      clicks: v.clicks,
      impressions: v.impressions,
      ctr: v.impressions > 0 ? v.clicks / v.impressions : 0,
      position: v.count > 0 ? v.posSum / v.count : 0,
      isBranded: false
    }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);

  const pageAgg = new Map<string, { clicks: number; impressions: number; posSum: number; count: number }>();
  for (const row of Array.isArray(pageStatsRaw) ? pageStatsRaw : []) {
    const date = parseBingDotNetDate(row.Date);
    if (date < params.startDate || date > params.endDate) continue;
    const url = String(row.Query || row.Url || '').trim();
    if (!url) continue;
    const cur = pageAgg.get(url) || { clicks: 0, impressions: 0, posSum: 0, count: 0 };
    cur.clicks += Number(row.Clicks || 0);
    cur.impressions += Number(row.Impressions || 0);
    const pos = Number(row.AvgClickPosition || row.AvgImpressionPosition || 0);
    if (pos > 0) {
      cur.posSum += pos;
      cur.count += 1;
    }
    pageAgg.set(url, cur);
  }
  const pages: SearchPageRow[] = Array.from(pageAgg.entries())
    .map(([url, v]) => {
      let path = url;
      try {
        path = new URL(url).pathname || '/';
      } catch {
        // keep
      }
      return {
        url,
        path,
        provider: 'bing' as const,
        clicks: v.clicks,
        impressions: v.impressions,
        ctr: v.impressions > 0 ? v.clicks / v.impressions : 0,
        position: v.count > 0 ? v.posSum / v.count : 0
      };
    })
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);

  const crawlStats: BingCrawlStatsRow[] = (Array.isArray(crawlStatsRaw) ? crawlStatsRaw : [])
    .map((row: any) => ({
      date: parseBingDotNetDate(row.Date),
      crawledPages: Number(row.CrawledPages || 0),
      crawlErrors: Number(row.CrawlErrors || 0),
      inIndex: Number(row.InIndex || 0),
      blockedByRobotsTxt: Number(row.BlockedByRobotsTxt || 0),
      http2xx: row.Code2xx !== undefined ? Number(row.Code2xx) : undefined,
      http3xx: row.Code3xx !== undefined ? Number(row.Code3xx) : undefined,
      http4xx: row.Code4xx !== undefined ? Number(row.Code4xx) : undefined,
      http5xx: row.Code5xx !== undefined ? Number(row.Code5xx) : undefined
    }))
    .filter((c) => c.date >= params.startDate && c.date <= params.endDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const sitemaps: SitemapStatusRow[] = (Array.isArray(feedsRaw) ? feedsRaw : []).map((f: any) => ({
    provider: 'bing' as const,
    path: String(f.Url || ''),
    lastSubmitted: f.Submitted ? parseBingDotNetDate(f.Submitted) : null,
    lastDownloaded: f.LastCrawled ? parseBingDotNetDate(f.LastCrawled) : null,
    warnings: 0,
    errors: f.Status && String(f.Status).toLowerCase().includes('error') ? 1 : 0,
    submittedUrls: f.UrlCount !== undefined ? Number(f.UrlCount) : null,
    indexedUrls: null
  }));

  const linkRows = Array.isArray(linkCountsRaw?.Links)
    ? linkCountsRaw.Links
    : Array.isArray(linkCountsRaw)
      ? linkCountsRaw
      : [];
  const backlinks: BacklinkSummaryRow[] = linkRows.map((lnk: any) => {
    const targetUrl = String(lnk.Url || CANONICAL_SITE_ORIGIN);
    let referringDomain = 'bing-reported-referrers';
    if (lnk.SourceUrl) {
      try {
        referringDomain = new URL(String(lnk.SourceUrl)).hostname;
      } catch {
        referringDomain = String(lnk.SourceUrl);
      }
    }
    return {
      referringDomain,
      sourceUrl: lnk.SourceUrl ? String(lnk.SourceUrl) : null,
      targetUrl,
      anchorText: lnk.AnchorText ? String(lnk.AnchorText) : null,
      linkCount: Number(lnk.Count || 1),
      sourcePlatform: 'bing_webmaster' as const,
      lastUpdatedAt: new Date().toISOString()
    };
  });

  const totalClicks = daily.reduce((sum, d) => sum + d.clicks, 0);
  const totalImpressions = daily.reduce((sum, d) => sum + d.impressions, 0);
  const posList = daily.filter((d) => d.position > 0);
  const avgPosition =
    posList.length > 0 ? posList.reduce((s, d) => s + d.position, 0) / posList.length : 0;

  return {
    daily,
    queries,
    pages,
    crawlStats,
    sitemaps,
    backlinks,
    totals: { clicks: totalClicks, impressions: totalImpressions, avgPosition },
    limitations
  };
}

// ============================================================================
// 3. CLOUDFLARE ANALYTICS GRAPHQL API (Read-Only HTTP & Firewall Intelligence)
// ============================================================================

export function classifyCrawlerUserAgent(userAgent: string): {
  crawlerName: string;
  category: CrawlerCategory;
} {
  const ua = (userAgent || '').trim();
  const rules: Array<{ re: RegExp; name: string; category: CrawlerCategory }> = [
    { re: /OAI-SearchBot/i, name: 'OAI-SearchBot (OpenAI Search)', category: 'ai_search' },
    { re: /PerplexityBot/i, name: 'PerplexityBot', category: 'ai_search' },
    { re: /Claude-SearchBot/i, name: 'Claude-SearchBot', category: 'ai_search' },
    { re: /ChatGPT-User/i, name: 'ChatGPT-User', category: 'ai_user_retrieval' },
    { re: /Perplexity-User/i, name: 'Perplexity-User', category: 'ai_user_retrieval' },
    { re: /Claude-User/i, name: 'Claude-User', category: 'ai_user_retrieval' },
    { re: /GPTBot/i, name: 'GPTBot (Training)', category: 'ai_training' },
    { re: /ClaudeBot|anthropic-ai/i, name: 'ClaudeBot / Anthropic', category: 'ai_training' },
    { re: /CCBot/i, name: 'CCBot (Common Crawl)', category: 'ai_training' },
    { re: /Bytespider/i, name: 'Bytespider', category: 'ai_training' },
    { re: /Google-Extended/i, name: 'Google-Extended', category: 'ai_training' },
    { re: /meta-externalagent|FacebookBot/i, name: 'Meta External Agent', category: 'ai_training' },
    { re: /Amazonbot/i, name: 'Amazonbot', category: 'ai_training' },
    { re: /Googlebot|Google-InspectionTool|Storebot-Google/i, name: 'Googlebot', category: 'traditional_search' },
    { re: /Bingbot|msnbot/i, name: 'Bingbot', category: 'traditional_search' },
    { re: /DuckDuckBot/i, name: 'DuckDuckBot', category: 'traditional_search' },
    { re: /Applebot/i, name: 'Applebot', category: 'traditional_search' },
    { re: /WhatsApp/i, name: 'WhatsApp Link Preview', category: 'social_preview' },
    { re: /LinkedInBot/i, name: 'LinkedInBot', category: 'social_preview' },
    { re: /Twitterbot/i, name: 'Twitterbot', category: 'social_preview' },
    { re: /facebookexternalhit/i, name: 'Facebook External Hit', category: 'social_preview' }
  ];

  for (const rule of rules) {
    if (rule.re.test(ua)) {
      return { crawlerName: rule.name, category: rule.category };
    }
  }
  const shortLabel = ua ? ua.slice(0, 48) : 'Unspecified Agent';
  return { crawlerName: shortLabel, category: 'unknown_bot' };
}

export async function fetchCloudflareAnalyticsGraphql(
  params: {
    apiToken: string;
    zoneId: string;
    startDate: string;
    endDate: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<{
  snapshot: CloudflareSecuritySnapshot;
  crawlerEvents: AiCrawlerEventRow[];
}> {
  const nowIso = new Date().toISOString();
  const planLimitations: string[] = [];

  const httpQuery = `
    query ZoneHttpMetrics($zoneTag: String!, $since: Date!, $until: Date!) {
      viewer {
        zones(filter: { zoneTag: $zoneTag }) {
          httpRequests1dGroups(
            limit: 400
            orderBy: [date_ASC]
            filter: { date_geq: $since, date_leq: $until }
          ) {
            dimensions { date }
            sum {
              requests
              cachedRequests
              bytes
              threats
              responseStatusMap {
                edgeResponseStatus
                requests
              }
            }
            uniq {
              uniques
            }
          }
        }
      }
    }
  `;

  const httpRes = await fetchImpl('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      query: httpQuery,
      variables: {
        zoneTag: params.zoneId,
        since: params.startDate,
        until: params.endDate
      }
    })
  });

  const httpJson = (await httpRes.json().catch(() => null)) as Record<string, any> | null;
  if (!httpRes.ok || (Array.isArray(httpJson?.errors) && httpJson.errors.length > 0 && !httpJson?.data)) {
    const errMsg =
      httpJson?.errors?.[0]?.message || `Cloudflare GraphQL API error (${httpRes.status})`;
    throw new Error(redactSecretsFromError(String(errMsg)));
  }

  const httpGroups = httpJson?.data?.viewer?.zones?.[0]?.httpRequests1dGroups || [];
  let totalRequests = 0;
  let uniqueVisitors = 0;
  let cachedRequests = 0;
  let bandwidthBytes = 0;
  let totalThreats = 0;
  let http4xx = 0;
  let http5xx = 0;
  const statusMap = new Map<string, number>();

  const dailySeries = httpGroups.map((g: any) => {
    const reqs = Number(g.sum?.requests || 0);
    const cached = Number(g.sum?.cachedRequests || 0);
    const bytes = Number(g.sum?.bytes || 0);
    const threats = Number(g.sum?.threats || 0);
    const uniques = Number(g.uniq?.uniques || 0);
    let day4xx = 0;
    let day5xx = 0;
    for (const st of Array.isArray(g.sum?.responseStatusMap) ? g.sum.responseStatusMap : []) {
      const code = Number(st.edgeResponseStatus || 0);
      const count = Number(st.requests || 0);
      const bucket = code >= 500 ? '5xx' : code >= 400 ? '4xx' : code >= 300 ? '3xx' : '2xx';
      statusMap.set(bucket, (statusMap.get(bucket) || 0) + count);
      if (code >= 400 && code < 500) day4xx += count;
      if (code >= 500) day5xx += count;
    }
    totalRequests += reqs;
    uniqueVisitors += uniques;
    cachedRequests += cached;
    bandwidthBytes += bytes;
    totalThreats += threats;
    http4xx += day4xx;
    http5xx += day5xx;

    return {
      date: String(g.dimensions?.date || ''),
      requests: reqs,
      cachedRequests: cached,
      bandwidthBytes: bytes,
      threats,
      http5xx: day5xx,
      http4xx: day4xx
    };
  });

  // Adaptive Firewall / WAF Events (plan-dependent on Cloudflare Free vs Pro/Business/Enterprise)
  let firewallEvents: CloudflareSecuritySnapshot['firewallEvents'] = [];
  let crawlerEvents: AiCrawlerEventRow[] = [];
  let wafEventsCount: number | null = totalThreats;
  let blockedRequestsCount: number | null = null;
  let challengedRequestsCount: number | null = null;

  const fwSinceIso = `${params.startDate}T00:00:00Z`;
  const fwUntilIso = `${params.endDate}T23:59:59Z`;
  const fwQuery = `
    query ZoneFirewallEvents($zoneTag: String!, $since: Time!, $until: Time!) {
      viewer {
        zones(filter: { zoneTag: $zoneTag }) {
          firewallEventsAdaptiveGroups(
            limit: 100
            orderBy: [count_DESC]
            filter: { datetime_geq: $since, datetime_leq: $until }
          ) {
            count
            dimensions {
              action
              source
              userAgent
              clientRequestPath
            }
          }
        }
      }
    }
  `;

  try {
    const fwRes = await fetchImpl('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: fwQuery,
        variables: {
          zoneTag: params.zoneId,
          since: fwSinceIso,
          until: fwUntilIso
        }
      })
    });
    const fwJson = (await fwRes.json().catch(() => null)) as Record<string, any> | null;
    if (!fwRes.ok || (Array.isArray(fwJson?.errors) && fwJson.errors.length > 0)) {
      const reason = fwJson?.errors?.[0]?.message || `HTTP ${fwRes.status}`;
      planLimitations.push(
        `Cloudflare adaptive firewall dataset unavailable for this zone/token (${redactSecretsFromError(String(reason))}). Showing zone HTTP request totals only.`
      );
    } else {
      const groups = fwJson?.data?.viewer?.zones?.[0]?.firewallEventsAdaptiveGroups || [];
      let blockedSum = 0;
      let challengedSum = 0;
      let totalFw = 0;
      firewallEvents = groups.map((g: any) => {
        const count = Number(g.count || 0);
        const action = String(g.dimensions?.action || 'log');
        const userAgent = String(g.dimensions?.userAgent || '');
        const path = String(g.dimensions?.clientRequestPath || '/');
        const ruleSource = String(g.dimensions?.source || 'waf');
        totalFw += count;
        if (/block|drop/i.test(action)) blockedSum += count;
        if (/challenge|jschallenge|managed_challenge/i.test(action)) challengedSum += count;
        return {
          action,
          ruleSource,
          userAgent,
          path,
          count,
          lastSeenAt: nowIso
        };
      });
      wafEventsCount = totalFw;
      blockedRequestsCount = blockedSum;
      challengedRequestsCount = challengedSum;

      crawlerEvents = firewallEvents
        .filter((ev) => ev.userAgent.trim().length > 0)
        .map((ev) => {
          const classified = classifyCrawlerUserAgent(ev.userAgent);
          const mappedAction: AiCrawlerEventRow['action'] = /block|drop/i.test(ev.action)
            ? 'blocked'
            : /challenge/i.test(ev.action)
              ? 'challenged'
              : /allow|skip/i.test(ev.action)
                ? 'allowed'
                : 'logged';
          return {
            crawlerName: classified.crawlerName,
            category: classified.category,
            userAgent: ev.userAgent,
            identificationMethod: 'cloudflare_waf_log',
            requestedUrl: `${CANONICAL_SITE_ORIGIN}${ev.path.startsWith('/') ? ev.path : `/${ev.path}`}`,
            requests: ev.count,
            statusCode: mappedAction === 'blocked' ? 403 : null,
            action: mappedAction,
            lastSeenAt: ev.lastSeenAt,
            source: 'Cloudflare Analytics GraphQL API'
          };
        });
    }
  } catch (err: any) {
    planLimitations.push(
      `Cloudflare adaptive firewall query could not be completed: ${redactSecretsFromError(err?.message || 'Unknown error')}`
    );
  }

  // Derive read-only scraper intelligence signals from observed firewall events
  const scraperSignals: CloudflareSecuritySnapshot['scraperSignals'] = [];
  for (const ev of firewallEvents.slice(0, 25)) {
    const classified = classifyCrawlerUserAgent(ev.userAgent);
    if (classified.category === 'ai_training') {
      scraperSignals.push({
        signalType: 'known_abusive_agent',
        severity: ev.count >= 100 ? 'high' : 'medium',
        description: `Bulk AI training crawler (${classified.crawlerName}) encountered edge action "${ev.action}".`,
        affectedPathOrAgent: ev.userAgent.slice(0, 80),
        eventCount: ev.count,
        evidence: `${ev.count} Cloudflare ${ev.ruleSource} events on ${ev.path}`
      });
    } else if (ev.path.startsWith('/api/')) {
      scraperSignals.push({
        signalType: 'abnormal_api_usage',
        severity: ev.count >= 50 ? 'high' : 'medium',
        description: `Elevated firewall activity targeting API endpoint ${ev.path}.`,
        affectedPathOrAgent: ev.path,
        eventCount: ev.count,
        evidence: `${ev.count} ${ev.action} events via ${ev.ruleSource}`
      });
    } else if (/block|drop/i.test(ev.action) && ev.count >= 20) {
      scraperSignals.push({
        signalType: 'edge_rule_blocked',
        severity: ev.count >= 200 ? 'high' : 'medium',
        description: `Repeated edge rule blocks on ${ev.path}.`,
        affectedPathOrAgent: ev.path,
        eventCount: ev.count,
        evidence: `${ev.count} blocked requests (${ev.ruleSource})`
      });
    }
  }

  const snapshot: CloudflareSecuritySnapshot = {
    provenance: {
      source: 'Cloudflare Analytics GraphQL API',
      provider: 'cloudflare_analytics',
      state: 'live',
      reportingPeriod: { startDate: params.startDate, endDate: params.endDate },
      lastSyncedAt: nowIso,
      note:
        planLimitations.length > 0
          ? planLimitations[0]
          : 'Read-only Cloudflare zone analytics. Automated WAF/security mutations are intentionally disabled in Version 1.'
    },
    planLimitations,
    totals: {
      totalRequests,
      uniqueVisitors,
      cachedRequests,
      originRequests: Math.max(0, totalRequests - cachedRequests),
      bandwidthBytes,
      wafEvents: wafEventsCount,
      blockedRequests: blockedRequestsCount,
      challengedRequests: challengedRequestsCount,
      http5xxCount: http5xx,
      http4xxCount: http4xx
    },
    dailySeries,
    statusBreakdown: ['2xx', '3xx', '4xx', '5xx'].map((group) => ({
      statusGroup: group,
      requests: statusMap.get(group) || 0
    })),
    firewallEvents,
    scraperSignals
  };

  return { snapshot, crawlerEvents };
}

// ============================================================================
// 4. GOOGLE ANALYTICS 4 DATA API v1beta (Optional Connector)
// ============================================================================

export async function fetchGa4OrganicPerformance(
  params: {
    accessToken: string;
    propertyId: string;
    startDate: string;
    endDate: string;
  },
  fetchImpl: FetchLike = fetch
): Promise<Ga4PerformanceSnapshot> {
  const nowIso = new Date().toISOString();
  const cleanPropId = params.propertyId.replace(/^properties\//, '').trim();
  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(cleanPropId)}:runReport`;

  const organicFilter = {
    filter: {
      fieldName: 'sessionDefaultChannelGroup',
      stringFilter: { matchType: 'EXACT', value: 'Organic Search' }
    }
  };

  const [dailyRes, pageRes] = await Promise.all([
    fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: params.startDate, endDate: params.endDate }],
        dimensions: [{ name: 'date' }],
        metrics: [
          { name: 'sessions' },
          { name: 'totalUsers' },
          { name: 'engagementRate' },
          { name: 'keyEvents' }
        ],
        dimensionFilter: organicFilter,
        orderBys: [{ dimension: { dimensionName: 'date' } }]
      })
    }),
    fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: params.startDate, endDate: params.endDate }],
        dimensions: [{ name: 'landingPagePlusQueryString' }],
        metrics: [
          { name: 'sessions' },
          { name: 'totalUsers' },
          { name: 'engagementRate' },
          { name: 'keyEvents' }
        ],
        dimensionFilter: organicFilter,
        limit: 50,
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }]
      })
    })
  ]);

  const dailyJson = (await dailyRes.json().catch(() => null)) as Record<string, any> | null;
  if (!dailyRes.ok) {
    const errMsg = dailyJson?.error?.message || `GA4 Data API failed (${dailyRes.status})`;
    throw new Error(redactSecretsFromError(String(errMsg)));
  }
  const pageJson = (await pageRes.json().catch(() => null)) as Record<string, any> | null;

  const dailyRows = Array.isArray(dailyJson?.rows) ? dailyJson.rows : [];
  let totalSessions = 0;
  let totalUsers = 0;
  let weightedEngagement = 0;
  let totalKeyEvents = 0;

  const dailySeries = dailyRows.map((row: any) => {
    const rawDate = String(row.dimensionValues?.[0]?.value || '');
    const formattedDate =
      rawDate.length === 8 ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}` : rawDate;
    const sessions = Number(row.metricValues?.[0]?.value || 0);
    const users = Number(row.metricValues?.[1]?.value || 0);
    const engRate = Number(row.metricValues?.[2]?.value || 0);
    const keyEvents = Number(row.metricValues?.[3]?.value || 0);

    totalSessions += sessions;
    totalUsers += users;
    weightedEngagement += engRate * Math.max(1, sessions);
    totalKeyEvents += keyEvents;
    return { date: formattedDate, sessions, users, keyEvents };
  });

  const landingPages = (Array.isArray(pageJson?.rows) ? pageJson.rows : []).map((row: any) => ({
    path: String(row.dimensionValues?.[0]?.value || '/'),
    sessions: Number(row.metricValues?.[0]?.value || 0),
    users: Number(row.metricValues?.[1]?.value || 0),
    engagementRate: Number(row.metricValues?.[2]?.value || 0),
    keyEvents: Number(row.metricValues?.[3]?.value || 0)
  }));

  return {
    provenance: {
      source: 'Google Analytics 4 Data API v1beta',
      provider: 'google_analytics_4',
      state: 'live',
      reportingPeriod: { startDate: params.startDate, endDate: params.endDate },
      lastSyncedAt: nowIso,
      note: 'GA4 Organic Search sessions are website analytics sessions and differ methodologically from Search Console clicks.'
    },
    totals: {
      organicSessions: totalSessions,
      organicUsers: totalUsers,
      engagementRate: totalSessions > 0 ? weightedEngagement / totalSessions : 0,
      keyEvents: totalKeyEvents,
      organicEnquiries: totalKeyEvents,
      conversionRate: totalSessions > 0 ? totalKeyEvents / totalSessions : 0
    },
    landingPages,
    dailySeries
  };
}
