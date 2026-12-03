import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import {
  SearchIntelligenceOverviewPayload,
  SearchIntelligenceSection
} from '../../../types/searchIntelligence';
import {
  DataTable,
  formatNumber,
  formatPercent,
  formatPosition,
  MetricCard,
  NoticeBanner,
  ProvenanceBar,
  StateIndicator,
  TrendLineChart
} from './SearchIntelPrimitives';

export const OverviewModule: React.FC<{
  data: SearchIntelligenceOverviewPayload;
  onSelectSection: (section: SearchIntelligenceSection) => void;
}> = ({ data, onSelectSection }) => {
  // Align Google vs Bing daily dates for comparative trend chart
  const dateMap = new Map<string, { google: number; bing: number }>();
  for (const pt of data.google.dailySeries) {
    const cur = dateMap.get(pt.date) || { google: 0, bing: 0 };
    cur.google += pt.clicks;
    dateMap.set(pt.date, cur);
  }
  for (const pt of data.bing.dailySeries) {
    const cur = dateMap.get(pt.date) || { google: 0, bing: 0 };
    cur.bing += pt.clicks;
    dateMap.set(pt.date, cur);
  }
  const combinedTrend = Array.from(dateMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({ date, primary: v.google, secondary: v.bing }));

  return (
    <div className="space-y-6">
      {data.migrationNotice && (
        <NoticeBanner
          tone="info"
          title="Database Migration Ready for Review"
          message={data.migrationNotice}
        />
      )}

      {/* Source & Freshness Summary Bar */}
      <ProvenanceBar provenance={data.google.provenance} />

      {/* GOOGLE SEARCH KPIs */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            Google Search Performance
          </h2>
          <button
            type="button"
            onClick={() => onSelectSection('google')}
            className="text-[11px] text-cyan-300 hover:underline cursor-pointer"
          >
            Open Google Search Intelligence →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <MetricCard
            label="Google Clicks"
            value={formatNumber(data.google.totals.clicks)}
            sublabel="Organic web search clicks"
            source="Google Search Console API"
            state={data.google.provenance.state}
            accent="cyan"
          />
          <MetricCard
            label="Google Impressions"
            value={formatNumber(data.google.totals.impressions)}
            sublabel="Search result appearances"
            source="Google Search Console API"
            state={data.google.provenance.state}
            accent="cyan"
          />
          <MetricCard
            label="Average CTR"
            value={formatPercent(data.google.totals.ctr)}
            sublabel="Clicks / impressions"
            source="Google Search Console API"
            state={data.google.provenance.state}
            accent="emerald"
          />
          <MetricCard
            label="Average Position"
            value={formatPosition(data.google.totals.position)}
            sublabel="Impression-weighted rank"
            source="Google Search Console API"
            state={data.google.provenance.state}
            accent="cyan"
          />
        </div>
      </section>

      {/* BING + WEBSITE (GA4) + BRAND + SECURITY KPIs */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Bing & GA4 */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Bing Search &amp; Website (GA4)
            </h2>
            <button
              type="button"
              onClick={() => onSelectSection('bing')}
              className="text-[11px] text-emerald-300 hover:underline cursor-pointer"
            >
              Open Bing Intelligence →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <MetricCard
              label="Bing Clicks"
              value={formatNumber(data.bing.totals.clicks)}
              sublabel={`Impressions: ${formatNumber(data.bing.totals.impressions)}`}
              source="Bing Webmaster REST API"
              state={data.bing.provenance.state}
              accent="emerald"
            />
            <MetricCard
              label="Bing Avg Visibility Rank"
              value={formatPosition(data.bing.totals.avgPosition)}
              sublabel="Average click/impression rank"
              source="Bing Webmaster REST API"
              state={data.bing.provenance.state}
              accent="emerald"
            />
            <MetricCard
              label="Organic Sessions (GA4)"
              value={formatNumber(data.websiteGa4.totals.organicSessions)}
              sublabel="Distinct from GSC clicks"
              source="Google Analytics 4 Data API"
              state={data.websiteGa4.provenance.state}
              accent="cyan"
            />
            <MetricCard
              label="Organic Conversions (GA4)"
              value={formatNumber(data.websiteGa4.totals.organicEnquiries)}
              sublabel={`Conv. Rate: ${formatPercent(data.websiteGa4.totals.conversionRate)}`}
              source="Google Analytics 4 Data API"
              state={data.websiteGa4.provenance.state}
              accent="emerald"
            />
          </div>
        </section>

        {/* Brand & Security */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Brand Authority &amp; Cloudflare Security
            </h2>
            <button
              type="button"
              onClick={() => onSelectSection('security')}
              className="text-[11px] text-amber-300 hover:underline cursor-pointer"
            >
              Open Security Intelligence →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <MetricCard
              label="Branded Search Clicks"
              value={formatNumber(data.brand.brandedClicks)}
              sublabel={`Branded CTR: ${formatPercent(data.brand.brandedCtr)}`}
              source="Brand Classification Engine"
              state={data.brand.provenance.state}
              accent="amber"
            />
            <MetricCard
              label="Branded Impressions"
              value={formatNumber(data.brand.brandedImpressions)}
              sublabel={`Non-branded clicks: ${formatNumber(data.brand.nonBrandedClicks)}`}
              source="Brand Classification Engine"
              state={data.brand.provenance.state}
              accent="amber"
            />
            <MetricCard
              label="Cloudflare HTTP Requests"
              value={formatNumber(data.security.totals.totalRequests)}
              sublabel={`Cached: ${formatNumber(data.security.totals.cachedRequests)}`}
              source="Cloudflare Analytics GraphQL"
              state={data.security.provenance.state}
              accent="cyan"
            />
            <MetricCard
              label="WAF / Blocked Requests"
              value={formatNumber(data.security.totals.blockedRequests ?? data.security.totals.wafEvents)}
              sublabel={`Challenged: ${formatNumber(data.security.totals.challengedRequests)}`}
              source="Cloudflare Analytics GraphQL"
              state={data.security.provenance.state}
              accent="rose"
            />
          </div>
        </section>
      </div>

      {/* DAILY / WEEKLY / MONTHLY TRAFFIC CHART (GOOGLE VS BING) */}
      <TrendLineChart
        title="Search Clicks Trend — Google vs. Bing"
        subtitle={`Reporting Window: ${data.reportingPeriod.startDate} to ${data.reportingPeriod.endDate}`}
        points={combinedTrend}
        primaryLabel="Google Clicks"
        secondaryLabel="Bing Clicks"
        emptyMessage="No synchronized daily trend data yet. Connect Google Search Console or Bing Webmaster REST API in Integrations & Settings and run Sync Now."
      />

      {/* TOP 10 LANDING PAGES & TOP 10 QUERIES */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DataTable
          title="Top 10 Landing Pages (Google)"
          rows={data.google.topPages}
          searchExtractor={(r) => r.path}
          searchPlaceholder="Filter landing pages..."
          pageSize={10}
          emptyMessage="Connect Google Search Console to view live landing page clicks and impressions."
          columns={[
            {
              key: 'path',
              label: 'Landing Page',
              sortValue: (r) => r.path,
              render: (r) => <span className="font-mono text-cyan-300">{r.path}</span>
            },
            {
              key: 'clicks',
              label: 'Clicks',
              align: 'right',
              sortValue: (r) => r.clicks,
              render: (r) => formatNumber(r.clicks)
            },
            {
              key: 'impressions',
              label: 'Impr.',
              align: 'right',
              sortValue: (r) => r.impressions,
              render: (r) => formatNumber(r.impressions)
            },
            {
              key: 'ctr',
              label: 'CTR',
              align: 'right',
              sortValue: (r) => r.ctr,
              render: (r) => formatPercent(r.ctr)
            },
            {
              key: 'pos',
              label: 'Pos',
              align: 'right',
              sortValue: (r) => r.position,
              render: (r) => formatPosition(r.position)
            }
          ]}
        />

        <DataTable
          title="Top 10 Search Queries (Google)"
          rows={data.google.topQueries}
          searchExtractor={(r) => r.query}
          searchPlaceholder="Filter search queries..."
          pageSize={10}
          emptyMessage="Connect Google Search Console to inspect live query volume and branded share."
          columns={[
            {
              key: 'query',
              label: 'Search Query',
              sortValue: (r) => r.query,
              render: (r) => (
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{r.query}</span>
                  {r.isBranded && (
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
                      Brand
                    </span>
                  )}
                </div>
              )
            },
            {
              key: 'clicks',
              label: 'Clicks',
              align: 'right',
              sortValue: (r) => r.clicks,
              render: (r) => formatNumber(r.clicks)
            },
            {
              key: 'impressions',
              label: 'Impr.',
              align: 'right',
              sortValue: (r) => r.impressions,
              render: (r) => formatNumber(r.impressions)
            },
            {
              key: 'pos',
              label: 'Pos',
              align: 'right',
              sortValue: (r) => r.position,
              render: (r) => formatPosition(r.position)
            }
          ]}
        />
      </div>

      {/* TOP SERVICE DIVISIONS & SOFTWARE PRODUCTS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DataTable
          title="Service Divisions Organic Coverage (6 Divisions)"
          rows={data.topDivisions}
          pageSize={6}
          columns={[
            {
              key: 'name',
              label: 'Business Division',
              sortValue: (r) => r.divisionName,
              render: (r) => <span className="font-semibold text-white">{r.divisionName}</span>
            },
            {
              key: 'pages',
              label: 'Sitemap URLs',
              align: 'right',
              sortValue: (r) => r.pageCount,
              render: (r) => r.pageCount
            },
            {
              key: 'clicks',
              label: 'Clicks',
              align: 'right',
              sortValue: (r) => r.clicks ?? -1,
              render: (r) => formatNumber(r.clicks)
            },
            {
              key: 'impressions',
              label: 'Impressions',
              align: 'right',
              sortValue: (r) => r.impressions ?? -1,
              render: (r) => formatNumber(r.impressions)
            }
          ]}
        />

        <DataTable
          title="Software Product Pages Performance (4 Products)"
          rows={data.topProducts}
          pageSize={6}
          columns={[
            {
              key: 'name',
              label: 'Software Product',
              sortValue: (r) => r.productName,
              render: (r) => (
                <div>
                  <div className="font-semibold text-white">{r.productName}</div>
                  <div className="text-[10px] font-mono text-slate-500">{r.path}</div>
                </div>
              )
            },
            {
              key: 'clicks',
              label: 'Clicks',
              align: 'right',
              sortValue: (r) => r.clicks ?? -1,
              render: (r) => formatNumber(r.clicks)
            },
            {
              key: 'impressions',
              label: 'Impr.',
              align: 'right',
              sortValue: (r) => r.impressions ?? -1,
              render: (r) => formatNumber(r.impressions)
            },
            {
              key: 'pos',
              label: 'Pos',
              align: 'right',
              sortValue: (r) => r.position ?? 999,
              render: (r) => formatPosition(r.position)
            }
          ]}
        />
      </div>

      {/* RECENT SEO & SECURITY ALERTS */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Recent SEO &amp; Indexing Alerts
            </h3>
            <span className="text-[11px] font-mono text-slate-400">{data.recentSeoAlerts.length} active</span>
          </div>
          {data.recentSeoAlerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-800 rounded-lg">
              No SEO or indexing alerts triggered for the current reporting window.
            </p>
          ) : (
            <div className="space-y-2">
              {data.recentSeoAlerts.map((al) => (
                <div key={al.id} className="p-3 bg-[#071122] border border-slate-800 rounded-lg space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{al.title}</span>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {al.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{al.evidence}</p>
                  <p className="text-[11px] text-cyan-300">Next action: {al.suggestedAction}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              Recent Security &amp; Bot Alerts
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              {data.recentSecurityAlerts.length} active
            </span>
          </div>
          {data.recentSecurityAlerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-800 rounded-lg">
              No Cloudflare security or scraping threshold alerts triggered.
            </p>
          ) : (
            <div className="space-y-2">
              {data.recentSecurityAlerts.map((al) => (
                <div key={al.id} className="p-3 bg-[#071122] border border-slate-800 rounded-lg space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{al.title}</span>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                      {al.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{al.evidence}</p>
                  <p className="text-[11px] text-emerald-300">Next action: {al.suggestedAction}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CONNECTOR STATUS STRIP */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">
            Data Source Connector Status
          </h3>
          <button
            type="button"
            onClick={() => onSelectSection('integrations')}
            className="text-[11px] text-cyan-300 hover:underline cursor-pointer"
          >
            Manage Connectors →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {data.connectors.map((c) => (
            <div key={c.provider} className="p-3 bg-[#071122] border border-slate-800 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white truncate">{c.label}</span>
                <StateIndicator
                  state={c.connectionState === 'connected' ? 'live' : c.connectionState === 'error' ? 'unavailable' : 'unconfigured'}
                  label={c.connectionState.toUpperCase()}
                />
              </div>
              <p className="text-[10px] font-mono text-slate-400 truncate">
                {c.propertyOrSite || 'Not configured'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
