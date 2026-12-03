import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Info,
  Search,
  Unplug
} from 'lucide-react';
import { DataFreshnessState, MetricProvenance } from '../../../types/searchIntelligence';

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value.toLocaleString();
}

export function formatPercent(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatPosition(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value) || value <= 0) return '—';
  return value.toFixed(1);
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = bytes / 1024;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(2)} ${units[idx]}`;
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Not synced yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const StateIndicator: React.FC<{ state: DataFreshnessState; label?: string }> = ({
  state,
  label
}) => {
  const styles: Record<DataFreshnessState, string> = {
    live: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    cached: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
    unconfigured: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    unavailable: 'text-slate-300 border-slate-600/50 bg-slate-800/70',
    test_data: 'text-fuchsia-300 border-fuchsia-500/40 bg-fuchsia-500/10'
  };
  const text: Record<DataFreshnessState, string> = {
    live: 'LIVE API',
    cached: 'CACHED API',
    unconfigured: 'UNCONFIGURED',
    unavailable: 'UNAVAILABLE',
    test_data: 'TEST DATA'
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider border rounded ${styles[state]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          state === 'live'
            ? 'bg-emerald-400'
            : state === 'cached'
              ? 'bg-cyan-400'
              : state === 'unconfigured'
                ? 'bg-amber-400'
                : 'bg-slate-400'
        }`}
      />
      {label || text[state]}
    </span>
  );
};

export const ProvenanceBar: React.FC<{ provenance: MetricProvenance }> = ({ provenance }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#071122] border border-slate-800/90 rounded-lg text-[11px] text-slate-400">
    <div className="flex flex-wrap items-center gap-2.5">
      <StateIndicator state={provenance.state} />
      <span className="flex items-center gap-1.5 text-slate-300 font-medium">
        <Database className="w-3.5 h-3.5 text-cyan-400" />
        Source: {provenance.source}
      </span>
      <span className="text-slate-600">|</span>
      <span className="font-mono text-[10px] text-slate-400">
        Period: {provenance.reportingPeriod.startDate} to {provenance.reportingPeriod.endDate}
      </span>
    </div>
    <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
      <Clock className="w-3 h-3 text-slate-500" />
      Updated: {formatTimestamp(provenance.lastSyncedAt)}
    </span>
  </div>
);

export const MetricCard: React.FC<{
  label: string;
  value: string;
  sublabel?: string;
  source: string;
  state: DataFreshnessState;
  accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';
}> = ({ label, value, sublabel, source, state, accent = 'cyan' }) => {
  const accentBorder: Record<string, string> = {
    cyan: 'border-t-cyan-400/70',
    emerald: 'border-t-emerald-400/70',
    amber: 'border-t-amber-400/70',
    rose: 'border-t-rose-400/70',
    slate: 'border-t-slate-500/70'
  };
  return (
    <div
      className={`bg-[#0B162C] border border-slate-800/90 border-t-2 ${accentBorder[accent]} rounded-xl p-4 flex flex-col justify-between gap-2 shadow-sm`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
          {label}
        </span>
        <StateIndicator state={state} />
      </div>
      <div>
        <div className="text-2xl font-bold text-white tabular-nums tracking-tight">{value}</div>
        {sublabel && <p className="text-[11px] text-slate-400 mt-0.5">{sublabel}</p>}
      </div>
      <div className="pt-2 border-t border-slate-800/70 text-[10px] font-mono text-slate-500 truncate">
        {source}
      </div>
    </div>
  );
};

export const UnconfiguredPanel: React.FC<{
  title: string;
  description: string;
  requiredVars?: string[];
  onGoToIntegrations?: () => void;
}> = ({ title, description, requiredVars, onGoToIntegrations }) => (
  <div className="bg-[#0B162C] border border-dashed border-slate-700 rounded-xl p-6 text-center space-y-3">
    <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
      <Unplug className="w-5 h-5" />
    </div>
    <h3 className="text-sm font-bold text-white">{title}</h3>
    <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">{description}</p>
    {requiredVars && requiredVars.length > 0 && (
      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
        {requiredVars.map((v) => (
          <code
            key={v}
            className="px-2 py-0.5 bg-[#071122] border border-slate-800 rounded text-[10px] font-mono text-cyan-300"
          >
            {v}
          </code>
        ))}
      </div>
    )}
    {onGoToIntegrations && (
      <div className="pt-2">
        <button
          type="button"
          onClick={onGoToIntegrations}
          className="px-4 py-2 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Configure in Integrations &amp; Settings
        </button>
      </div>
    )}
  </div>
);

export const NoticeBanner: React.FC<{
  tone?: 'info' | 'warning' | 'danger';
  title: string;
  message: string;
}> = ({ tone = 'info', title, message }) => {
  const styles = {
    info: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-200',
    danger: 'bg-rose-500/10 border-rose-500/30 text-rose-200'
  }[tone];
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-xs ${styles}`}>
      {tone === 'info' ? (
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
      )}
      <div>
        <span className="font-bold mr-1.5">{title}:</span>
        <span className="opacity-90">{message}</span>
      </div>
    </div>
  );
};

// ============================================================================
// INTERACTIVE SVG TREND CHART (Daily / Weekly / Monthly Aggregation)
// ============================================================================

export interface TrendPoint {
  date: string;
  primary: number;
  secondary?: number;
}

function aggregatePoints(points: TrendPoint[], granularity: 'daily' | 'weekly' | 'monthly'): TrendPoint[] {
  if (granularity === 'daily' || points.length === 0) return points;
  const buckets = new Map<string, { primary: number; secondary: number; hasSecondary: boolean }>();
  for (const p of points) {
    let key = p.date;
    if (granularity === 'monthly') {
      key = p.date.slice(0, 7);
    } else if (granularity === 'weekly') {
      const d = new Date(p.date);
      if (!Number.isNaN(d.getTime())) {
        const day = d.getUTCDay();
        const mondayOffset = (day + 6) % 7;
        const mon = new Date(d.getTime() - mondayOffset * 86400_000);
        key = mon.toISOString().slice(0, 10);
      }
    }
    const cur = buckets.get(key) || { primary: 0, secondary: 0, hasSecondary: false };
    cur.primary += p.primary;
    if (p.secondary !== undefined) {
      cur.secondary += p.secondary;
      cur.hasSecondary = true;
    }
    buckets.set(key, cur);
  }
  return Array.from(buckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, val]) => ({
      date,
      primary: val.primary,
      secondary: val.hasSecondary ? val.secondary : undefined
    }));
}

export const TrendLineChart: React.FC<{
  title: string;
  subtitle?: string;
  points: TrendPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  allowGranularity?: boolean;
  emptyMessage?: string;
}> = ({
  title,
  subtitle,
  points,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#22D3EE',
  secondaryColor = '#10B981',
  allowGranularity = true,
  emptyMessage = 'Connect a live data source and synchronize to plot historical trends.'
}) => {
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const series = useMemo(() => aggregatePoints(points, granularity), [points, granularity]);

  const width = 760;
  const height = 220;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(
    1,
    ...series.map((p) => Math.max(p.primary, p.secondary ?? 0))
  );

  const xFor = (i: number) =>
    series.length <= 1 ? padL + plotW / 2 : padL + (i / (series.length - 1)) * plotW;
  const yFor = (val: number) => padT + plotH - (val / maxVal) * plotH;

  const primaryPath = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.primary).toFixed(1)}`)
    .join(' ');

  const hasSecondary = Boolean(secondaryLabel && series.some((p) => p.secondary !== undefined));
  const secondaryPath = hasSecondary
    ? series
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(p.secondary ?? 0).toFixed(1)}`)
        .join(' ')
    : '';

  const areaPath =
    series.length > 0
      ? `${primaryPath} L ${xFor(series.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const hovered = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white">{title}</h3>
          {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 10 10" aria-hidden="true">
                <rect width="10" height="10" rx="2" fill={primaryColor} />
              </svg>
              {primaryLabel}
            </span>
            {hasSecondary && secondaryLabel && (
              <span className="flex items-center gap-1.5">
                <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 10 10" aria-hidden="true">
                  <rect width="10" height="10" rx="2" fill={secondaryColor} />
                </svg>
                {secondaryLabel}
              </span>
            )}
          </div>
          {allowGranularity && (
            <div className="inline-flex bg-[#071122] border border-slate-800 rounded-lg p-0.5 text-[10px]">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`px-2 py-1 rounded uppercase font-semibold cursor-pointer transition-colors ${
                    granularity === g ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {series.length === 0 ? (
        <div className="h-44 flex items-center justify-center border border-dashed border-slate-800 rounded-lg text-xs text-slate-400 px-4 text-center">
          {emptyMessage}
        </div>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 select-none">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + plotH * (1 - t);
              const labelVal = Math.round(maxVal * t);
              return (
                <g key={t}>
                  <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#1E293B" strokeDasharray="3 3" />
                  <text x={padL - 8} y={y + 3} textAnchor="end" fill="#64748B" fontSize="10" fontFamily="monospace">
                    {labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : labelVal}
                  </text>
                </g>
              );
            })}

            <path d={areaPath} fill={primaryColor} fillOpacity="0.10" />
            <path d={primaryPath} fill="none" stroke={primaryColor} strokeWidth="2.2" strokeLinecap="round" />
            {hasSecondary && (
              <path d={secondaryPath} fill="none" stroke={secondaryColor} strokeWidth="2" strokeDasharray="5 3" />
            )}

            {series.map((p, i) => {
              const x = xFor(i);
              const showLabel =
                series.length <= 8 || i === 0 || i === series.length - 1 || i % Math.ceil(series.length / 6) === 0;
              return (
                <g key={p.date}>
                  {showLabel && (
                    <text
                      x={x}
                      y={height - 8}
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {p.date.slice(5)}
                    </text>
                  )}
                  <circle
                    cx={x}
                    cy={yFor(p.primary)}
                    r={hoverIdx === i ? 4.5 : 2.5}
                    fill={primaryColor}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                  />
                </g>
              );
            })}
          </svg>

          {hovered && (
            <div className="mt-1 flex flex-wrap items-center justify-between px-3 py-1.5 bg-[#071122] border border-slate-800 rounded text-[11px] font-mono text-slate-300">
              <span>Date: {hovered.date}</span>
              <span className="text-cyan-300">
                {primaryLabel}: {hovered.primary.toLocaleString()}
              </span>
              {hasSecondary && secondaryLabel && (
                <span className="text-emerald-300">
                  {secondaryLabel}: {(hovered.secondary ?? 0).toLocaleString()}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// SEARCHABLE, SORTABLE, PAGINATED DATA TABLE
// ============================================================================

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T extends Record<string, any> = any>({
  title,
  rows,
  columns,
  searchPlaceholder = 'Search rows...',
  searchExtractor,
  pageSize = 10,
  emptyMessage = 'No records available for the selected reporting period.'
}: {
  title?: string;
  rows: readonly T[];
  columns: ReadonlyArray<TableColumn<T>>;
  searchPlaceholder?: string;
  searchExtractor?: (row: T) => string;
  pageSize?: number;
  emptyMessage?: string;
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = rows;
    if (q && searchExtractor) {
      list = rows.filter((r) => searchExtractor(r).toLowerCase().includes(q));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        list = [...list].sort((a, b) => {
          const av = col.sortValue!(a);
          const bv = col.sortValue!(b);
          if (typeof av === 'number' && typeof bv === 'number') {
            return sortDir === 'asc' ? av - bv : bv - av;
          }
          return sortDir === 'asc'
            ? String(av).localeCompare(String(bv))
            : String(bv).localeCompare(String(av));
        });
      }
    }
    return list;
  }, [rows, query, sortKey, sortDir, columns, searchExtractor]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="bg-[#0B162C] border border-slate-800/90 rounded-xl overflow-hidden">
      {(title || searchExtractor) && (
        <div className="px-4 py-3 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
          {title && <h3 className="text-sm font-bold text-white">{title}</h3>}
          {searchExtractor && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 bg-[#071122] border border-slate-700/80 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          )}
        </div>
      )}

      {paged.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400">{emptyMessage}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#071122] border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-2.5 font-semibold whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-cyan-300 cursor-pointer"
                      >
                        {col.label}
                        <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {paged.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-2.5 text-slate-200 ${
                        col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > pageSize && (
        <div className="px-4 py-2.5 border-t border-slate-800/80 bg-[#071122] flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 border border-slate-700 rounded disabled:opacity-40 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono px-2">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 border border-slate-700 rounded disabled:opacity-40 hover:text-white cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
