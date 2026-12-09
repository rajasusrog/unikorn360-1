/**
 * UNIKORN360 Search & Brand Intelligence — Unified Edge & Node API Router
 *
 * Shared between:
 *  - Cloudflare Pages Functions: functions/api/admin/search-intelligence/[[path]].ts
 *  - Express Node Server: server.ts (/api/admin/search-intelligence/*)
 *
 * Enforces:
 *  - Server-side Supabase JWT authentication & strict RBAC:
 *      superadmin + admin -> read, sync, URL inspection, technical crawl, evidence log, CSV export
 *      superadmin ONLY    -> OAuth connect, connector config/test/disconnect, brand rules, alert thresholds
 *      evaluator / anon   -> 403 Forbidden / 401 Unauthorized
 *  - Distributed KV / memory rate limiting
 *  - Strict CORS allowlist (never wildcard *)
 *  - AES-256-GCM encrypted Supabase credential vault + server env secrets
 *  - Graceful degradation if SQL migration is pending review (never fabricates analytics)
 */

import {
  AdminRole,
  buildApiCorsHeaders,
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse,
  requireEdgeAdmin
} from '../../functions/_lib/edgeSecurity';
import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from './receptionistServerCore';
import { buildSupabasePrivilegedHeaders } from './supabaseRestAuth';
import { BASE_SECURITY_HEADERS, CANONICAL_SITE_ORIGIN } from './securityPolicy';
import {
  AlertThresholdsConfig,
  AiCitationEvidenceRecord,
  AiCrawlerEventRow,
  AutocompleteDevice,
  AutocompleteObservationCategory,
  AutocompleteObservationRecord,
  AutocompletePersonalizationCondition,
  BacklinkSummaryRow,
  BingCrawlStatsRow,
  BrandEvidenceCategory,
  BrandEvidenceClassification,
  BrandEvidenceResolutionStatus,
  BrandEvidenceSeverity,
  BrandKeywordCategory,
  BrandKeywordRule,
  BrandMentionRecord,
  CloudflareSecuritySnapshot,
  ConnectorProvider,
  ConnectorStatusSummary,
  DailySearchPoint,
  Ga4PerformanceSnapshot,
  SearchDimensionRow,
  SearchIntelligenceOverviewPayload,
  SearchPageRow,
  SearchQueryRow,
  SitemapStatusRow,
  SyncLogEntry,
  TechnicalSeoAuditReport,
  UrlInspectionRecord
} from '../types/searchIntelligence';
import {
  buildGoogleOAuthAuthorizationUrl,
  exchangeGoogleOAuthCode,
  fetchBingWebmasterData,
  fetchCloudflareAnalyticsGraphql,
  fetchGa4OrganicPerformance,
  fetchGoogleSearchPerformance,
  fetchGoogleSitemaps,
  FetchLike,
  GA4_READONLY_SCOPE,
  getPreviousDateRange,
  GSC_READONLY_SCOPE,
  inspectGoogleUrl,
  refreshGoogleAccessToken,
  resolveDateRange
} from './searchIntelligenceConnectors';
import {
  buildSearchIntelligenceCsvReport,
  CANONICAL_BRAND_KEYWORD_CATEGORIES,
  classifyBrandQueries,
  computeContentOpportunities,
  DEFAULT_ALERT_THRESHOLDS,
  evaluateIntelligenceAlerts,
  getCanonicalSitemapInventory,
  getDefaultBrandKeywordRules,
  getVerifiedBrandEntityProfile,
  isConfusionBrandCategory,
  isSafeBrandRegexPattern,
  normalizeBrandKeywordCategory,
  ReportExportType,
  runTechnicalSeoSitemapAudit
} from './searchIntelligenceEngines';
import {
  decryptSecretPayload,
  encryptSecretPayload,
  redactSecretsFromError,
  signOAuthState,
  validateCanonicalSiteUrl,
  verifyOAuthState
} from './searchIntelligenceVault';
import { UNIKORN_FOUR_PRODUCTS } from '../data/productsData';
import { getSeedDivisionsWithCounts } from '../data/seedData';
import {
  OFFICIAL_SOCIAL_PROFILE_SLOTS,
  OfficialSocialProfileSlot,
  SUGGESTED_AUTOCOMPLETE_TEST_PREFIXES
} from '../data/brandIdentityData';

export interface SearchIntelligenceEnv extends ReceptionistRuntimeEnv {
  APP_URL?: string;
  SEARCH_INTELLIGENCE_ENCRYPTION_KEY?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_SEARCH_CONSOLE_SITE_URL?: string;
  GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN?: string;
  BING_WEBMASTER_API_KEY?: string;
  BING_WEBMASTER_OAUTH_TOKEN?: string;
  BING_WEBMASTER_SITE_URL?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLOUDFLARE_ZONE_ID?: string;
  GA4_PROPERTY_ID?: string;
  GA4_REFRESH_TOKEN?: string;
}

interface StoredVaultRecord {
  provider: ConnectorProvider;
  connectionState: 'connected' | 'unconfigured' | 'error' | 'expired';
  propertyOrSite: string | null;
  scopes: string[];
  encryptedCredentials: string | null;
  lastSuccessfulSyncAt: string | null;
  lastAttemptedSyncAt: string | null;
  lastError: string | null;
}

interface CachedProviderData {
  google?: {
    rangeKey: string;
    syncedAt: string;
    totals: { clicks: number; impressions: number; ctr: number; position: number };
    daily: DailySearchPoint[];
    queries: SearchQueryRow[];
    pages: SearchPageRow[];
    previousPages: SearchPageRow[];
    countries: SearchDimensionRow[];
    devices: SearchDimensionRow[];
    searchAppearances: SearchDimensionRow[];
    sitemaps: SitemapStatusRow[];
  };
  bing?: {
    rangeKey: string;
    syncedAt: string;
    totals: { clicks: number; impressions: number; avgPosition: number };
    daily: DailySearchPoint[];
    queries: SearchQueryRow[];
    pages: SearchPageRow[];
    crawlStats: BingCrawlStatsRow[];
    sitemaps: SitemapStatusRow[];
    backlinks: BacklinkSummaryRow[];
    limitations: string[];
  };
  cloudflare?: {
    rangeKey: string;
    syncedAt: string;
    snapshot: CloudflareSecuritySnapshot;
    crawlerEvents: AiCrawlerEventRow[];
  };
  ga4?: {
    rangeKey: string;
    syncedAt: string;
    snapshot: Ga4PerformanceSnapshot;
  };
}

// Runtime isolate store (used as warm cache + graceful fallback when SQL migration hasn't been applied yet)
const runtimeState = {
  vault: new Map<ConnectorProvider, StoredVaultRecord>(),
  cache: {} as CachedProviderData,
  brandKeywords: getDefaultBrandKeywordRules(),
  brandMentions: [] as BrandMentionRecord[],
  autocompleteObservations: [] as AutocompleteObservationRecord[],
  autocompleteHydrated: false,
  socialProfiles: OFFICIAL_SOCIAL_PROFILE_SLOTS.map((slot) => ({ ...slot })) as OfficialSocialProfileSlot[],
  ipChecklistIds: [] as string[],
  aiCitations: [] as AiCitationEvidenceRecord[],
  inspections: [] as UrlInspectionRecord[],
  latestAudit: null as TechnicalSeoAuditReport | null,
  syncLogs: [] as SyncLogEntry[],
  thresholds: { ...DEFAULT_ALERT_THRESHOLDS } as AlertThresholdsConfig,
  supabaseTablesVerified: null as boolean | null
};

export function __resetSearchIntelligenceRuntimeForTests(): void {
  runtimeState.vault.clear();
  runtimeState.cache = {};
  runtimeState.brandKeywords = getDefaultBrandKeywordRules();
  runtimeState.brandMentions = [];
  runtimeState.autocompleteObservations = [];
  runtimeState.autocompleteHydrated = false;
  runtimeState.socialProfiles = OFFICIAL_SOCIAL_PROFILE_SLOTS.map((slot) => ({ ...slot }));
  runtimeState.ipChecklistIds = [];
  runtimeState.aiCitations = [];
  runtimeState.inspections = [];
  runtimeState.latestAudit = null;
  runtimeState.syncLogs = [];
  runtimeState.thresholds = { ...DEFAULT_ALERT_THRESHOLDS };
  runtimeState.supabaseTablesVerified = null;
}

async function hydrateAutocompleteObservations(
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<AutocompleteObservationRecord[]> {
  if (runtimeState.autocompleteHydrated) {
    return runtimeState.autocompleteObservations;
  }
  runtimeState.autocompleteHydrated = true;
  const res = await supabaseRest(
    env,
    `admin_dashboard_settings?setting_key=eq.brand_autocomplete_observations&limit=1`,
    { method: 'GET' },
    fetchImpl
  ).catch(() => ({ ok: false, status: 503, data: null }));

  if (res.ok && Array.isArray(res.data) && res.data[0] && Array.isArray(res.data[0].setting_value)) {
    runtimeState.autocompleteObservations = res.data[0].setting_value as AutocompleteObservationRecord[];
  }
  return runtimeState.autocompleteObservations;
}

const READ_SYNC_ROLES: AdminRole[] = ['superadmin', 'admin'];
const SETTINGS_ROLES: AdminRole[] = ['superadmin'];

function getEncryptionKey(env: SearchIntelligenceEnv): string {
  const configured = (env.SEARCH_INTELLIGENCE_ENCRYPTION_KEY || '').trim();
  if (configured.length >= 16) return configured;
  // Secondary derivation fallback only when encryption key isn't separately supplied yet
  const fallback = (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (fallback.length >= 16) return `u360-si-derived:${fallback}`;
  return '';
}

function getOAuthStateSecret(env: SearchIntelligenceEnv): string {
  const base = getEncryptionKey(env) || (env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  return base.length >= 16 ? base : '';
}

function resolveCallbackOrigin(request: Request, env: SearchIntelligenceEnv): string {
  const configuredAppUrl = (env.APP_URL || '').trim().replace(/\/$/, '');
  if (configuredAppUrl && /^https?:\/\//i.test(configuredAppUrl)) {
    return configuredAppUrl;
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return CANONICAL_SITE_ORIGIN;
  }
}

// ============================================================================
// SUPABASE REST STORAGE HELPERS (Graceful fallback if migration pending)
// ============================================================================

async function supabaseRest(
  env: SearchIntelligenceEnv,
  path: string,
  init: RequestInit = {},
  fetchImpl: FetchLike = fetch
): Promise<{ ok: boolean; status: number; data: any; tableMissing?: boolean }> {
  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return { ok: false, status: 503, data: null };
  }
  const extraHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...(init.headers && !(init.headers instanceof Headers) && !Array.isArray(init.headers)
      ? (init.headers as Record<string, string>)
      : {})
  };
  const res = await fetchImpl(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, extraHeaders)
  });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  const msg = typeof data?.message === 'string' ? data.message : '';
  const code = typeof data?.code === 'string' ? data.code : '';
  const tableMissing =
    res.status === 404 ||
    code === '42P01' ||
    code === 'PGRST205' ||
    /does not exist|schema cache/i.test(msg);

  if (tableMissing) {
    runtimeState.supabaseTablesVerified = false;
  } else if (res.ok) {
    runtimeState.supabaseTablesVerified = true;
  }
  return { ok: res.ok, status: res.status, data, tableMissing };
}

async function loadVaultRecord(
  provider: ConnectorProvider,
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<StoredVaultRecord | null> {
  const cached = runtimeState.vault.get(provider);
  if (cached) return cached;

  const res = await supabaseRest(
    env,
    `search_integrations?provider=eq.${encodeURIComponent(provider)}&limit=1`,
    { method: 'GET' },
    fetchImpl
  );
  if (res.ok && Array.isArray(res.data) && res.data[0]) {
    const row = res.data[0];
    const rec: StoredVaultRecord = {
      provider,
      connectionState: row.connection_state || 'unconfigured',
      propertyOrSite: row.property_or_site || null,
      scopes: Array.isArray(row.scopes) ? row.scopes : [],
      encryptedCredentials: row.encrypted_credentials || null,
      lastSuccessfulSyncAt: row.last_successful_sync_at || null,
      lastAttemptedSyncAt: row.last_attempted_sync_at || null,
      lastError: row.last_error || null
    };
    runtimeState.vault.set(provider, rec);
    return rec;
  }
  return null;
}

async function saveVaultRecord(
  rec: StoredVaultRecord,
  userId: string | null,
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<void> {
  runtimeState.vault.set(rec.provider, rec);
  await supabaseRest(
    env,
    'search_integrations?on_conflict=provider',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({
        provider: rec.provider,
        connection_state: rec.connectionState,
        property_or_site: rec.propertyOrSite,
        scopes: rec.scopes,
        encrypted_credentials: rec.encryptedCredentials,
        last_successful_sync_at: rec.lastSuccessfulSyncAt,
        last_attempted_sync_at: rec.lastAttemptedSyncAt,
        last_error: rec.lastError,
        updated_by: userId,
        updated_at: new Date().toISOString()
      })
    },
    fetchImpl
  ).catch(() => null);
}

async function appendSyncLog(
  entry: Omit<SyncLogEntry, 'id'>,
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<SyncLogEntry> {
  const full: SyncLogEntry = {
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ...entry
  };
  runtimeState.syncLogs = [full, ...runtimeState.syncLogs].slice(0, 40);
  await supabaseRest(
    env,
    'integration_sync_logs',
    {
      method: 'POST',
      body: JSON.stringify({
        provider: entry.provider,
        status: entry.status,
        started_at: entry.startedAt,
        completed_at: entry.completedAt,
        records_synced: entry.recordsSynced,
        message: entry.message,
        triggered_by: entry.triggeredBy
      })
    },
    fetchImpl
  ).catch(() => null);
  return full;
}

// ============================================================================
// CREDENTIAL RESOLUTION (Server Env Secrets + AES-256-GCM Encrypted Vault)
// ============================================================================

async function resolveGoogleCredentials(
  provider: 'google_search_console' | 'google_analytics_4',
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<{
  configured: boolean;
  credentialSource: ConnectorStatusSummary['credentialSource'];
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  siteUrl: string;
  ga4PropertyId: string;
  scopes: string[];
}> {
  const clientId = (env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const envRefresh =
    provider === 'google_analytics_4'
      ? (env.GA4_REFRESH_TOKEN || env.GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN || '').trim()
      : (env.GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN || '').trim();
  const envSite = (env.GOOGLE_SEARCH_CONSOLE_SITE_URL || CANONICAL_SITE_ORIGIN).trim();
  const envGa4 = (env.GA4_PROPERTY_ID || '').trim();

  const vaultRec =
    (await loadVaultRecord(provider, env, fetchImpl)) ||
    (provider === 'google_analytics_4'
      ? await loadVaultRecord('google_search_console', env, fetchImpl)
      : null);

  let vaultRefresh = '';
  let vaultSite = '';
  let vaultGa4 = '';
  const encKey = getEncryptionKey(env);
  if (vaultRec?.encryptedCredentials && encKey) {
    try {
      const dec = await decryptSecretPayload<Record<string, string>>(vaultRec.encryptedCredentials, encKey);
      vaultRefresh = (dec.refreshToken || '').trim();
      vaultSite = (dec.siteUrl || '').trim();
      vaultGa4 = (dec.propertyId || '').trim();
    } catch {
      // ignore corrupted vault entry; reported via connection status
    }
  }

  const refreshToken = vaultRefresh || envRefresh;
  const siteUrl = vaultRec?.propertyOrSite || vaultSite || envSite;
  const ga4PropertyId =
    (provider === 'google_analytics_4' ? vaultRec?.propertyOrSite : '') || vaultGa4 || envGa4;

  const hasEnv = Boolean(clientId && clientSecret && envRefresh);
  const hasVault = Boolean(vaultRefresh);
  const credentialSource: ConnectorStatusSummary['credentialSource'] =
    hasEnv && hasVault ? 'both' : hasVault ? 'encrypted_vault' : hasEnv ? 'env_secret' : 'none';

  const configured =
    provider === 'google_analytics_4'
      ? Boolean(clientId && clientSecret && refreshToken && ga4PropertyId)
      : Boolean(clientId && clientSecret && refreshToken);

  return {
    configured,
    credentialSource,
    clientId,
    clientSecret,
    refreshToken,
    siteUrl,
    ga4PropertyId,
    scopes:
      vaultRec?.scopes?.length
        ? vaultRec.scopes
        : provider === 'google_analytics_4'
          ? [GA4_READONLY_SCOPE]
          : [GSC_READONLY_SCOPE]
  };
}

async function resolveBingCredentials(
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<{
  configured: boolean;
  credentialSource: ConnectorStatusSummary['credentialSource'];
  apiKey: string;
  oauthToken: string;
  siteUrl: string;
}> {
  const envKey = (env.BING_WEBMASTER_API_KEY || '').trim();
  const envOauth = (env.BING_WEBMASTER_OAUTH_TOKEN || '').trim();
  const envSite = (env.BING_WEBMASTER_SITE_URL || `${CANONICAL_SITE_ORIGIN}/`).trim();
  const vaultRec = await loadVaultRecord('bing_webmaster', env, fetchImpl);
  let vaultKey = '';
  let vaultOauth = '';
  const encKey = getEncryptionKey(env);
  if (vaultRec?.encryptedCredentials && encKey) {
    try {
      const dec = await decryptSecretPayload<Record<string, string>>(vaultRec.encryptedCredentials, encKey);
      vaultKey = (dec.apiKey || '').trim();
      vaultOauth = (dec.oauthToken || '').trim();
    } catch {
      // noop
    }
  }
  const apiKey = vaultKey || envKey;
  const oauthToken = vaultOauth || envOauth;
  const hasEnv = Boolean(envKey || envOauth);
  const hasVault = Boolean(vaultKey || vaultOauth);
  return {
    configured: Boolean(apiKey || oauthToken),
    credentialSource: hasEnv && hasVault ? 'both' : hasVault ? 'encrypted_vault' : hasEnv ? 'env_secret' : 'none',
    apiKey,
    oauthToken,
    siteUrl: vaultRec?.propertyOrSite || envSite
  };
}

async function resolveCloudflareCredentials(
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<{
  configured: boolean;
  credentialSource: ConnectorStatusSummary['credentialSource'];
  apiToken: string;
  zoneId: string;
}> {
  const envToken = (env.CLOUDFLARE_API_TOKEN || '').trim();
  const envZone = (env.CLOUDFLARE_ZONE_ID || '').trim();
  const vaultRec = await loadVaultRecord('cloudflare_analytics', env, fetchImpl);
  let vaultToken = '';
  let vaultZone = '';
  const encKey = getEncryptionKey(env);
  if (vaultRec?.encryptedCredentials && encKey) {
    try {
      const dec = await decryptSecretPayload<Record<string, string>>(vaultRec.encryptedCredentials, encKey);
      vaultToken = (dec.apiToken || '').trim();
      vaultZone = (dec.zoneId || '').trim();
    } catch {
      // noop
    }
  }
  const apiToken = vaultToken || envToken;
  const zoneId = vaultZone || vaultRec?.propertyOrSite || envZone;
  const hasEnv = Boolean(envToken && envZone);
  const hasVault = Boolean(vaultToken && vaultZone);
  return {
    configured: Boolean(apiToken && zoneId),
    credentialSource: hasEnv && hasVault ? 'both' : hasVault ? 'encrypted_vault' : hasEnv ? 'env_secret' : 'none',
    apiToken,
    zoneId
  };
}

export async function getAllConnectorStatuses(
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<ConnectorStatusSummary[]> {
  const [gsc, bing, cf, ga4] = await Promise.all([
    resolveGoogleCredentials('google_search_console', env, fetchImpl),
    resolveBingCredentials(env, fetchImpl),
    resolveCloudflareCredentials(env, fetchImpl),
    resolveGoogleCredentials('google_analytics_4', env, fetchImpl)
  ]);

  const gscVault = await loadVaultRecord('google_search_console', env, fetchImpl);
  const bingVault = await loadVaultRecord('bing_webmaster', env, fetchImpl);
  const cfVault = await loadVaultRecord('cloudflare_analytics', env, fetchImpl);
  const ga4Vault = await loadVaultRecord('google_analytics_4', env, fetchImpl);

  return [
    {
      provider: 'google_search_console',
      label: 'Google Search Console',
      authMode: 'oauth2',
      connectionState: gscVault?.lastError
        ? 'error'
        : gsc.configured
          ? 'connected'
          : 'unconfigured',
      credentialSource: gsc.credentialSource,
      propertyOrSite: gsc.siteUrl,
      scopes: gsc.scopes,
      lastSuccessfulSyncAt: gscVault?.lastSuccessfulSyncAt || runtimeState.cache.google?.syncedAt || null,
      lastAttemptedSyncAt: gscVault?.lastAttemptedSyncAt || null,
      lastError: gscVault?.lastError || null,
      requiredEnvVars: [
        'GOOGLE_OAUTH_CLIENT_ID',
        'GOOGLE_OAUTH_CLIENT_SECRET',
        'SEARCH_INTELLIGENCE_ENCRYPTION_KEY'
      ],
      optionalEnvVars: ['GOOGLE_SEARCH_CONSOLE_SITE_URL', 'GOOGLE_SEARCH_CONSOLE_REFRESH_TOKEN'],
      setupDocsUrl: 'https://developers.google.com/webmaster-tools',
      limitationsNote:
        'Uses minimum read-only scope (webmasters.readonly). Search Analytics rows are subject to Google privacy thresholding and API row limits.'
    },
    {
      provider: 'bing_webmaster',
      label: 'Bing Webmaster Tools (REST API)',
      authMode: 'api_key_or_oauth',
      connectionState: bingVault?.lastError
        ? 'error'
        : bing.configured
          ? 'connected'
          : 'unconfigured',
      credentialSource: bing.credentialSource,
      propertyOrSite: bing.siteUrl,
      scopes: ['webmaster.rest.readonly'],
      lastSuccessfulSyncAt: bingVault?.lastSuccessfulSyncAt || runtimeState.cache.bing?.syncedAt || null,
      lastAttemptedSyncAt: bingVault?.lastAttemptedSyncAt || null,
      lastError: bingVault?.lastError || null,
      requiredEnvVars: ['BING_WEBMASTER_API_KEY'],
      optionalEnvVars: ['BING_WEBMASTER_OAUTH_TOKEN', 'BING_WEBMASTER_SITE_URL'],
      setupDocsUrl: 'https://learn.microsoft.com/en-us/bingwebmaster/',
      limitationsNote:
        'Uses modern Bing Webmaster JSON REST API exclusively (zero deprecated SOAP/POX endpoints).'
    },
    {
      provider: 'cloudflare_analytics',
      label: 'Cloudflare Analytics GraphQL',
      authMode: 'api_token',
      connectionState: cfVault?.lastError
        ? 'error'
        : cf.configured
          ? 'connected'
          : 'unconfigured',
      credentialSource: cf.credentialSource,
      propertyOrSite: cf.zoneId ? `Zone ${cf.zoneId.slice(0, 8)}…` : null,
      scopes: ['Zone:Analytics:Read', 'Zone:Firewall Services:Read'],
      lastSuccessfulSyncAt: cfVault?.lastSuccessfulSyncAt || runtimeState.cache.cloudflare?.syncedAt || null,
      lastAttemptedSyncAt: cfVault?.lastAttemptedSyncAt || null,
      lastError: cfVault?.lastError || null,
      requiredEnvVars: ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ZONE_ID'],
      setupDocsUrl: 'https://developers.cloudflare.com/analytics/graphql-api/getting-started/',
      limitationsNote:
        'Read-only telemetry. Adaptive Firewall/WAF granularity depends on the active Cloudflare zone plan.'
    },
    {
      provider: 'google_analytics_4',
      label: 'Google Analytics 4 (Optional)',
      authMode: 'oauth2',
      connectionState: ga4Vault?.lastError
        ? 'error'
        : ga4.configured
          ? 'connected'
          : 'unconfigured',
      credentialSource: ga4.credentialSource,
      propertyOrSite: ga4.ga4PropertyId ? `properties/${ga4.ga4PropertyId.replace(/^properties\//, '')}` : null,
      scopes: [GA4_READONLY_SCOPE],
      lastSuccessfulSyncAt: ga4Vault?.lastSuccessfulSyncAt || runtimeState.cache.ga4?.syncedAt || null,
      lastAttemptedSyncAt: ga4Vault?.lastAttemptedSyncAt || null,
      lastError: ga4Vault?.lastError || null,
      requiredEnvVars: ['GA4_PROPERTY_ID', 'GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET'],
      optionalEnvVars: ['GA4_REFRESH_TOKEN'],
      setupDocsUrl: 'https://developers.google.com/analytics/devguides/reporting/data/v1',
      limitationsNote:
        'Optional connector. Organic sessions & key events are reported distinctly from Search Console clicks.'
    }
  ];
}

// ============================================================================
// SYNC ORCHESTRATOR (Fetches Live Data When Connected, Never Fabricates)
// ============================================================================

async function syncProvider(
  provider: ConnectorProvider,
  range: { startDate: string; endDate: string },
  triggeredBy: string,
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<SyncLogEntry> {
  const startedAt = new Date().toISOString();
  const rangeKey = `${range.startDate}:${range.endDate}`;

  try {
    if (provider === 'google_search_console') {
      const creds = await resolveGoogleCredentials('google_search_console', env, fetchImpl);
      if (!creds.configured) {
        return appendSyncLog(
          {
            provider,
            status: 'skipped_unconfigured',
            startedAt,
            completedAt: new Date().toISOString(),
            recordsSynced: 0,
            message: 'Google Search Console OAuth credentials are not configured yet.',
            triggeredBy
          },
          env,
          fetchImpl
        );
      }
      const token = await refreshGoogleAccessToken(
        { refreshToken: creds.refreshToken, clientId: creds.clientId, clientSecret: creds.clientSecret },
        fetchImpl
      );
      const prevRange = getPreviousDateRange(range.startDate, range.endDate);
      const [perf, prevPerf, sitemaps] = await Promise.all([
        fetchGoogleSearchPerformance(
          { accessToken: token.accessToken, siteUrl: creds.siteUrl, startDate: range.startDate, endDate: range.endDate },
          fetchImpl
        ),
        fetchGoogleSearchPerformance(
          { accessToken: token.accessToken, siteUrl: creds.siteUrl, startDate: prevRange.startDate, endDate: prevRange.endDate },
          fetchImpl
        ).catch(() => null),
        fetchGoogleSitemaps({ accessToken: token.accessToken, siteUrl: creds.siteUrl }, fetchImpl).catch(() => [])
      ]);

      const completedAt = new Date().toISOString();
      const prevQueryClicks = new Map<string, number>(
        (prevPerf?.queries || []).map((q) => [q.query.toLowerCase(), q.clicks])
      );
      const enrichedQueries: SearchQueryRow[] = perf.queries.map((q) => {
        const prev = prevQueryClicks.get(q.query.toLowerCase());
        const deltaPct = prev !== undefined && prev > 0 ? ((q.clicks - prev) / prev) * 100 : null;
        return { ...q, previousClicks: prev ?? null, clicksDeltaPct: deltaPct };
      });

      runtimeState.cache.google = {
        rangeKey,
        syncedAt: completedAt,
        totals: perf.totals,
        daily: perf.daily,
        queries: enrichedQueries,
        pages: perf.pages,
        previousPages: prevPerf?.pages || [],
        countries: perf.countries,
        devices: perf.devices,
        searchAppearances: perf.searchAppearances,
        sitemaps
      };

      const existing = await loadVaultRecord(provider, env, fetchImpl);
      if (existing) {
        await saveVaultRecord(
          { ...existing, connectionState: 'connected', lastSuccessfulSyncAt: completedAt, lastAttemptedSyncAt: completedAt, lastError: null },
          null,
          env,
          fetchImpl
        );
      }

      return appendSyncLog(
        {
          provider,
          status: 'success',
          startedAt,
          completedAt,
          recordsSynced: perf.daily.length + perf.queries.length + perf.pages.length,
          message: `Synced ${perf.daily.length} daily rows, ${perf.queries.length} queries, ${perf.pages.length} pages, and ${sitemaps.length} sitemaps.`,
          triggeredBy
        },
        env,
        fetchImpl
      );
    }

    if (provider === 'bing_webmaster') {
      const creds = await resolveBingCredentials(env, fetchImpl);
      if (!creds.configured) {
        return appendSyncLog(
          {
            provider,
            status: 'skipped_unconfigured',
            startedAt,
            completedAt: new Date().toISOString(),
            recordsSynced: 0,
            message: 'Bing Webmaster REST API credentials are not configured yet.',
            triggeredBy
          },
          env,
          fetchImpl
        );
      }
      const data = await fetchBingWebmasterData(
        {
          siteUrl: creds.siteUrl,
          apiKey: creds.apiKey || undefined,
          oauthToken: creds.oauthToken || undefined,
          startDate: range.startDate,
          endDate: range.endDate
        },
        fetchImpl
      );
      const completedAt = new Date().toISOString();
      runtimeState.cache.bing = {
        rangeKey,
        syncedAt: completedAt,
        ...data
      };
      const existing = await loadVaultRecord(provider, env, fetchImpl);
      if (existing) {
        await saveVaultRecord(
          { ...existing, connectionState: 'connected', lastSuccessfulSyncAt: completedAt, lastAttemptedSyncAt: completedAt, lastError: null },
          null,
          env,
          fetchImpl
        );
      }
      return appendSyncLog(
        {
          provider,
          status: data.limitations.length > 0 ? 'partial' : 'success',
          startedAt,
          completedAt,
          recordsSynced: data.daily.length + data.queries.length + data.pages.length + data.crawlStats.length,
          message:
            data.limitations.length > 0
              ? `Synced Bing data with ${data.limitations.length} API limitation notice(s).`
              : `Synced ${data.daily.length} daily points, ${data.queries.length} queries, ${data.backlinks.length} backlink records.`,
          triggeredBy
        },
        env,
        fetchImpl
      );
    }

    if (provider === 'cloudflare_analytics') {
      const creds = await resolveCloudflareCredentials(env, fetchImpl);
      if (!creds.configured) {
        return appendSyncLog(
          {
            provider,
            status: 'skipped_unconfigured',
            startedAt,
            completedAt: new Date().toISOString(),
            recordsSynced: 0,
            message: 'Cloudflare API token and Zone ID are not configured yet.',
            triggeredBy
          },
          env,
          fetchImpl
        );
      }
      const { snapshot, crawlerEvents } = await fetchCloudflareAnalyticsGraphql(
        {
          apiToken: creds.apiToken,
          zoneId: creds.zoneId,
          startDate: range.startDate,
          endDate: range.endDate
        },
        fetchImpl
      );
      const completedAt = new Date().toISOString();
      runtimeState.cache.cloudflare = {
        rangeKey,
        syncedAt: completedAt,
        snapshot,
        crawlerEvents
      };
      const existing = await loadVaultRecord(provider, env, fetchImpl);
      if (existing) {
        await saveVaultRecord(
          { ...existing, connectionState: 'connected', lastSuccessfulSyncAt: completedAt, lastAttemptedSyncAt: completedAt, lastError: null },
          null,
          env,
          fetchImpl
        );
      }
      return appendSyncLog(
        {
          provider,
          status: snapshot.planLimitations.length > 0 ? 'partial' : 'success',
          startedAt,
          completedAt,
          recordsSynced: snapshot.dailySeries.length + snapshot.firewallEvents.length,
          message: `Synced ${snapshot.dailySeries.length} daily zone telemetry rows and ${snapshot.firewallEvents.length} firewall event groups.`,
          triggeredBy
        },
        env,
        fetchImpl
      );
    }

    // google_analytics_4
    const creds = await resolveGoogleCredentials('google_analytics_4', env, fetchImpl);
    if (!creds.configured) {
      return appendSyncLog(
        {
          provider,
          status: 'skipped_unconfigured',
          startedAt,
          completedAt: new Date().toISOString(),
          recordsSynced: 0,
          message: 'Optional Google Analytics 4 connector is not configured.',
          triggeredBy
        },
        env,
        fetchImpl
      );
    }
    const token = await refreshGoogleAccessToken(
      { refreshToken: creds.refreshToken, clientId: creds.clientId, clientSecret: creds.clientSecret },
      fetchImpl
    );
    const snapshot = await fetchGa4OrganicPerformance(
      {
        accessToken: token.accessToken,
        propertyId: creds.ga4PropertyId,
        startDate: range.startDate,
        endDate: range.endDate
      },
      fetchImpl
    );
    const completedAt = new Date().toISOString();
    runtimeState.cache.ga4 = {
      rangeKey,
      syncedAt: completedAt,
      snapshot
    };
    return appendSyncLog(
      {
        provider,
        status: 'success',
        startedAt,
        completedAt,
        recordsSynced: snapshot.dailySeries.length + snapshot.landingPages.length,
        message: `Synced ${snapshot.dailySeries.length} daily GA4 organic session rows and ${snapshot.landingPages.length} landing pages.`,
        triggeredBy
      },
      env,
      fetchImpl
    );
  } catch (err: any) {
    const safeMsg = redactSecretsFromError(err?.message || 'Connector sync failed');
    const completedAt = new Date().toISOString();
    const existing = await loadVaultRecord(provider, env, fetchImpl);
    if (existing) {
      await saveVaultRecord(
        { ...existing, connectionState: 'error', lastAttemptedSyncAt: completedAt, lastError: safeMsg },
        null,
        env,
        fetchImpl
      );
    }
    return appendSyncLog(
      {
        provider,
        status: 'failed',
        startedAt,
        completedAt,
        recordsSynced: 0,
        message: safeMsg,
        triggeredBy
      },
      env,
      fetchImpl
    );
  }
}

function buildEmptyCloudflareSnapshot(range: { startDate: string; endDate: string }): CloudflareSecuritySnapshot {
  return {
    provenance: {
      source: 'Cloudflare Analytics GraphQL API',
      provider: 'cloudflare_analytics',
      state: 'unconfigured',
      reportingPeriod: range,
      lastSyncedAt: null,
      note: 'Configure CLOUDFLARE_API_TOKEN (Zone:Analytics:Read) and CLOUDFLARE_ZONE_ID in Integrations & Settings to stream live traffic & WAF telemetry.'
    },
    planLimitations: [],
    totals: {
      totalRequests: null,
      uniqueVisitors: null,
      cachedRequests: null,
      originRequests: null,
      bandwidthBytes: null,
      wafEvents: null,
      blockedRequests: null,
      challengedRequests: null,
      http5xxCount: null,
      http4xxCount: null
    },
    dailySeries: [],
    statusBreakdown: [],
    firewallEvents: [],
    scraperSignals: []
  };
}

function buildEmptyGa4Snapshot(range: { startDate: string; endDate: string }): Ga4PerformanceSnapshot {
  return {
    provenance: {
      source: 'Google Analytics 4 Data API v1beta',
      provider: 'google_analytics_4',
      state: 'unconfigured',
      reportingPeriod: range,
      lastSyncedAt: null,
      note: 'Optional connector. Connect GA4_PROPERTY_ID with analytics.readonly OAuth scope to view organic sessions & key events.'
    },
    totals: {
      organicSessions: null,
      organicUsers: null,
      engagementRate: null,
      keyEvents: null,
      organicEnquiries: null,
      conversionRate: null
    },
    landingPages: [],
    dailySeries: []
  };
}

async function ensureFreshOrCachedData(
  range: { startDate: string; endDate: string },
  userEmail: string,
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
) {
  const rangeKey = `${range.startDate}:${range.endDate}`;
  const jobs: Promise<any>[] = [];

  if (!runtimeState.cache.google || runtimeState.cache.google.rangeKey !== rangeKey) {
    const g = await resolveGoogleCredentials('google_search_console', env, fetchImpl);
    if (g.configured) jobs.push(syncProvider('google_search_console', range, userEmail, env, fetchImpl));
  }
  if (!runtimeState.cache.bing || runtimeState.cache.bing.rangeKey !== rangeKey) {
    const b = await resolveBingCredentials(env, fetchImpl);
    if (b.configured) jobs.push(syncProvider('bing_webmaster', range, userEmail, env, fetchImpl));
  }
  if (!runtimeState.cache.cloudflare || runtimeState.cache.cloudflare.rangeKey !== rangeKey) {
    const c = await resolveCloudflareCredentials(env, fetchImpl);
    if (c.configured) jobs.push(syncProvider('cloudflare_analytics', range, userEmail, env, fetchImpl));
  }
  if (!runtimeState.cache.ga4 || runtimeState.cache.ga4.rangeKey !== rangeKey) {
    const ga = await resolveGoogleCredentials('google_analytics_4', env, fetchImpl);
    if (ga.configured) jobs.push(syncProvider('google_analytics_4', range, userEmail, env, fetchImpl));
  }

  if (jobs.length > 0) {
    await Promise.allSettled(jobs);
  }
}

// ============================================================================
// MAIN ROUTE DISPATCHER (/api/admin/search-intelligence/*)
// ============================================================================

export async function handleSearchIntelligenceRequest(
  request: Request,
  env: SearchIntelligenceEnv,
  options?: {
    fetchImpl?: FetchLike;
    overrideAuth?: { user: { id: string; email: string }; role: AdminRole };
  }
): Promise<Response> {
  const fetchImpl = options?.fetchImpl || fetch;
  const corsHeaders = buildApiCorsHeaders(request, 'GET, POST, PATCH, DELETE, OPTIONS');
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { ...BASE_SECURITY_HEADERS, ...corsHeaders } });
  }

  const url = new URL(request.url);
  const prefix = '/api/admin/search-intelligence';
  const subpath = (url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname)
    .replace(/\/+$/, '') || '/overview';

  // Special case: OAuth 2.0 callback is browser-redirected by Google and validated by signed HMAC CSRF state
  if (subpath === '/oauth/google/callback' && method === 'GET') {
    return handleGoogleOAuthCallback(request, url, env, fetchImpl);
  }

  // Rate limit all admin Search Intelligence requests (60 req/min per client IP)
  const ip = getEdgeClientIp(request);
  const rl = await checkEdgeRateLimit(env, `si:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return jsonApiResponse(
      { error: 'Rate limit exceeded for Search Intelligence API. Please wait briefly and retry.', code: 'RATE_LIMITED' },
      429,
      { ...corsHeaders, 'Retry-After': String(rl.retryAfterSeconds) }
    );
  }

  // Determine required role per route
  const isSuperadminOnlyRoute =
    subpath === '/oauth/google/url' ||
    subpath === '/integrations/configure' ||
    subpath === '/integrations/test' ||
    subpath === '/integrations/disconnect' ||
    (subpath === '/settings' && method === 'PATCH') ||
    (subpath === '/brand/keywords' && (method === 'POST' || method === 'DELETE')) ||
    (subpath === '/brand/social-profiles' && method === 'PATCH');

  const requiredRoles = isSuperadminOnlyRoute ? SETTINGS_ROLES : READ_SYNC_ROLES;

  let adminUser: { id: string; email: string };
  let adminRole: AdminRole;
  if (options?.overrideAuth) {
    if (!requiredRoles.includes(options.overrideAuth.role)) {
      return jsonApiResponse(
        {
          error: isSuperadminOnlyRoute
            ? 'Superadmin role is required to modify integration credentials, OAuth connections, or intelligence settings.'
            : 'Insufficient role permissions for Search & Brand Intelligence.',
          code: 'FORBIDDEN'
        },
        403,
        corsHeaders
      );
    }
    adminUser = options.overrideAuth.user;
    adminRole = options.overrideAuth.role;
  } else {
    const authRes = await requireEdgeAdmin(request, env, requiredRoles);
    if (authRes.ok === false) {
      // Attach strict CORS headers to auth failures as well
      const clonedHeaders = new Headers(authRes.response.headers);
      for (const [k, v] of Object.entries(corsHeaders)) clonedHeaders.set(k, v);
      return new Response(authRes.response.body, {
        status: authRes.response.status,
        headers: clonedHeaders
      });
    }
    adminUser = authRes.user;
    adminRole = authRes.role;
  }

  const range = resolveDateRange(
    url.searchParams.get('preset'),
    url.searchParams.get('startDate'),
    url.searchParams.get('endDate')
  );

  try {
    // 1. OVERVIEW
    if (subpath === '/overview' && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const connectors = await getAllConnectorStatuses(env, fetchImpl);
      const gCache = runtimeState.cache.google;
      const bCache = runtimeState.cache.bing;
      const cfSnap = runtimeState.cache.cloudflare?.snapshot || buildEmptyCloudflareSnapshot(range);
      const ga4Snap = runtimeState.cache.ga4?.snapshot || buildEmptyGa4Snapshot(range);

      const classifiedGoogle = classifyBrandQueries(gCache?.queries || [], runtimeState.brandKeywords);
      const classifiedBing = classifyBrandQueries(bCache?.queries || [], runtimeState.brandKeywords);

      const inventory = getCanonicalSitemapInventory();
      const gPageMap = new Map((gCache?.pages || []).map((p) => [p.path.replace(/\/$/, '') || '/', p]));

      const divisions = getSeedDivisionsWithCounts().map((div) => {
        const matchingPages = inventory.filter((i) => i.divisionSlug === div.slug);
        if (!gCache) {
          return {
            divisionSlug: div.slug,
            divisionName: div.name,
            clicks: null,
            impressions: null,
            pageCount: matchingPages.length
          };
        }
        let clicks = 0;
        let impressions = 0;
        for (const mp of matchingPages) {
          const hit = gPageMap.get(mp.path.replace(/\/$/, '') || '/');
          if (hit) {
            clicks += hit.clicks;
            impressions += hit.impressions;
          }
        }
        return { divisionSlug: div.slug, divisionName: div.name, clicks, impressions, pageCount: matchingPages.length };
      });

      const topProducts = UNIKORN_FOUR_PRODUCTS.map((prod) => {
        const hit = gPageMap.get(prod.path.replace(/\/$/, '') || '/');
        return {
          productSlug: prod.slug,
          productName: prod.name,
          path: prod.path,
          clicks: gCache ? hit?.clicks ?? 0 : null,
          impressions: gCache ? hit?.impressions ?? 0 : null,
          ctr: gCache && hit ? hit.ctr : null,
          position: gCache && hit ? hit.position : null
        };
      });

      const alerts = evaluateIntelligenceAlerts({
        thresholds: runtimeState.thresholds,
        googleDaily: gCache?.daily || [],
        sitemaps: [...(gCache?.sitemaps || []), ...(bCache?.sitemaps || [])],
        inspections: runtimeState.inspections,
        latestAudit: runtimeState.latestAudit,
        cloudflare: cfSnap,
        connectorErrors: connectors
          .filter((c) => Boolean(c.lastError))
          .map((c) => ({ provider: c.label, error: c.lastError!, attemptedAt: c.lastAttemptedSyncAt }))
      });

      const payload: SearchIntelligenceOverviewPayload = {
        reportingPeriod: range,
        storageMode: runtimeState.supabaseTablesVerified ? 'supabase' : 'runtime_memory_fallback',
        migrationNotice: runtimeState.supabaseTablesVerified
          ? undefined
          : 'SQL migration 20261202_search_brand_intelligence.sql is ready for DBA review. Cached analytics use isolate memory until applied to Supabase.',
        connectors,
        google: {
          provenance: {
            source: 'Google Search Console API v3',
            provider: 'google_search_console',
            state: gCache ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: gCache?.syncedAt || null,
            note: gCache
              ? 'Aggregated from Google Search Console Search Analytics API. Query/page rows are subject to Google privacy thresholding.'
              : 'Connect Google Search Console via OAuth 2.0 (webmasters.readonly) in Integrations & Settings.'
          },
          totals: gCache
            ? gCache.totals
            : { clicks: null, impressions: null, ctr: null, position: null },
          dailySeries: gCache?.daily || [],
          topQueries: classifiedGoogle.classified.slice(0, 10),
          topPages: (gCache?.pages || []).slice(0, 10)
        },
        bing: {
          provenance: {
            source: 'Bing Webmaster REST API (JSON)',
            provider: 'bing_webmaster',
            state: bCache ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: bCache?.syncedAt || null,
            note: bCache
              ? 'Retrieved via modern Bing Webmaster REST API.'
              : 'Configure BING_WEBMASTER_API_KEY in Integrations & Settings to stream Bing search & crawl data.'
          },
          totals: bCache
            ? bCache.totals
            : { clicks: null, impressions: null, avgPosition: null },
          dailySeries: bCache?.daily || [],
          topQueries: classifiedBing.classified.slice(0, 10),
          topPages: (bCache?.pages || []).slice(0, 10)
        },
        websiteGa4: ga4Snap,
        brand: {
          provenance: {
            source: 'UNIKORN360 Brand Classification Engine (GSC + Bing Queries)',
            provider: 'internal_engine',
            state: gCache || bCache ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: gCache?.syncedAt || bCache?.syncedAt || null,
            note: 'Classified deterministically using active brand regex and alias rules.'
          },
          brandedClicks: gCache || bCache ? classifiedGoogle.summary.brandedClicks + classifiedBing.summary.brandedClicks : null,
          brandedImpressions:
            gCache || bCache ? classifiedGoogle.summary.brandedImpressions + classifiedBing.summary.brandedImpressions : null,
          brandedCtr:
            gCache || bCache
              ? (classifiedGoogle.summary.brandedImpressions + classifiedBing.summary.brandedImpressions) > 0
                ? (classifiedGoogle.summary.brandedClicks + classifiedBing.summary.brandedClicks) /
                  (classifiedGoogle.summary.brandedImpressions + classifiedBing.summary.brandedImpressions)
                : 0
              : null,
          brandedGrowthPct: null,
          nonBrandedClicks:
            gCache || bCache ? classifiedGoogle.summary.nonBrandedClicks + classifiedBing.summary.nonBrandedClicks : null,
          nonBrandedImpressions:
            gCache || bCache
              ? classifiedGoogle.summary.nonBrandedImpressions + classifiedBing.summary.nonBrandedImpressions
              : null
        },
        security: cfSnap,
        topDivisions: divisions,
        topProducts,
        recentSeoAlerts: alerts.seoAlerts,
        recentSecurityAlerts: alerts.securityAlerts,
        syncLogs: runtimeState.syncLogs.slice(0, 15)
      };

      return jsonApiResponse(payload, 200, corsHeaders);
    }

    // 2. GOOGLE SEARCH PERFORMANCE / QUERIES / PAGES / SITEMAPS / URL INSPECTION
    if (subpath === '/google/performance' && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const g = runtimeState.cache.google;
      const classified = classifyBrandQueries(g?.queries || [], runtimeState.brandKeywords);
      return jsonApiResponse(
        {
          provenance: {
            source: 'Google Search Console API v3',
            provider: 'google_search_console',
            state: g ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: g?.syncedAt || null,
            note: 'Incomplete Search Analytics rows are never represented as complete website-wide totals.'
          },
          totals: g?.totals || { clicks: null, impressions: null, ctr: null, position: null },
          daily: g?.daily || [],
          queries: classified.classified,
          pages: g?.pages || [],
          countries: g?.countries || [],
          devices: g?.devices || [],
          searchAppearances: g?.searchAppearances || [],
          sitemaps: g?.sitemaps || [],
          recentInspections: runtimeState.inspections.slice(0, 20)
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/google/queries' && method === 'GET') {
      const g = runtimeState.cache.google;
      const classified = classifyBrandQueries(g?.queries || [], runtimeState.brandKeywords);
      return jsonApiResponse(
        {
          provenance: {
            source: 'Google Search Console API v3',
            provider: 'google_search_console',
            state: g ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: g?.syncedAt || null
          },
          queries: classified.classified,
          summary: classified.summary
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/google/pages' && method === 'GET') {
      const g = runtimeState.cache.google;
      return jsonApiResponse(
        {
          provenance: {
            source: 'Google Search Console API v3',
            provider: 'google_search_console',
            state: g ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: g?.syncedAt || null
          },
          pages: g?.pages || []
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/google/sitemaps' && method === 'GET') {
      const g = runtimeState.cache.google;
      return jsonApiResponse(
        {
          provenance: {
            source: 'Google Search Console Sitemaps API v3',
            provider: 'google_search_console',
            state: g ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: g?.syncedAt || null,
            note: 'Submitted sitemap URL counts are reported directly from Search Console and are NOT equated with indexed URL counts.'
          },
          sitemaps: g?.sitemaps || []
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/google/url-inspection' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as { url?: string } | null;
      const validated = validateCanonicalSiteUrl(body?.url || '');
      if (validated.valid === false) {
        return jsonApiResponse({ error: validated.error, code: 'INVALID_URL' }, 400, corsHeaders);
      }
      const creds = await resolveGoogleCredentials('google_search_console', env, fetchImpl);
      if (!creds.configured) {
        return jsonApiResponse(
          {
            error:
              'Google Search Console OAuth is not connected yet. Connect GSC in Integrations & Settings to run live URL Inspection.',
            code: 'CONNECTOR_UNCONFIGURED'
          },
          503,
          corsHeaders
        );
      }
      const token = await refreshGoogleAccessToken(
        { refreshToken: creds.refreshToken, clientId: creds.clientId, clientSecret: creds.clientSecret },
        fetchImpl
      );
      const inspection = await inspectGoogleUrl(
        { accessToken: token.accessToken, siteUrl: creds.siteUrl, inspectionUrl: validated.normalizedUrl },
        fetchImpl
      );
      runtimeState.inspections = [inspection, ...runtimeState.inspections].slice(0, 50);
      await supabaseRest(
        env,
        'indexing_inspections',
        {
          method: 'POST',
          body: JSON.stringify({
            inspected_url: inspection.url,
            verdict: inspection.verdict,
            coverage_state: inspection.coverageState,
            indexing_state: inspection.indexingState,
            robots_txt_state: inspection.robotsTxtState,
            page_fetch_state: inspection.pageFetchState,
            last_crawl_time: inspection.lastCrawlTime,
            crawled_as: inspection.crawledAs,
            google_canonical: inspection.googleCanonical,
            user_canonical: inspection.userCanonical,
            referring_urls: inspection.referringUrls,
            inspection_result_link: inspection.inspectionResultLink,
            inspected_by: adminUser.id,
            inspected_at: inspection.inspectedAt
          })
        },
        fetchImpl
      ).catch(() => null);

      return jsonApiResponse({ inspection, recentInspections: runtimeState.inspections.slice(0, 20) }, 200, corsHeaders);
    }

    // 3. BING SEARCH PERFORMANCE & CRAWL
    if ((subpath === '/bing/performance' || subpath === '/bing/crawl') && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const b = runtimeState.cache.bing;
      const classified = classifyBrandQueries(b?.queries || [], runtimeState.brandKeywords);
      return jsonApiResponse(
        {
          provenance: {
            source: 'Bing Webmaster REST API (JSON)',
            provider: 'bing_webmaster',
            state: b ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: b?.syncedAt || null,
            note: 'Uses modern Bing Webmaster REST API exclusively (legacy SOAP/POX APIs are not used).'
          },
          totals: b?.totals || { clicks: null, impressions: null, avgPosition: null },
          daily: b?.daily || [],
          queries: classified.classified,
          pages: b?.pages || [],
          crawlStats: b?.crawlStats || [],
          sitemaps: b?.sitemaps || [],
          backlinks: b?.backlinks || [],
          limitations: b?.limitations || []
        },
        200,
        corsHeaders
      );
    }

    // 4. BRAND AUTHORITY & BRAND DEFENCE INTELLIGENCE
    if (subpath === '/brand/overview' && method === 'GET') {
      await hydrateAutocompleteObservations(env, fetchImpl);
      const g = runtimeState.cache.google;
      const b = runtimeState.cache.bing;
      const combinedQueries = [...(g?.queries || []), ...(b?.queries || [])];
      const classified = classifyBrandQueries(combinedQueries, runtimeState.brandKeywords);

      // Real landing-page distribution from connected GSC telemetry (never fabricated)
      const prevPagesMap = new Map<string, SearchPageRow>();
      for (const p of g?.previousPages || []) {
        prevPagesMap.set(p.url, p);
      }
      const landingPageDistribution = (g?.pages || []).slice(0, 25).map((p) => {
        const prev = prevPagesMap.get(p.url);
        return {
          page: p.url,
          path: p.path,
          clicks: p.clicks,
          impressions: p.impressions,
          ctr: p.ctr,
          position: p.position,
          previousClicks: prev ? prev.clicks : null,
          clicksDelta: prev ? p.clicks - prev.clicks : null,
          previousImpressions: prev ? prev.impressions : null
        };
      });

      const currentPagesClicks = (g?.pages || []).reduce((sum, p) => sum + p.clicks, 0);
      const previousPagesClicks = (g?.previousPages || []).reduce((sum, p) => sum + p.clicks, 0);
      const currentPagesImpressions = (g?.pages || []).reduce((sum, p) => sum + p.impressions, 0);
      const previousPagesImpressions = (g?.previousPages || []).reduce((sum, p) => sum + p.impressions, 0);
      const hasPreviousPages = (g?.previousPages || []).length > 0;
      const historicalComparison = g
        ? {
            currentPeriod: range,
            previousPeriod: getPreviousDateRange(range.startDate, range.endDate),
            currentClicks: currentPagesClicks,
            previousClicks: hasPreviousPages ? previousPagesClicks : null,
            clicksDeltaPct:
              hasPreviousPages && previousPagesClicks > 0
                ? ((currentPagesClicks - previousPagesClicks) / previousPagesClicks) * 100
                : null,
            currentImpressions: currentPagesImpressions,
            previousImpressions: hasPreviousPages ? previousPagesImpressions : null,
            impressionsDeltaPct:
              hasPreviousPages && previousPagesImpressions > 0
                ? ((currentPagesImpressions - previousPagesImpressions) / previousPagesImpressions) * 100
                : null,
            note: 'Derived exclusively from connected Google Search Console page-level reporting windows. Search Console does not return Google Autocomplete data and may omit low-volume queries for user privacy.'
          }
        : null;

      return jsonApiResponse(
        {
          provenance: {
            source: 'UNIKORN360 Brand Defence Engine (Own-Site GSC/Bing Telemetry + Manual Evidence & Autocomplete Registers)',
            provider: 'internal_engine',
            state: g || b ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: g?.syncedAt || b?.syncedAt || null,
            note: 'Own-site GSC/Bing search telemetry is strictly isolated from manual Autocomplete observations and external brand-confusion evidence. Search Console does not expose Google Autocomplete suggestions and may filter rare queries for privacy.'
          },
          entityProfile: getVerifiedBrandEntityProfile(runtimeState.socialProfiles),
          summary: classified.summary,
          categoryBreakdown: classified.categoryBreakdown,
          brandedQueries: classified.classified.filter((q) => q.isBranded),
          spellingConfusionQueries: classified.classified.filter((q) => q.isSpellingConfusion),
          historicalConfusionQueries: classified.classified.filter((q) => q.isHistoricalConfusion),
          confusionMonitoringQueries: classified.classified.filter((q) => q.isConfusionMonitoring),
          nonBrandedQueries: classified.classified.filter((q) => !q.isBranded && !q.isConfusionMonitoring).slice(0, 50),
          landingPageDistribution,
          historicalComparison,
          keywords: runtimeState.brandKeywords,
          socialProfiles: runtimeState.socialProfiles,
          ipChecklistIds: runtimeState.ipChecklistIds,
          backlinks: b?.backlinks || [],
          backlinksSourceNote:
            'Backlink data is populated strictly from Bing Webmaster REST link reports or verified manual records. GSC is not presented as a complete backlink database.',
          mentions: runtimeState.brandMentions,
          autocompleteObservations: runtimeState.autocompleteObservations,
          suggestedAutocompletePrefixes: [...SUGGESTED_AUTOCOMPLETE_TEST_PREFIXES]
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/brand/keywords') {
      if (method === 'GET') {
        return jsonApiResponse({ keywords: runtimeState.brandKeywords }, 200, corsHeaders);
      }
      if (method === 'POST') {
        const body = (await request.json().catch(() => null)) as Partial<BrandKeywordRule> | null;
        const pattern = String(body?.pattern || '').trim();
        const matchType =
          body?.matchType === 'exact' || body?.matchType === 'regex' ? body.matchType : 'contains';
        const allowedRawCategories: BrandKeywordCategory[] = [
          ...CANONICAL_BRAND_KEYWORD_CATEGORIES,
          'official_brand',
          'brand_variation',
          'confusion_monitoring'
        ];
        const rawCategory: BrandKeywordCategory = allowedRawCategories.includes(body?.category as any)
          ? (body!.category as BrandKeywordCategory)
          : 'official_exact_brand';
        const category = normalizeBrandKeywordCategory(rawCategory);
        const includeInBrandedTotals = !isConfusionBrandCategory(category);
        const groupName = String(body?.groupName || 'Custom Brand').trim().slice(0, 60);
        const notes = String(body?.notes || '').trim().slice(0, 200);
        if (!pattern || pattern.length > 120) {
          return jsonApiResponse({ error: 'Brand pattern must be between 1 and 120 characters.' }, 400, corsHeaders);
        }
        if (matchType === 'regex') {
          const check = isSafeBrandRegexPattern(pattern);
          if (!check.safe) {
            return jsonApiResponse({ error: check.error }, 400, corsHeaders);
          }
        }
        const created: BrandKeywordRule = {
          id: `kw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          pattern,
          matchType,
          category,
          includeInBrandedTotals,
          groupName,
          isActive: true,
          notes,
          createdAt: new Date().toISOString()
        };
        runtimeState.brandKeywords = [created, ...runtimeState.brandKeywords];
        await supabaseRest(
          env,
          'brand_keywords',
          {
            method: 'POST',
            body: JSON.stringify({
              pattern,
              match_type: matchType,
              category,
              include_in_branded_totals: includeInBrandedTotals,
              group_name: groupName,
              notes,
              created_by: adminUser.id
            })
          },
          fetchImpl
        ).catch(() => null);
        return jsonApiResponse({ keyword: created, keywords: runtimeState.brandKeywords }, 201, corsHeaders);
      }
      if (method === 'DELETE') {
        const id = url.searchParams.get('id') || '';
        runtimeState.brandKeywords = runtimeState.brandKeywords.filter((k) => k.id !== id);
        return jsonApiResponse({ deleted: id, keywords: runtimeState.brandKeywords }, 200, corsHeaders);
      }
    }

    // 4B. MANUAL AUTOCOMPLETE OBSERVATION REGISTER (Non-automated, point-in-time admin logs)
    // Persists inside existing admin_dashboard_settings (setting_key: 'brand_autocomplete_observations') with zero SQL migration.
    if (subpath === '/brand/autocomplete') {
      await hydrateAutocompleteObservations(env, fetchImpl);
      if (method === 'GET') {
        return jsonApiResponse(
          {
            provenance: {
              source: 'UNIKORN360 Manual Autocomplete Observation Register',
              provider: 'manual_evidence',
              state: 'live',
              reportingPeriod: range,
              lastSyncedAt: null,
              note: 'Contains manually recorded, point-in-time observations by authorized administrators. Not automated scraping and not population-wide Google telemetry.'
            },
            observations: runtimeState.autocompleteObservations,
            suggestedPrefixes: [...SUGGESTED_AUTOCOMPLETE_TEST_PREFIXES]
          },
          200,
          corsHeaders
        );
      }

      if (method === 'POST') {
        const body = (await request.json().catch(() => null)) as Partial<AutocompleteObservationRecord> | null;
        const prefix = String(body?.prefix || '').trim().slice(0, 120);
        const displayedSuggestion = String(body?.displayedSuggestion || '').trim().slice(0, 200);
        const posNum = Number(body?.position);
        const position = Number.isInteger(posNum) && posNum >= 1 && posNum <= 10 ? posNum : null;
        const country = String(body?.country || 'India').trim().slice(0, 60) || 'India';
        const language = String(body?.language || 'en-IN').trim().slice(0, 30) || 'en-IN';
        const allowedDevices: AutocompleteDevice[] = ['desktop', 'mobile', 'tablet'];
        const device: AutocompleteDevice = allowedDevices.includes(body?.device as any)
          ? (body!.device as AutocompleteDevice)
          : 'desktop';
        const allowedConditions: AutocompletePersonalizationCondition[] = [
          'incognito_signed_out',
          'signed_in_clean_profile',
          'standard_browser'
        ];
        const personalizationCondition: AutocompletePersonalizationCondition = allowedConditions.includes(
          body?.personalizationCondition as any
        )
          ? (body!.personalizationCondition as AutocompletePersonalizationCondition)
          : 'incognito_signed_out';
        const rawDate = String(body?.observedDate || new Date().toISOString().slice(0, 10)).trim();
        const observedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10);
        const screenshotReference = String(body?.screenshotReference || '').trim().slice(0, 200);
        const allowedObsCats: AutocompleteObservationCategory[] = [
          'official_brand',
          'spelling_confusion',
          'historical_confusion',
          'third_party_unrelated'
        ];
        const observationCategory: AutocompleteObservationCategory = allowedObsCats.includes(
          body?.observationCategory as any
        )
          ? (body!.observationCategory as AutocompleteObservationCategory)
          : 'official_brand';
        const notes = String(body?.notes || '').trim().slice(0, 500);

        if (!prefix || !displayedSuggestion || position === null) {
          return jsonApiResponse(
            {
              error:
                'Query prefix, displayed suggestion, and integer suggestion position (1–10) are required to log a manual Autocomplete observation.'
            },
            400,
            corsHeaders
          );
        }

        const created: AutocompleteObservationRecord = {
          id: `ac_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          prefix,
          displayedSuggestion,
          position,
          country,
          language,
          device,
          personalizationCondition,
          observedDate,
          screenshotReference,
          observationCategory,
          notes,
          recordedBy: adminUser.email,
          createdAt: new Date().toISOString()
        };

        runtimeState.autocompleteObservations = [created, ...runtimeState.autocompleteObservations].slice(0, 250);
        await supabaseRest(
          env,
          'admin_dashboard_settings?on_conflict=setting_key',
          {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
            body: JSON.stringify({
              setting_key: 'brand_autocomplete_observations',
              setting_value: runtimeState.autocompleteObservations,
              updated_by: adminUser.id,
              updated_at: new Date().toISOString()
            })
          },
          fetchImpl
        ).catch(() => null);

        return jsonApiResponse(
          { observation: created, observations: runtimeState.autocompleteObservations },
          201,
          corsHeaders
        );
      }

      if (method === 'DELETE') {
        const id = url.searchParams.get('id') || '';
        runtimeState.autocompleteObservations = runtimeState.autocompleteObservations.filter((o) => o.id !== id);
        await supabaseRest(
          env,
          'admin_dashboard_settings?on_conflict=setting_key',
          {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
            body: JSON.stringify({
              setting_key: 'brand_autocomplete_observations',
              setting_value: runtimeState.autocompleteObservations,
              updated_by: adminUser.id,
              updated_at: new Date().toISOString()
            })
          },
          fetchImpl
        ).catch(() => null);
        return jsonApiResponse(
          { deleted: id, observations: runtimeState.autocompleteObservations },
          200,
          corsHeaders
        );
      }
    }

    if (subpath === '/brand/social-profiles' && method === 'PATCH') {
      const body = (await request.json().catch(() => null)) as {
        id?: string;
        url?: string | null;
        handleDisplay?: string | null;
      } | null;
      const slotId = String(body?.id || '').trim();
      const idx = runtimeState.socialProfiles.findIndex((s) => s.id === slotId);
      if (idx === -1) {
        return jsonApiResponse({ error: 'Unknown social profile registry slot.' }, 400, corsHeaders);
      }

      const rawUrl = body?.url === null || body?.url === undefined ? '' : String(body.url).trim();
      let normalizedUrl: string | null = null;
      if (rawUrl) {
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== 'https:' || !parsed.hostname || !parsed.hostname.includes('.')) {
            return jsonApiResponse(
              { error: 'Official social profile URLs must be valid https:// URLs with a public domain.' },
              400,
              corsHeaders
            );
          }
          normalizedUrl = parsed.toString();
        } catch {
          return jsonApiResponse(
            { error: 'Invalid URL format. Provide a full verified https:// profile URL or clear the field.' },
            400,
            corsHeaders
          );
        }
      }

      const handleDisplay =
        body?.handleDisplay && String(body.handleDisplay).trim()
          ? String(body.handleDisplay).trim().slice(0, 80)
          : normalizedUrl
            ? normalizedUrl.replace(/^https:\/\//i, '').slice(0, 80)
            : null;

      runtimeState.socialProfiles[idx] = {
        ...runtimeState.socialProfiles[idx],
        url: normalizedUrl,
        handleDisplay,
        verified: Boolean(normalizedUrl)
      };

      await supabaseRest(
        env,
        'admin_dashboard_settings?on_conflict=setting_key',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            setting_key: 'verified_social_profiles',
            setting_value: runtimeState.socialProfiles,
            updated_by: adminUser.id,
            updated_at: new Date().toISOString()
          })
        },
        fetchImpl
      ).catch(() => null);

      return jsonApiResponse(
        {
          slot: runtimeState.socialProfiles[idx],
          socialProfiles: runtimeState.socialProfiles,
          entityProfile: getVerifiedBrandEntityProfile(runtimeState.socialProfiles)
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/brand/ip-checklist' && method === 'PATCH') {
      const body = (await request.json().catch(() => null)) as { completedIds?: unknown } | null;
      const completedIds = Array.isArray(body?.completedIds)
        ? Array.from(
            new Set(
              body!.completedIds
                .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
                .map((v) => v.trim().slice(0, 64))
            )
          ).slice(0, 30)
        : [];
      runtimeState.ipChecklistIds = completedIds;

      await supabaseRest(
        env,
        'admin_dashboard_settings?on_conflict=setting_key',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            setting_key: 'brand_ip_checklist',
            setting_value: completedIds,
            updated_by: adminUser.id,
            updated_at: new Date().toISOString()
          })
        },
        fetchImpl
      ).catch(() => null);

      return jsonApiResponse({ ipChecklistIds: runtimeState.ipChecklistIds }, 200, corsHeaders);
    }

    if (subpath === '/brand/mentions') {
      if (method === 'GET') {
        return jsonApiResponse({ mentions: runtimeState.brandMentions }, 200, corsHeaders);
      }
      const allowedCats: BrandEvidenceCategory[] = [
        'external_mention',
        'industry_citation',
        'partnership',
        'press',
        'customer_review',
        'listing_update',
        'name_confusion_observation',
        'impersonation_incident',
        'historical_proof_record',
        'trademark_filing_record',
        'serp_ownership_check'
      ];
      const allowedClassifications: BrandEvidenceClassification[] = ['A', 'B', 'C', 'D', 'E'];
      const allowedSeverities: BrandEvidenceSeverity[] = ['info', 'low', 'medium', 'high'];
      const allowedStatuses: BrandEvidenceResolutionStatus[] = [
        'open',
        'documented',
        'clarified',
        'escalated_legal',
        'closed'
      ];

      if (method === 'POST') {
        const body = (await request.json().catch(() => null)) as Partial<BrandMentionRecord> | null;
        const title = String(body?.title || '').trim().slice(0, 160);
        const platform = String(body?.platform || '').trim().slice(0, 80);
        const evidenceUrl = String(body?.evidenceUrl || '').trim();
        const observedDate = String(body?.observedDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
        const notes = String(body?.notes || '').trim().slice(0, 500);
        const archiveReference = String(body?.archiveReference || '').trim().slice(0, 160);
        if (!title || !platform || !/^https?:\/\//i.test(evidenceUrl)) {
          return jsonApiResponse(
            { error: 'Title, platform, and a valid https:// evidence URL are required to record a brand evidence entry.' },
            400,
            corsHeaders
          );
        }
        const category = allowedCats.includes(body?.category as any)
          ? (body!.category as BrandEvidenceCategory)
          : 'external_mention';
        const classification: BrandEvidenceClassification = allowedClassifications.includes(body?.classification as any)
          ? (body!.classification as BrandEvidenceClassification)
          : category === 'historical_proof_record'
            ? 'B'
            : category === 'name_confusion_observation'
              ? 'D'
              : category === 'impersonation_incident'
                ? 'E'
                : 'A';
        const severity: BrandEvidenceSeverity = allowedSeverities.includes(body?.severity as any)
          ? (body!.severity as BrandEvidenceSeverity)
          : category === 'impersonation_incident'
            ? 'high'
            : category === 'name_confusion_observation'
              ? 'medium'
              : 'info';
        const resolutionStatus: BrandEvidenceResolutionStatus = allowedStatuses.includes(body?.resolutionStatus as any)
          ? (body!.resolutionStatus as BrandEvidenceResolutionStatus)
          : 'documented';

        const created: BrandMentionRecord = {
          id: `mention_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          category,
          title,
          platform,
          evidenceUrl,
          observedDate,
          verificationStatus: 'verified_with_evidence',
          classification,
          severity,
          archiveReference: archiveReference || undefined,
          resolutionStatus,
          notes,
          createdBy: adminUser.email,
          createdAt: new Date().toISOString()
        };
        runtimeState.brandMentions = [created, ...runtimeState.brandMentions];
        await supabaseRest(
          env,
          'brand_mentions',
          {
            method: 'POST',
            body: JSON.stringify({
              record_kind: 'brand_mention',
              category,
              title,
              platform,
              evidence_url: evidenceUrl,
              observed_date: observedDate,
              classification,
              severity,
              archive_reference: archiveReference || null,
              resolution_status: resolutionStatus,
              notes,
              created_by: adminUser.id
            })
          },
          fetchImpl
        ).catch(() => null);
        return jsonApiResponse({ mention: created, mentions: runtimeState.brandMentions }, 201, corsHeaders);
      }

      if (method === 'PATCH') {
        const body = (await request.json().catch(() => null)) as Partial<BrandMentionRecord> | null;
        const id = String(body?.id || '').trim();
        const idx = runtimeState.brandMentions.findIndex((m) => m.id === id);
        if (idx === -1) {
          return jsonApiResponse({ error: 'Evidence record not found.' }, 404, corsHeaders);
        }
        const current = runtimeState.brandMentions[idx];
        const updated: BrandMentionRecord = {
          ...current,
          classification: allowedClassifications.includes(body?.classification as any)
            ? (body!.classification as BrandEvidenceClassification)
            : current.classification,
          severity: allowedSeverities.includes(body?.severity as any)
            ? (body!.severity as BrandEvidenceSeverity)
            : current.severity,
          resolutionStatus: allowedStatuses.includes(body?.resolutionStatus as any)
            ? (body!.resolutionStatus as BrandEvidenceResolutionStatus)
            : current.resolutionStatus,
          archiveReference:
            body?.archiveReference !== undefined
              ? String(body.archiveReference).trim().slice(0, 160) || undefined
              : current.archiveReference,
          notes: body?.notes !== undefined ? String(body.notes).trim().slice(0, 500) : current.notes
        };
        runtimeState.brandMentions[idx] = updated;
        return jsonApiResponse({ mention: updated, mentions: runtimeState.brandMentions }, 200, corsHeaders);
      }

      if (method === 'DELETE') {
        const id = url.searchParams.get('id') || '';
        runtimeState.brandMentions = runtimeState.brandMentions.filter((m) => m.id !== id);
        return jsonApiResponse({ deleted: id, mentions: runtimeState.brandMentions }, 200, corsHeaders);
      }
    }

    // 5. AI SEARCH INTELLIGENCE & CITATION EVIDENCE REGISTER
    if (subpath === '/ai-crawlers' && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const events = runtimeState.cache.cloudflare?.crawlerEvents || [];
      const categories = [
        'ai_search',
        'ai_user_retrieval',
        'ai_training',
        'traditional_search',
        'social_preview',
        'unknown_bot'
      ] as const;
      const breakdown = categories.map((cat) => {
        const matching = events.filter((e) => e.category === cat);
        return {
          category: cat,
          totalRequests: matching.reduce((s, e) => s + e.requests, 0),
          allowedRequests: matching.filter((e) => e.action === 'allowed' || e.action === 'logged').reduce((s, e) => s + e.requests, 0),
          blockedRequests: matching.filter((e) => e.action === 'blocked').reduce((s, e) => s + e.requests, 0),
          distinctAgents: new Set(matching.map((e) => e.crawlerName)).size
        };
      });

      return jsonApiResponse(
        {
          provenance: {
            source: 'Cloudflare Analytics GraphQL API + UNIKORN360 Edge Policy',
            provider: 'cloudflare_analytics',
            state: runtimeState.cache.cloudflare ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: runtimeState.cache.cloudflare?.syncedAt || null,
            note: 'CRITICAL: Crawler visits measure server access only and NEVER prove that an AI assistant cited UNIKORN360 in generated answers. Use the Manual AI Citation Evidence Register for verified citation records.'
          },
          breakdown,
          events,
          citations: runtimeState.aiCitations
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/ai-citations') {
      if (method === 'POST') {
        const body = (await request.json().catch(() => null)) as Partial<AiCitationEvidenceRecord> | null;
        const platform = String(body?.platform || '').trim().slice(0, 80);
        const searchQuestion = String(body?.searchQuestion || '').trim().slice(0, 240);
        const citationUrl = String(body?.citationUrl || '').trim();
        const evidenceReference = String(body?.evidenceReference || '').trim().slice(0, 240);
        const dateChecked = String(body?.dateChecked || new Date().toISOString().slice(0, 10)).slice(0, 10);
        const notes = String(body?.notes || '').trim().slice(0, 500);

        if (!platform || !searchQuestion || !/^https?:\/\//i.test(citationUrl)) {
          return jsonApiResponse(
            { error: 'Platform, search question, and a valid https:// citation URL are required.' },
            400,
            corsHeaders
          );
        }
        const rec: AiCitationEvidenceRecord = {
          id: `cite_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          platform,
          searchQuestion,
          brandMentioned: body?.brandMentioned !== false,
          citationUrl,
          dateChecked,
          evidenceReference,
          notes,
          createdBy: adminUser.email,
          createdAt: new Date().toISOString()
        };
        runtimeState.aiCitations = [rec, ...runtimeState.aiCitations];
        await supabaseRest(
          env,
          'brand_mentions',
          {
            method: 'POST',
            body: JSON.stringify({
              record_kind: 'ai_citation',
              category: 'industry_citation',
              title: searchQuestion,
              platform,
              evidence_url: citationUrl,
              observed_date: dateChecked,
              brand_mentioned: rec.brandMentioned,
              notes: `${evidenceReference ? `Ref: ${evidenceReference} | ` : ''}${notes}`,
              created_by: adminUser.id
            })
          },
          fetchImpl
        ).catch(() => null);
        return jsonApiResponse({ citation: rec, citations: runtimeState.aiCitations }, 201, corsHeaders);
      }
      if (method === 'DELETE') {
        const id = url.searchParams.get('id') || '';
        runtimeState.aiCitations = runtimeState.aiCitations.filter((c) => c.id !== id);
        return jsonApiResponse({ deleted: id, citations: runtimeState.aiCitations }, 200, corsHeaders);
      }
    }

    // 6. CLOUDFLARE SECURITY INTELLIGENCE (Read-Only)
    if (subpath === '/cloudflare/analytics' && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const snap = runtimeState.cache.cloudflare?.snapshot || buildEmptyCloudflareSnapshot(range);
      return jsonApiResponse(snap, 200, corsHeaders);
    }

    // 7. CONTENT INTELLIGENCE
    if (subpath === '/content/opportunities' && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const opportunities = computeContentOpportunities({
        googlePages: runtimeState.cache.google?.pages || [],
        previousGooglePages: runtimeState.cache.google?.previousPages || [],
        ga4Snapshot: runtimeState.cache.ga4?.snapshot || null,
        latestAudit: runtimeState.latestAudit
      });
      return jsonApiResponse(
        {
          provenance: {
            source: 'Canonical Sitemap Inventory + Google Search Console + GA4 + Technical Audit',
            provider: 'internal_engine',
            state: runtimeState.cache.google || runtimeState.latestAudit ? 'cached' : 'unconfigured',
            reportingPeriod: range,
            lastSyncedAt: runtimeState.cache.google?.syncedAt || runtimeState.latestAudit?.completedAt || null,
            note: 'Recommendations are evidence-backed and strictly read-only. Published pages are never automatically rewritten.'
          },
          totalCanonicalUrls: opportunities.length,
          flaggedPagesCount: opportunities.filter((o) => o.opportunities.length > 0).length,
          items: opportunities
        },
        200,
        corsHeaders
      );
    }

    // 8. TECHNICAL SEO SITEMAP AUDIT (Rate-Limited, Host-Locked)
    if (subpath === '/technical-audit') {
      if (method === 'GET') {
        return jsonApiResponse(
          {
            latestAudit: runtimeState.latestAudit,
            totalCanonicalUrls: getCanonicalSitemapInventory().length,
            crawlConfig: {
              maxUrlsPerRun: runtimeState.thresholds.auditCrawlMaxUrlsPerRun,
              delayMs: runtimeState.thresholds.auditCrawlDelayMs
            }
          },
          200,
          corsHeaders
        );
      }
      if (method === 'POST') {
        const body = (await request.json().catch(() => null)) as { maxUrls?: number; targetPaths?: string[] } | null;
        const maxUrls = Math.min(
          Math.max(1, Number(body?.maxUrls || runtimeState.thresholds.auditCrawlMaxUrlsPerRun)),
          40
        );
        const report = await runTechnicalSeoSitemapAudit(
          {
            maxUrls,
            delayMs: runtimeState.thresholds.auditCrawlDelayMs,
            targetPaths: Array.isArray(body?.targetPaths) ? body!.targetPaths : undefined
          },
          fetchImpl
        );
        runtimeState.latestAudit = report;
        await appendSyncLog(
          {
            provider: 'technical_crawler',
            status: 'success',
            startedAt: report.startedAt,
            completedAt: report.completedAt,
            recordsSynced: report.auditedUrlCount,
            message: `Audited ${report.auditedUrlCount}/${report.totalSitemapUrls} canonical URLs (${report.summary.critical} critical, ${report.summary.high} high issues).`,
            triggeredBy: adminUser.email
          },
          env,
          fetchImpl
        );
        return jsonApiResponse({ latestAudit: report }, 200, corsHeaders);
      }
    }

    // 9. GA4 PERFORMANCE
    if (subpath === '/ga4/performance' && method === 'GET') {
      await ensureFreshOrCachedData(range, adminUser.email, env, fetchImpl);
      const snap = runtimeState.cache.ga4?.snapshot || buildEmptyGa4Snapshot(range);
      return jsonApiResponse(snap, 200, corsHeaders);
    }

    // 10. MANUAL SYNCHRONIZATION
    if (subpath === '/sync' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as {
        provider?: ConnectorProvider | 'all';
        preset?: string;
        startDate?: string;
        endDate?: string;
      } | null;
      const syncRange = resolveDateRange(body?.preset || range.preset, body?.startDate, body?.endDate);
      const target = body?.provider || 'all';
      const providers: ConnectorProvider[] =
        target === 'all'
          ? ['google_search_console', 'bing_webmaster', 'cloudflare_analytics', 'google_analytics_4']
          : [target];

      const results = await Promise.all(
        providers.map((p) => syncProvider(p, syncRange, adminUser.email, env, fetchImpl))
      );
      const connectors = await getAllConnectorStatuses(env, fetchImpl);
      return jsonApiResponse({ results, connectors, reportingPeriod: syncRange }, 200, corsHeaders);
    }

    // 11. INTEGRATIONS & OAUTH (Superadmin for mutations)
    if (subpath === '/integrations' && method === 'GET') {
      const connectors = await getAllConnectorStatuses(env, fetchImpl);
      const callbackOrigin = resolveCallbackOrigin(request, env);
      return jsonApiResponse(
        {
          role: adminRole,
          canManageSettings: adminRole === 'superadmin',
          callbackUrl: `${callbackOrigin}/api/admin/search-intelligence/oauth/google/callback`,
          encryptionVaultReady: Boolean(getEncryptionKey(env)),
          connectors,
          syncLogs: runtimeState.syncLogs.slice(0, 25),
          scheduledSyncNote:
            'Cloudflare Pages Functions support on-demand manual/incremental sync. Automated scheduled Cron Triggers require a separate Cloudflare Worker (not provisioned automatically without authorization).'
        },
        200,
        corsHeaders
      );
    }

    if (subpath === '/oauth/google/url' && method === 'GET') {
      const clientId = (env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
      const clientSecret = (env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
      const stateSecret = getOAuthStateSecret(env);
      if (!clientId || !clientSecret) {
        return jsonApiResponse(
          {
            error:
              'GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET must be set as server secrets before starting Google OAuth.',
            code: 'OAUTH_ENV_MISSING'
          },
          503,
          corsHeaders
        );
      }
      if (!stateSecret) {
        return jsonApiResponse(
          {
            error: 'SEARCH_INTELLIGENCE_ENCRYPTION_KEY must be configured (16+ chars) to sign OAuth state and encrypt tokens.',
            code: 'ENCRYPTION_KEY_MISSING'
          },
          503,
          corsHeaders
        );
      }
      const includeGa4 = url.searchParams.get('includeGa4') === 'true';
      const callbackOrigin = resolveCallbackOrigin(request, env);
      const redirectUri = `${callbackOrigin}/api/admin/search-intelligence/oauth/google/callback`;
      const state = await signOAuthState(
        {
          provider: includeGa4 ? 'google_analytics_4' : 'google_search_console',
          userId: adminUser.id,
          origin: callbackOrigin,
          includeGa4
        },
        stateSecret
      );
      const authUrl = buildGoogleOAuthAuthorizationUrl({
        clientId,
        redirectUri,
        state,
        includeGa4Scope: includeGa4
      });
      return jsonApiResponse({ url: authUrl, redirectUri }, 200, corsHeaders);
    }

    if (subpath === '/integrations/configure' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as {
        provider?: ConnectorProvider;
        propertyOrSite?: string;
        apiKey?: string;
        apiToken?: string;
        zoneId?: string;
      } | null;
      const provider = body?.provider;
      if (
        !provider ||
        !['google_search_console', 'bing_webmaster', 'cloudflare_analytics', 'google_analytics_4'].includes(provider)
      ) {
        return jsonApiResponse({ error: 'Valid connector provider is required.' }, 400, corsHeaders);
      }
      const encKey = getEncryptionKey(env);
      const existing = await loadVaultRecord(provider, env, fetchImpl);
      let encryptedCredentials = existing?.encryptedCredentials || null;

      const secretFields: Record<string, string> = {};
      if (body?.apiKey?.trim()) secretFields.apiKey = body.apiKey.trim();
      if (body?.apiToken?.trim()) secretFields.apiToken = body.apiToken.trim();
      if (body?.zoneId?.trim()) secretFields.zoneId = body.zoneId.trim();
      if (provider === 'google_analytics_4' && body?.propertyOrSite?.trim()) {
        secretFields.propertyId = body.propertyOrSite.trim();
      }

      if (Object.keys(secretFields).length > 0) {
        if (!encKey) {
          return jsonApiResponse(
            {
              error:
                'SEARCH_INTELLIGENCE_ENCRYPTION_KEY is required on the server before storing encrypted credentials in the vault.',
              code: 'ENCRYPTION_KEY_MISSING'
            },
            503,
            corsHeaders
          );
        }
        let merged: Record<string, unknown> = {};
        if (encryptedCredentials) {
          try {
            merged = await decryptSecretPayload(encryptedCredentials, encKey);
          } catch {
            merged = {};
          }
        }
        encryptedCredentials = await encryptSecretPayload({ ...merged, ...secretFields }, encKey);
      }

      const nextRec: StoredVaultRecord = {
        provider,
        connectionState: encryptedCredentials ? 'connected' : existing?.connectionState || 'unconfigured',
        propertyOrSite: body?.propertyOrSite?.trim() || body?.zoneId?.trim() || existing?.propertyOrSite || null,
        scopes: existing?.scopes || [],
        encryptedCredentials,
        lastSuccessfulSyncAt: existing?.lastSuccessfulSyncAt || null,
        lastAttemptedSyncAt: existing?.lastAttemptedSyncAt || null,
        lastError: null
      };
      await saveVaultRecord(nextRec, adminUser.id, env, fetchImpl);
      const connectors = await getAllConnectorStatuses(env, fetchImpl);
      return jsonApiResponse({ success: true, connectors }, 200, corsHeaders);
    }

    if (subpath === '/integrations/test' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as { provider?: ConnectorProvider } | null;
      if (!body?.provider) {
        return jsonApiResponse({ error: 'Provider is required.' }, 400, corsHeaders);
      }
      const shortRange = resolveDateRange('7d');
      const syncResult = await syncProvider(body.provider, shortRange, `${adminUser.email} (test)`, env, fetchImpl);
      const connectors = await getAllConnectorStatuses(env, fetchImpl);
      return jsonApiResponse({ testResult: syncResult, connectors }, 200, corsHeaders);
    }

    if (subpath === '/integrations/disconnect' && method === 'POST') {
      const body = (await request.json().catch(() => null)) as { provider?: ConnectorProvider } | null;
      if (!body?.provider) {
        return jsonApiResponse({ error: 'Provider is required.' }, 400, corsHeaders);
      }
      await saveVaultRecord(
        {
          provider: body.provider,
          connectionState: 'unconfigured',
          propertyOrSite: null,
          scopes: [],
          encryptedCredentials: null,
          lastSuccessfulSyncAt: null,
          lastAttemptedSyncAt: new Date().toISOString(),
          lastError: null
        },
        adminUser.id,
        env,
        fetchImpl
      );
      if (body.provider === 'google_search_console') delete runtimeState.cache.google;
      if (body.provider === 'bing_webmaster') delete runtimeState.cache.bing;
      if (body.provider === 'cloudflare_analytics') delete runtimeState.cache.cloudflare;
      if (body.provider === 'google_analytics_4') delete runtimeState.cache.ga4;

      const connectors = await getAllConnectorStatuses(env, fetchImpl);
      return jsonApiResponse({ success: true, connectors }, 200, corsHeaders);
    }

    // 12. SETTINGS (Alert Thresholds & Audit Intervals)
    if (subpath === '/settings') {
      if (method === 'GET') {
        return jsonApiResponse(
          { thresholds: runtimeState.thresholds, canEdit: adminRole === 'superadmin' },
          200,
          corsHeaders
        );
      }
      if (method === 'PATCH') {
        const body = (await request.json().catch(() => null)) as Partial<AlertThresholdsConfig> | null;
        const clamp = (val: unknown, min: number, max: number, fallback: number) => {
          const n = Number(val);
          return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
        };
        runtimeState.thresholds = {
          clickDeclinePctThreshold: clamp(
            body?.clickDeclinePctThreshold,
            5,
            90,
            runtimeState.thresholds.clickDeclinePctThreshold
          ),
          impressionDeclinePctThreshold: clamp(
            body?.impressionDeclinePctThreshold,
            5,
            90,
            runtimeState.thresholds.impressionDeclinePctThreshold
          ),
          ctrDeclinePctPointsThreshold: clamp(
            body?.ctrDeclinePctPointsThreshold,
            0.2,
            20,
            runtimeState.thresholds.ctrDeclinePctPointsThreshold
          ),
          http5xxCountThreshold: clamp(
            body?.http5xxCountThreshold,
            1,
            10000,
            runtimeState.thresholds.http5xxCountThreshold
          ),
          blockedBotSpikeCountThreshold: clamp(
            body?.blockedBotSpikeCountThreshold,
            10,
            100000,
            runtimeState.thresholds.blockedBotSpikeCountThreshold
          ),
          auditCrawlMaxUrlsPerRun: clamp(
            body?.auditCrawlMaxUrlsPerRun,
            1,
            40,
            runtimeState.thresholds.auditCrawlMaxUrlsPerRun
          ),
          auditCrawlDelayMs: clamp(
            body?.auditCrawlDelayMs,
            50,
            2000,
            runtimeState.thresholds.auditCrawlDelayMs
          )
        };
        await supabaseRest(
          env,
          'admin_dashboard_settings?on_conflict=setting_key',
          {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
            body: JSON.stringify({
              setting_key: 'alert_thresholds',
              setting_value: runtimeState.thresholds,
              updated_by: adminUser.id,
              updated_at: new Date().toISOString()
            })
          },
          fetchImpl
        ).catch(() => null);
        return jsonApiResponse({ thresholds: runtimeState.thresholds }, 200, corsHeaders);
      }
    }

    // 13. PROTECTED CSV EXPORTS (Formula-Injection Neutralized)
    if (subpath === '/reports/export' && method === 'GET') {
      await hydrateAutocompleteObservations(env, fetchImpl);
      const reportType = (url.searchParams.get('type') || 'executive-seo') as ReportExportType;
      const g = runtimeState.cache.google;
      const b = runtimeState.cache.bing;
      const classifiedGoogle = classifyBrandQueries(g?.queries || [], runtimeState.brandKeywords);
      const classifiedBing = classifyBrandQueries(b?.queries || [], runtimeState.brandKeywords);
      const opportunities = computeContentOpportunities({
        googlePages: g?.pages || [],
        previousGooglePages: g?.previousPages || [],
        ga4Snapshot: runtimeState.cache.ga4?.snapshot || null,
        latestAudit: runtimeState.latestAudit
      });

      const { filename, csv } = buildSearchIntelligenceCsvReport(reportType, {
        startDate: range.startDate,
        endDate: range.endDate,
        googleQueries: classifiedGoogle.classified,
        googlePages: g?.pages || [],
        googleDaily: g?.daily || [],
        bingQueries: classifiedBing.classified,
        bingDaily: b?.daily || [],
        cloudflare: runtimeState.cache.cloudflare?.snapshot || buildEmptyCloudflareSnapshot(range),
        aiCrawlers: runtimeState.cache.cloudflare?.crawlerEvents || [],
        audit: runtimeState.latestAudit,
        opportunities,
        brandMentions: runtimeState.brandMentions,
        autocompleteObservations: runtimeState.autocompleteObservations
      });

      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
          ...BASE_SECURITY_HEADERS,
          ...corsHeaders
        }
      });
    }

    return jsonApiResponse({ error: `Unknown Search Intelligence endpoint: ${subpath}` }, 404, corsHeaders);
  } catch (err: any) {
    return jsonApiResponse(
      { error: redactSecretsFromError(err?.message || 'Unexpected Search Intelligence error') },
      500,
      corsHeaders
    );
  }
}

async function handleGoogleOAuthCallback(
  request: Request,
  url: URL,
  env: SearchIntelligenceEnv,
  fetchImpl: FetchLike = fetch
): Promise<Response> {
  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  const oauthError = url.searchParams.get('error') || '';

  const renderPopupResult = (success: boolean, message: string, targetOrigin: string) => {
    const safeMsg = redactSecretsFromError(message).replace(/[<>&"']/g, '');
    const safeOrigin = /^https?:\/\/[^"'<>]+$/i.test(targetOrigin) ? targetOrigin : '*';
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>UNIKORN360 OAuth</title></head>
<body style="font-family:system-ui,sans-serif;background:#06162D;color:#E2E8F0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;">
  <div style="max-width:420px;background:#0B1221;border:1px solid #1E293B;border-radius:12px;padding:24px;text-align:center;">
    <h1 style="font-size:16px;margin:0 0 8px;">${success ? 'Google Connection Verified' : 'Google Connection Failed'}</h1>
    <p style="font-size:13px;color:#94A3B8;margin:0 0 16px;">${safeMsg}</p>
    <p style="font-size:11px;color:#64748B;">This window will close automatically.</p>
  </div>
  <script>
    try {
      if (window.opener) {
        window.opener.postMessage({
          type: 'UNIKORN_SI_OAUTH_COMPLETE',
          provider: 'google_search_console',
          success: ${success ? 'true' : 'false'},
          message: ${JSON.stringify(safeMsg)}
        }, ${JSON.stringify(safeOrigin)});
        window.close();
      }
    } catch (e) {}
  </script>
</body>
</html>`;
    return new Response(html, {
      status: success ? 200 : 400,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        ...BASE_SECURITY_HEADERS
      }
    });
  };

  if (oauthError) {
    return renderPopupResult(false, `Google denied authorization: ${oauthError}`, '*');
  }
  const stateSecret = getOAuthStateSecret(env);
  if (!stateSecret) {
    return renderPopupResult(false, 'Server OAuth state secret is not configured.', '*');
  }
  const verified = await verifyOAuthState(state, stateSecret);
  if (verified.valid === false) {
    return renderPopupResult(false, verified.error, '*');
  }

  const clientId = (env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = (env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const encKey = getEncryptionKey(env);
  if (!clientId || !clientSecret || !encKey || !code) {
    return renderPopupResult(false, 'Missing OAuth credentials or authorization code.', verified.payload.origin);
  }

  try {
    const callbackOrigin = resolveCallbackOrigin(request, env);
    const redirectUri = `${callbackOrigin}/api/admin/search-intelligence/oauth/google/callback`;
    const tokens = await exchangeGoogleOAuthCode(
      { code, clientId, clientSecret, redirectUri },
      fetchImpl
    );
    if (!tokens.refreshToken) {
      return renderPopupResult(
        false,
        'Google did not return a refresh token. Revoke prior app consent in your Google Account and reconnect with prompt=consent.',
        verified.payload.origin
      );
    }
    const encrypted = await encryptSecretPayload(
      {
        refreshToken: tokens.refreshToken,
        siteUrl: (env.GOOGLE_SEARCH_CONSOLE_SITE_URL || CANONICAL_SITE_ORIGIN).trim(),
        propertyId: (env.GA4_PROPERTY_ID || '').trim()
      },
      encKey
    );
    const nowIso = new Date().toISOString();
    await saveVaultRecord(
      {
        provider: 'google_search_console',
        connectionState: 'connected',
        propertyOrSite: (env.GOOGLE_SEARCH_CONSOLE_SITE_URL || CANONICAL_SITE_ORIGIN).trim(),
        scopes: tokens.scope.split(/\s+/).filter(Boolean),
        encryptedCredentials: encrypted,
        lastSuccessfulSyncAt: null,
        lastAttemptedSyncAt: nowIso,
        lastError: null
      },
      verified.payload.userId,
      env,
      fetchImpl
    );
    if (verified.payload.includeGa4 && tokens.scope.includes('analytics.readonly')) {
      await saveVaultRecord(
        {
          provider: 'google_analytics_4',
          connectionState: 'connected',
          propertyOrSite: (env.GA4_PROPERTY_ID || '').trim() || null,
          scopes: [GA4_READONLY_SCOPE],
          encryptedCredentials: encrypted,
          lastSuccessfulSyncAt: null,
          lastAttemptedSyncAt: nowIso,
          lastError: null
        },
        verified.payload.userId,
        env,
        fetchImpl
      );
    }
    return renderPopupResult(
      true,
      'Google OAuth refresh token encrypted and stored securely in server vault.',
      verified.payload.origin
    );
  } catch (err: any) {
    return renderPopupResult(false, err?.message || 'Token exchange failed.', verified.payload.origin);
  }
}
