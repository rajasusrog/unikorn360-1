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
  const [tab, setTab] = useState<'overview' | 'workspaces' | 'members' | 'channels' | 'usage'>('overview');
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
            {(['overview', 'workspaces', 'members', 'channels', 'usage'] as const).map((t) => (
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

        <footer className="rounded-lg border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400">
          Note: Client self-serve configuration (`/workspace/settings`), billing/renewals, and live Meta Embedded Signup OAuth remain unavailable until M13-C/D.
        </footer>
      </div>
    </main>
  );
};
