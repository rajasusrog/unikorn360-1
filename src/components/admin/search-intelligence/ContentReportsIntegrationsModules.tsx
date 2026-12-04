import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Printer,
  RefreshCw,
  Save,
  Sliders,
  Unplug
} from 'lucide-react';
import {
  AlertThresholdsConfig,
  ConnectorProvider,
  ConnectorStatusSummary,
  ContentOpportunityItem,
  DateRangeSelection,
  Ga4PerformanceSnapshot,
  SyncLogEntry
} from '../../../types/searchIntelligence';
import type { ReportExportType } from '../../../lib/searchIntelligenceEngines';
import { searchIntelligenceService } from '../../../services/searchIntelligenceService';
import {
  DataTable,
  formatNumber,
  formatPercent,
  formatPosition,
  formatTimestamp,
  MetricCard,
  NoticeBanner,
  ProvenanceBar,
  StateIndicator
} from './SearchIntelPrimitives';

// ============================================================================
// 8. CONTENT INTELLIGENCE MODULE
// ============================================================================

export const ContentIntelligenceModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
}> = ({ range, refreshTick }) => {
  const [items, setItems] = useState<ContentOpportunityItem[]>([]);
  const [provenance, setProvenance] = useState<any>(null);
  const [filterCat, setFilterCat] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    searchIntelligenceService
      .getContentOpportunities(range)
      .then((res) => {
        setItems(res.items);
        setProvenance(res.provenance);
      })
      .catch((e) => setError(e?.message || 'Failed to load Content Intelligence.'))
      .finally(() => setLoading(false));
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  if (loading) return <div className="p-8 text-center text-xs text-slate-400">Analyzing canonical sitemap inventory &amp; content opportunities...</div>;
  if (error) return <NoticeBanner tone="danger" title="Content Intelligence Error" message={error} />;

  const visibleItems =
    filterCat === 'all'
      ? items
      : filterCat === 'flagged'
        ? items.filter((i) => i.opportunities.length > 0)
        : items.filter((i) => i.opportunities.some((o) => o.category === filterCat));

  return (
    <div className="space-y-6">
      {provenance && <ProvenanceBar provenance={provenance} />}

      <NoticeBanner
        tone="info"
        title="Evidence-Backed Editorial Recommendations (Read-Only)"
        message="All 73 public canonical sitemap URLs are mapped to their division and page type. Opportunity classifications trigger strictly from retrieved Search Console, GA4, and Technical Audit evidence — published pages are never automatically modified."
      />

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: `All Canonical Pages (${items.length})` },
          { id: 'flagged', label: `Flagged Opportunities (${items.filter((i) => i.opportunities.length > 0).length})` },
          { id: 'high_impressions_low_ctr', label: 'High Impr + Low CTR' },
          { id: 'position_8_to_20', label: 'Position 8–20 Striking Distance' },
          { id: 'declining_performance', label: 'Declining Performance' },
          { id: 'low_impressions', label: 'Low Impressions' },
          { id: 'high_traffic_low_conversions', label: 'High Traffic + Low Conversions' }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterCat(f.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              filterCat === f.id
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-[#0B162C] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <DataTable
        title="Page-Level Content Performance & Opportunities"
        rows={visibleItems}
        searchExtractor={(r) => `${r.path} ${r.pageTitle} ${r.divisionName} ${r.pageType}`}
        searchPlaceholder="Search canonical pages, titles, or divisions..."
        pageSize={12}
        columns={[
          {
            key: 'page',
            label: 'Canonical Page',
            sortValue: (r) => r.path,
            render: (r) => (
              <div className="max-w-xs">
                <div className="font-mono text-cyan-300 truncate">{r.path}</div>
                <div className="text-[11px] text-slate-400 truncate">{r.pageTitle}</div>
              </div>
            )
          },
          {
            key: 'div',
            label: 'Division / Type',
            sortValue: (r) => r.divisionName,
            render: (r) => (
              <div>
                <div className="text-white text-[11px] font-medium">{r.divisionName}</div>
                <div className="text-[10px] text-slate-500">{r.pageType}</div>
              </div>
            )
          },
          { key: 'clicks', label: 'Clicks', align: 'right', sortValue: (r) => r.clicks ?? -1, render: (r) => formatNumber(r.clicks) },
          { key: 'impr', label: 'Impr.', align: 'right', sortValue: (r) => r.impressions ?? -1, render: (r) => formatNumber(r.impressions) },
          { key: 'ctr', label: 'CTR', align: 'right', sortValue: (r) => r.ctr ?? -1, render: (r) => formatPercent(r.ctr) },
          { key: 'pos', label: 'Pos', align: 'right', sortValue: (r) => r.position ?? 999, render: (r) => formatPosition(r.position) },
          {
            key: 'health',
            label: 'HTTP / Canonical',
            render: (r) => (
              <span className="font-mono text-[10px] text-slate-300">
                {r.httpStatus ?? 'Unchecked'} / {r.canonicalStatus}
              </span>
            )
          },
          {
            key: 'opp',
            label: 'Opportunity & Action',
            render: (r) =>
              r.opportunities.length === 0 ? (
                <span className="text-[11px] text-slate-500">No flag</span>
              ) : (
                <div className="space-y-1 max-w-xs">
                  {r.opportunities.slice(0, 2).map((o, idx) => (
                    <div key={idx} className="text-[11px]">
                      <span className="font-bold text-amber-300">{o.summary}:</span>{' '}
                      <span className="text-slate-300">{o.recommendedAction}</span>
                    </div>
                  ))}
                </div>
              )
          }
        ]}
      />
    </div>
  );
};

// ============================================================================
// 9. REPORTS, EXPORTS & OPTIONAL GA4 MODULE
// ============================================================================

export const ReportsModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
}> = ({ range, refreshTick }) => {
  const [ga4, setGa4] = useState<Ga4PerformanceSnapshot | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [exportErr, setExportErr] = useState('');

  useEffect(() => {
    searchIntelligenceService
      .getGa4Performance(range)
      .then((res) => setGa4(res))
      .catch(() => null);
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  const reports: Array<{ id: ReportExportType; title: string; desc: string; source: string }> = [
    { id: 'executive-seo', title: 'Executive SEO Report', desc: 'Daily Google and Bing clicks, impressions, CTR, and average positions for the selected window.', source: 'GSC + Bing REST' },
    { id: 'google-performance', title: 'Google Performance Report', desc: 'Query-level clicks, impressions, CTR, position, and branded classification.', source: 'Google Search Console' },
    { id: 'bing-performance', title: 'Bing Performance Report', desc: 'Bing Webmaster REST API keyword performance and branded tags.', source: 'Bing Webmaster REST' },
    { id: 'brand-authority', title: 'Brand Authority Report', desc: 'Branded, approved-variation, and isolated spelling/historical confusion queries across Google and Bing with rule attribution.', source: 'Brand Classifier' },
    { id: 'brand-evidence', title: 'Brand Defence Evidence Dossier', desc: 'Timestamped brand confusion, impersonation, SERP ownership, and IP proof register (Categories A–E).', source: 'Evidence Register' },
    { id: 'autocomplete-observations', title: 'Manual Autocomplete Observations', desc: 'Point-in-time administrator observations of Google search prefixes and spelling-confusion suggestions (non-automated manual log).', source: 'Manual Observation Log' },
    { id: 'technical-seo-audit', title: 'Technical SEO Audit Report', desc: 'All detected Critical, High, Medium, and Improvement sitemap audit issues.', source: 'Technical Crawler' },
    { id: 'ai-crawler-activity', title: 'AI Crawler Activity Report', desc: '6-category AI search, retrieval, training, and search bot access events.', source: 'Cloudflare GraphQL' },
    { id: 'security-intelligence', title: 'Security Intelligence Report', desc: 'Daily Cloudflare HTTP volume, cache hits, bandwidth, threats, 4xx, and 5xx.', source: 'Cloudflare GraphQL' },
    { id: 'monthly-bi', title: 'Monthly Business Intelligence Report', desc: 'Canonical URL inventory joined with GSC, GA4 sessions, conversions, and top opportunity.', source: 'GSC + GA4 + Sitemap' }
  ];

  const handleDownload = async (type: ReportExportType) => {
    setDownloading(type);
    setExportErr('');
    try {
      await searchIntelligenceService.downloadCsvReport(type, range);
    } catch (err: any) {
      setExportErr(err?.message || 'CSV export failed.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            Protected Enterprise CSV &amp; Print/PDF Exports
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Every CSV export requires verified admin authentication and neutralizes spreadsheet formula injection (=, +, -, @) per RFC 4180.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 bg-[#071122] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-cyan-400" />
          Print / Save PDF View
        </button>
      </div>

      {exportErr && <NoticeBanner tone="danger" title="Export Error" message={exportErr} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((rep) => (
          <div key={rep.id} className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{rep.title}</h3>
                <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
                  {rep.source}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{rep.desc}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
              <span className="text-[10px] font-mono text-slate-500">
                {range.startDate} → {range.endDate}
              </span>
              <button
                type="button"
                disabled={downloading === rep.id}
                onClick={() => handleDownload(rep.id)}
                className="px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {downloading === rep.id ? 'Generating...' : 'Download CSV'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Optional GA4 Summary Panel */}
      {ga4 && (
        <div className="space-y-3">
          <ProvenanceBar provenance={ga4.provenance} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <MetricCard label="GA4 Organic Sessions" value={formatNumber(ga4.totals.organicSessions)} source="GA4 Data API v1beta" state={ga4.provenance.state} accent="cyan" />
            <MetricCard label="GA4 Organic Users" value={formatNumber(ga4.totals.organicUsers)} source="GA4 Data API v1beta" state={ga4.provenance.state} accent="cyan" />
            <MetricCard label="Engagement Rate" value={formatPercent(ga4.totals.engagementRate)} source="GA4 Data API v1beta" state={ga4.provenance.state} accent="emerald" />
            <MetricCard label="Organic Key Events" value={formatNumber(ga4.totals.keyEvents)} sublabel={`Conv. Rate: ${formatPercent(ga4.totals.conversionRate)}`} source="GA4 Data API v1beta" state={ga4.provenance.state} accent="emerald" />
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 10. INTEGRATIONS & SETTINGS MODULE (Superadmin Management + Audit Logs)
// ============================================================================

export const IntegrationsSettingsModule: React.FC<{
  onConnectedChange: () => void;
}> = ({ onConnectedChange }) => {
  const [info, setInfo] = useState<{
    role: string;
    canManageSettings: boolean;
    callbackUrl: string;
    encryptionVaultReady: boolean;
    connectors: ConnectorStatusSummary[];
    syncLogs: SyncLogEntry[];
    scheduledSyncNote: string;
  } | null>(null);
  const [thresholds, setThresholds] = useState<AlertThresholdsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: 'info' | 'warning' | 'danger'; text: string } | null>(null);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  // Vault credential inputs (never prefilled from server; write-only)
  const [bingKey, setBingKey] = useState('');
  const [bingSite, setBingSite] = useState('https://www.unikorn360.com/');
  const [cfToken, setCfToken] = useState('');
  const [cfZone, setCfZone] = useState('');
  const [ga4PropId, setGa4PropId] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [intRes, setRes] = await Promise.all([
        searchIntelligenceService.getIntegrations(),
        searchIntelligenceService.getSettings()
      ]);
      setInfo(intRes);
      setThresholds(setRes.thresholds);
    } catch (e: any) {
      setFeedback({ tone: 'danger', text: e?.message || 'Failed to load integration settings.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Listen for OAuth popup completion via postMessage
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'UNIKORN_SI_OAUTH_COMPLETE') {
        setFeedback({
          tone: event.data.success ? 'info' : 'danger',
          text: event.data.message || (event.data.success ? 'Google OAuth completed.' : 'Google OAuth failed.')
        });
        loadAll();
        onConnectedChange();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onConnectedChange]);

  const handleGoogleOAuth = async (includeGa4: boolean) => {
    setBusyProvider(includeGa4 ? 'google_analytics_4' : 'google_search_console');
    setFeedback(null);
    try {
      const { url } = await searchIntelligenceService.getGoogleOAuthUrl(includeGa4);
      const popup = window.open(url, 'unikorn360_google_oauth', 'width=600,height=720');
      if (!popup) {
        setFeedback({
          tone: 'warning',
          text: 'Browser blocked the OAuth popup window. Allow popups for this admin console and try again.'
        });
      }
    } catch (e: any) {
      setFeedback({ tone: 'danger', text: e?.message || 'Could not initiate Google OAuth.' });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleTest = async (provider: ConnectorProvider) => {
    setBusyProvider(provider);
    setFeedback(null);
    try {
      const res = await searchIntelligenceService.testIntegration(provider);
      setInfo((prev) => (prev ? { ...prev, connectors: res.connectors } : prev));
      setFeedback({
        tone: res.testResult.status === 'failed' ? 'danger' : res.testResult.status === 'skipped_unconfigured' ? 'warning' : 'info',
        text: `${provider}: ${res.testResult.message}`
      });
      onConnectedChange();
    } catch (e: any) {
      setFeedback({ tone: 'danger', text: e?.message || 'Connection test failed.' });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleDisconnect = async (provider: ConnectorProvider) => {
    setBusyProvider(provider);
    setFeedback(null);
    try {
      const res = await searchIntelligenceService.disconnectIntegration(provider);
      setInfo((prev) => (prev ? { ...prev, connectors: res.connectors } : prev));
      setFeedback({ tone: 'info', text: `Disconnected vault credentials for ${provider}.` });
      onConnectedChange();
    } catch (e: any) {
      setFeedback({ tone: 'danger', text: e?.message || 'Disconnect failed.' });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSaveVault = async (
    provider: ConnectorProvider,
    payload: { propertyOrSite?: string; apiKey?: string; apiToken?: string; zoneId?: string }
  ) => {
    setBusyProvider(provider);
    setFeedback(null);
    try {
      const res = await searchIntelligenceService.configureIntegration({ provider, ...payload });
      setInfo((prev) => (prev ? { ...prev, connectors: res.connectors } : prev));
      setBingKey('');
      setCfToken('');
      setFeedback({ tone: 'info', text: `Encrypted credentials saved securely in server vault for ${provider}.` });
      onConnectedChange();
    } catch (e: any) {
      setFeedback({ tone: 'danger', text: e?.message || 'Failed to save credentials.' });
    } finally {
      setBusyProvider(null);
    }
  };

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thresholds) return;
    setFeedback(null);
    try {
      const res = await searchIntelligenceService.updateSettings(thresholds);
      setThresholds(res.thresholds);
      setFeedback({ tone: 'info', text: 'Alerting and technical crawl thresholds saved.' });
    } catch (err: any) {
      setFeedback({ tone: 'danger', text: err?.message || 'Failed to save settings.' });
    }
  };

  if (loading || !info) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading Integration Centre &amp; Settings...</div>;
  }

  return (
    <div className="space-y-6">
      {feedback && <NoticeBanner tone={feedback.tone} title="Integration Centre" message={feedback.text} />}

      {!info.canManageSettings && (
        <NoticeBanner
          tone="warning"
          title="Superadmin Authorization Required for Settings"
          message={`You are signed in as "${info.role}". Viewing connector statuses and triggering data syncs is enabled, while connecting OAuth accounts, storing vault keys, and changing alert thresholds are restricted server-side to Superadmin.`}
        />
      )}

      {/* OAuth Callback & Security Vault Status */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-400" />
            Server Secret Architecture &amp; OAuth 2.0 Redirect URI
          </h2>
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${info.encryptionVaultReady ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'}`}>
            {info.encryptionVaultReady ? 'AES-256-GCM VAULT READY' : 'SET SEARCH_INTELLIGENCE_ENCRYPTION_KEY'}
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Add this exact Authorized Redirect URI in your Google Cloud Console OAuth 2.0 Web Client. Secrets are stored strictly in Cloudflare Pages / Server environment variables or AES-256-GCM encrypted Supabase vault records — never in browser code or localStorage.
        </p>
        <div className="flex items-center gap-2 bg-[#071122] border border-slate-800 rounded-lg px-3 py-2">
          <code className="text-xs font-mono text-cyan-300 flex-1 truncate">{info.callbackUrl}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(info.callbackUrl);
              setCopiedUri(true);
              setTimeout(() => setCopiedUri(false), 2000);
            }}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] rounded flex items-center gap-1 cursor-pointer"
          >
            {copiedUri ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedUri ? 'Copied' : 'Copy URI'}
          </button>
        </div>
        <p className="text-[11px] text-slate-500">{info.scheduledSyncNote}</p>
      </div>

      {/* 4 Connector Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {info.connectors.map((c) => (
          <div key={c.provider} className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{c.label}</h3>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    Target: {c.propertyOrSite || 'Not configured'} • Source: {c.credentialSource}
                  </p>
                </div>
                <StateIndicator
                  state={c.connectionState === 'connected' ? 'live' : c.connectionState === 'error' ? 'unavailable' : 'unconfigured'}
                  label={c.connectionState.toUpperCase()}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#071122] border border-slate-800 rounded-lg p-2.5">
                <div>
                  <span className="text-slate-500 block">Last Successful Sync</span>
                  <span className="font-mono text-slate-200">{formatTimestamp(c.lastSuccessfulSyncAt)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Last Attempt</span>
                  <span className="font-mono text-slate-200">{formatTimestamp(c.lastAttemptedSyncAt)}</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400">
                <span className="text-slate-500">Scopes: </span>
                <span className="font-mono text-cyan-300">{c.scopes.join(', ')}</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {c.requiredEnvVars.map((envVar) => (
                  <code key={envVar} className="px-1.5 py-0.5 bg-[#071122] border border-slate-800 rounded text-[10px] font-mono text-slate-300">
                    {envVar}
                  </code>
                ))}
              </div>

              {c.lastError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-lg text-[11px] text-rose-200">
                  {c.lastError}
                </div>
              )}

              {c.limitationsNote && <p className="text-[11px] text-slate-500">{c.limitationsNote}</p>}

              {/* Inline Superadmin Vault Forms for Bing, Cloudflare, GA4 Property ID */}
              {info.canManageSettings && c.provider === 'bing_webmaster' && (
                <div className="pt-2 space-y-2 border-t border-slate-800/70">
                  <input
                    type="password"
                    value={bingKey}
                    onChange={(e) => setBingKey(e.target.value)}
                    placeholder="Bing Webmaster REST API Key (encrypted in server vault)"
                    className="w-full px-3 py-1.5 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
                  />
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={bingSite}
                      onChange={(e) => setBingSite(e.target.value)}
                      placeholder="https://www.unikorn360.com/"
                      className="flex-1 px-3 py-1.5 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
                    />
                    <button
                      type="button"
                      disabled={busyProvider === c.provider || !bingKey.trim()}
                      onClick={() => handleSaveVault('bing_webmaster', { apiKey: bingKey, propertyOrSite: bingSite })}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg disabled:opacity-40 cursor-pointer"
                    >
                      Save Key
                    </button>
                  </div>
                </div>
              )}

              {info.canManageSettings && c.provider === 'cloudflare_analytics' && (
                <div className="pt-2 space-y-2 border-t border-slate-800/70">
                  <input
                    type="password"
                    value={cfToken}
                    onChange={(e) => setCfToken(e.target.value)}
                    placeholder="Cloudflare Read-Only API Token (encrypted in vault)"
                    className="w-full px-3 py-1.5 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cfZone}
                      onChange={(e) => setCfZone(e.target.value)}
                      placeholder="Cloudflare Zone ID"
                      className="flex-1 px-3 py-1.5 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
                    />
                    <button
                      type="button"
                      disabled={busyProvider === c.provider || !cfToken.trim() || !cfZone.trim()}
                      onClick={() => handleSaveVault('cloudflare_analytics', { apiToken: cfToken, zoneId: cfZone })}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg disabled:opacity-40 cursor-pointer"
                    >
                      Save Token
                    </button>
                  </div>
                </div>
              )}

              {info.canManageSettings && c.provider === 'google_analytics_4' && (
                <div className="pt-2 flex gap-2 border-t border-slate-800/70">
                  <input
                    type="text"
                    value={ga4PropId}
                    onChange={(e) => setGa4PropId(e.target.value)}
                    placeholder="GA4 Numeric Property ID (e.g. 412345678)"
                    className="flex-1 px-3 py-1.5 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    disabled={busyProvider === c.provider || !ga4PropId.trim()}
                    onClick={() => handleSaveVault('google_analytics_4', { propertyOrSite: ga4PropId })}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    Save ID
                  </button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
              <a
                href={c.setupDocsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-slate-400 hover:text-cyan-300 flex items-center gap-1"
              >
                Official Docs <ExternalLink className="w-3 h-3" />
              </a>

              {info.canManageSettings && (
                <div className="flex items-center gap-2">
                  {(c.provider === 'google_search_console' || c.provider === 'google_analytics_4') && (
                    <button
                      type="button"
                      disabled={busyProvider === c.provider}
                      onClick={() => handleGoogleOAuth(c.provider === 'google_analytics_4')}
                      className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {c.connectionState === 'connected' ? 'Reconnect OAuth' : 'Connect OAuth'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyProvider === c.provider}
                    onClick={() => handleTest(c.provider)}
                    className="px-3 py-1.5 bg-[#071122] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${busyProvider === c.provider ? 'animate-spin' : ''}`} />
                    Test
                  </button>
                  <button
                    type="button"
                    disabled={busyProvider === c.provider}
                    onClick={() => handleDisconnect(c.provider)}
                    className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Unplug className="w-3 h-3" /> Disconnect
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Configurable Alerting & Crawler Thresholds */}
      {thresholds && (
        <form onSubmit={handleSaveThresholds} className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              Alert Thresholds &amp; Technical Crawl Rate Limits
            </h3>
            {info.canManageSettings && (
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save Thresholds
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400 block">Click Decline Alert (%)</span>
              <input
                type="number"
                disabled={!info.canManageSettings}
                value={thresholds.clickDeclinePctThreshold}
                onChange={(e) => setThresholds({ ...thresholds, clickDeclinePctThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-white font-mono disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">Impression Drop Alert (%)</span>
              <input
                type="number"
                disabled={!info.canManageSettings}
                value={thresholds.impressionDeclinePctThreshold}
                onChange={(e) => setThresholds({ ...thresholds, impressionDeclinePctThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-white font-mono disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">HTTP 5xx Spike Count</span>
              <input
                type="number"
                disabled={!info.canManageSettings}
                value={thresholds.http5xxCountThreshold}
                onChange={(e) => setThresholds({ ...thresholds, http5xxCountThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-white font-mono disabled:opacity-60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">Blocked Bot Spike Count</span>
              <input
                type="number"
                disabled={!info.canManageSettings}
                value={thresholds.blockedBotSpikeCountThreshold}
                onChange={(e) => setThresholds({ ...thresholds, blockedBotSpikeCountThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-white font-mono disabled:opacity-60"
              />
            </label>
          </div>
        </form>
      )}

      {/* Sync Audit Logs */}
      <DataTable
        title="Synchronization Audit Log"
        rows={info.syncLogs}
        pageSize={10}
        emptyMessage="No synchronization runs recorded yet."
        columns={[
          { key: 'prov', label: 'Connector', render: (r) => <span className="font-mono text-cyan-300">{r.provider}</span> },
          {
            key: 'status',
            label: 'Status',
            render: (r) => (
              <span
                className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded ${
                  r.status === 'success'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : r.status === 'failed'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {r.status}
              </span>
            )
          },
          { key: 'msg', label: 'Details', render: (r) => <span className="text-slate-300">{r.message}</span> },
          { key: 'rec', label: 'Records', align: 'right', render: (r) => formatNumber(r.recordsSynced) },
          { key: 'by', label: 'Triggered By', render: (r) => <span className="text-slate-400">{r.triggeredBy}</span> },
          { key: 'at', label: 'Completed', render: (r) => formatTimestamp(r.completedAt) }
        ]}
      />
    </div>
  );
};
