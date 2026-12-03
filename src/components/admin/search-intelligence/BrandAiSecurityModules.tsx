import React, { useEffect, useState } from 'react';
import { Award, Bot, Plus, Shield, Trash2 } from 'lucide-react';
import {
  CloudflareSecuritySnapshot,
  DateRangeSelection
} from '../../../types/searchIntelligence';
import { searchIntelligenceService } from '../../../services/searchIntelligenceService';
import {
  DataTable,
  formatBytes,
  formatNumber,
  formatPercent,
  formatTimestamp,
  MetricCard,
  NoticeBanner,
  ProvenanceBar,
  TrendLineChart,
  UnconfiguredPanel
} from './SearchIntelPrimitives';

// ============================================================================
// 5. BRAND AUTHORITY INTELLIGENCE MODULE
// ============================================================================

export const BrandAuthorityModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
  canManageSettings: boolean;
}> = ({ range, refreshTick, canManageSettings }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Brand keyword rule form (Superadmin only)
  const [kwPattern, setKwPattern] = useState('');
  const [kwMatchType, setKwMatchType] = useState<'contains' | 'exact' | 'regex'>('contains');
  const [kwGroup, setKwGroup] = useState('Custom Brand');
  const [kwMsg, setKwMsg] = useState('');

  // Brand mention form (Superadmin + Admin)
  const [mCategory, setMCategory] = useState<'external_mention' | 'industry_citation' | 'partnership' | 'press' | 'customer_review' | 'listing_update'>('external_mention');
  const [mTitle, setMTitle] = useState('');
  const [mPlatform, setMPlatform] = useState('');
  const [mUrl, setMUrl] = useState('');
  const [mDate, setMDate] = useState(new Date().toISOString().slice(0, 10));
  const [mNotes, setMNotes] = useState('');
  const [mMsg, setMMsg] = useState('');

  const loadBrand = () => {
    setLoading(true);
    searchIntelligenceService
      .getBrandOverview(range)
      .then((res) => setData(res))
      .catch((e) => setError(e?.message || 'Failed to load Brand Authority data.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBrand();
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    setKwMsg('');
    try {
      const res = await searchIntelligenceService.addBrandKeyword({
        pattern: kwPattern,
        matchType: kwMatchType,
        groupName: kwGroup
      });
      setData((prev: any) => (prev ? { ...prev, keywords: res.keywords } : prev));
      setKwPattern('');
      setKwMsg('Brand classification rule saved.');
    } catch (err: any) {
      setKwMsg(err?.message || 'Failed to add brand rule.');
    }
  };

  const handleDeleteKeyword = async (id: string) => {
    try {
      const res = await searchIntelligenceService.deleteBrandKeyword(id);
      setData((prev: any) => (prev ? { ...prev, keywords: res.keywords } : prev));
    } catch (err: any) {
      setKwMsg(err?.message || 'Delete failed.');
    }
  };

  const handleAddMention = async (e: React.FormEvent) => {
    e.preventDefault();
    setMMsg('');
    try {
      const res = await searchIntelligenceService.addBrandMention({
        category: mCategory,
        title: mTitle,
        platform: mPlatform,
        evidenceUrl: mUrl,
        observedDate: mDate,
        notes: mNotes
      });
      setData((prev: any) => (prev ? { ...prev, mentions: res.mentions } : prev));
      setMTitle('');
      setMPlatform('');
      setMUrl('');
      setMNotes('');
      setMMsg('Evidence-backed brand record logged.');
    } catch (err: any) {
      setMMsg(err?.message || 'Failed to record brand mention.');
    }
  };

  if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading Brand Authority intelligence...</div>;
  if (error) return <NoticeBanner tone="danger" title="Brand Intelligence Error" message={error} />;
  if (!data) return null;

  const entity = data.entityProfile;

  return (
    <div className="space-y-6">
      <ProvenanceBar provenance={data.provenance} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          label="Branded Clicks"
          value={data.provenance.state === 'unconfigured' ? '—' : formatNumber(data.summary.brandedClicks)}
          sublabel={`Queries: ${data.summary.brandedQueryCount}`}
          source="Brand Classification Engine"
          state={data.provenance.state}
          accent="amber"
        />
        <MetricCard
          label="Branded Impressions"
          value={data.provenance.state === 'unconfigured' ? '—' : formatNumber(data.summary.brandedImpressions)}
          sublabel={`Branded CTR: ${formatPercent(data.summary.brandedCtr)}`}
          source="Brand Classification Engine"
          state={data.provenance.state}
          accent="amber"
        />
        <MetricCard
          label="Non-Branded Clicks"
          value={data.provenance.state === 'unconfigured' ? '—' : formatNumber(data.summary.nonBrandedClicks)}
          sublabel={`Queries: ${data.summary.nonBrandedQueryCount}`}
          source="Brand Classification Engine"
          state={data.provenance.state}
          accent="cyan"
        />
        <MetricCard
          label="Recorded Evidence Mentions"
          value={formatNumber((data.mentions || []).length)}
          sublabel="Verified manual entries only"
          source="Manual Brand Reputation Log"
          state="live"
          accent="emerald"
        />
      </div>

      {/* Verified Brand Entity Profile */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            Verified Primary Entity Profile — {entity.companyName}
          </h3>
          <span className="text-[10px] font-mono text-slate-400">Canonical: {entity.canonicalOrigin}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-[#071122] border border-slate-800 rounded-lg space-y-1">
            <div className="text-[10px] uppercase text-slate-500">Entity &amp; Tax Identity</div>
            <div className="font-bold text-white">{entity.companyName}</div>
            <div className="font-mono text-cyan-300">GSTIN: {entity.gstin}</div>
            <div className="text-slate-400">{entity.registeredOffice}</div>
          </div>
          <div className="p-3 bg-[#071122] border border-slate-800 rounded-lg space-y-1">
            <div className="text-[10px] uppercase text-slate-500">Verified Contact Channels</div>
            <div className="text-slate-200">Phone: {entity.phone}</div>
            <div className="text-slate-200">Email: {entity.email}</div>
            <div className="text-[11px] text-slate-400">Third-party directory consistency is never claimed without stored evidence URLs.</div>
          </div>
          <div className="p-3 bg-[#071122] border border-slate-800 rounded-lg space-y-1">
            <div className="text-[10px] uppercase text-slate-500">Authorized Products &amp; Divisions</div>
            <div className="text-cyan-300 font-medium">{entity.products.join(' • ')}</div>
            <div className="text-[11px] text-slate-400">{entity.divisions.length} verified service divisions</div>
          </div>
        </div>
      </div>

      {/* Configurable Brand Classification Rules */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Branded vs. Non-Branded Classification Rules</h3>
            <p className="text-[11px] text-slate-400">
              Queries matching any active exact, contains, or regex rule are classified as Branded. Superadmins can add or remove custom rules.
            </p>
          </div>
          {!canManageSettings && (
            <span className="text-[10px] font-mono text-amber-300 border border-amber-500/30 bg-amber-500/10 px-2 py-1 rounded">
              Read-Only (Superadmin required to edit rules)
            </span>
          )}
        </div>

        {canManageSettings && (
          <form onSubmit={handleAddKeyword} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              value={kwPattern}
              onChange={(e) => setKwPattern(e.target.value)}
              placeholder="Pattern or regex (e.g. unikorn360)"
              className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
            />
            <select
              value={kwMatchType}
              onChange={(e) => setKwMatchType(e.target.value as any)}
              className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
            >
              <option value="contains">Contains</option>
              <option value="exact">Exact Match</option>
              <option value="regex">Regular Expression</option>
            </select>
            <input
              type="text"
              value={kwGroup}
              onChange={(e) => setKwGroup(e.target.value)}
              placeholder="Group name"
              className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Brand Rule
            </button>
          </form>
        )}
        {kwMsg && <p className="text-xs text-cyan-300">{kwMsg}</p>}

        <DataTable
          rows={data.keywords || []}
          pageSize={8}
          columns={[
            { key: 'pattern', label: 'Pattern', render: (r: any) => <span className="font-mono text-amber-300">{r.pattern}</span> },
            { key: 'type', label: 'Match Type', render: (r: any) => <span className="font-mono uppercase text-[10px]">{r.matchType}</span> },
            { key: 'group', label: 'Group', render: (r: any) => r.groupName },
            { key: 'notes', label: 'Notes', render: (r: any) => <span className="text-slate-400">{r.notes || '—'}</span> },
            ...(canManageSettings
              ? [
                  {
                    key: 'act',
                    label: 'Action',
                    align: 'right' as const,
                    render: (r: any) => (
                      <button
                        type="button"
                        onClick={() => handleDeleteKeyword(r.id)}
                        className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                        title="Delete rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  }
                ]
              : [])
          ]}
        />
      </div>

      {/* Backlinks (Bing Webmaster Only — Never Fabricated) */}
      <div className="space-y-2">
        <NoticeBanner tone="info" title="Backlink Provenance Policy" message={data.backlinksSourceNote} />
        <DataTable
          title="Known Backlinks & Referring Domains (Bing Webmaster)"
          rows={data.backlinks || []}
          emptyMessage="No backlinks loaded yet. Connect Bing Webmaster REST API to retrieve reported referring domains."
          columns={[
            { key: 'ref', label: 'Referring Domain', render: (r: any) => <span className="font-mono text-white">{r.referringDomain}</span> },
            { key: 'dest', label: 'Destination URL', render: (r: any) => <span className="font-mono text-cyan-300">{r.targetUrl}</span> },
            { key: 'cnt', label: 'Links', align: 'right', render: (r: any) => formatNumber(r.linkCount) },
            { key: 'src', label: 'Source', render: (r: any) => r.sourcePlatform }
          ]}
        />
      </div>

      {/* Manual Brand Reputation & Mentions Log */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white">Brand Reputation &amp; Evidence Register</h3>
        <form onSubmit={handleAddMention} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={mCategory}
            onChange={(e) => setMCategory(e.target.value as any)}
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          >
            <option value="external_mention">External Brand Mention</option>
            <option value="industry_citation">Industry Citation</option>
            <option value="partnership">Partnership</option>
            <option value="press">Press Coverage</option>
            <option value="customer_review">Verified Customer Review</option>
            <option value="listing_update">Directory / Listing Update</option>
          </select>
          <input
            type="text"
            required
            value={mTitle}
            onChange={(e) => setMTitle(e.target.value)}
            placeholder="Title / summary"
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
          <input
            type="text"
            required
            value={mPlatform}
            onChange={(e) => setMPlatform(e.target.value)}
            placeholder="Platform (e.g. Google Business, LinkedIn, Trade Press)"
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
          <input
            type="url"
            required
            value={mUrl}
            onChange={(e) => setMUrl(e.target.value)}
            placeholder="Evidence URL (https://...)"
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
          />
          <input
            type="date"
            value={mDate}
            onChange={(e) => setMDate(e.target.value)}
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg cursor-pointer"
          >
            Log Evidence Record
          </button>
          <input
            type="text"
            value={mNotes}
            onChange={(e) => setMNotes(e.target.value)}
            placeholder="Optional notes / context..."
            className="sm:col-span-3 px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
        </form>
        {mMsg && <p className="text-xs text-emerald-300">{mMsg}</p>}

        <DataTable
          rows={data.mentions || []}
          pageSize={8}
          emptyMessage="No brand mentions or reputation records logged yet. Entries require an evidence URL and date."
          columns={[
            { key: 'cat', label: 'Category', render: (r: any) => <span className="font-mono text-[10px] uppercase text-amber-300">{r.category.replace(/_/g, ' ')}</span> },
            { key: 'title', label: 'Record', render: (r: any) => <div><div className="font-semibold text-white">{r.title}</div><div className="text-[11px] text-slate-400">{r.platform}</div></div> },
            { key: 'url', label: 'Evidence', render: (r: any) => <a href={r.evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:underline font-mono text-[11px] truncate block max-w-xs">{r.evidenceUrl}</a> },
            { key: 'date', label: 'Date', render: (r: any) => r.observedDate }
          ]}
        />
      </div>
    </div>
  );
};

// ============================================================================
// 6. AI SEARCH INTELLIGENCE MODULE
// ============================================================================

export const AiSearchModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
  onGoToIntegrations: () => void;
}> = ({ range, refreshTick, onGoToIntegrations }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Manual AI citation evidence register form
  const [cPlatform, setCPlatform] = useState('Perplexity');
  const [cQuestion, setCQuestion] = useState('');
  const [cUrl, setCUrl] = useState('https://www.unikorn360.com/');
  const [cMentioned, setCMentioned] = useState(true);
  const [cDate, setCDate] = useState(new Date().toISOString().slice(0, 10));
  const [cRef, setCRef] = useState('');
  const [cNotes, setCNotes] = useState('');
  const [cMsg, setCMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    searchIntelligenceService
      .getAiCrawlers(range)
      .then((res) => setData(res))
      .catch((e) => setError(e?.message || 'Failed to load AI crawler telemetry.'))
      .finally(() => setLoading(false));
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  const handleAddCitation = async (e: React.FormEvent) => {
    e.preventDefault();
    setCMsg('');
    try {
      const res = await searchIntelligenceService.addAiCitation({
        platform: cPlatform,
        searchQuestion: cQuestion,
        brandMentioned: cMentioned,
        citationUrl: cUrl,
        dateChecked: cDate,
        evidenceReference: cRef,
        notes: cNotes
      });
      setData((prev: any) => (prev ? { ...prev, citations: res.citations } : prev));
      setCQuestion('');
      setCRef('');
      setCNotes('');
      setCMsg('Manual AI citation evidence recorded.');
    } catch (err: any) {
      setCMsg(err?.message || 'Failed to record AI citation.');
    }
  };

  if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading AI Search &amp; Crawler Intelligence...</div>;
  if (error) return <NoticeBanner tone="danger" title="AI Search Error" message={error} />;
  if (!data) return null;

  const categoryLabels: Record<string, string> = {
    ai_search: '1. AI Search Crawlers',
    ai_user_retrieval: '2. AI User-Directed Retrieval',
    ai_training: '3. AI Model Training Scrapers',
    traditional_search: '4. Traditional Search Engines',
    social_preview: '5. Social Preview Crawlers',
    unknown_bot: '6. Unknown / Unclassified Bots'
  };

  return (
    <div className="space-y-6">
      <ProvenanceBar provenance={data.provenance} />

      <NoticeBanner
        tone="warning"
        title="Important Methodological Boundary"
        message="A crawler visiting www.unikorn360.com proves server access only — it does NOT prove that an AI assistant cited or recommended UNIKORN360 in generated answers. Use the Manual AI Citation Evidence Register below to track independently verified AI citations."
      />

      {data.provenance?.state === 'unconfigured' && (
        <UnconfiguredPanel
          title="Cloudflare Crawler Telemetry Not Connected"
          description="Connect Cloudflare Analytics GraphQL API to inspect live OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Googlebot, and blocked AI training bot events."
          requiredVars={['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ZONE_ID']}
          onGoToIntegrations={onGoToIntegrations}
        />
      )}

      {/* 6 Category Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {(data.breakdown || []).map((b: any) => (
          <MetricCard
            key={b.category}
            label={categoryLabels[b.category] || b.category}
            value={data.provenance.state === 'unconfigured' ? '—' : formatNumber(b.totalRequests)}
            sublabel={`Allowed: ${formatNumber(b.allowedRequests)} | Blocked: ${formatNumber(b.blockedRequests)}`}
            source="Cloudflare GraphQL / Edge Policy"
            state={data.provenance.state}
            accent={b.category === 'ai_training' ? 'rose' : b.category === 'ai_search' ? 'cyan' : 'emerald'}
          />
        ))}
      </div>

      <DataTable
        title="Observed Crawler & Bot Access Log"
        rows={data.events || []}
        searchExtractor={(r: any) => `${r.crawlerName} ${r.category} ${r.requestedUrl} ${r.action}`}
        searchPlaceholder="Filter crawlers, URLs, or actions..."
        emptyMessage="No Cloudflare firewall/crawler event groups recorded for this period."
        columns={[
          { key: 'name', label: 'Crawler', render: (r: any) => <span className="font-semibold text-white">{r.crawlerName}</span> },
          { key: 'cat', label: 'Category', render: (r: any) => <span className="font-mono text-[10px] uppercase text-cyan-300">{r.category.replace(/_/g, ' ')}</span> },
          { key: 'url', label: 'Requested URL', render: (r: any) => <span className="font-mono text-[11px] text-slate-300 truncate block max-w-xs">{r.requestedUrl}</span> },
          { key: 'reqs', label: 'Requests', align: 'right', sortValue: (r: any) => r.requests, render: (r: any) => formatNumber(r.requests) },
          {
            key: 'action',
            label: 'Action',
            render: (r: any) => (
              <span
                className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded ${
                  r.action === 'blocked'
                    ? 'bg-rose-500/15 text-rose-300'
                    : r.action === 'challenged'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {r.action}
              </span>
            )
          },
          { key: 'seen', label: 'Last Seen', render: (r: any) => formatTimestamp(r.lastSeenAt) }
        ]}
      />

      {/* Manual AI Citation Evidence Register */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Bot className="w-4 h-4 text-cyan-400" />
          Manual AI Citation Evidence Register
        </h3>
        <form onSubmit={handleAddCitation} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={cPlatform}
            onChange={(e) => setCPlatform(e.target.value)}
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          >
            <option value="Perplexity">Perplexity</option>
            <option value="ChatGPT Search">ChatGPT Search</option>
            <option value="Google AI Overviews">Google AI Overviews</option>
            <option value="Claude">Claude</option>
            <option value="Bing Copilot">Bing Copilot</option>
          </select>
          <input
            type="text"
            required
            value={cQuestion}
            onChange={(e) => setCQuestion(e.target.value)}
            placeholder="Exact search question tested"
            className="sm:col-span-2 px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
          <input
            type="url"
            required
            value={cUrl}
            onChange={(e) => setCUrl(e.target.value)}
            placeholder="Cited URL (https://www.unikorn360.com/...)"
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
          />
          <input
            type="text"
            value={cRef}
            onChange={(e) => setCRef(e.target.value)}
            placeholder="Evidence URL or screenshot reference"
            className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={cDate}
              onChange={(e) => setCDate(e.target.value)}
              className="flex-1 px-2.5 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
            />
            <label className="flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap">
              <input
                type="checkbox"
                checked={cMentioned}
                onChange={(e) => setCMentioned(e.target.checked)}
              />
              Brand cited
            </label>
          </div>
          <input
            type="text"
            value={cNotes}
            onChange={(e) => setCNotes(e.target.value)}
            placeholder="Verification notes..."
            className="sm:col-span-2 px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg cursor-pointer"
          >
            Record AI Citation Evidence
          </button>
        </form>
        {cMsg && <p className="text-xs text-cyan-300">{cMsg}</p>}

        <DataTable
          rows={data.citations || []}
          pageSize={6}
          emptyMessage="No manual AI citation checks recorded yet."
          columns={[
            { key: 'plat', label: 'Platform', render: (r: any) => <span className="font-semibold text-white">{r.platform}</span> },
            { key: 'q', label: 'Search Question', render: (r: any) => r.searchQuestion },
            { key: 'm', label: 'Brand Mentioned', render: (r: any) => (r.brandMentioned ? <span className="text-emerald-400">Yes</span> : <span className="text-slate-400">No</span>) },
            { key: 'url', label: 'Citation URL', render: (r: any) => <span className="font-mono text-[11px] text-cyan-300">{r.citationUrl}</span> },
            { key: 'date', label: 'Checked', render: (r: any) => r.dateChecked }
          ]}
        />
      </div>
    </div>
  );
};

// ============================================================================
// 7. CLOUDFLARE SECURITY INTELLIGENCE MODULE (Read-Only v1)
// ============================================================================

export const SecurityIntelligenceModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
  onGoToIntegrations: () => void;
}> = ({ range, refreshTick, onGoToIntegrations }) => {
  const [snap, setSnap] = useState<CloudflareSecuritySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    searchIntelligenceService
      .getCloudflareAnalytics(range)
      .then((res) => setSnap(res))
      .catch((e) => setError(e?.message || 'Failed to load Cloudflare Security Intelligence.'))
      .finally(() => setLoading(false));
  }, [range.preset, range.startDate, range.endDate, refreshTick]);

  if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading Cloudflare Security Intelligence...</div>;
  if (error) return <NoticeBanner tone="danger" title="Cloudflare Analytics Error" message={error} />;
  if (!snap) return null;

  return (
    <div className="space-y-6">
      <ProvenanceBar provenance={snap.provenance} />

      <NoticeBanner
        tone="info"
        title="Read-Only Security Intelligence (Version 1)"
        message="This module queries read-only Cloudflare Analytics GraphQL datasets. It never performs automated firewall mutations or DNS/WAF rule edits from the dashboard."
      />

      {snap.provenance.state === 'unconfigured' && (
        <UnconfiguredPanel
          title="Cloudflare Analytics GraphQL API Not Configured"
          description="Add a scoped read-only CLOUDFLARE_API_TOKEN (Zone:Analytics:Read & Zone:Firewall Services:Read) and CLOUDFLARE_ZONE_ID in Integrations & Settings."
          requiredVars={['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ZONE_ID']}
          onGoToIntegrations={onGoToIntegrations}
        />
      )}

      {snap.planLimitations.map((lim, idx) => (
        <NoticeBanner key={idx} tone="warning" title="Cloudflare Plan / Dataset Limitation" message={lim} />
      ))}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <MetricCard label="Total HTTP Requests" value={formatNumber(snap.totals.totalRequests)} sublabel={`Unique visitors: ${formatNumber(snap.totals.uniqueVisitors)}`} source="Cloudflare GraphQL" state={snap.provenance.state} accent="cyan" />
        <MetricCard label="Cached vs. Origin" value={formatNumber(snap.totals.cachedRequests)} sublabel={`Origin: ${formatNumber(snap.totals.originRequests)}`} source="Cloudflare GraphQL" state={snap.provenance.state} accent="emerald" />
        <MetricCard label="Total Bandwidth" value={formatBytes(snap.totals.bandwidthBytes)} sublabel={`5xx: ${formatNumber(snap.totals.http5xxCount)} | 4xx: ${formatNumber(snap.totals.http4xxCount)}`} source="Cloudflare GraphQL" state={snap.provenance.state} accent="cyan" />
        <MetricCard label="WAF / Blocked Events" value={formatNumber(snap.totals.blockedRequests ?? snap.totals.wafEvents)} sublabel={`Challenged: ${formatNumber(snap.totals.challengedRequests)}`} source="Cloudflare GraphQL" state={snap.provenance.state} accent="rose" />
      </div>

      <TrendLineChart
        title="Edge HTTP Traffic & Security Threat Trend"
        points={snap.dailySeries.map((d) => ({ date: d.date, primary: d.requests, secondary: d.threats }))}
        primaryLabel="Total Requests"
        secondaryLabel="Threats"
        secondaryColor="#F43F5E"
        emptyMessage="Connect Cloudflare Analytics GraphQL API to plot edge HTTP request and threat trends."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <DataTable
          title="Scraper & Abusive Access Intelligence"
          rows={snap.scraperSignals}
          emptyMessage="No high-volume scraping or abusive agent signals observed in retrieved Cloudflare firewall datasets."
          columns={[
            {
              key: 'sev',
              label: 'Severity',
              render: (r) => (
                <span className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded ${r.severity === 'high' || r.severity === 'critical' ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'}`}>
                  {r.severity}
                </span>
              )
            },
            { key: 'desc', label: 'Observed Pattern', render: (r) => <div><div className="font-semibold text-white">{r.description}</div><div className="text-[11px] text-slate-400">{r.evidence}</div></div> },
            { key: 'cnt', label: 'Events', align: 'right', render: (r) => formatNumber(r.eventCount) }
          ]}
        />

        <DataTable
          title="Cloudflare Firewall & Edge Actions"
          rows={snap.firewallEvents}
          searchExtractor={(r) => `${r.action} ${r.path} ${r.userAgent}`}
          searchPlaceholder="Filter WAF events..."
          emptyMessage="No adaptive firewall events returned (depends on Cloudflare zone plan and token scope)."
          columns={[
            { key: 'act', label: 'Action', render: (r) => <span className="font-mono uppercase text-rose-300">{r.action}</span> },
            { key: 'path', label: 'Path', render: (r) => <span className="font-mono text-cyan-300">{r.path}</span> },
            { key: 'ua', label: 'User Agent', render: (r) => <span className="text-[11px] text-slate-400 truncate block max-w-[180px]">{r.userAgent || '—'}</span> },
            { key: 'cnt', label: 'Count', align: 'right', render: (r) => formatNumber(r.count) }
          ]}
        />
      </div>

      {/* HTTP Status Code Distribution */}
      <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300 mb-3 flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-400" />
          HTTP Response Code Distribution
        </h3>
        {snap.statusBreakdown.length === 0 ? (
          <p className="text-xs text-slate-400">Status code breakdown appears once Cloudflare Analytics is connected.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {snap.statusBreakdown.map((st) => (
              <div key={st.statusGroup} className="p-3 bg-[#071122] border border-slate-800 rounded-lg">
                <div className="text-[10px] font-mono uppercase text-slate-500">HTTP {st.statusGroup}</div>
                <div className={`text-lg font-bold tabular-nums mt-0.5 ${st.statusGroup === '5xx' ? 'text-rose-400' : st.statusGroup === '4xx' ? 'text-amber-300' : 'text-emerald-400'}`}>
                  {formatNumber(st.requests)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
