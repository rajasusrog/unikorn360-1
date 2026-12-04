import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Plus,
  Save,
  Search,
  Shield,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import {
  AutocompleteDevice,
  AutocompleteObservationCategory,
  AutocompletePersonalizationCondition,
  BrandEvidenceCategory,
  BrandEvidenceClassification,
  BrandEvidenceResolutionStatus,
  BrandEvidenceSeverity,
  BrandKeywordCategory,
  CloudflareSecuritySnapshot,
  DateRangeSelection
} from '../../../types/searchIntelligence';
import { searchIntelligenceService } from '../../../services/searchIntelligenceService';
import {
  BRAND_IDENTITY_CANONICAL_PATH,
  BRAND_INCIDENT_PLAYBOOK,
  IP_EVIDENCE_READINESS_CHECKLIST,
  OfficialSocialProfileSlot,
  SUGGESTED_AUTOCOMPLETE_TEST_PREFIXES
} from '../../../data/brandIdentityData';
import {
  BRAND_KEYWORD_CATEGORY_LABELS,
  CANONICAL_BRAND_KEYWORD_CATEGORIES,
  isConfusionBrandCategory,
  normalizeBrandKeywordCategory
} from '../../../lib/searchIntelligenceEngines';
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
// 5. BRAND AUTHORITY & BRAND DEFENCE INTELLIGENCE MODULE
// ============================================================================

const CLASSIFICATION_DESCRIPTIONS: Record<BrandEvidenceClassification, string> = {
  A: 'Cat A — Verified historical/official UNIKORN360 record',
  B: 'Cat B — Claimed historical use requiring dated proof',
  C: 'Cat C — Independent third-party use',
  D: 'Cat D — Unverified name similarity / SERP overlap',
  E: 'Cat E — Potential IP/impersonation issue for legal counsel'
};

const EVIDENCE_CATEGORY_OPTIONS: Array<{ value: BrandEvidenceCategory; label: string }> = [
  { value: 'name_confusion_observation', label: 'Name Confusion Observation' },
  { value: 'serp_ownership_check', label: 'Branded SERP Ownership Check' },
  { value: 'impersonation_incident', label: 'Impersonation / Lookalike Incident' },
  { value: 'historical_proof_record', label: 'Historical Brand Proof Record' },
  { value: 'trademark_filing_record', label: 'Trademark / IP Filing Record' },
  { value: 'external_mention', label: 'External Brand Mention' },
  { value: 'industry_citation', label: 'Industry Citation' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'press', label: 'Press Coverage' },
  { value: 'customer_review', label: 'Verified Customer Review' },
  { value: 'listing_update', label: 'Directory / Listing Update' }
];

type BrandSubTab = 'keywords' | 'autocomplete' | 'entity' | 'evidence' | 'ip_playbook';

const AUTOCOMPLETE_CATEGORY_LABELS: Record<AutocompleteObservationCategory, string> = {
  official_brand: 'Official UNIKORN360 Brand',
  spelling_confusion: 'Spelling Confusion (Unicorn360)',
  historical_confusion: 'Historical Name Confusion',
  third_party_unrelated: 'Third-Party / Unrelated'
};

const AUTOCOMPLETE_CONDITION_LABELS: Record<AutocompletePersonalizationCondition, string> = {
  incognito_signed_out: 'Incognito / Signed Out',
  signed_in_clean_profile: 'Signed-In Clean Profile',
  standard_browser: 'Standard Browser Session'
};

export const BrandAuthorityModule: React.FC<{
  range: DateRangeSelection;
  refreshTick: number;
  canManageSettings: boolean;
}> = ({ range, refreshTick, canManageSettings }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<BrandSubTab>('keywords');

  // Brand keyword rule form (Superadmin only)
  const [kwPattern, setKwPattern] = useState('');
  const [kwMatchType, setKwMatchType] = useState<'contains' | 'exact' | 'regex'>('contains');
  const [kwCategory, setKwCategory] = useState<BrandKeywordCategory>('official_exact_brand');
  const [kwGroup, setKwGroup] = useState('Official Exact Brand');
  const [kwFilterCategory, setKwFilterCategory] = useState<'all' | BrandKeywordCategory>('all');
  const [kwMsg, setKwMsg] = useState('');

  // Manual Autocomplete Observation Register form (Superadmin + Admin)
  const [acPrefix, setAcPrefix] = useState('unikorn360');
  const [acSuggestion, setAcSuggestion] = useState('');
  const [acPosition, setAcPosition] = useState<number>(1);
  const [acCountry, setAcCountry] = useState('India');
  const [acLanguage, setAcLanguage] = useState('en-IN');
  const [acDevice, setAcDevice] = useState<AutocompleteDevice>('desktop');
  const [acCondition, setAcCondition] = useState<AutocompletePersonalizationCondition>('incognito_signed_out');
  const [acDate, setAcDate] = useState(new Date().toISOString().slice(0, 10));
  const [acScreenshotRef, setAcScreenshotRef] = useState('');
  const [acCategory, setAcCategory] = useState<AutocompleteObservationCategory>('official_brand');
  const [acNotes, setAcNotes] = useState('');
  const [acFilterMode, setAcFilterMode] = useState<'all' | 'spelling_confusion_report'>('all');
  const [acMsg, setAcMsg] = useState('');
  const [exportingAcCsv, setExportingAcCsv] = useState(false);

  // Verified social profile registry drafts (Superadmin only)
  const [socialDrafts, setSocialDrafts] = useState<Record<string, string>>({});
  const [socialSavingId, setSocialSavingId] = useState<string | null>(null);
  const [socialMsg, setSocialMsg] = useState<{ tone: 'info' | 'danger'; text: string } | null>(null);

  // Brand Defence Evidence Register form (Superadmin + Admin)
  const [mCategory, setMCategory] = useState<BrandEvidenceCategory>('name_confusion_observation');
  const [mClassification, setMClassification] = useState<BrandEvidenceClassification>('D');
  const [mSeverity, setMSeverity] = useState<BrandEvidenceSeverity>('medium');
  const [mResolutionStatus, setMResolutionStatus] = useState<BrandEvidenceResolutionStatus>('documented');
  const [mTitle, setMTitle] = useState('');
  const [mPlatform, setMPlatform] = useState('');
  const [mUrl, setMUrl] = useState('');
  const [mArchiveRef, setMArchiveRef] = useState('');
  const [mDate, setMDate] = useState(new Date().toISOString().slice(0, 10));
  const [mNotes, setMNotes] = useState('');
  const [mFilterClass, setMFilterClass] = useState<'all' | BrandEvidenceClassification>('all');
  const [mFilterStatus, setMFilterStatus] = useState<'all' | BrandEvidenceResolutionStatus>('all');
  const [mMsg, setMMsg] = useState('');
  const [exportingCsv, setExportingCsv] = useState(false);

  // IP Readiness Checklist state
  const [ipSaving, setIpSaving] = useState(false);

  const loadBrand = () => {
    setLoading(true);
    searchIntelligenceService
      .getBrandOverview(range)
      .then((res) => {
        setData(res);
        const drafts: Record<string, string> = {};
        for (const slot of (res.socialProfiles || []) as OfficialSocialProfileSlot[]) {
          drafts[slot.id] = slot.url || '';
        }
        setSocialDrafts(drafts);
      })
      .catch((e) => setError(e?.message || 'Failed to load Brand Defence intelligence.'))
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
        category: kwCategory,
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

  const handleSaveSocialProfile = async (slotId: OfficialSocialProfileSlot['id']) => {
    setSocialSavingId(slotId);
    setSocialMsg(null);
    try {
      const raw = (socialDrafts[slotId] || '').trim();
      const res = await searchIntelligenceService.updateBrandSocialProfile({
        id: slotId,
        url: raw ? raw : null
      });
      setData((prev: any) =>
        prev
          ? {
              ...prev,
              socialProfiles: res.socialProfiles,
              entityProfile: res.entityProfile
            }
          : prev
      );
      setSocialMsg({
        tone: 'info',
        text: raw
          ? `Verified HTTPS profile saved for ${res.slot.platform}.`
          : `Cleared unverified URL for ${res.slot.platform}.`
      });
    } catch (err: any) {
      setSocialMsg({ tone: 'danger', text: err?.message || 'Failed to update social profile.' });
    } finally {
      setSocialSavingId(null);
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
        classification: mClassification,
        severity: mSeverity,
        archiveReference: mArchiveRef || undefined,
        resolutionStatus: mResolutionStatus,
        notes: mNotes
      });
      setData((prev: any) => (prev ? { ...prev, mentions: res.mentions } : prev));
      setMTitle('');
      setMPlatform('');
      setMUrl('');
      setMArchiveRef('');
      setMNotes('');
      setMMsg('Evidence-backed Brand Defence record logged.');
    } catch (err: any) {
      setMMsg(err?.message || 'Failed to record brand evidence.');
    }
  };

  const handleStatusChange = async (id: string, resolutionStatus: BrandEvidenceResolutionStatus) => {
    setMMsg('');
    try {
      const res = await searchIntelligenceService.updateBrandMention({ id, resolutionStatus });
      setData((prev: any) => (prev ? { ...prev, mentions: res.mentions } : prev));
    } catch (err: any) {
      setMMsg(err?.message || 'Status update failed.');
    }
  };

  const handleDeleteMention = async (id: string) => {
    try {
      const res = await searchIntelligenceService.deleteBrandMention(id);
      setData((prev: any) => (prev ? { ...prev, mentions: res.mentions } : prev));
    } catch (err: any) {
      setMMsg(err?.message || 'Delete failed.');
    }
  };

  const handleExportEvidenceDossier = async () => {
    setExportingCsv(true);
    setMMsg('');
    try {
      await searchIntelligenceService.downloadCsvReport('brand-evidence', range);
    } catch (err: any) {
      setMMsg(err?.message || 'Evidence dossier export failed.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleAddAutocompleteObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setAcMsg('');
    try {
      const res = await searchIntelligenceService.addAutocompleteObservation({
        prefix: acPrefix,
        displayedSuggestion: acSuggestion,
        position: acPosition,
        country: acCountry,
        language: acLanguage,
        device: acDevice,
        personalizationCondition: acCondition,
        observedDate: acDate,
        screenshotReference: acScreenshotRef || undefined,
        observationCategory: acCategory,
        notes: acNotes
      });
      setData((prev: any) => (prev ? { ...prev, autocompleteObservations: res.observations } : prev));
      setAcSuggestion('');
      setAcScreenshotRef('');
      setAcNotes('');
      setAcMsg('Manual point-in-time Autocomplete observation recorded.');
    } catch (err: any) {
      setAcMsg(err?.message || 'Failed to record Autocomplete observation.');
    }
  };

  const handleDeleteAutocompleteObservation = async (id: string) => {
    setAcMsg('');
    try {
      const res = await searchIntelligenceService.deleteAutocompleteObservation(id);
      setData((prev: any) => (prev ? { ...prev, autocompleteObservations: res.observations } : prev));
    } catch (err: any) {
      setAcMsg(err?.message || 'Failed to delete Autocomplete observation.');
    }
  };

  const handleExportAutocompleteCsv = async () => {
    setExportingAcCsv(true);
    setAcMsg('');
    try {
      await searchIntelligenceService.downloadCsvReport('autocomplete-observations', range);
    } catch (err: any) {
      setAcMsg(err?.message || 'Autocomplete CSV export failed.');
    } finally {
      setExportingAcCsv(false);
    }
  };

  const handleToggleIpChecklist = async (itemId: string) => {
    const currentIds: string[] = data?.ipChecklistIds || [];
    const nextIds = currentIds.includes(itemId)
      ? currentIds.filter((id) => id !== itemId)
      : [...currentIds, itemId];
    setData((prev: any) => (prev ? { ...prev, ipChecklistIds: nextIds } : prev));
    setIpSaving(true);
    try {
      await searchIntelligenceService.updateBrandIpChecklist(nextIds);
    } catch {
      // Revert on failure
      setData((prev: any) => (prev ? { ...prev, ipChecklistIds: currentIds } : prev));
    } finally {
      setIpSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-xs text-slate-400">Loading Brand Defence &amp; Entity intelligence...</div>;
  if (error) return <NoticeBanner tone="danger" title="Brand Intelligence Error" message={error} />;
  if (!data) return null;

  const entity = data.entityProfile;
  const socialSlots: OfficialSocialProfileSlot[] = data.socialProfiles || [];
  const verifiedSocialCount = socialSlots.filter((s) => s.verified && Boolean(s.url)).length;
  const allKeywords = data.keywords || [];
  const filteredKeywords =
    kwFilterCategory === 'all'
      ? allKeywords
      : allKeywords.filter(
          (k: any) => normalizeBrandKeywordCategory(k.category || 'official_exact_brand') === kwFilterCategory
        );

  const allMentions = data.mentions || [];
  const filteredMentions = allMentions.filter((m: any) => {
    if (mFilterClass !== 'all' && (m.classification || 'A') !== mFilterClass) return false;
    if (mFilterStatus !== 'all' && (m.resolutionStatus || 'documented') !== mFilterStatus) return false;
    return true;
  });

  const allAutocomplete = data.autocompleteObservations || [];
  const spellingConfusionAutocomplete = allAutocomplete.filter(
    (o: any) => o.observationCategory === 'spelling_confusion' || o.observationCategory === 'historical_confusion'
  );
  const displayedAutocomplete =
    acFilterMode === 'spelling_confusion_report' ? spellingConfusionAutocomplete : allAutocomplete;
  const suggestedPrefixes: string[] =
    data.suggestedAutocompletePrefixes || [...SUGGESTED_AUTOCOMPLETE_TEST_PREFIXES];

  const completedIpIds: string[] = data.ipChecklistIds || [];

  const subTabs: Array<{ id: BrandSubTab; label: string; badge?: string }> = [
    { id: 'keywords', label: 'Brand Queries & Taxonomy', badge: `${allKeywords.length}` },
    { id: 'autocomplete', label: 'Autocomplete Register', badge: `${allAutocomplete.length}` },
    { id: 'entity', label: 'Entity & SERP Ownership', badge: `${verifiedSocialCount}/${socialSlots.length}` },
    { id: 'evidence', label: 'Evidence Register (A–E)', badge: `${allMentions.length}` },
    {
      id: 'ip_playbook',
      label: 'IP Readiness & Playbook',
      badge: `${completedIpIds.length}/${IP_EVIDENCE_READINESS_CHECKLIST.length}`
    }
  ];

  const unconfigured = data.provenance.state === 'unconfigured';

  return (
    <div className="space-y-6">
      <ProvenanceBar provenance={data.provenance} />

      {/* Top KPI Strip — Strictly Separating Exact Brand, Approved Variations, Isolated Confusion & Manual Logs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          label="Exact Official Brand (UNIKORN360)"
          value={unconfigured ? '—' : formatNumber(data.summary.exactBrandClicks ?? 0)}
          sublabel={
            unconfigured
              ? 'Connect GSC or Bing to stream own-site clicks'
              : `Impr: ${formatNumber(data.summary.exactBrandImpressions ?? 0)} · Queries: ${data.summary.exactBrandQueryCount ?? 0}`
          }
          source="Own-Site GSC + Bing Telemetry"
          state={data.provenance.state}
          accent="amber"
        />
        <MetricCard
          label="All Official Branded (incl. Variations)"
          value={unconfigured ? '—' : formatNumber(data.summary.brandedClicks ?? 0)}
          sublabel={
            unconfigured
              ? 'Includes UNIKORN 360 & business-identity queries'
              : `CTR: ${formatPercent(data.summary.brandedCtr)} · Avg Pos: ${
                  typeof data.summary.brandedAvgPosition === 'number'
                    ? data.summary.brandedAvgPosition.toFixed(1)
                    : '—'
                } · Var Clicks: ${formatNumber(data.summary.approvedVariationClicks ?? 0)}`
          }
          source="Own-Site GSC + Bing Telemetry"
          state={data.provenance.state}
          accent="amber"
        />
        <MetricCard
          label="Spelling & Historical Confusion"
          value={unconfigured ? '—' : formatNumber(data.summary.confusionMonitoringClicks ?? 0)}
          sublabel={
            unconfigured
              ? 'Unicorn360 / UnicornNexus360 — Isolated'
              : `Spelling: ${data.summary.possibleSpellingConfusionQueryCount ?? 0} · Historical: ${data.summary.historicalConfusionQueryCount ?? 0} (Excluded from totals)`
          }
          source="Isolated Confusion Classifier"
          state={data.provenance.state}
          accent="cyan"
        />
        <MetricCard
          label="Manual Registers & Profiles"
          value={`${formatNumber(allAutocomplete.length)} / ${formatNumber(allMentions.length)}`}
          sublabel={`Autocomplete logs / Evidence · ${verifiedSocialCount}/${socialSlots.length} profiles`}
          source="Manual Admin Logs (Point-in-Time)"
          state="live"
          accent="emerald"
        />
      </div>

      {/* Segmented Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Brand Defence Intelligence Sections"
        className="flex flex-wrap gap-2 border-b border-slate-800/90 pb-3"
      >
        {subTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 border transition-colors cursor-pointer ${
                active
                  ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                  : 'bg-[#0B162C] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded bg-[#071122] text-slate-300 border border-slate-800">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: BRAND QUERY CLASSIFICATION & SEARCH TELEMETRY              */}
      {/* ================================================================= */}
      {activeTab === 'keywords' && (
        <div className="space-y-6">
          <NoticeBanner
            tone="info"
            title="Strict Provenance & Search Console Boundaries"
            message="Search Console and Bing Webmaster metrics below reflect own-site impressions and clicks on www.unikorn360.com only (subject to Google Search Console privacy filtering for rare queries). Search Console does NOT provide Google Autocomplete suggestions. Spelling-confusion queries (Unicorn360, Unicorn 360, Unicorn-360) and historical-name queries (UnicornNexus360) are strictly excluded from official branded totals."
          />

          {/* 7-Category Brand Taxonomy Breakdown */}
          <DataTable
            title="Brand Search Query Taxonomy Breakdown (Official Brand vs. Isolated Confusion)"
            rows={data.categoryBreakdown || []}
            pageSize={8}
            columns={[
              {
                key: 'label',
                label: 'Classification Category',
                render: (r: any) => <span className="font-semibold text-white">{r.label}</span>
              },
              {
                key: 'scope',
                label: 'Totals Policy',
                render: (r: any) =>
                  r.includedInBrandedTotals ? (
                    <span className="font-mono text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded">
                      Official Branded Totals
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded">
                      Monitoring Only (Excluded)
                    </span>
                  )
              },
              {
                key: 'qCount',
                label: 'Queries',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">
                    {unconfigured ? '—' : formatNumber(r.queryCount)}
                  </span>
                )
              },
              {
                key: 'clicks',
                label: 'Clicks',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">
                    {unconfigured ? '—' : formatNumber(r.clicks)}
                  </span>
                )
              },
              {
                key: 'impressions',
                label: 'Impressions',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">
                    {unconfigured ? '—' : formatNumber(r.impressions)}
                  </span>
                )
              },
              {
                key: 'ctr',
                label: 'CTR',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">
                    {unconfigured ? '—' : formatPercent(r.ctr)}
                  </span>
                )
              },
              {
                key: 'avgPos',
                label: 'Avg Pos',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">
                    {unconfigured || typeof r.avgPosition !== 'number' ? '—' : r.avgPosition.toFixed(1)}
                  </span>
                )
              }
            ]}
          />

          {/* Official Branded Queries Table */}
          <DataTable
            title="Official Branded Search Queries (UNIKORN360, Approved Variations & Business Identity)"
            rows={data.brandedQueries || []}
            pageSize={8}
            emptyMessage="No official branded search queries loaded yet. Connect Google Search Console or Bing Webmaster API in Integrations & Settings to stream live own-site search telemetry."
            columns={[
              {
                key: 'query',
                label: 'Raw Search Query',
                render: (r: any) => <span className="font-mono text-white">{r.query}</span>
              },
              {
                key: 'cat',
                label: 'Classification',
                render: (r: any) => (
                  <span className="font-mono text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded">
                    {r.classificationLabel || r.brandGroup || 'Official Brand'}
                  </span>
                )
              },
              {
                key: 'clicks',
                label: 'Clicks',
                align: 'right',
                render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.clicks)}</span>
              },
              {
                key: 'impressions',
                label: 'Impressions',
                align: 'right',
                render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.impressions)}</span>
              },
              {
                key: 'ctr',
                label: 'CTR',
                align: 'right',
                render: (r: any) => <span className="font-mono tabular-nums">{formatPercent(r.ctr)}</span>
              },
              {
                key: 'pos',
                label: 'Avg Pos',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">
                    {typeof r.position === 'number' ? r.position.toFixed(1) : '—'}
                  </span>
                )
              },
              {
                key: 'src',
                label: 'Source',
                render: (r: any) => <span className="text-[11px] text-slate-400">{r.source || 'GSC / Bing'}</span>
              }
            ]}
          />

          {/* Isolated Spelling & Historical Confusion Queries */}
          <DataTable
            title="Isolated Spelling & Historical Confusion Queries (Excluded from Official Branded Totals)"
            rows={data.confusionMonitoringQueries || []}
            pageSize={6}
            emptyMessage="No spelling-confusion (Unicorn360 / Unicorn 360 / Unicorn-360) or historical-name (UnicornNexus360) queries observed in connected GSC/Bing data for this window."
            columns={[
              {
                key: 'query',
                label: 'Raw Search Query',
                render: (r: any) => <span className="font-mono text-amber-300">{r.query}</span>
              },
              {
                key: 'type',
                label: 'Confusion Category',
                render: (r: any) => (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] text-amber-200 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded">
                      {r.isHistoricalConfusion ? 'Historical Name Investigation' : 'Possible Spelling Confusion'}
                    </span>
                    {r.requiresInvestigation && (
                      <span className="font-mono text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/25 px-1.5 py-0.5 rounded">
                        Review
                      </span>
                    )}
                  </div>
                )
              },
              {
                key: 'rule',
                label: 'Matched Rule',
                render: (r: any) => <span className="text-slate-300 text-xs">{r.matchedBrandRule || '—'}</span>
              },
              {
                key: 'clicks',
                label: 'Clicks',
                align: 'right',
                render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.clicks)}</span>
              },
              {
                key: 'impressions',
                label: 'Impressions',
                align: 'right',
                render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.impressions)}</span>
              },
              {
                key: 'pos',
                label: 'Avg Pos',
                align: 'right',
                render: (r: any) => (
                  <span className="font-mono tabular-nums">{typeof r.position === 'number' ? r.position.toFixed(1) : '—'}</span>
                )
              }
            ]}
          />

          {/* Landing-Page Distribution & Period-over-Period Comparison (Connected GSC Only) */}
          <div className="space-y-3">
            {data.historicalComparison && (
              <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-white">GSC Period-over-Period Comparison</div>
                  <div className="text-[11px] text-slate-400">
                    Current ({data.historicalComparison.currentPeriod.startDate} → {data.historicalComparison.currentPeriod.endDate}) vs. Previous ({data.historicalComparison.previousPeriod.startDate} → {data.historicalComparison.previousPeriod.endDate})
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 font-mono tabular-nums">
                  <div>
                    <span className="text-slate-400">Clicks: </span>
                    <span className="text-white font-semibold">{formatNumber(data.historicalComparison.currentClicks)}</span>
                    {typeof data.historicalComparison.clicksDeltaPct === 'number' && (
                      <span className={`ml-1.5 ${data.historicalComparison.clicksDeltaPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        ({data.historicalComparison.clicksDeltaPct >= 0 ? '+' : ''}
                        {data.historicalComparison.clicksDeltaPct.toFixed(1)}%)
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-400">Impressions: </span>
                    <span className="text-white font-semibold">{formatNumber(data.historicalComparison.currentImpressions)}</span>
                    {typeof data.historicalComparison.impressionsDeltaPct === 'number' && (
                      <span className={`ml-1.5 ${data.historicalComparison.impressionsDeltaPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        ({data.historicalComparison.impressionsDeltaPct >= 0 ? '+' : ''}
                        {data.historicalComparison.impressionsDeltaPct.toFixed(1)}%)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
            <DataTable
              title="Search Console Landing-Page Distribution (Own-Site Pages)"
              rows={data.landingPageDistribution || []}
              pageSize={6}
              emptyMessage="No Search Console landing-page data loaded for this window. Connect Google Search Console to view page-level impressions, clicks, CTR, and period deltas."
              columns={[
                {
                  key: 'page',
                  label: 'Landing Page URL',
                  render: (r: any) => <span className="font-mono text-cyan-300 text-[11px]">{r.page}</span>
                },
                {
                  key: 'clicks',
                  label: 'Clicks',
                  align: 'right',
                  render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.clicks)}</span>
                },
                {
                  key: 'delta',
                  label: 'Prev Delta',
                  align: 'right',
                  render: (r: any) =>
                    typeof r.clicksDelta === 'number' ? (
                      <span className={`font-mono tabular-nums ${r.clicksDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {r.clicksDelta >= 0 ? `+${r.clicksDelta}` : r.clicksDelta}
                      </span>
                    ) : (
                      <span className="font-mono text-slate-500">—</span>
                    )
                },
                {
                  key: 'impressions',
                  label: 'Impressions',
                  align: 'right',
                  render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.impressions)}</span>
                },
                {
                  key: 'ctr',
                  label: 'CTR',
                  align: 'right',
                  render: (r: any) => <span className="font-mono tabular-nums">{formatPercent(r.ctr)}</span>
                },
                {
                  key: 'pos',
                  label: 'Avg Pos',
                  align: 'right',
                  render: (r: any) => (
                    <span className="font-mono tabular-nums">
                      {typeof r.position === 'number' ? r.position.toFixed(1) : '—'}
                    </span>
                  )
                }
              ]}
            />
          </div>

          {/* Configurable Brand Classification Rules */}
          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Brand Search Query Classification Rules</h3>
                <p className="text-[11px] text-slate-400">
                  Spelling-confusion and historical-confusion rules are automatically marked Monitoring Only so they never contaminate official UNIKORN360 branded totals.
                </p>
              </div>
              {!canManageSettings && (
                <span className="text-[10px] font-mono text-amber-300 border border-amber-500/30 bg-amber-500/10 px-2 py-1 rounded">
                  Read-Only (Superadmin required to edit rules)
                </span>
              )}
            </div>

            {canManageSettings && (
              <form onSubmit={handleAddKeyword} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <input
                  type="text"
                  required
                  value={kwPattern}
                  onChange={(e) => setKwPattern(e.target.value)}
                  placeholder="Pattern or regex (e.g. unikorn360)"
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
                />
                <select
                  value={kwCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value as BrandKeywordCategory;
                    setKwCategory(nextCat);
                    setKwGroup(BRAND_KEYWORD_CATEGORY_LABELS[nextCat] || 'Custom Brand');
                  }}
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                >
                  {CANONICAL_BRAND_KEYWORD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {BRAND_KEYWORD_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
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
                  placeholder="Group label"
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Rule
                </button>
              </form>
            )}
            {kwMsg && <p className="text-xs text-cyan-300">{kwMsg}</p>}

            {/* Crisp flat segmented filter buttons */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setKwFilterCategory('all')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                  kwFilterCategory === 'all'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                    : 'bg-[#071122] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                All Categories ({allKeywords.length})
              </button>
              {CANONICAL_BRAND_KEYWORD_CATEGORIES.map((cat) => {
                const count = allKeywords.filter(
                  (k: any) => normalizeBrandKeywordCategory(k.category || 'official_exact_brand') === cat
                ).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setKwFilterCategory(cat)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                      kwFilterCategory === cat
                        ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                        : 'bg-[#071122] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {BRAND_KEYWORD_CATEGORY_LABELS[cat]} ({count})
                  </button>
                );
              })}
            </div>

            <DataTable
              rows={filteredKeywords}
              pageSize={10}
              columns={[
                {
                  key: 'pattern',
                  label: 'Pattern',
                  render: (r: any) => <span className="font-mono text-amber-300">{r.pattern}</span>
                },
                {
                  key: 'cat',
                  label: 'Category',
                  render: (r: any) => {
                    const cat = normalizeBrandKeywordCategory(r.category || 'official_exact_brand');
                    const isolated = isConfusionBrandCategory(cat) || r.includeInBrandedTotals === false;
                    return (
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                          isolated
                            ? 'text-amber-300 bg-amber-500/10 border-amber-500/30'
                            : 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25'
                        }`}
                      >
                        {BRAND_KEYWORD_CATEGORY_LABELS[cat]}
                      </span>
                    );
                  }
                },
                {
                  key: 'type',
                  label: 'Match',
                  render: (r: any) => <span className="font-mono uppercase text-[10px] text-slate-300">{r.matchType}</span>
                },
                {
                  key: 'notes',
                  label: 'Governance Notes',
                  render: (r: any) => <span className="text-slate-400 text-xs">{r.notes || '—'}</span>
                },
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: MANUAL AUTOCOMPLETE OBSERVATION REGISTER                   */}
      {/* ================================================================= */}
      {activeTab === 'autocomplete' && (
        <div className="space-y-6">
          <NoticeBanner
            tone="warning"
            title="Manual Point-in-Time Observation Register (Not Automated Scraping or Population Telemetry)"
            message="Google Search Console does not expose Google Autocomplete predictions, and UNIKORN360 does not run automated Google Autocomplete scrapers. Every entry below is a manually recorded, point-in-time browser observation logged by an authorized administrator under documented country, language, device, and personalization conditions."
          />

          {/* Summary KPI row for Manual Autocomplete Register */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <MetricCard
              label="Total Manual Observations"
              value={formatNumber(allAutocomplete.length)}
              sublabel="Point-in-time admin logs"
              source="Manual Observation Register"
              state="live"
              accent="cyan"
            />
            <MetricCard
              label="Official UNIKORN360 Suggestions"
              value={formatNumber(
                allAutocomplete.filter((o: any) => o.observationCategory === 'official_brand').length
              )}
              sublabel="Observed official K-spelling predictions"
              source="Manual Observation Register"
              state="live"
              accent="emerald"
            />
            <MetricCard
              label="Spelling-Confusion Suggestions"
              value={formatNumber(
                allAutocomplete.filter((o: any) => o.observationCategory === 'spelling_confusion').length
              )}
              sublabel="Unicorn360 / Unicorn 360 / Unicorn-360"
              source="Manual Observation Register"
              state="live"
              accent="amber"
            />
            <MetricCard
              label="Historical-Name Suggestions"
              value={formatNumber(
                allAutocomplete.filter((o: any) => o.observationCategory === 'historical_confusion').length
              )}
              sublabel="UnicornNexus360 investigation track"
              source="Manual Observation Register"
              state="live"
              accent="amber"
            />
          </div>

          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Search className="w-4 h-4 text-cyan-400" />
                  Log Manual Google Autocomplete Observation
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Test using a signed-out incognito window for India (`en-IN`) and international baselines. Select a standardized test prefix below or enter a custom prefix.
                </p>
              </div>
              <button
                type="button"
                disabled={exportingAcCsv}
                onClick={handleExportAutocompleteCsv}
                className="px-3.5 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingAcCsv ? 'Exporting CSV...' : 'Export Autocomplete CSV'}
              </button>
            </div>

            {/* Standardized Test Prefix Quick-Select */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 mr-1">Standard Test Prefixes:</span>
              {suggestedPrefixes.map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => setAcPrefix(pref)}
                  className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${
                    acPrefix === pref
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                      : 'bg-[#071122] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddAutocompleteObservation} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={acPrefix}
                onChange={(e) => setAcPrefix(e.target.value)}
                placeholder="Query prefix tested (e.g. unikorn360)"
                aria-label="Query prefix tested"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
              />
              <input
                type="text"
                required
                value={acSuggestion}
                onChange={(e) => setAcSuggestion(e.target.value)}
                placeholder="Exact displayed suggestion text"
                aria-label="Displayed suggestion"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={acPosition}
                  onChange={(e) => setAcPosition(Number(e.target.value))}
                  aria-label="Suggestion position"
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((pos) => (
                    <option key={pos} value={pos}>
                      Position #{pos}
                    </option>
                  ))}
                </select>
                <select
                  value={acCategory}
                  onChange={(e) => setAcCategory(e.target.value as AutocompleteObservationCategory)}
                  aria-label="Observation category"
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                >
                  {(Object.keys(AUTOCOMPLETE_CATEGORY_LABELS) as AutocompleteObservationCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {AUTOCOMPLETE_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                required
                value={acCountry}
                onChange={(e) => setAcCountry(e.target.value)}
                placeholder="Country (e.g. India, United States)"
                aria-label="Country"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                required
                value={acLanguage}
                onChange={(e) => setAcLanguage(e.target.value)}
                placeholder="Language (e.g. en-IN, en-US)"
                aria-label="Language"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={acDevice}
                  onChange={(e) => setAcDevice(e.target.value as AutocompleteDevice)}
                  aria-label="Device"
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                >
                  <option value="desktop">Desktop</option>
                  <option value="mobile">Mobile</option>
                  <option value="tablet">Tablet</option>
                </select>
                <input
                  type="date"
                  required
                  value={acDate}
                  onChange={(e) => setAcDate(e.target.value)}
                  aria-label="Observation date"
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                />
              </div>

              <select
                value={acCondition}
                onChange={(e) => setAcCondition(e.target.value as AutocompletePersonalizationCondition)}
                aria-label="Browser personalization condition"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              >
                {(Object.keys(AUTOCOMPLETE_CONDITION_LABELS) as AutocompletePersonalizationCondition[]).map((cond) => (
                  <option key={cond} value={cond}>
                    {AUTOCOMPLETE_CONDITION_LABELS[cond]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={acScreenshotRef}
                onChange={(e) => setAcScreenshotRef(e.target.value)}
                placeholder="Screenshot / Evidence File Ref (optional)"
                aria-label="Screenshot or evidence reference"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#06162D] text-xs font-bold rounded-lg cursor-pointer"
              >
                Record Manual Observation
              </button>

              <input
                type="text"
                value={acNotes}
                onChange={(e) => setAcNotes(e.target.value)}
                placeholder="Objective observation notes (e.g. observed in Chrome Incognito, Bengaluru IP, no prior session)..."
                aria-label="Observation notes"
                className="sm:col-span-3 px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              />
            </form>
            {acMsg && <p className="text-xs text-emerald-300">{acMsg}</p>}

            {/* Dedicated View Toggle: All Observations vs Spelling-Confusion Observations Report */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => setAcFilterMode('all')}
                className={`px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                  acFilterMode === 'all'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                    : 'bg-[#071122] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                All Manual Observations ({allAutocomplete.length})
              </button>
              <button
                type="button"
                onClick={() => setAcFilterMode('spelling_confusion_report')}
                className={`px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                  acFilterMode === 'spelling_confusion_report'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                    : 'bg-[#071122] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                Spelling &amp; Historical Confusion Observations Report ({spellingConfusionAutocomplete.length})
              </button>
            </div>

            <DataTable
              rows={displayedAutocomplete}
              pageSize={10}
              emptyMessage={
                acFilterMode === 'spelling_confusion_report'
                  ? 'No spelling-confusion or historical-name Autocomplete observations have been logged yet.'
                  : 'No manual Autocomplete observations logged yet. Record periodic signed-out incognito tests across the standardized UNIKORN360 prefixes above.'
              }
              columns={[
                {
                  key: 'prefix',
                  label: 'Prefix → Suggestion',
                  render: (r: any) => (
                    <div className="max-w-xs">
                      <div className="font-mono text-[11px] text-cyan-300">Prefix: {r.prefix}</div>
                      <div className="font-semibold text-white">
                        #{r.position} · {r.displayedSuggestion}
                      </div>
                      {r.screenshotReference && (
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          Evidence Ref: {r.screenshotReference}
                        </div>
                      )}
                    </div>
                  )
                },
                {
                  key: 'category',
                  label: 'Category',
                  render: (r: any) => {
                    const cat = (r.observationCategory || 'official_brand') as AutocompleteObservationCategory;
                    const isConfusion = cat === 'spelling_confusion' || cat === 'historical_confusion';
                    return (
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                          isConfusion
                            ? 'text-amber-200 bg-amber-500/15 border-amber-500/35'
                            : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
                        }`}
                      >
                        {AUTOCOMPLETE_CATEGORY_LABELS[cat]}
                      </span>
                    );
                  }
                },
                {
                  key: 'env',
                  label: 'Test Environment',
                  render: (r: any) => (
                    <div className="text-[11px] text-slate-300">
                      <div>
                        {r.country} ({r.language}) · <span className="uppercase font-mono text-[10px]">{r.device}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {AUTOCOMPLETE_CONDITION_LABELS[r.personalizationCondition as AutocompletePersonalizationCondition] ||
                          r.personalizationCondition}
                      </div>
                    </div>
                  )
                },
                {
                  key: 'date',
                  label: 'Observed',
                  render: (r: any) => (
                    <div className="font-mono text-[11px] tabular-nums text-slate-300">
                      <div>{r.observedDate}</div>
                      {r.recordedBy && <div className="text-[10px] text-slate-500 truncate max-w-[140px]">{r.recordedBy}</div>}
                    </div>
                  )
                },
                {
                  key: 'notes',
                  label: 'Notes',
                  render: (r: any) => <span className="text-xs text-slate-400">{r.notes || '—'}</span>
                },
                {
                  key: 'del',
                  label: '',
                  align: 'right',
                  render: (r: any) => (
                    <button
                      type="button"
                      onClick={() => handleDeleteAutocompleteObservation(r.id)}
                      className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                      title="Delete observation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )
                }
              ]}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: VERIFIED ENTITY, SERP OWNERSHIP & SOCIAL PROFILE REGISTRY  */}
      {/* ================================================================= */}
      {activeTab === 'entity' && (
        <div className="space-y-6">
          {/* Verified Primary Entity Profile */}
          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                Verified Primary Entity Profile — {entity.companyName}
              </h3>
              <a
                href={BRAND_IDENTITY_CANONICAL_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1.5"
              >
                Open Public Official Identity Hub <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-[#071122] border border-slate-800 rounded-lg space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Legal &amp; Tax Identity</div>
                <div className="font-bold text-white">{entity.companyName}</div>
                <div className="text-slate-300">Proprietor: {entity.founder || 'S. Rajkumar'}</div>
                <div className="font-mono text-cyan-300">GSTIN: {entity.gstin}</div>
                <div className="text-slate-400">{entity.registeredOffice}</div>
              </div>
              <div className="p-3.5 bg-[#071122] border border-slate-800 rounded-lg space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Verified Contact &amp; Canonical Hub</div>
                <div className="text-slate-200">Phone: {entity.phone}</div>
                <div className="text-slate-200">Email: {entity.email}</div>
                <div className="font-mono text-cyan-300 text-[11px] break-all">
                  {entity.officialIdentityUrl || `${entity.canonicalOrigin}${BRAND_IDENTITY_CANONICAL_PATH}`}
                </div>
                <div className="text-[11px] text-slate-400">
                  Unverified historical naming claims remain strictly unpublished until dated proof is logged.
                </div>
              </div>
              <div className="p-3.5 bg-[#071122] border border-slate-800 rounded-lg space-y-1.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Authorized Domains &amp; Products</div>
                <div className="text-cyan-300 font-medium">{entity.products.join(' • ')}</div>
                <div className="text-[11px] text-slate-400">{entity.divisions.length} verified service divisions</div>
                <div className="pt-1 space-y-0.5 font-mono text-[10px] text-slate-400">
                  {(entity.authorizedSubdomains || []).map((dom: string) => (
                    <div key={dom} className="truncate">{dom}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Top-10 Branded SERP Ownership Scorecard */}
          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  Branded SERP Ownership &amp; Verified Social Profile Registry
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Save exact verified <code className="text-cyan-300">https://</code> URLs for official UNIKORN360 profiles. Only verified HTTPS profiles are eligible for Schema.org <code className="text-cyan-300">sameAs</code> emission and SERP ownership tracking.
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded">
                Verified Channels: {verifiedSocialCount} / {socialSlots.length}
              </div>
            </div>

            {socialMsg && (
              <NoticeBanner
                tone={socialMsg.tone === 'danger' ? 'danger' : 'info'}
                title="Verified Profile Registry"
                message={socialMsg.text}
              />
            )}

            {!canManageSettings && (
              <NoticeBanner
                tone="warning"
                title="Read-Only Registry"
                message="Only Superadmins may add or modify official UNIKORN360 external profile URLs."
              />
            )}

            <div className="divide-y divide-slate-800/80 border border-slate-800/80 rounded-lg overflow-hidden">
              {socialSlots.map((slot) => {
                const draftVal = socialDrafts[slot.id] ?? '';
                const isBusy = socialSavingId === slot.id;
                return (
                  <div
                    key={slot.id}
                    className="p-3.5 bg-[#071122] flex flex-col lg:flex-row lg:items-center gap-3 justify-between"
                  >
                    <div className="min-w-0 lg:w-72 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">{slot.platform}</span>
                        {slot.verified && slot.url ? (
                          <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                            Verified
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded">
                            Pending URL
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{slot.notes}</p>
                    </div>

                    <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="url"
                        disabled={!canManageSettings || isBusy}
                        value={draftVal}
                        onChange={(e) =>
                          setSocialDrafts((prev) => ({ ...prev, [slot.id]: e.target.value }))
                        }
                        placeholder="https://... (enter exact verified profile URL)"
                        className="flex-1 px-3 py-2 bg-[#0B162C] border border-slate-700 rounded-lg text-xs text-white font-mono disabled:opacity-60"
                      />
                      {canManageSettings && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSaveSocialProfile(slot.id)}
                          className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Save className="w-3.5 h-3.5" />
                          {isBusy ? 'Saving...' : 'Save URL'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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
                { key: 'cnt', label: 'Links', align: 'right', render: (r: any) => <span className="font-mono tabular-nums">{formatNumber(r.linkCount)}</span> },
                { key: 'src', label: 'Source', render: (r: any) => r.sourcePlatform }
              ]}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: BRAND DEFENCE EVIDENCE REGISTER (CATEGORIES A–E)           */}
      {/* ================================================================= */}
      {activeTab === 'evidence' && (
        <div className="space-y-6">
          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-emerald-400" />
                  Brand Defence &amp; Reputation Evidence Register (Categories A–E)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Log factual, timestamped observations with verifiable <code className="text-cyan-300">https://</code> URLs and archive references. Never record unverified speculation as proven infringement.
                </p>
              </div>
              <button
                type="button"
                disabled={exportingCsv}
                onClick={handleExportEvidenceDossier}
                className="px-3.5 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingCsv ? 'Exporting CSV...' : 'Export Evidence Dossier CSV'}
              </button>
            </div>

            <form onSubmit={handleAddMention} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={mCategory}
                onChange={(e) => setMCategory(e.target.value as BrandEvidenceCategory)}
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              >
                {EVIDENCE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                value={mClassification}
                onChange={(e) => setMClassification(e.target.value as BrandEvidenceClassification)}
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              >
                {(['A', 'B', 'C', 'D', 'E'] as BrandEvidenceClassification[]).map((code) => (
                  <option key={code} value={code}>
                    {CLASSIFICATION_DESCRIPTIONS[code]}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={mSeverity}
                  onChange={(e) => setMSeverity(e.target.value as BrandEvidenceSeverity)}
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                >
                  <option value="info">Severity: Info</option>
                  <option value="low">Severity: Low</option>
                  <option value="medium">Severity: Medium</option>
                  <option value="high">Severity: High</option>
                </select>
                <select
                  value={mResolutionStatus}
                  onChange={(e) => setMResolutionStatus(e.target.value as BrandEvidenceResolutionStatus)}
                  className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
                >
                  <option value="open">Status: Open</option>
                  <option value="documented">Status: Documented</option>
                  <option value="clarified">Status: Clarified</option>
                  <option value="escalated_legal">Status: Escalated Legal</option>
                  <option value="closed">Status: Closed</option>
                </select>
              </div>

              <input
                type="text"
                required
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                placeholder="Factual observation title / summary"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              />
              <input
                type="text"
                required
                value={mPlatform}
                onChange={(e) => setMPlatform(e.target.value)}
                placeholder="Platform (e.g. Google SERP, LinkedIn, Registrar, Client Email)"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              />
              <input
                type="date"
                value={mDate}
                onChange={(e) => setMDate(e.target.value)}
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
                type="text"
                value={mArchiveRef}
                onChange={(e) => setMArchiveRef(e.target.value)}
                placeholder="Screenshot / Wayback / Receipt Ref (optional)"
                className="px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white font-mono"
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
                placeholder="Objective notes, contact overlap observed, or customer query details..."
                className="sm:col-span-3 px-3 py-2 bg-[#071122] border border-slate-700 rounded-lg text-xs text-white"
              />
            </form>
            {mMsg && <p className="text-xs text-emerald-300">{mMsg}</p>}

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
              <span className="text-[11px] text-slate-400">Filter Classification:</span>
              {(['all', 'A', 'B', 'C', 'D', 'E'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setMFilterClass(code)}
                  className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                    mFilterClass === code
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                      : 'bg-[#071122] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {code === 'all' ? 'All' : `Cat ${code}`}
                </button>
              ))}
              <select
                value={mFilterStatus}
                onChange={(e) => setMFilterStatus(e.target.value as any)}
                className="ml-auto px-2.5 py-1 bg-[#071122] border border-slate-700 rounded text-[11px] text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="documented">Documented</option>
                <option value="clarified">Clarified</option>
                <option value="escalated_legal">Escalated Legal</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <DataTable
              rows={filteredMentions}
              pageSize={10}
              emptyMessage="No brand defence or reputation evidence records match the current filter. Every entry requires a verified https:// URL and observation date."
              columns={[
                {
                  key: 'class',
                  label: 'Class / Sev',
                  render: (r: any) => (
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-200">
                        Cat {r.classification || 'A'}
                      </span>
                      <div className="font-mono text-[10px] uppercase text-slate-400">{r.severity || 'info'}</div>
                    </div>
                  )
                },
                {
                  key: 'title',
                  label: 'Observation & Category',
                  render: (r: any) => (
                    <div className="max-w-xs">
                      <div className="font-semibold text-white">{r.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {r.platform} · <span className="uppercase font-mono text-[10px] text-amber-300">{String(r.category).replace(/_/g, ' ')}</span>
                      </div>
                      {r.archiveReference && (
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {r.archiveReference}</div>
                      )}
                    </div>
                  )
                },
                {
                  key: 'url',
                  label: 'Evidence URL',
                  render: (r: any) => (
                    <a
                      href={r.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-300 hover:underline font-mono text-[11px] truncate block max-w-[200px]"
                    >
                      {r.evidenceUrl}
                    </a>
                  )
                },
                {
                  key: 'status',
                  label: 'Resolution',
                  render: (r: any) => (
                    <select
                      aria-label={`Resolution status for ${r.title}`}
                      value={r.resolutionStatus || 'documented'}
                      onChange={(e) => handleStatusChange(r.id, e.target.value as BrandEvidenceResolutionStatus)}
                      className="px-2 py-1 bg-[#071122] border border-slate-700 rounded text-[11px] text-slate-200"
                    >
                      <option value="open">Open</option>
                      <option value="documented">Documented</option>
                      <option value="clarified">Clarified</option>
                      <option value="escalated_legal">Escalated Legal</option>
                      <option value="closed">Closed</option>
                    </select>
                  )
                },
                {
                  key: 'date',
                  label: 'Observed',
                  render: (r: any) => <span className="font-mono text-[11px] tabular-nums">{r.observedDate}</span>
                },
                {
                  key: 'del',
                  label: '',
                  align: 'right',
                  render: (r: any) => (
                    <button
                      type="button"
                      onClick={() => handleDeleteMention(r.id)}
                      className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                      title="Remove evidence record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )
                }
              ]}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: IP DOCUMENTARY READINESS CHECKLIST & INCIDENT PLAYBOOK     */}
      {/* ================================================================= */}
      {activeTab === 'ip_playbook' && (
        <div className="space-y-6">
          <NoticeBanner
            tone="warning"
            title="Legal & IP Governance Boundary"
            message="This workspace organizes factual documentary records for Indian trademark counsel review. It does not constitute legal advice, does not auto-submit legal notices or backlink disavows, and keeps unverified historical naming claims strictly unpublished."
          />

          {/* Interactive 6-Item IP Readiness Checklist */}
          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-cyan-400" />
                  Trademark &amp; Documentary Proof Readiness Checklist
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Track verified documentary files assembled for IP India filings and brand-defence counsel review.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-cyan-300 bg-[#071122] border border-slate-800 px-2.5 py-1 rounded">
                {completedIpIds.length} / {IP_EVIDENCE_READINESS_CHECKLIST.length} Ready {ipSaving ? '· Saving...' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {IP_EVIDENCE_READINESS_CHECKLIST.map((item) => {
                const checked = completedIpIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`p-4 rounded-lg border flex items-start gap-3 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-950/20 border-emerald-500/40'
                        : 'bg-[#071122] border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleIpChecklist(item.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-[#0B162C] text-cyan-400 focus:ring-cyan-500"
                    />
                    <div className="space-y-1 text-xs">
                      <div className="font-semibold text-white flex items-center gap-1.5">
                        {checked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        <span>{item.title}</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{item.purpose}</p>
                      <p className="text-[11px] text-slate-400">
                        <span className="text-slate-300 font-medium">Accepted proof:</span> {item.acceptedProof}
                      </p>
                      {item.niceClassesNote && (
                        <p className="text-[11px] text-cyan-300 font-mono">{item.niceClassesNote}</p>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 4-Stage Brand Confusion & Impersonation Response Playbook */}
          <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                4-Stage Brand Confusion &amp; Impersonation Response Playbook
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Evidence-first operational procedure for responding to name similarity, SERP overlap, or verified impersonation without violating search engine guidelines or defamation law.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BRAND_INCIDENT_PLAYBOOK.map((stage) => (
                <div
                  key={stage.stage}
                  className="p-4 bg-[#071122] border border-slate-800 rounded-lg flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                        STAGE 0{stage.stage}
                      </span>
                      <h4 className="text-xs font-bold text-white">{stage.title}</h4>
                    </div>
                    <p className="text-xs text-slate-300">{stage.objective}</p>
                    <ul className="space-y-1.5 text-[11px] text-slate-400 list-disc pl-4">
                      {stage.actions.map((act, idx) => (
                        <li key={idx}>{act}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2.5 border-t border-slate-800/80 flex items-start gap-2 text-[11px] text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{stage.guardrail}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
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
