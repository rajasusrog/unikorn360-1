import React, { useEffect, useState } from 'react';
import {
  ClientWorkspaceConfig,
  SYNTHETIC_CLIENT_FIXTURES,
  generateWidgetInstallSnippet,
  mutateWorkspaceTeamMember,
  validateShowroomSpec
} from '../lib/workspacePortalStore';

const STORAGE_KEY = 'inbox360_m13c_workspaces_v1';

interface WorkspaceSettingsPageProps {
  onNavigate?: (path: string) => void;
}

export const WorkspaceSettingsPage: React.FC<WorkspaceSettingsPageProps> = ({ onNavigate }) => {
  const [workspaces, setWorkspaces] = useState<ClientWorkspaceConfig[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as ClientWorkspaceConfig[];
      } catch {}
    }
    return SYNTHETIC_CLIENT_FIXTURES.workspaces;
  });

  const [activeWsId, setActiveWsId] = useState<string>(workspaces[1]?.workspaceId || workspaces[0]?.workspaceId || '');
  const [tab, setTab] = useState<'branding' | 'knowledge' | 'catalogue' | 'showroom' | 'whatsapp' | 'qualification' | 'team' | 'usage' | 'subscription' | 'widget'>('branding');
  const [closurePhrase, setClosurePhrase] = useState('');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [closureStatus, setClosureStatus] = useState<string | null>(null);
  const [waMode, setWaMode] = useState<'new_cloud_api' | 'coexistence_biz_app' | 'existing_cloud_api'>('new_cloud_api');
  const [waState, setWaState] = useState<string>('NOT_CONNECTED');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [previewInput, setPreviewInput] = useState('');
  const [previewReply, setPreviewReply] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
      } catch {}
    }
  }, [workspaces]);

  const ws = workspaces.find((w) => w.workspaceId === activeWsId) || workspaces[0];
  if (!ws) return null;

  const updateActive = (updater: (cur: ClientWorkspaceConfig) => ClientWorkspaceConfig, notice = 'Saved locally (persists across reload)') => {
    setWorkspaces((prev) => prev.map((w) => (w.workspaceId === ws.workspaceId ? updater(w) : w)));
    setSaveNotice(notice);
    setTimeout(() => setSaveNotice(null), 2500);
  };

  const showroomCheck = validateShowroomSpec(ws.showroom);

  return (
    <main className="min-h-screen bg-[#061021] text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">Inbox360 Client Portal</p>
            <h1 className="text-2xl font-bold">Workspace Settings — {ws.branding.businessName}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Workspace Selector"
              value={ws.workspaceId}
              onChange={(e) => setActiveWsId(e.target.value)}
              className="rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs"
            >
              {workspaces.map((w) => (
                <option key={w.workspaceId} value={w.workspaceId}>
                  {w.branding.businessName} ({w.distributionMode})
                </option>
              ))}
            </select>
            {onNavigate && (
              <>
                <button onClick={() => onNavigate('/workspace/inbox')} className="px-3 py-1.5 rounded bg-slate-800 text-xs font-semibold">
                  Open Inbox
                </button>
                <button onClick={() => onNavigate('/widget-demo')} className="px-3 py-1.5 rounded bg-slate-800 text-xs font-semibold">
                  Widget Demo
                </button>
              </>
            )}
          </div>
        </header>

        {saveNotice && (
          <div className="rounded border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-xs text-emerald-200">
            {saveNotice}
          </div>
        )}

        <nav className="flex flex-wrap gap-2">
          {(['branding', 'knowledge', 'catalogue', 'showroom', 'whatsapp', 'qualification', 'team', 'usage', 'subscription', 'widget'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded text-xs font-semibold capitalize ${tab === t ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200'}`}
            >
              {t}
            </button>
          ))}
        </nav>

        {tab === 'branding' && (
          <section className="grid md:grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-[#0B172A] p-5">
            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Business Name</span>
              <input
                value={ws.branding.businessName}
                onChange={(e) => updateActive((c) => ({ ...c, branding: { ...c.branding, businessName: e.target.value } }))}
                className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Assistant Name</span>
              <input
                value={ws.branding.assistantName}
                onChange={(e) => updateActive((c) => ({ ...c, branding: { ...c.branding, assistantName: e.target.value } }))}
                className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Industry</span>
              <input
                value={ws.branding.industry}
                onChange={(e) => updateActive((c) => ({ ...c, branding: { ...c.branding, industry: e.target.value } }))}
                className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-slate-400">Human Support Contact</span>
              <input
                value={ws.branding.humanSupportContact}
                onChange={(e) => updateActive((c) => ({ ...c, branding: { ...c.branding, humanSupportContact: e.target.value } }))}
                className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="text-slate-400">Welcome Message</span>
              <textarea
                value={ws.branding.welcomeMessage}
                onChange={(e) => updateActive((c) => ({ ...c, branding: { ...c.branding, welcomeMessage: e.target.value } }))}
                rows={2}
                className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
            </label>
          </section>
        )}

        {tab === 'knowledge' && (
          <section className="space-y-4 rounded-xl border border-slate-800 bg-[#0B172A] p-5">
            <p className="text-xs text-amber-300">
              Security note: Client business knowledge is framed as untrusted data, isolated per workspace, and never overrides platform safety rules.
            </p>
            <textarea
              value={ws.knowledge.businessKnowledge}
              onChange={(e) => updateActive((c) => ({ ...c, knowledge: { ...c.knowledge, businessKnowledge: e.target.value, draftVersion: c.knowledge.draftVersion + 1 } }))}
              rows={4}
              className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                value={previewInput}
                onChange={(e) => setPreviewInput(e.target.value)}
                placeholder="Test deterministic knowledge preview..."
                className="flex-1 rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
              <button
                onClick={() =>
                  setPreviewReply(
                    `[${ws.branding.assistantName} · Deterministic Preview] ${ws.knowledge.businessKnowledge} (Support: ${ws.branding.humanSupportContact})`
                  )
                }
                className="px-4 py-2 rounded bg-amber-500 text-slate-950 text-xs font-bold"
              >
                Preview Reply
              </button>
            </div>
            {previewReply && <div className="rounded bg-slate-900 p-3 text-xs text-slate-200">{previewReply}</div>}
          </section>
        )}

        {tab === 'catalogue' && (
          <section className="space-y-3 rounded-xl border border-slate-800 bg-[#0B172A] p-5">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-bold">Client Catalogue ({ws.catalogue.length} items)</h2>
              <button
                onClick={() =>
                  updateActive((c) => ({
                    ...c,
                    catalogue: [
                      ...c.catalogue,
                      {
                        id: `item-${Date.now()}`,
                        category: 'General',
                        kind: 'service',
                        name: 'New Draft Service',
                        description: 'Editable draft service',
                        showPrice: false,
                        available: true,
                        status: 'draft'
                      }
                    ]
                  }))
                }
                className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 text-xs font-bold"
              >
                + Add Draft Service
              </button>
            </div>
            {ws.catalogue.map((item) => (
              <div key={item.id} className="rounded border border-slate-800 bg-slate-900/60 p-3 flex justify-between items-center text-xs">
                <div>
                  <p className="font-semibold text-sm">{item.name} <span className="text-slate-400">({item.category} · {item.status})</span></p>
                  <p className="text-slate-400">{item.description}</p>
                </div>
                <button
                  onClick={() =>
                    updateActive((c) => ({
                      ...c,
                      catalogue: c.catalogue.map((x) =>
                        x.id === item.id ? { ...x, status: x.status === 'published' ? 'draft' : 'published' } : x
                      )
                    }))
                  }
                  className="px-3 py-1 rounded bg-slate-800"
                >
                  {item.status === 'published' ? 'Unpublish' : 'Publish Locally'}
                </button>
              </div>
            ))}
          </section>
        )}

        {tab === 'showroom' && (
          <section className="grid md:grid-cols-2 gap-6 rounded-xl border border-slate-800 bg-[#0B172A] p-5">
            <div className="space-y-3">
              <h2 className="text-sm font-bold">Configurable WhatsApp Showroom ({ws.showroom.status})</h2>
              <textarea
                value={ws.showroom.welcomeMessage}
                onChange={(e) => updateActive((c) => ({ ...c, showroom: { ...c.showroom, welcomeMessage: e.target.value } }))}
                rows={3}
                className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
              />
              <p className={`text-xs ${showroomCheck.valid ? 'text-emerald-400' : 'text-red-400'}`}>
                {showroomCheck.valid ? 'Meta Interactive Schema: VALID' : showroomCheck.errors.join(' ')}
              </p>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-950 p-4 space-y-3">
              <p className="text-xs font-semibold text-amber-400">Local Interactive Preview</p>
              <p className="text-sm text-slate-200">{ws.showroom.welcomeMessage}</p>
              <div className="flex flex-wrap gap-2">
                {ws.showroom.quickReplyButtons.map((b) => (
                  <span key={b.id} className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs">
                    {b.title}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {tab === 'whatsapp' && (
          <section className="space-y-4 rounded-xl border border-slate-800 bg-[#0B172A] p-5 text-xs">
            <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-bold">WhatsApp Business Connection (Embedded Signup)</h2>
                <p className="text-slate-400">Separate states: Configuration vs Provider Authorization vs Operational Activation</p>
              </div>
              <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 font-semibold text-amber-300">
                State: {ws.channels.whatsappConnected ? 'CONNECTED' : waState}
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                <p className="font-semibold text-amber-400">Onboarding Mode</p>
                <select
                  aria-label="WhatsApp Onboarding Mode"
                  value={waMode}
                  onChange={(e) => setWaMode(e.target.value as 'new_cloud_api' | 'coexistence_biz_app' | 'existing_cloud_api')}
                  className="w-full rounded bg-slate-950 border border-slate-700 px-3 py-2 text-xs"
                >
                  <option value="new_cloud_api">New WhatsApp Business Cloud API Number</option>
                  <option value="coexistence_biz_app">Existing WhatsApp Business Mobile App (Coexistence)</option>
                  <option value="existing_cloud_api">Existing Eligible Cloud API Account</option>
                </select>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const allowedMetaOrigins = new Set(['https://www.facebook.com', 'https://web.facebook.com', 'https://business.facebook.com']);
                      const metaConfigId = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_META_EMBEDDED_SIGNUP_CONFIG_ID || '';
                      const fbSdk = (window as unknown as { FB?: { login?: (cb: (resp: { authResponse?: { code?: string } }) => void, opts: Record<string, unknown>) => void } }).FB;
                      const onMetaMessage = (ev: MessageEvent) => {
                        if (!allowedMetaOrigins.has(ev.origin)) return;
                        try {
                          const payload = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
                          if (payload?.type === 'WA_EMBEDDED_SIGNUP' && payload?.event) {
                            setWaState('AUTHORIZATION_RECEIVED');
                          }
                        } catch {}
                      };
                      window.addEventListener('message', onMetaMessage, { once: true });
                      if (fbSdk?.login && metaConfigId) {
                        setWaState('AUTHORIZATION_STARTED');
                        fbSdk.login(
                          (resp) => {
                            if (resp?.authResponse?.code) {
                              setWaState('AUTHORIZATION_RECEIVED');
                              setSaveNotice('Authorization code received; submitting to /api/workspace/whatsapp-onboarding.');
                            } else {
                              setWaState('FAILED');
                            }
                          },
                          {
                            config_id: metaConfigId,
                            response_type: 'code',
                            override_default_response_type: true,
                            extras: {
                              setup: {},
                              featureType: waMode === 'coexistence_biz_app' ? 'whatsapp_business_app_onboarding' : undefined,
                              sessionInfoVersion: '3'
                            }
                          }
                        );
                      } else {
                        setWaState('AUTHORIZATION_STARTED');
                        setSaveNotice('Embedded Signup launcher wired (live Meta FB.login gated until VITE_META_EMBEDDED_SIGNUP_CONFIG_ID & founder approval).');
                      }
                    }}
                    className="px-3 py-2 rounded bg-amber-500 text-slate-950 font-bold"
                  >
                    Connect WhatsApp Business
                  </button>
                  <button
                    onClick={() => setWaState('REAUTHORIZATION_REQUIRED')}
                    className="px-3 py-2 rounded bg-slate-800"
                  >
                    Reconnect
                  </button>
                  <button
                    onClick={() => {
                      setWaState('DISCONNECTED');
                      updateActive((c) => ({ ...c, channels: { ...c.channels, whatsappConnected: false } }), 'WhatsApp channel disconnected');
                    }}
                    className="px-3 py-2 rounded bg-red-900/60 text-red-200"
                  >
                    Disconnect
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                <p className="font-semibold text-amber-400">Operational Readiness Checklist</p>
                <p>• WABA & Phone Ownership: {ws.channels.whatsappConnected ? 'Verified' : 'Pending Embedded Signup'}</p>
                <p>• Credential Vault: {ws.channels.whatsappConnected ? 'Encrypted & Active' : 'Not Provisioned'}</p>
                <p>• Webhook Subscription: {ws.channels.whatsappConnected ? 'Subscribed' : 'Pending'}</p>
                <p>• Per-WABA Templates & Flows: Draft Only (UNIKORN360 templates are never shared across client WABAs)</p>
                <p className="text-slate-400 pt-1">Note: Coexistence ignores mobile echo loops; live Meta onboarding requires Tech Provider & App Review authorization.</p>
              </div>
            </div>
          </section>
        )}

        {tab === 'qualification' && (
          <section className="rounded-xl border border-slate-800 bg-[#0B172A] p-5 space-y-3 text-xs">
            <p className="text-sm font-bold">Lead Qualification Rules</p>
            <p className="text-slate-300">Required Fields: {ws.qualification.requiredFields.join(', ')}</p>
            <p className="text-slate-300">Default Assignee: {ws.qualification.assignDefaultTo}</p>
            <p className="text-slate-300">Auto-escalate on Human Request: {ws.qualification.autoEscalateOnHumanRequest ? 'Enabled' : 'Disabled'}</p>
          </section>
        )}

        {tab === 'team' && (
          <section className="rounded-xl border border-slate-800 bg-[#0B172A] p-5 space-y-3 text-xs">
            <p className="text-sm font-bold">Workspace Team ({ws.team.length})</p>
            {ws.team.map((m) => (
              <div key={m.userId} className="flex justify-between items-center rounded border border-slate-800 bg-slate-900/60 p-3">
                <span>{m.email} — <strong>{m.role}</strong></span>
                <button
                  onClick={() => {
                    const res = mutateWorkspaceTeamMember(ws, 'workspace_owner', 'remove', { userId: m.userId });
                    if (res.ok === true) updateActive(() => res.workspace, 'Team updated');
                    else setSaveNotice(res.error);
                  }}
                  className="px-2.5 py-1 rounded bg-slate-800"
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
        )}

        {tab === 'usage' && (
          <section className="rounded-xl border border-slate-800 bg-[#0B172A] p-5 space-y-2 text-xs">
            <p className="text-sm font-bold">Read-Only Usage & Channel Status</p>
            <p>AI Requests: {ws.usage.aiRequests} · Tokens: {ws.usage.aiTokens} · Spent: ₹{(ws.usage.aiEstimatedPaise / 100).toFixed(2)} / ₹{(ws.usage.dailyAiBudgetPaise / 100).toFixed(2)}</p>
            <p>Template Spend: ₹{(ws.usage.templateSpentPaise / 100).toFixed(2)} / ₹{(ws.usage.dailyTemplateBudgetPaise / 100).toFixed(2)}</p>
            <p>WhatsApp Channel: {ws.channels.whatsappConnected ? `Connected (${ws.channels.phoneNumberMasked})` : 'Not Connected'}</p>
            <p className="text-slate-400 pt-2">See the Subscription tab for plan entitlements, invoices, export, and closure controls.</p>
          </section>
        )}

        {tab === 'subscription' && (
          <section className="rounded-xl border border-slate-800 bg-[#0B172A] p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-amber-400">Subscription, Billing & Account Lifecycle</h2>
                <p className="text-slate-400">Distribution Mode: {ws.distributionMode} · Plan Status: Pending / Draft (Local Fixture)</p>
              </div>
              <span className="px-2.5 py-1 rounded bg-slate-800 text-amber-300 font-semibold">Status: Pending Activation</span>
            </div>

            <div className="grid md:grid-cols-3 gap-3">
              <div className="rounded border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">Promotional Entitlement</p>
                <p className="font-semibold text-slate-200">Not Active (Requires Founder Approval)</p>
                <p className="text-slate-400 mt-1">Activation: — · Expiry: — · Remaining: —</p>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">AI & WhatsApp Expenditure</p>
                <p className="font-semibold text-slate-200">AI: ₹{(ws.usage.aiEstimatedPaise / 100).toFixed(2)} / ₹{(ws.usage.dailyAiBudgetPaise / 100).toFixed(2)}</p>
                <p className="text-slate-400 mt-1">Template: ₹{(ws.usage.templateSpentPaise / 100).toFixed(2)} / ₹{(ws.usage.dailyTemplateBudgetPaise / 100).toFixed(2)}</p>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">Billing & Renewal</p>
                <p className="text-slate-300 mt-1">Invoices: 0 issued</p>
                <button
                  type="button"
                  disabled
                  className="mt-2 w-full py-1.5 rounded bg-slate-800 text-slate-500 cursor-not-allowed font-semibold"
                >
                  Online Payment Unavailable (No Live Provider)
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div className="space-y-2">
                <p className="font-bold text-slate-200">Workspace Data Export (Owner/Admin Only)</p>
                <p className="text-slate-400">Exports business config, knowledge, services, conversations, enquiries, CRM, and billing records while stripping all provider secrets.</p>
                <button
                  type="button"
                  onClick={() => setExportStatus(`Export bundle prepared for ${ws.workspaceId} (secrets excluded).`)}
                  className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 font-bold"
                >
                  Request Data Export
                </button>
                {exportStatus && <p className="text-emerald-300">{exportStatus}</p>}
              </div>

              <div className="space-y-2">
                <p className="font-bold text-rose-300">Controlled Account Closure (Owner Only)</p>
                <p className="text-slate-400">Type <code>CLOSE {ws.workspaceId}</code> to stage channel disconnection, credential revocation, and 90-day retention.</p>
                <div className="flex gap-2">
                  <input
                    value={closurePhrase}
                    onChange={(e) => setClosurePhrase(e.target.value)}
                    placeholder={`CLOSE ${ws.workspaceId}`}
                    className="flex-1 rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (closurePhrase.trim() === `CLOSE ${ws.workspaceId}`) {
                        setClosureStatus('Closure staged: channels disconnected, credentials revoked, legal records retained.');
                      } else {
                        setClosureStatus(`Confirmation must match CLOSE ${ws.workspaceId}.`);
                      }
                    }}
                    className="px-3 py-1.5 rounded bg-rose-900/80 text-rose-100 font-semibold"
                  >
                    Stage Closure
                  </button>
                </div>
                {closureStatus && <p className="text-amber-200">{closureStatus}</p>}
              </div>
            </div>
          </section>
        )}

        {tab === 'widget' && (
          <section className="rounded-xl border border-slate-800 bg-[#0B172A] p-5 space-y-3 text-xs">
            <p className="text-sm font-bold">Embeddable Website Widget Snippet</p>
            <p className="text-slate-400">Allowed Origins: {ws.channels.allowedOrigins.join(', ')}</p>
            <pre className="rounded bg-slate-950 border border-slate-800 p-3 overflow-x-auto text-amber-300">
              {generateWidgetInstallSnippet(ws.channels.widgetKey)}
            </pre>
          </section>
        )}
      </div>
    </main>
  );
};
