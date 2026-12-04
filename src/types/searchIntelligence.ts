/**
 * UNIKORN360 Search & Brand Intelligence Command Centre
 * Strict domain types, data provenance descriptors, connector statuses, and analytics contracts.
 */

export type SearchIntelligenceSection =
  | 'overview'
  | 'google'
  | 'bing'
  | 'indexing'
  | 'brand'
  | 'ai-search'
  | 'security'
  | 'content'
  | 'reports'
  | 'integrations';

export type DateRangePreset = '7d' | '28d' | '3m' | '6m' | '12m' | 'custom';

export interface DateRangeSelection {
  preset: DateRangePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export type DataFreshnessState = 'live' | 'cached' | 'unconfigured' | 'unavailable' | 'test_data';

export type ConnectorProvider =
  | 'google_search_console'
  | 'bing_webmaster'
  | 'cloudflare_analytics'
  | 'google_analytics_4';

export interface MetricProvenance {
  source: string;
  provider?: ConnectorProvider | 'technical_crawler' | 'manual_register' | 'internal_engine';
  state: DataFreshnessState;
  reportingPeriod: {
    startDate: string;
    endDate: string;
  };
  lastSyncedAt: string | null;
  note?: string;
}

export interface ConnectorStatusSummary {
  provider: ConnectorProvider;
  label: string;
  authMode: 'oauth2' | 'api_key_or_oauth' | 'api_token';
  connectionState: 'connected' | 'unconfigured' | 'error' | 'expired';
  credentialSource: 'env_secret' | 'encrypted_vault' | 'both' | 'none';
  propertyOrSite: string | null;
  scopes: string[];
  lastSuccessfulSyncAt: string | null;
  lastAttemptedSyncAt: string | null;
  lastError: string | null;
  requiredEnvVars: string[];
  optionalEnvVars?: string[];
  setupDocsUrl: string;
  limitationsNote?: string;
}

export interface DailySearchPoint {
  date: string; // YYYY-MM-DD
  provider: 'google' | 'bing' | 'ga4';
  clicks: number;
  impressions: number;
  ctr: number; // 0..1
  position: number;
  sessions?: number;
  conversions?: number;
}

export type BrandKeywordCategory =
  | 'official_exact_brand'
  | 'official_variation'
  | 'official_business_identity'
  | 'possible_spelling_confusion'
  | 'historical_name_confusion'
  | 'commercial_intent'
  | 'division_product'
  // Legacy category identifiers retained for backward compatibility with existing stored rules
  | 'official_brand'
  | 'brand_variation'
  | 'confusion_monitoring';

export interface SearchQueryRow {
  query: string;
  provider: 'google' | 'bing';
  clicks: number;
  impressions: number;
  ctr: number; // 0..1
  position: number;
  isBranded: boolean;
  matchedBrandRule?: string | null;
  matchedBrandCategory?: BrandKeywordCategory | null;
  classificationLabel?: string;
  isConfusionMonitoring?: boolean;
  isSpellingConfusion?: boolean;
  isHistoricalConfusion?: boolean;
  requiresInvestigation?: boolean;
  previousClicks?: number | null;
  clicksDeltaPct?: number | null;
}

export interface SearchPageRow {
  url: string;
  path: string;
  provider: 'google' | 'bing';
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  pageType?: string;
  divisionName?: string;
  topQueries?: string[];
}

export interface SearchDimensionRow {
  dimension: 'country' | 'device' | 'searchAppearance';
  key: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface SitemapStatusRow {
  provider: 'google' | 'bing';
  path: string;
  isPending?: boolean;
  isSitemapsIndex?: boolean;
  lastSubmitted: string | null;
  lastDownloaded: string | null;
  warnings: number;
  errors: number;
  submittedUrls: number | null;
  indexedUrls: number | null; // Strictly from API if returned, never inferred
}

export interface UrlInspectionRecord {
  id?: string;
  url: string;
  inspectedAt: string;
  verdict: string;
  coverageState: string;
  indexingState: string | null;
  robotsTxtState: string | null;
  pageFetchState: string | null;
  lastCrawlTime: string | null;
  crawledAs: string | null;
  googleCanonical: string | null;
  userCanonical: string | null;
  referringUrls: string[];
  inspectionResultLink: string | null;
  errorMessage?: string | null;
  provenance: MetricProvenance;
}

export interface BingCrawlStatsRow {
  date: string;
  crawledPages: number;
  crawlErrors: number;
  inIndex: number;
  blockedByRobotsTxt: number;
  http2xx?: number;
  http3xx?: number;
  http4xx?: number;
  http5xx?: number;
}

export interface BacklinkSummaryRow {
  referringDomain: string;
  sourceUrl?: string | null;
  targetUrl: string;
  anchorText?: string | null;
  linkCount: number;
  sourcePlatform: 'bing_webmaster' | 'manual_register';
  lastUpdatedAt: string | null;
}

export interface BrandKeywordRule {
  id: string;
  pattern: string;
  matchType: 'exact' | 'contains' | 'regex';
  category?: BrandKeywordCategory;
  includeInBrandedTotals?: boolean;
  groupName: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
}

export type BrandEvidenceCategory =
  | 'external_mention'
  | 'industry_citation'
  | 'partnership'
  | 'press'
  | 'customer_review'
  | 'listing_update'
  | 'name_confusion_observation'
  | 'impersonation_incident'
  | 'historical_proof_record'
  | 'trademark_filing_record'
  | 'serp_ownership_check';

export type BrandEvidenceClassification = 'A' | 'B' | 'C' | 'D' | 'E';
export type BrandEvidenceSeverity = 'info' | 'low' | 'medium' | 'high';
export type BrandEvidenceResolutionStatus =
  | 'open'
  | 'documented'
  | 'clarified'
  | 'escalated_legal'
  | 'closed';

export interface BrandMentionRecord {
  id: string;
  category: BrandEvidenceCategory;
  title: string;
  platform: string;
  evidenceUrl: string;
  observedDate: string;
  verificationStatus: 'verified_with_evidence' | 'pending_review';
  classification?: BrandEvidenceClassification;
  severity?: BrandEvidenceSeverity;
  archiveReference?: string;
  resolutionStatus?: BrandEvidenceResolutionStatus;
  notes: string;
  createdBy?: string;
  createdAt: string;
}

export type AutocompleteDevice = 'desktop' | 'mobile' | 'tablet';
export type AutocompletePersonalizationCondition =
  | 'incognito_signed_out'
  | 'signed_in_clean_profile'
  | 'standard_browser';
export type AutocompleteObservationCategory =
  | 'official_brand'
  | 'spelling_confusion'
  | 'historical_confusion'
  | 'third_party_unrelated';

export interface AutocompleteObservationRecord {
  id: string;
  prefix: string;
  displayedSuggestion: string;
  position: number;
  country: string;
  language: string;
  device: AutocompleteDevice;
  personalizationCondition: AutocompletePersonalizationCondition;
  observedDate: string;
  screenshotReference: string;
  observationCategory: AutocompleteObservationCategory;
  notes: string;
  recordedBy?: string;
  createdAt: string;
}

export interface BrandEntityProfile {
  companyName: string;
  officialDomain: string;
  canonicalOrigin: string;
  officialIdentityUrl?: string;
  approvedLogoUrl: string;
  description: string;
  founder?: string;
  gstin: string;
  phone: string;
  email: string;
  registeredOffice: string;
  socialProfiles: {
    id?: string;
    platform: string;
    url: string | null;
    verifiedByEvidence: boolean;
    notes?: string;
  }[];
  authorizedSubdomains?: string[];
  divisions: string[];
  products: string[];
}

export type CrawlerCategory =
  | 'ai_search'
  | 'ai_user_retrieval'
  | 'ai_training'
  | 'traditional_search'
  | 'social_preview'
  | 'unknown_bot';

export interface AiCrawlerEventRow {
  id?: string;
  crawlerName: string;
  category: CrawlerCategory;
  userAgent: string;
  identificationMethod: 'user_agent_header' | 'cloudflare_waf_log' | 'edge_policy';
  requestedUrl: string;
  requests: number;
  statusCode: number | null;
  action: 'allowed' | 'blocked' | 'challenged' | 'logged';
  lastSeenAt: string;
  source: string;
}

export interface AiCitationEvidenceRecord {
  id: string;
  platform: string;
  searchQuestion: string;
  brandMentioned: boolean;
  citationUrl: string;
  dateChecked: string;
  evidenceReference: string;
  notes: string;
  createdBy?: string;
  createdAt: string;
}

export interface CloudflareSecuritySnapshot {
  provenance: MetricProvenance;
  planLimitations: string[];
  totals: {
    totalRequests: number | null;
    uniqueVisitors: number | null;
    cachedRequests: number | null;
    originRequests: number | null;
    bandwidthBytes: number | null;
    wafEvents: number | null;
    blockedRequests: number | null;
    challengedRequests: number | null;
    http5xxCount: number | null;
    http4xxCount: number | null;
  };
  dailySeries: {
    date: string;
    requests: number;
    cachedRequests: number;
    bandwidthBytes: number;
    threats: number;
    http5xx: number;
    http4xx: number;
  }[];
  statusBreakdown: { statusGroup: string; requests: number }[];
  firewallEvents: {
    action: string;
    ruleSource: string;
    userAgent: string;
    path: string;
    count: number;
    lastSeenAt: string;
  }[];
  scraperSignals: {
    signalType:
      | 'repeated_access'
      | 'url_traversal'
      | 'sequential_enumeration'
      | 'abnormal_api_usage'
      | 'repeated_form_submission'
      | 'known_abusive_agent'
      | 'edge_rule_blocked';
    severity: 'critical' | 'high' | 'medium' | 'info';
    description: string;
    affectedPathOrAgent: string;
    eventCount: number;
    evidence: string;
  }[];
}

export type OpportunityCategory =
  | 'high_impressions_low_ctr'
  | 'position_8_to_20'
  | 'declining_performance'
  | 'low_impressions'
  | 'high_traffic_low_conversions';

export interface ContentOpportunityItem {
  url: string;
  path: string;
  pageTitle: string;
  pageType: string;
  divisionName: string;
  clicks: number | null;
  impressions: number | null;
  ctr: number | null;
  position: number | null;
  ga4Sessions: number | null;
  ga4Conversions: number | null;
  httpStatus: number | null;
  canonicalStatus: 'valid' | 'mismatch' | 'missing' | 'unchecked';
  robotsStatus: string;
  lastUpdatedAt: string | null;
  opportunities: {
    category: OpportunityCategory;
    priority: 'high' | 'medium' | 'low';
    summary: string;
    evidence: string;
    recommendedAction: string;
  }[];
}

export type AuditSeverity = 'critical' | 'high' | 'medium' | 'improvement';

export interface TechnicalSeoIssue {
  id: string;
  url: string;
  severity: AuditSeverity;
  category:
    | 'http_status'
    | 'canonical'
    | 'meta_title'
    | 'meta_description'
    | 'h1_hierarchy'
    | 'robots'
    | 'structured_data'
    | 'internal_links'
    | 'image_alt'
    | 'redirect_chain'
    | 'duplicate_metadata'
    | 'broken_link';
  title: string;
  evidence: string;
  recommendedFix: string;
  detectedAt: string;
}

export interface TechnicalSeoPageAudit {
  url: string;
  path: string;
  httpStatus: number;
  redirectChainLength: number;
  canonicalUrl: string | null;
  canonicalMatches: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  h1Count: number;
  h1Text: string | null;
  robotsMeta: string | null;
  hasStructuredData: boolean;
  structuredDataTypes: string[];
  internalLinkCount: number;
  imagesMissingAlt: number;
  inSitemap: boolean;
  auditedAt: string;
}

export interface TechnicalSeoAuditReport {
  runId: string;
  startedAt: string;
  completedAt: string;
  totalSitemapUrls: number;
  auditedUrlCount: number;
  summary: {
    critical: number;
    high: number;
    medium: number;
    improvement: number;
    healthyPages: number;
  };
  pages: TechnicalSeoPageAudit[];
  issues: TechnicalSeoIssue[];
  provenance: MetricProvenance;
}

export interface Ga4PerformanceSnapshot {
  provenance: MetricProvenance;
  totals: {
    organicSessions: number | null;
    organicUsers: number | null;
    engagementRate: number | null;
    keyEvents: number | null;
    organicEnquiries: number | null;
    conversionRate: number | null;
  };
  landingPages: {
    path: string;
    sessions: number;
    users: number;
    engagementRate: number;
    keyEvents: number;
  }[];
  dailySeries: {
    date: string;
    sessions: number;
    users: number;
    keyEvents: number;
  }[];
}

export interface IntelligenceAlert {
  id: string;
  domain: 'seo' | 'security' | 'indexing' | 'integration';
  severity: 'critical' | 'high' | 'medium' | 'info';
  title: string;
  evidence: string;
  detectedAt: string;
  suggestedAction: string;
  source: string;
}

export interface AlertThresholdsConfig {
  clickDeclinePctThreshold: number;       // e.g. 25 (%)
  impressionDeclinePctThreshold: number;  // e.g. 30 (%)
  ctrDeclinePctPointsThreshold: number;   // e.g. 1.5 (% points)
  http5xxCountThreshold: number;          // e.g. 20
  blockedBotSpikeCountThreshold: number;  // e.g. 250
  auditCrawlMaxUrlsPerRun: number;        // e.g. 25
  auditCrawlDelayMs: number;              // e.g. 250
}

export interface SyncLogEntry {
  id: string;
  provider: ConnectorProvider | 'technical_crawler' | 'all';
  status: 'success' | 'partial' | 'failed' | 'skipped_unconfigured';
  startedAt: string;
  completedAt: string;
  recordsSynced: number;
  message: string;
  triggeredBy: string;
}

export interface SearchIntelligenceOverviewPayload {
  reportingPeriod: {
    preset: DateRangePreset;
    startDate: string;
    endDate: string;
  };
  storageMode: 'supabase' | 'runtime_memory_fallback';
  migrationNotice?: string;
  connectors: ConnectorStatusSummary[];
  google: {
    provenance: MetricProvenance;
    totals: {
      clicks: number | null;
      impressions: number | null;
      ctr: number | null;
      position: number | null;
    };
    dailySeries: DailySearchPoint[];
    topQueries: SearchQueryRow[];
    topPages: SearchPageRow[];
  };
  bing: {
    provenance: MetricProvenance;
    totals: {
      clicks: number | null;
      impressions: number | null;
      avgPosition: number | null;
    };
    dailySeries: DailySearchPoint[];
    topQueries: SearchQueryRow[];
    topPages: SearchPageRow[];
  };
  websiteGa4: Ga4PerformanceSnapshot;
  brand: {
    provenance: MetricProvenance;
    brandedClicks: number | null;
    brandedImpressions: number | null;
    brandedCtr: number | null;
    brandedGrowthPct: number | null;
    nonBrandedClicks: number | null;
    nonBrandedImpressions: number | null;
  };
  security: CloudflareSecuritySnapshot;
  topDivisions: {
    divisionSlug: string;
    divisionName: string;
    clicks: number | null;
    impressions: number | null;
    pageCount: number;
  }[];
  topProducts: {
    productSlug: string;
    productName: string;
    path: string;
    clicks: number | null;
    impressions: number | null;
    ctr: number | null;
    position: number | null;
  }[];
  recentSeoAlerts: IntelligenceAlert[];
  recentSecurityAlerts: IntelligenceAlert[];
  syncLogs: SyncLogEntry[];
}
