/**
 * UNIKORN360 Search & Brand Intelligence — Authenticated Frontend API Client
 *
 * Strictly uses the verified Supabase admin session Bearer token in memory.
 * Never reads or writes external provider secrets in browser code or localStorage.
 */

import { servicesDb } from '../lib/supabase';
import {
  AlertThresholdsConfig,
  AiCitationEvidenceRecord,
  AutocompleteDevice,
  AutocompleteObservationCategory,
  AutocompleteObservationRecord,
  AutocompletePersonalizationCondition,
  BrandEntityProfile,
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
  ContentOpportunityItem,
  DateRangeSelection,
  Ga4PerformanceSnapshot,
  SearchIntelligenceOverviewPayload,
  SyncLogEntry,
  TechnicalSeoAuditReport,
  UrlInspectionRecord
} from '../types/searchIntelligence';
import type { OfficialSocialProfileSlot } from '../data/brandIdentityData';
import type { ReportExportType } from '../lib/searchIntelligenceEngines';

const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

function buildUrl(path: string, params?: Record<string, string | undefined | null>): string {
  const qs = new URLSearchParams();
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v));
      }
    }
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return `${API_BASE}/api/admin/search-intelligence${path}${suffix}`;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await servicesDb.getAccessToken();
  if (!token) {
    throw new Error('Administrator session expired. Please sign in again.');
  }
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

async function apiJson<T>(
  path: string,
  options: {
    method?: string;
    params?: Record<string, string | undefined | null>;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(buildUrl(path, options.params), {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });
  const payload = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

function rangeParams(range: DateRangeSelection) {
  return {
    preset: range.preset,
    startDate: range.preset === 'custom' ? range.startDate : undefined,
    endDate: range.preset === 'custom' ? range.endDate : undefined
  };
}

export const searchIntelligenceService = {
  getOverview(range: DateRangeSelection) {
    return apiJson<SearchIntelligenceOverviewPayload>('/overview', { params: rangeParams(range) });
  },

  getGooglePerformance(range: DateRangeSelection) {
    return apiJson<any>('/google/performance', { params: rangeParams(range) });
  },

  inspectGoogleUrl(url: string) {
    return apiJson<{ inspection: UrlInspectionRecord; recentInspections: UrlInspectionRecord[] }>(
      '/google/url-inspection',
      { method: 'POST', body: { url } }
    );
  },

  getBingPerformance(range: DateRangeSelection) {
    return apiJson<any>('/bing/performance', { params: rangeParams(range) });
  },

  getBrandOverview(range: DateRangeSelection) {
    return apiJson<any>('/brand/overview', { params: rangeParams(range) });
  },

  addBrandKeyword(payload: {
    pattern: string;
    matchType: 'exact' | 'contains' | 'regex';
    category?: BrandKeywordCategory;
    groupName: string;
    notes?: string;
  }) {
    return apiJson<{ keyword: BrandKeywordRule; keywords: BrandKeywordRule[] }>('/brand/keywords', {
      method: 'POST',
      body: payload
    });
  },

  deleteBrandKeyword(id: string) {
    return apiJson<{ deleted: string; keywords: BrandKeywordRule[] }>('/brand/keywords', {
      method: 'DELETE',
      params: { id }
    });
  },

  addBrandMention(payload: {
    category: BrandEvidenceCategory;
    title: string;
    platform: string;
    evidenceUrl: string;
    observedDate: string;
    classification?: BrandEvidenceClassification;
    severity?: BrandEvidenceSeverity;
    archiveReference?: string;
    resolutionStatus?: BrandEvidenceResolutionStatus;
    notes: string;
  }) {
    return apiJson<{ mention: BrandMentionRecord; mentions: BrandMentionRecord[] }>('/brand/mentions', {
      method: 'POST',
      body: payload
    });
  },

  updateBrandMention(payload: {
    id: string;
    classification?: BrandEvidenceClassification;
    severity?: BrandEvidenceSeverity;
    archiveReference?: string;
    resolutionStatus?: BrandEvidenceResolutionStatus;
    notes?: string;
  }) {
    return apiJson<{ mention: BrandMentionRecord; mentions: BrandMentionRecord[] }>('/brand/mentions', {
      method: 'PATCH',
      body: payload
    });
  },

  deleteBrandMention(id: string) {
    return apiJson<{ deleted: string; mentions: BrandMentionRecord[] }>('/brand/mentions', {
      method: 'DELETE',
      params: { id }
    });
  },

  updateBrandSocialProfile(payload: {
    id: OfficialSocialProfileSlot['id'];
    url: string | null;
    handleDisplay?: string | null;
  }) {
    return apiJson<{
      slot: OfficialSocialProfileSlot;
      socialProfiles: OfficialSocialProfileSlot[];
      entityProfile: BrandEntityProfile;
    }>('/brand/social-profiles', {
      method: 'PATCH',
      body: payload
    });
  },

  updateBrandIpChecklist(completedIds: string[]) {
    return apiJson<{ ipChecklistIds: string[] }>('/brand/ip-checklist', {
      method: 'PATCH',
      body: { completedIds }
    });
  },

  getAutocompleteObservations() {
    return apiJson<{
      observations: AutocompleteObservationRecord[];
      suggestedPrefixes: string[];
    }>('/brand/autocomplete');
  },

  addAutocompleteObservation(payload: {
    prefix: string;
    displayedSuggestion: string;
    position: number;
    country: string;
    language: string;
    device: AutocompleteDevice;
    personalizationCondition: AutocompletePersonalizationCondition;
    observedDate: string;
    screenshotReference?: string;
    observationCategory: AutocompleteObservationCategory;
    notes: string;
  }) {
    return apiJson<{
      observation: AutocompleteObservationRecord;
      observations: AutocompleteObservationRecord[];
    }>('/brand/autocomplete', {
      method: 'POST',
      body: payload
    });
  },

  deleteAutocompleteObservation(id: string) {
    return apiJson<{
      deleted: string;
      observations: AutocompleteObservationRecord[];
    }>('/brand/autocomplete', {
      method: 'DELETE',
      params: { id }
    });
  },

  getAiCrawlers(range: DateRangeSelection) {
    return apiJson<any>('/ai-crawlers', { params: rangeParams(range) });
  },

  addAiCitation(payload: {
    platform: string;
    searchQuestion: string;
    brandMentioned: boolean;
    citationUrl: string;
    dateChecked: string;
    evidenceReference: string;
    notes: string;
  }) {
    return apiJson<{ citation: AiCitationEvidenceRecord; citations: AiCitationEvidenceRecord[] }>(
      '/ai-citations',
      { method: 'POST', body: payload }
    );
  },

  deleteAiCitation(id: string) {
    return apiJson<{ deleted: string; citations: AiCitationEvidenceRecord[] }>('/ai-citations', {
      method: 'DELETE',
      params: { id }
    });
  },

  getCloudflareAnalytics(range: DateRangeSelection) {
    return apiJson<CloudflareSecuritySnapshot>('/cloudflare/analytics', { params: rangeParams(range) });
  },

  getContentOpportunities(range: DateRangeSelection) {
    return apiJson<{
      provenance: any;
      totalCanonicalUrls: number;
      flaggedPagesCount: number;
      items: ContentOpportunityItem[];
    }>('/content/opportunities', { params: rangeParams(range) });
  },

  getTechnicalAudit() {
    return apiJson<{
      latestAudit: TechnicalSeoAuditReport | null;
      totalCanonicalUrls: number;
      crawlConfig: { maxUrlsPerRun: number; delayMs: number };
    }>('/technical-audit');
  },

  runTechnicalAudit(maxUrls?: number) {
    return apiJson<{ latestAudit: TechnicalSeoAuditReport }>('/technical-audit', {
      method: 'POST',
      body: { maxUrls }
    });
  },

  getGa4Performance(range: DateRangeSelection) {
    return apiJson<Ga4PerformanceSnapshot>('/ga4/performance', { params: rangeParams(range) });
  },

  getIntegrations() {
    return apiJson<{
      role: string;
      canManageSettings: boolean;
      callbackUrl: string;
      encryptionVaultReady: boolean;
      connectors: ConnectorStatusSummary[];
      syncLogs: SyncLogEntry[];
      scheduledSyncNote: string;
    }>('/integrations');
  },

  getGoogleOAuthUrl(includeGa4 = false) {
    return apiJson<{ url: string; redirectUri: string }>('/oauth/google/url', {
      params: { includeGa4: includeGa4 ? 'true' : 'false' }
    });
  },

  configureIntegration(payload: {
    provider: ConnectorProvider;
    propertyOrSite?: string;
    apiKey?: string;
    apiToken?: string;
    zoneId?: string;
  }) {
    return apiJson<{ success: boolean; connectors: ConnectorStatusSummary[] }>('/integrations/configure', {
      method: 'POST',
      body: payload
    });
  },

  testIntegration(provider: ConnectorProvider) {
    return apiJson<{ testResult: SyncLogEntry; connectors: ConnectorStatusSummary[] }>('/integrations/test', {
      method: 'POST',
      body: { provider }
    });
  },

  disconnectIntegration(provider: ConnectorProvider) {
    return apiJson<{ success: boolean; connectors: ConnectorStatusSummary[] }>('/integrations/disconnect', {
      method: 'POST',
      body: { provider }
    });
  },

  triggerSync(provider: ConnectorProvider | 'all', range: DateRangeSelection) {
    return apiJson<{ results: SyncLogEntry[]; connectors: ConnectorStatusSummary[] }>('/sync', {
      method: 'POST',
      body: {
        provider,
        ...rangeParams(range)
      }
    });
  },

  getSettings() {
    return apiJson<{ thresholds: AlertThresholdsConfig; canEdit: boolean }>('/settings');
  },

  updateSettings(thresholds: Partial<AlertThresholdsConfig>) {
    return apiJson<{ thresholds: AlertThresholdsConfig }>('/settings', {
      method: 'PATCH',
      body: thresholds
    });
  },

  async downloadCsvReport(type: ReportExportType, range: DateRangeSelection): Promise<void> {
    const token = await servicesDb.getAccessToken();
    if (!token) throw new Error('Administrator session expired. Please sign in again.');
    const res = await fetch(buildUrl('/reports/export', { type, ...rangeParams(range) }), {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.error || `CSV export failed (${res.status})`);
    }
    const blob = await res.blob();
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="([^"]+)"/);
    const filename = match?.[1] || `unikorn360-${type}.csv`;
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  }
};
