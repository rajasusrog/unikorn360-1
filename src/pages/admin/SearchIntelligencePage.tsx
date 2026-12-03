import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  Bot,
  Calendar,
  FileSearch,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  X
} from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import { servicesDb } from '../../lib/supabase';
import {
  DateRangePreset,
  DateRangeSelection,
  SearchIntelligenceOverviewPayload,
  SearchIntelligenceSection
} from '../../types/searchIntelligence';
import { searchIntelligenceService } from '../../services/searchIntelligenceService';
import { OverviewModule } from '../../components/admin/search-intelligence/OverviewModule';
import {
  BingSearchModule,
  GoogleSearchModule,
  IndexingTechnicalModule
} from '../../components/admin/search-intelligence/SearchEngineModules';
import {
  AiSearchModule,
  BrandAuthorityModule,
  SecurityIntelligenceModule
} from '../../components/admin/search-intelligence/BrandAiSecurityModules';
import {
  ContentIntelligenceModule,
  IntegrationsSettingsModule,
  ReportsModule
} from '../../components/admin/search-intelligence/ContentReportsIntegrationsModules';
import { NoticeBanner } from '../../components/admin/search-intelligence/SearchIntelPrimitives';

interface SearchIntelligencePageProps {
  onNavigate: (path: string) => void;
}

const NAV_ITEMS: Array<{
  id: SearchIntelligenceSection;
  label: string;
  icon: React.ElementType;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'google', label: 'Google Search', icon: Search },
  { id: 'bing', label: 'Bing Search', icon: Globe },
  { id: 'indexing', label: 'Indexing & Technical SEO', icon: FileSearch },
  { id: 'brand', label: 'Brand Authority', icon: Award },
  { id: 'ai-search', label: 'AI Search Intelligence', icon: Bot },
  { id: 'security', label: 'Security Intelligence', icon: Shield },
  { id: 'content', label: 'Content Intelligence', icon: Sparkles },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'integrations', label: 'Integrations & Settings', icon: Settings }
];

function computeInitialRange(preset: DateRangePreset = '28d'): DateRangeSelection {
  const end = new Date(Date.now() - 86400_000);
  const days = preset === '7d' ? 7 : preset === '3m' ? 90 : preset === '6m' ? 180 : preset === '12m' ? 365 : 28;
  const start = new Date(end.getTime() - (days - 1) * 86400_000);
  return {
    preset,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10)
  };
}

export const SearchIntelligencePage: React.FC<SearchIntelligencePageProps> = ({ onNavigate }) => {
  const [sessionLoading, setSessionLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const [currentRole, setCurrentRole] = useState<'superadmin' | 'admin' | 'evaluator' | null>(null);
  const [authReason, setAuthReason] = useState('');

  const [section, setSection] = useState<SearchIntelligenceSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [range, setRange] = useState<DateRangeSelection>(() => computeInitialRange('28d'));
  const [overview, setOverview] = useState<SearchIntelligenceOverviewPayload | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // Verify Supabase administrator session and role server-side
  useEffect(() => {
    let active = true;
    const applyAuth = (result: Awaited<ReturnType<typeof servicesDb.verifyAdminSession>>) => {
      if (!active) return;
      if (result.status === 'authenticated' && result.session) {
        setCurrentUser(result.session.user);
        setCurrentRole(result.session.role);
        setAuthReason('');
      } else {
        setCurrentUser(null);
        setCurrentRole(null);
        setAuthReason(result.error || '');
      }
      setSessionLoading(false);
    };
    servicesDb.verifyAdminSession().then(applyAuth);
    const unsub = servicesDb.onAdminAuthStateChange(applyAuth);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const canAccessModule = Boolean(currentUser && (currentRole === 'superadmin' || currentRole === 'admin'));
  const canManageSettings = currentRole === 'superadmin';

  const loadOverview = useCallback(async () => {
    if (!canAccessModule) return;
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const payload = await searchIntelligenceService.getOverview(range);
      setOverview(payload);
    } catch (err: any) {
      setOverviewError(err?.message || 'Failed to load Search & Brand Intelligence overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [canAccessModule, range.preset, range.startDate, range.endDate]);

  useEffect(() => {
    if (canAccessModule) {
      loadOverview();
    }
  }, [canAccessModule, loadOverview, refreshTick]);

  const handlePresetChange = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      setRange((prev) => ({ ...prev, preset: 'custom' }));
    } else {
      setRange(computeInitialRange(preset));
    }
  };

  const handleSyncAll = async () => {
    setSyncing(true);
    setSyncToast('');
    try {
      const res = await searchIntelligenceService.triggerSync('all', range);
      const okCount = res.results.filter((r) => r.status === 'success' || r.status === 'partial').length;
      const skipCount = res.results.filter((r) => r.status === 'skipped_unconfigured').length;
      setSyncToast(
        okCount > 0
          ? `Synchronized ${okCount} connected source(s) (${skipCount} unconfigured skipped).`
          : `No live connectors configured yet (${skipCount} unconfigured). Configure API keys or OAuth in Integrations & Settings.`
      );
      setRefreshTick((t) => t + 1);
    } catch (err: any) {
      setSyncToast(err?.message || 'Synchronization failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = async () => {
    await servicesDb.logoutAdmin();
    onNavigate('/admin/login');
  };

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-[#06162D] flex items-center justify-center p-4">
        <SEOHead
          title="Verifying Access | UNIKORN360 Search & Brand Intelligence"
          description="Authenticated administrative command centre."
          canonicalUrl="https://www.unikorn360.com/admin/search-intelligence"
          robots="noindex, nofollow"
        />
        <div className="flex flex-col items-center gap-3 text-slate-300">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono uppercase tracking-widest text-slate-400">
            Verifying Administrator Authorization...
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser || !canAccessModule) {
    return (
      <div className="min-h-screen bg-[#06162D] flex items-center justify-center p-4">
        <SEOHead
          title="Access Restricted | UNIKORN360 Search & Brand Intelligence"
          description="Authenticated administrative command centre."
          canonicalUrl="https://www.unikorn360.com/admin/search-intelligence"
          robots="noindex, nofollow"
        />
        <div className="bg-[#0B162C] border border-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-center text-rose-400 mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold font-serif text-white">
            {currentUser ? 'Administrator Role Required' : 'Administrator Authentication Required'}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {currentUser
              ? `Signed in as ${currentUser.email} (${currentRole}). UNIKORN360 Search & Brand Intelligence is restricted server-side to Superadmin and Admin roles.`
              : authReason ||
                'UNIKORN360 Search & Brand Intelligence is an internal executive console strictly restricted to authenticated administrators.'}
          </p>
          <div className="pt-2 space-y-2.5">
            {!currentUser ? (
              <button
                type="button"
                onClick={() => onNavigate('/admin/login')}
                className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer"
              >
                Go to Administrator Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer"
              >
                Return to Admin Control Desk
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-xs text-slate-400 hover:text-white block w-full py-1.5 cursor-pointer"
            >
              ← Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === section) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#061022] text-slate-100 flex flex-col">
      <SEOHead
        title="UNIKORN360 Search & Brand Intelligence | Admin Command Centre"
        description="Enterprise SEO analytics, brand authority, AI search visibility, and Cloudflare security intelligence."
        canonicalUrl="https://www.unikorn360.com/admin/search-intelligence"
        robots="noindex, nofollow"
      />

      {/* Top Executive Command Bar */}
      <header className="sticky top-0 z-30 bg-[#06162D]/95 backdrop-blur-md border-b border-slate-800/90 px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Toggle Intelligence Sidebar"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <div className="w-9 h-9 rounded-lg bg-white p-0.5 border border-cyan-500/40 shrink-0 flex items-center justify-center">
            <img
              src="/assets/brand/unikorn360-mark-128.webp"
              alt="UNIKORN360"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-wide truncate">
                UNIKORN360 Search &amp; Brand Intelligence
              </h1>
              <span className="hidden sm:inline-block text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                v1.0
              </span>
            </div>
            <p className="text-[10px] font-mono text-slate-400 truncate">
              www.unikorn360.com • {currentUser.email} ({currentRole})
            </p>
          </div>
        </div>

        {/* Date Range Filters + Sync Action */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-1.5 bg-[#071122] border border-slate-800 rounded-lg px-2.5 py-1.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={range.preset}
              onChange={(e) => handlePresetChange(e.target.value as DateRangePreset)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
              aria-label="Reporting Date Range"
            >
              <option value="7d" className="bg-[#06162D]">Last 7 days</option>
              <option value="28d" className="bg-[#06162D]">Last 28 days</option>
              <option value="3m" className="bg-[#06162D]">Last 3 months</option>
              <option value="6m" className="bg-[#06162D]">Last 6 months</option>
              <option value="12m" className="bg-[#06162D]">Last 12 months</option>
              <option value="custom" className="bg-[#06162D]">Custom range</option>
            </select>
          </div>

          {range.preset === 'custom' && (
            <div className="hidden xl:flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={range.startDate}
                onChange={(e) => setRange((r) => ({ ...r, startDate: e.target.value }))}
                className="bg-[#071122] border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
              />
              <span className="text-slate-500">to</span>
              <input
                type="date"
                value={range.endDate}
                onChange={(e) => setRange((r) => ({ ...r, endDate: e.target.value }))}
                className="bg-[#071122] border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
              />
            </div>
          )}

          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncAll}
            className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-[#06162D] text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{syncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-[#0B162C] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Admin Desk
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-rose-400 border border-slate-800 rounded-lg cursor-pointer"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar Navigation (10 Modules) */}
        <aside
          className={`${
            sidebarOpen ? 'fixed inset-y-16 left-0 z-40 block w-64' : 'hidden'
          } lg:block lg:static lg:w-64 shrink-0 bg-[#081326] border-r border-slate-800/90 p-3 flex flex-col justify-between overflow-y-auto`}
        >
          <div className="space-y-1">
            <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
              <Activity className="w-3 h-3 text-emerald-400" /> Command Modules
            </div>
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                  <span className="truncate">
                    {idx + 1}. {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 px-2 space-y-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 text-emerald-400 font-mono text-[10px]">
              <BarChart3 className="w-3.5 h-3.5" /> ZERO FABRICATED DATA
            </div>
            <p className="leading-relaxed text-[10px] text-slate-500">
              Every metric states its live or cached API source, reporting period, and freshness timestamp.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="w-full py-2 px-3 bg-[#0B162C] hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer lg:hidden"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Return to Admin Desk
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-5">
            {/* Mobile Date Picker */}
            <div className="flex md:hidden items-center justify-between gap-2 bg-[#0B162C] border border-slate-800 rounded-lg px-3 py-2">
              <span className="text-[11px] text-slate-400 font-mono">
                {range.startDate} → {range.endDate}
              </span>
              <select
                value={range.preset}
                onChange={(e) => handlePresetChange(e.target.value as DateRangePreset)}
                className="bg-[#071122] border border-slate-700 rounded px-2 py-1 text-xs text-white"
              >
                <option value="7d">7d</option>
                <option value="28d">28d</option>
                <option value="3m">3m</option>
                <option value="6m">6m</option>
                <option value="12m">12m</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            {/* Section Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {activeNavMeta.label}
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  Reporting Window: {range.startDate} to {range.endDate} ({range.preset.toUpperCase()})
                </p>
              </div>
            </div>

            {syncToast && <NoticeBanner tone="info" title="Synchronization" message={syncToast} />}

            {/* Render Active Module */}
            {section === 'overview' && (
              <>
                {overviewLoading && !overview && (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Loading executive search &amp; security telemetry...
                  </div>
                )}
                {overviewError && (
                  <NoticeBanner tone="danger" title="Overview Error" message={overviewError} />
                )}
                {overview && (
                  <OverviewModule data={overview} onSelectSection={(s) => setSection(s)} />
                )}
              </>
            )}

            {section === 'google' && (
              <GoogleSearchModule
                range={range}
                refreshTick={refreshTick}
                onGoToIntegrations={() => setSection('integrations')}
              />
            )}

            {section === 'bing' && (
              <BingSearchModule
                range={range}
                refreshTick={refreshTick}
                onGoToIntegrations={() => setSection('integrations')}
              />
            )}

            {section === 'indexing' && <IndexingTechnicalModule />}

            {section === 'brand' && (
              <BrandAuthorityModule
                range={range}
                refreshTick={refreshTick}
                canManageSettings={canManageSettings}
              />
            )}

            {section === 'ai-search' && (
              <AiSearchModule
                range={range}
                refreshTick={refreshTick}
                onGoToIntegrations={() => setSection('integrations')}
              />
            )}

            {section === 'security' && (
              <SecurityIntelligenceModule
                range={range}
                refreshTick={refreshTick}
                onGoToIntegrations={() => setSection('integrations')}
              />
            )}

            {section === 'content' && (
              <ContentIntelligenceModule range={range} refreshTick={refreshTick} />
            )}

            {section === 'reports' && <ReportsModule range={range} refreshTick={refreshTick} />}

            {section === 'integrations' && (
              <IntegrationsSettingsModule onConnectedChange={() => setRefreshTick((t) => t + 1)} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
