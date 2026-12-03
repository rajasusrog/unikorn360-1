import React, { useEffect, useState } from 'react';
import { Globe, Play, RefreshCw, SearchCheck } from 'lucide-react';
import {
  DateRangeSelection,
  TechnicalSeoAuditReport,
  UrlInspectionRecord
} from '../../../types/searchIntelligence';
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
  TrendLineChart,
  UnconfiguredPanel
} from './SearchIntelPrimitives';

// ============================================================================
// 2. GOOGLE SEARCH INTELLIGENCE MODULE
// ============================================================================

export const GoogleSearchModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
  onGoToIntegrations: () => void;
}> = ({ range, refreshTick, onGoToIntegrations }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inspectUrlInput, setInspectUrlInput] = useState('https://www.unikorn360.com/');
  const [inspecting, setInspecting] = useState(false);
  const [inspectError, setInspectError] = useState('');
  const [latestInspection, setLatestInspection] = useState<UrlInspectionRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    searchIntelligenceService
      .getGooglePerformance(range)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((e) => {
        if (active) setError(e?.message || 'Failed to load Google Search Console report.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    setInspecting(true);
    setInspectError('');
    try {
      const res = await searchIntelligenceService.inspectGoogleUrl(inspectUrlInput);
      setLatestInspection(res.inspection);
      setData((prev: any) => (prev ? { ...prev, recentInspections: res.recentInspections } : prev));
    } catch (err: any) {
      setInspectError(err?.message || 'URL inspection failed.');
    } finally {
      setInspecting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading Google Search Console intelligence...</div>;
  }
  if (error) {
    return <NoticeBanner tone="danger" title="Google Search Console Error" message={error} />;
  }
  if (!data) return null;

  const isUnconfigured = data.provenance?.state === 'unconfigured';

  return (
    <div className="space-y-6">
      <ProvenanceBar provenance={data.provenance} />

      {isUnconfigured && (
        <UnconfiguredPanel
          title="Google Search Console Not Connected"
          description="Authenticate server-side using Google OAuth 2.0 (minimum scope: webmasters.readonly) to stream Search Performance, Queries, Landing Pages, Countries, Devices, Sitemaps, and live URL Inspection."
          requiredVars={[
            'GOOGLE_OAUTH_CLIENT_ID',
            'GOOGLE_OAUTH_CLIENT_SECRET',
            'SEARCH_INTELLIGENCE_ENCRYPTION_KEY'
          ]}
          onGoToIntegrations={onGoToIntegrations}
        />
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          label="Total Clicks"
          value={formatNumber(data.totals?.clicks)}
          source="Google Search Console API"
          state={data.provenance.state}
          accent="cyan"
        />
        <MetricCard
          label="Total Impressions"
          value={formatNumber(data.totals?.impressions)}
          source="Google Search Console API"
          state={data.provenance.state}
          accent="cyan"
        />
        <MetricCard
          label="Average CTR"
          value={formatPercent(data.totals?.ctr)}
          source="Google Search Console API"
          state={data.provenance.state}
          accent="emerald"
        />
        <MetricCard
          label="Average Position"
          value={formatPosition(data.totals?.position)}
          source="Google Search Console API"
          state={data.provenance.state}
          accent="cyan"
        />
      </div>

      {/* Daily Trend */}
      <TrendLineChart
        title="Google Organic Search Performance Trend"
        subtitle="Clicks vs. Impressions (scaled independently in tabular reports)"
        points={(data.daily || []).map((d: any) => ({ date: d.date, primary: d.clicks }))}
        primaryLabel="Google Clicks"
        emptyMessage="Connect Google Search Console and run Sync Now to populate daily Google Search trends."
      />

      {/* Search Query Intelligence */}
      <DataTable
        title="Search Query Intelligence (Branded vs. Non-Branded)"
        rows={data.queries || []}
        searchExtractor={(r: any) => `${r.query} ${r.matchedBrandRule || ''}`}
        searchPlaceholder="Search queries or brand rules..."
        emptyMessage="No Google Search query rows available for this window."
        columns={[
          {
            key: 'query',
            label: 'Search Query',
            sortValue: (r: any) => r.query,
            render: (r: any) => <span className="font-medium text-white">{r.query}</span>
          },
          {
            key: 'brand',
            label: 'Type',
            sortValue: (r: any) => (r.isBranded ? 1 : 0),
            render: (r: any) =>
              r.isBranded ? (
                <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
                  Branded
                </span>
              ) : (
                <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-slate-400">
                  Non-Branded
                </span>
              )
          },
          {
            key: 'clicks',
            label: 'Clicks',
            align: 'right',
            sortValue: (r: any) => r.clicks,
            render: (r: any) => formatNumber(r.clicks)
          },
          {
            key: 'impressions',
            label: 'Impressions',
            align: 'right',
            sortValue: (r: any) => r.impressions,
            render: (r: any) => formatNumber(r.impressions)
          },
          {
            key: 'ctr',
            label: 'CTR',
            align: 'right',
            sortValue: (r: any) => r.ctr,
            render: (r: any) => formatPercent(r.ctr)
          },
          {
            key: 'position',
            label: 'Position',
            align: 'right',
            sortValue: (r: any) => r.position,
            render: (r: any) => formatPosition(r.position)
          },
          {
            key: 'delta',
            label: 'Click Delta',
            align: 'right',
            sortValue: (r: any) => r.clicksDeltaPct ?? -9999,
            render: (r: any) =>
              r.clicksDeltaPct === null || r.clicksDeltaPct === undefined ? (
                <span className="text-slate-500">—</span>
              ) : (
                <span className={r.clicksDeltaPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {r.clicksDeltaPct >= 0 ? '+' : ''}
                  {r.clicksDeltaPct.toFixed(1)}%
                </span>
              )
          }
        ]}
      />

      {/* Landing Page Intelligence */}
      <DataTable
        title="Landing Page Intelligence"
        rows={data.pages || []}
        searchExtractor={(r: any) => r.url}
        searchPlaceholder="Filter landing URLs..."
        emptyMessage="No landing page performance rows available."
        columns={[
          {
            key: 'path',
            label: 'URL Path',
            sortValue: (r: any) => r.path,
            render: (r: any) => <span className="font-mono text-cyan-300">{r.path}</span>
          },
          {
            key: 'clicks',
            label: 'Clicks',
            align: 'right',
            sortValue: (r: any) => r.clicks,
            render: (r: any) => formatNumber(r.clicks)
          },
          {
            key: 'impressions',
            label: 'Impressions',
            align: 'right',
            sortValue: (r: any) => r.impressions,
            render: (r: any) => formatNumber(r.impressions)
          },
          {
            key: 'ctr',
            label: 'CTR',
            align: 'right',
            sortValue: (r: any) => r.ctr,
            render: (r: any) => formatPercent(r.ctr)
          },
          {
            key: 'position',
            label: 'Avg Position',
            align: 'right',
            sortValue: (r: any) => r.position,
            render: (r: any) => formatPosition(r.position)
          }
        ]}
      />

      {/* Country, Device & Search Appearance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <DataTable
          title="Device Breakdown"
          rows={data.devices || []}
          pageSize={5}
          emptyMessage="No device metrics synced."
          columns={[
            { key: 'key', label: 'Device', render: (r: any) => <span className="font-semibold text-white">{r.key}</span> },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r: any) => formatNumber(r.clicks) },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r: any) => formatPercent(r.ctr) }
          ]}
        />
        <DataTable
          title="Top Countries"
          rows={data.countries || []}
          pageSize={5}
          emptyMessage="No country metrics synced."
          columns={[
            { key: 'key', label: 'Country', render: (r: any) => <span className="font-mono uppercase text-white">{r.key}</span> },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r: any) => formatNumber(r.clicks) },
            { key: 'impressions', label: 'Impr.', align: 'right', render: (r: any) => formatNumber(r.impressions) }
          ]}
        />
        <DataTable
          title="Search Appearance"
          rows={data.searchAppearances || []}
          pageSize={5}
          emptyMessage="No eligible rich-result search appearances returned."
          columns={[
            { key: 'key', label: 'Category', render: (r: any) => <span className="font-mono text-cyan-300">{r.key}</span> },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r: any) => formatNumber(r.clicks) },
            { key: 'impressions', label: 'Impr.', align: 'right', render: (r: any) => formatNumber(r.impressions) }
          ]}
        />
      </div>

      {/* Sitemap Intelligence */}
      <DataTable
        title="Google Search Console Sitemaps"
        rows={data.sitemaps || []}
        pageSize={5}
        emptyMessage="No sitemaps retrieved from Search Console yet. Note: submitted URL counts do not guarantee indexed status."
        columns={[
          { key: 'path', label: 'Sitemap URL', render: (r: any) => <span className="font-mono text-cyan-300">{r.path}</span> },
          { key: 'sub', label: 'Last Submitted', render: (r: any) => formatTimestamp(r.lastSubmitted) },
          { key: 'dl', label: 'Last Read', render: (r: any) => formatTimestamp(r.lastDownloaded) },
          { key: 'urls', label: 'Submitted URLs', align: 'right', render: (r: any) => formatNumber(r.submittedUrls) },
          {
            key: 'err',
            label: 'Issues',
            align: 'right',
            render: (r: any) => (
              <span className={r.errors > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                {r.errors} err / {r.warnings} warn
              </span>
            )
          }
        ]}
      />

      {/* Live URL Inspection Tool */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <SearchCheck className="w-4 h-4 text-cyan-400" />
              Live Google URL Inspection API
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Inspect a single canonical https://www.unikorn360.com URL on demand. Respects Google URL Inspection API quotas and never extrapolates verdicts to uninspected pages.
            </p>
          </div>
        </div>

        <form onSubmit={handleInspect} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            required
            value={inspectUrlInput}
            onChange={(e) => setInspectUrlInput(e.target.value)}
            placeholder="https://www.unikorn360.com/services"
            className="flex-1 px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={inspecting}
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {inspecting ? 'Inspecting URL...' : 'Run URL Inspection'}
          </button>
        </form>

        {inspectError && <NoticeBanner tone="warning" title="Inspection Notice" message={inspectError} />}

        {latestInspection && (
          <div className="p-4 bg-[#071122] border border-cyan-500/30 rounded-lg grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[10px] uppercase text-slate-500">Verdict &amp; Coverage</div>
              <div className="font-bold text-white mt-0.5">{latestInspection.verdict}</div>
              <div className="text-slate-300">{latestInspection.coverageState}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-500">Crawl &amp; Robots</div>
              <div className="text-slate-200 mt-0.5">Robots: {latestInspection.robotsTxtState || '—'}</div>
              <div className="text-slate-400">Fetch: {latestInspection.pageFetchState || '—'}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-500">Canonical Alignment</div>
              <div className="font-mono text-[11px] text-cyan-300 truncate">
                Google: {latestInspection.googleCanonical || '—'}
              </div>
              <div className="font-mono text-[11px] text-slate-400 truncate">
                User: {latestInspection.userCanonical || '—'}
              </div>
            </div>
          </div>
        )}

        {(data.recentInspections || []).length > 0 && (
          <DataTable
            title="Recent URL Inspection History"
            rows={data.recentInspections}
            pageSize={5}
            columns={[
              { key: 'url', label: 'Inspected URL', render: (r: any) => <span className="font-mono text-cyan-300">{r.url}</span> },
              { key: 'verdict', label: 'Verdict', render: (r: any) => <span className="font-bold text-white">{r.verdict}</span> },
              { key: 'coverage', label: 'Indexing / Coverage', render: (r: any) => r.coverageState },
              { key: 'canon', label: 'Google Canonical', render: (r: any) => <span className="font-mono text-[11px] text-slate-400">{r.googleCanonical || '—'}</span> },
              { key: 'at', label: 'Inspected At', render: (r: any) => formatTimestamp(r.inspectedAt) }
            ]}
          />
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 3. BING SEARCH INTELLIGENCE MODULE (Modern JSON REST API Only)
// ============================================================================

export const BingSearchModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
  onGoToIntegrations: () => void;
}> = ({ range, refreshTick, onGoToIntegrations }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    searchIntelligenceService
      .getBingPerformance(range)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((e) => {
        if (active) setError(e?.message || 'Failed to load Bing Webmaster data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading Bing Webmaster REST intelligence...</div>;
  }
  if (error) return <NoticeBanner tone="danger" title="Bing Webmaster Error" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <ProvenanceBar provenance={data.provenance} />

      <NoticeBanner
        tone="info"
        title="Modern REST API Compliance"
        message="Built strictly on Microsoft Bing Webmaster JSON REST endpoints. Legacy SOAP/POX interfaces scheduled for retirement on August 31, 2026 are not used."
      />

      {data.provenance?.state === 'unconfigured' && (
        <UnconfiguredPanel
          title="Bing Webmaster REST API Not Configured"
          description="Provide your server-side Bing Webmaster API Key (or OAuth Bearer token) in Integrations & Settings to retrieve Bing clicks, impressions, keyword ranks, crawl telemetry, sitemaps, and backlink counts."
          requiredVars={['BING_WEBMASTER_API_KEY']}
          onGoToIntegrations={onGoToIntegrations}
        />
      )}

      {(data.limitations || []).map((lim: string, i: number) => (
        <NoticeBanner key={i} tone="warning" title="Bing API Permission / Availability Notice" message={lim} />
      ))}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <MetricCard
          label="Bing Search Clicks"
          value={formatNumber(data.totals?.clicks)}
          source="Bing Webmaster REST API"
          state={data.provenance.state}
          accent="emerald"
        />
        <MetricCard
          label="Bing Impressions"
          value={formatNumber(data.totals?.impressions)}
          source="Bing Webmaster REST API"
          state={data.provenance.state}
          accent="emerald"
        />
        <MetricCard
          label="Average Visibility Position"
          value={formatPosition(data.totals?.avgPosition)}
          source="Bing Webmaster REST API"
          state={data.provenance.state}
          accent="cyan"
        />
      </div>

      <TrendLineChart
        title="Bing Organic Search Clicks Trend"
        points={(data.daily || []).map((d: any) => ({ date: d.date, primary: d.clicks }))}
        primaryLabel="Bing Clicks"
        primaryColor="#10B981"
        emptyMessage="Connect Bing Webmaster REST API and synchronize to display Bing trend curves."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DataTable
          title="Bing Keyword Intelligence"
          rows={data.queries || []}
          searchExtractor={(r: any) => r.query}
          searchPlaceholder="Filter Bing keywords..."
          emptyMessage="No Bing keyword rows retrieved for this date range."
          columns={[
            { key: 'q', label: 'Keyword', sortValue: (r: any) => r.query, render: (r: any) => <span className="font-medium text-white">{r.query}</span> },
            { key: 'c', label: 'Clicks', align: 'right', sortValue: (r: any) => r.clicks, render: (r: any) => formatNumber(r.clicks) },
            { key: 'i', label: 'Impr.', align: 'right', sortValue: (r: any) => r.impressions, render: (r: any) => formatNumber(r.impressions) },
            { key: 'p', label: 'Rank', align: 'right', sortValue: (r: any) => r.position, render: (r: any) => formatPosition(r.position) }
          ]}
        />

        <DataTable
          title="Bing Crawl Statistics"
          rows={data.crawlStats || []}
          emptyMessage="No Bing crawl statistics available yet."
          columns={[
            { key: 'date', label: 'Date', render: (r: any) => <span className="font-mono">{r.date}</span> },
            { key: 'crawled', label: 'Crawled', align: 'right', render: (r: any) => formatNumber(r.crawledPages) },
            { key: 'index', label: 'In Index', align: 'right', render: (r: any) => formatNumber(r.inIndex) },
            { key: 'err', label: 'Crawl Errors', align: 'right', render: (r: any) => <span className={r.crawlErrors > 0 ? 'text-rose-400' : 'text-emerald-400'}>{formatNumber(r.crawlErrors)}</span> }
          ]}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DataTable
          title="Bing Sitemaps / Feeds Status"
          rows={data.sitemaps || []}
          emptyMessage="No Bing sitemap feeds returned."
          columns={[
            { key: 'path', label: 'Feed URL', render: (r: any) => <span className="font-mono text-emerald-300">{r.path}</span> },
            { key: 'urls', label: 'Submitted URLs', align: 'right', render: (r: any) => formatNumber(r.submittedUrls) },
            { key: 'dl', label: 'Last Crawled', render: (r: any) => formatTimestamp(r.lastDownloaded) }
          ]}
        />

        <DataTable
          title="Bing Link / Backlink Details"
          rows={data.backlinks || []}
          emptyMessage="No Bing backlink records returned for this property yet."
          columns={[
            { key: 'dom', label: 'Referring Source', render: (r: any) => <span className="font-mono text-white">{r.referringDomain}</span> },
            { key: 'target', label: 'Destination URL', render: (r: any) => <span className="font-mono text-[11px] text-cyan-300 truncate block max-w-xs">{r.targetUrl}</span> },
            { key: 'cnt', label: 'Links', align: 'right', render: (r: any) => formatNumber(r.linkCount) }
          ]}
        />
      </div>
    </div>
  );
};

// ============================================================================
// 4. INDEXING & TECHNICAL SEO HEALTH CENTRE
// ============================================================================

export const IndexingTechnicalModule: React.FC = () => {
  const [audit, setAudit] = useState<TechnicalSeoAuditReport | null>(null);
  const [totalSitemapUrls, setTotalSitemapUrls] = useState<number>(0);
  const [maxUrls, setMaxUrls] = useState<number>(15);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    searchIntelligenceService
      .getTechnicalAudit()
      .then((res) => {
        setAudit(res.latestAudit);
        setTotalSitemapUrls(res.totalCanonicalUrls);
        if (res.crawlConfig?.maxUrlsPerRun) setMaxUrls(res.crawlConfig.maxUrlsPerRun);
      })
      .catch((e) => setError(e?.message || 'Failed to load technical audit state.'));
  }, []);

  const handleRunAudit = async () => {
    setRunning(true);
    setError('');
    try {
      const res = await searchIntelligenceService.runTechnicalAudit(maxUrls);
      setAudit(res.latestAudit);
    } catch (e: any) {
      setError(e?.message || 'Technical sitemap crawl failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <NoticeBanner
        tone="info"
        title="Technical Crawl vs. Search Engine Indexing"
        message="This crawler checks live HTTP/HTML health of canonical public sitemap URLs on www.unikorn360.com at a gentle rate limit. Passing technical checks verifies page readiness, NOT a Google or Bing indexing verdict — use Google URL Inspection for actual index status."
      />

      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            Canonical Sitemap Technical Auditor ({totalSitemapUrls} Public Canonical URLs)
          </h2>
          <p className="text-xs text-slate-400">
            Audits HTTP status, redirect chains, canonical tags, title/description uniqueness, H1 hierarchy, robots directives, JSON-LD presence, internal links, and image alt attributes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="text-xs text-slate-400 flex items-center gap-2">
            URLs / Run:
            <select
              value={maxUrls}
              onChange={(e) => setMaxUrls(Number(e.target.value))}
              className="bg-[#071122] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
            >
              <option value={10}>10 URLs (Fast)</option>
              <option value={20}>20 URLs (Standard)</option>
              <option value={40}>40 URLs (Deep Batch)</option>
            </select>
          </label>
          <button
            type="button"
            disabled={running}
            onClick={handleRunAudit}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Auditing Live Sitemap...' : 'Run Rate-Limited Audit'}
          </button>
        </div>
      </div>

      {error && <NoticeBanner tone="danger" title="Audit Error" message={error} />}

      {audit ? (
        <>
          <ProvenanceBar provenance={audit.provenance} />

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <MetricCard label="Audited URLs" value={`${audit.auditedUrlCount} / ${audit.totalSitemapUrls}`} source="Technical Crawler" state="live" accent="cyan" />
            <MetricCard label="Critical Issues" value={formatNumber(audit.summary.critical)} source="Technical Crawler" state="live" accent="rose" />
            <MetricCard label="High Priority" value={formatNumber(audit.summary.high)} source="Technical Crawler" state="live" accent="amber" />
            <MetricCard label="Medium Issues" value={formatNumber(audit.summary.medium)} source="Technical Crawler" state="live" accent="amber" />
            <MetricCard label="Healthy Pages" value={formatNumber(audit.summary.healthyPages)} source="Technical Crawler" state="live" accent="emerald" />
          </div>

          <DataTable
            title="Detected Technical SEO Findings"
            rows={audit.issues}
            searchExtractor={(r) => `${r.url} ${r.title} ${r.category} ${r.severity}`}
            searchPlaceholder="Filter issues by URL, category, or severity..."
            emptyMessage="Zero technical SEO issues detected across audited pages."
            columns={[
              {
                key: 'sev',
                label: 'Severity',
                sortValue: (r) => ({ critical: 4, high: 3, medium: 2, improvement: 1 }[r.severity]),
                render: (r) => (
                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded border ${
                      r.severity === 'critical'
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                        : r.severity === 'high'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : r.severity === 'medium'
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {r.severity}
                  </span>
                )
              },
              { key: 'url', label: 'Affected URL', render: (r) => <span className="font-mono text-[11px] text-cyan-300">{r.url}</span> },
              { key: 'title', label: 'Finding & Evidence', render: (r) => <div><div className="font-semibold text-white">{r.title}</div><div className="text-[11px] text-slate-400">{r.evidence}</div></div> },
              { key: 'fix', label: 'Recommended Correction', render: (r) => <span className="text-[11px] text-emerald-300">{r.recommendedFix}</span> }
            ]}
          />

          <DataTable
            title="Audited Sitemap URL Health Matrix"
            rows={audit.pages}
            searchExtractor={(r) => `${r.path} ${r.metaTitle || ''}`}
            searchPlaceholder="Filter audited URLs..."
            columns={[
              { key: 'path', label: 'Path', sortValue: (r) => r.path, render: (r) => <span className="font-mono text-cyan-300">{r.path}</span> },
              { key: 'status', label: 'HTTP', align: 'right', sortValue: (r) => r.httpStatus, render: (r) => <span className={r.httpStatus === 200 ? 'text-emerald-400 font-mono' : 'text-rose-400 font-mono'}>{r.httpStatus}</span> },
              { key: 'canon', label: 'Canonical', render: (r) => (r.canonicalMatches ? <span className="text-emerald-400">Valid</span> : <span className="text-rose-400">Mismatch</span>) },
              { key: 'h1', label: 'H1', align: 'right', render: (r) => r.h1Count },
              { key: 'ld', label: 'JSON-LD', render: (r) => (r.hasStructuredData ? <span className="text-[10px] font-mono text-cyan-300">{r.structuredDataTypes.slice(0, 2).join(', ')}</span> : <span className="text-amber-400">None</span>) },
              { key: 'links', label: 'Int. Links', align: 'right', render: (r) => r.internalLinkCount },
              { key: 'alt', label: 'Missing Alt', align: 'right', render: (r) => r.imagesMissingAlt }
            ]}
          />
        </>
      ) : (
        <div className="bg-[#0B162C] border border-dashed border-slate-800 rounded-xl p-10 text-center text-xs text-slate-400">
          No technical audit has been executed in this session yet. Click <strong>Run Rate-Limited Audit</strong> above to inspect live canonical URLs on https://www.unikorn360.com.
        </div>
      )}
    </div>
  );
};
