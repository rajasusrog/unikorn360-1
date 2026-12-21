import React, { useState } from 'react';
import {
  SuperAdminState,
  WorkspaceLifecycle,
  WorkspaceRole,
  WorkspaceType,
  assignOrUpdateMemberInState,
  provisionWorkspaceInState,
  revokeMemberInState,
  updateWorkspaceLifecycleInState,
  upsertChannelInState
} from '../lib/superAdminStore';
import {
  SYNTHETIC_M14_PLANS,
  WorkspaceSubscriptionRecord,
  InvoiceRecord,
  calculateRevenueBreakdown,
  formatPaiseInr
} from '../lib/superAdminSubscriptionStore';

interface SuperAdminPageProps {
  onNavigate?: (path: string) => void;
  initialState?: SuperAdminState;
  currentUserId?: string;
}

const DEFAULT_DEMO_STATE: SuperAdminState = {
  platformAdminUserIds: ['platform-admin-local'],
  workspaces: [
    {
      id: '00000000-0000-4000-8000-000000000360',
      slug: 'unikorn360',
      name: 'UNIKORN360 Business Intelligence',
      workspace_type: 'internal_ops',
      lifecycle_status: 'active',
      business_profile: { contactEmail: 'ops@unikorn360.com', timezone: 'Asia/Kolkata', preferredLanguages: ['en', 'ta', 'tanglish'] },
      created_at: '2026-12-21T00:00:00Z'
    }
  ],
  members: [
    {
      id: 'mem-u360-owner',
      workspace_id: '00000000-0000-4000-8000-000000000360',
      user_id: 'platform-admin-local',
      role: 'workspace_owner',
      status: 'active',
      created_at: '2026-12-21T00:00:00Z'
    }
  ],
  channels: [
    {
      id: 'ch-u360-wa',
      workspace_id: '00000000-0000-4000-8000-000000000360',
      channel_type: 'whatsapp',
      waba_id: '1847528936263438',
      phone_number_id: '1543894768803080',
      allowed_origins: [],
      credential_ref_masked: 'CF_SECRET:META_WHATSAPP_ACCESS_TOKEN',
      status: 'active'
    }
  ],
  usageByWorkspace: [
    {
      workspace_id: '00000000-0000-4000-8000-000000000360',
      ai_enabled: false,
      ai_daily_budget_paise: 100,
      ai_spent_paise: 0,
      templates_enabled: true,
      template_daily_budget_paise: 200,
      template_spent_paise: 102
    }
  ],
  auditLogs: []
};

export const SuperAdminPage: React.FC<SuperAdminPageProps> = ({
  onNavigate,
  initialState = DEFAULT_DEMO_STATE,
  currentUserId = 'platform-admin-local'
}) => {
  const [state, setState] = useState<SuperAdminState>(initialState);
  const [tab, setTab] = useState<'overview' | 'workspaces' | 'members' | 'channels' | 'usage' | 'subscriptions' | 'billing'>('overview');
  const [plans] = useState(SYNTHETIC_M14_PLANS);
  const [subscriptions, setSubscriptions] = useState<WorkspaceSubscriptionRecord[]>([
    {
      id: 'sub_u360_internal',
      workspace_id: '00000000-0000-4000-8000-000000000360',
      plan_code: 'INTERNAL_UNIKORN360',
      plan_version: 1,
      subscription_status: 'active_paid',
      billing_interval: 'internal',
      currency: 'INR',
      contracted_amount_paise: 0,
      activated_at: '2026-12-21T00:00:00Z',
      expiry_date: null,
      promo_granted: false,
      promo_months: null,
      order_reference: null
    }
  ]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [assignPlanCode, setAssignPlanCode] = useState('BUILD360_BASIC');
  const [assignOrderRef, setAssignOrderRef] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [wsType, setWsType] = useState<WorkspaceType>('build360_bundle');
  const [ownerId, setOwnerId] = useState('');
  const [selectedWsId, setSelectedWsId] = useState(state.workspaces[0]?.id || '');

  const isAuthorized = state.platformAdminUserIds.includes(currentUserId);
  if (!isAuthorized) {
    return (
      <main className="min-h-screen bg-[#061021] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-red-500/30 bg-[#0B172A] p-6 space-y-3">
          <h1 className="text-lg font-bold text-red-400">Unauthorized — Platform Administrator Required</h1>
          <p className="text-sm text-slate-300">
            Access to Inbox360 Super Admin (`/super-admin`) requires explicit platform administrator authorization. Website administrator accounts are not automatically granted platform privileges.
          </p>
          {onNavigate && (
            <button onClick={() => onNavigate('/admin')} className="px-4 py-2 rounded bg-slate-700 text-xs font-semibold">
              Return to UNIKORN360 Admin
            </button>
          )}
        </div>
      </main>
    );
  }

  const handleProvision = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = provisionWorkspaceInState(state, currentUserId, {
      slug,
      name,
      workspaceType: wsType,
      ownerUserId: ownerId,
      lifecycleStatus: 'active'
    });
    if (res.ok === false) {
      setErrorMsg(res.error);
      return;
    }
    setState(res.state);
    setSelectedWsId(res.workspace.id);
    setSlug('');
    setName('');
    setOwnerId('');
  };

  const handleLifecycle = (wsId: string, next: WorkspaceLifecycle) => {
    const res = updateWorkspaceLifecycleInState(state, currentUserId, wsId, next);
    if (res.ok === true) setState(res.state);
    else setErrorMsg(res.error);
  };

  return (
    <main className="min-h-screen bg-[#061021] text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">Inbox360 Platform Control</p>
            <h1 className="text-2xl font-bold">Super Admin Workspace Console</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['overview', 'workspaces', 'members', 'channels', 'usage', 'subscriptions', 'billing'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3 py-1.5 rounded text-xs font-semibold capitalize ${
                  tab === t ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </header>

        {errorMsg && (
          <div className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
            <p className="text-xs text-slate-400">Total Workspaces</p>
            <p className="text-2xl font-bold">{state.workspaces.length}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
            <p className="text-xs text-slate-400">Active Workspaces</p>
            <p className="text-2xl font-bold text-emerald-400">
              {state.workspaces.filter((w) => w.lifecycle_status === 'active').length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
            <p className="text-xs text-slate-400">Configured Channels</p>
            <p className="text-2xl font-bold">{state.channels.length}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
            <p className="text-xs text-slate-400">Audit Events</p>
            <p className="text-2xl font-bold">{state.auditLogs.length}</p>
          </div>
        </section>

        {(tab === 'overview' || tab === 'workspaces') && (
          <section className="grid md:grid-cols-3 gap-6">
            <form onSubmit={handleProvision} className="rounded-xl border border-slate-800 bg-[#0B172A] p-4 space-y-3">
              <h2 className="text-sm font-bold text-amber-400">Provision New Workspace</h2>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Business Name" className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm" />
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug (e.g. acme-dental)" className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm" />
              <select value={wsType} onChange={(e) => setWsType(e.target.value as WorkspaceType)} className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm">
                <option value="build360_bundle">BUILD360 Bundle</option>
                <option value="saas_subscriber">SaaS Subscriber</option>
                <option value="internal_ops">Internal Ops</option>
              </select>
              <input value={ownerId} onChange={(e) => setOwnerId(e.target.value)} placeholder="Owner User UUID" className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm" />
              <button type="submit" className="w-full py-2 rounded bg-amber-500 text-slate-950 text-xs font-bold">
                Create Workspace
              </button>
            </form>

            <div className="md:col-span-2 rounded-xl border border-slate-800 bg-[#0B172A] p-4 space-y-3">
              <h2 className="text-sm font-bold">Workspaces</h2>
              {state.workspaces.map((w) => (
                <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm">
                  <div>
                    <p className="font-semibold">{w.name} <span className="text-xs text-slate-400">({w.slug})</span></p>
                    <p className="text-xs text-slate-400">{w.workspace_type} · Status: {w.lifecycle_status}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setSelectedWsId(w.id)} className="px-2.5 py-1 rounded bg-slate-800 text-xs">Select</button>
                    {w.lifecycle_status !== 'suspended' ? (
                      <button onClick={() => handleLifecycle(w.id, 'suspended')} className="px-2.5 py-1 rounded bg-red-900/70 text-xs text-red-200">Suspend</button>
                    ) : (
                      <button onClick={() => handleLifecycle(w.id, 'active')} className="px-2.5 py-1 rounded bg-emerald-900/70 text-xs text-emerald-200">Activate</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'subscriptions' && (
          <section className="grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-800 bg-[#0B172A] p-4 space-y-3">
              <h2 className="text-sm font-bold text-amber-400">Assign Subscription / Promotional Entitlement</h2>
              <p className="text-xs text-slate-400">Selected Workspace: {selectedWsId}</p>
              <select value={assignPlanCode} onChange={(e) => setAssignPlanCode(e.target.value)} className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm">
                {plans.map((p) => (
                  <option key={p.id} value={p.plan_code}>
                    {p.name} ({p.is_commercial_approved ? 'Approved' : 'Draft / Inactive'})
                  </option>
                ))}
              </select>
              <input value={assignOrderRef} onChange={(e) => setAssignOrderRef(e.target.value)} placeholder="Order / Contract Reference (e.g. ORD-2026-001)" className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm" />
              <button
                type="button"
                onClick={() => {
                  const chosen = plans.find((p) => p.plan_code === assignPlanCode) || plans[0];
                  const nextSub: WorkspaceSubscriptionRecord = {
                    id: `sub_${Date.now()}`,
                    workspace_id: selectedWsId,
                    plan_code: chosen.plan_code,
                    plan_version: chosen.version,
                    subscription_status: 'pending_activation',
                    billing_interval: chosen.billing_interval,
                    currency: chosen.currency,
                    contracted_amount_paise: chosen.recurring_price_paise,
                    activated_at: null,
                    expiry_date: null,
                    promo_granted: false,
                    promo_months: chosen.promo_duration_months,
                    order_reference: assignOrderRef || null
                  };
                  setSubscriptions((prev) => [...prev, nextSub]);
                  if (chosen.recurring_price_paise > 0) {
                    setInvoices((prev) => [
                      ...prev,
                      {
                        id: `inv_${Date.now()}`,
                        workspace_id: selectedWsId,
                        invoice_number: `INV-SYNTH-${prev.length + 1}`,
                        currency: 'INR',
                        total_paise: chosen.recurring_price_paise,
                        amount_paid_paise: 0,
                        status: 'issued',
                        issued_at: new Date().toISOString(),
                        is_synthetic_test: true
                      }
                    ]);
                  }
                }}
                className="w-full py-2 rounded bg-amber-500 text-slate-950 text-xs font-bold"
              >
                Assign Pending Subscription
              </button>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0B172A] p-4 space-y-2">
              <h2 className="text-sm font-bold">Workspace Subscriptions ({subscriptions.length})</h2>
              {subscriptions.map((s) => (
                <div key={s.id} className="rounded border border-slate-800 bg-slate-900/60 p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold">{s.plan_code} v{s.plan_version}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300">{s.subscription_status}</span>
                  </div>
                  <p className="text-slate-400">Interval: {s.billing_interval} · Contracted: {formatPaiseInr(s.contracted_amount_paise)}</p>
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={() => setSubscriptions((prev) => prev.map((x) => x.id === s.id ? { ...x, subscription_status: 'suspended' } : x))} className="px-2 py-1 rounded bg-red-900/60 text-red-200">Suspend</button>
                    <button type="button" onClick={() => setSubscriptions((prev) => prev.map((x) => x.id === s.id ? { ...x, subscription_status: 'active_paid' } : x))} className="px-2 py-1 rounded bg-emerald-900/60 text-emerald-200">Reactivate</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'billing' && (() => {
          const rev = calculateRevenueBreakdown(subscriptions, invoices, 102);
          return (
            <section className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
                  <p className="text-xs text-slate-400">Potential Revenue (Draft / Pending)</p>
                  <p className="text-xl font-bold text-slate-200">{formatPaiseInr(rev.potentialPaise)}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
                  <p className="text-xs text-slate-400">Contracted Recurring</p>
                  <p className="text-xl font-bold text-sky-300">{formatPaiseInr(rev.contractedRecurringPaise)}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
                  <p className="text-xs text-slate-400">Invoiced Revenue</p>
                  <p className="text-xl font-bold text-amber-300">{formatPaiseInr(rev.invoicedPaise)}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
                  <p className="text-xs text-slate-400">Collected Payments (Verified Only)</p>
                  <p className="text-xl font-bold text-emerald-400">{formatPaiseInr(rev.collectedPaymentsPaise)}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
                  <p className="text-xs text-slate-400">Outstanding Receivables</p>
                  <p className="text-xl font-bold text-rose-300">{formatPaiseInr(rev.outstandingReceivablesPaise)}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B172A] p-4">
                  <p className="text-xs text-slate-400">Provider Expenditure</p>
                  <p className="text-xl font-bold text-slate-300">{formatPaiseInr(rev.providerExpenditurePaise)}</p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B172A] p-4 text-xs space-y-2">
                <h2 className="text-sm font-bold">Invoices & Reconciliation ({invoices.length})</h2>
                {invoices.length === 0 ? (
                  <p className="text-slate-400">No invoices issued yet.</p>
                ) : (
                  invoices.map((inv) => (
                    <div key={inv.id} className="flex justify-between items-center rounded border border-slate-800 p-2.5">
                      <span>{inv.invoice_number} · {formatPaiseInr(inv.total_paise)} ({inv.status})</span>
                      {inv.status !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => setInvoices((prev) => prev.map((x) => x.id === inv.id ? { ...x, status: 'paid', amount_paid_paise: x.total_paise } : x))}
                          className="px-2.5 py-1 rounded bg-emerald-800 text-emerald-100"
                        >
                          Manual Reconcile Paid
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })()}

        <footer className="rounded-lg border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400">
          Note: Live payment processing, real subscription activation, and hosted M15 acceptance remain disabled until founder authorization.
        </footer>
      </div>
    </main>
  );
};
