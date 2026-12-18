import React, { useState, useCallback } from 'react';
import { RefreshCw, Plus, CheckCircle2, AlertTriangle, Phone, Webhook, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface WabaOverview {
  ok: boolean;
  wabaId: string;
  waba: {
    id?: string;
    name?: string;
    currency?: string;
    timezone_id?: string;
    account_review_status?: string;
    business_verification_status?: string;
  };
  phoneNumbers: Array<{
    id: string;
    display_phone_number?: string;
    verified_name?: string;
    status?: string;
    quality_rating?: string;
    name_status?: string;
  }>;
  subscribedApps: Array<{
    id: string | null;
    name: string | null;
    override_callback_uri: string | null;
  }>;
  templates: Array<{
    id: string;
    name: string;
    language: string;
    category: string;
    status: string;
  }>;
}

interface AdminWhatsAppManagementProps {
  canModify: boolean;
}

export const AdminWhatsAppManagement: React.FC<AdminWhatsAppManagementProps> = ({ canModify }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<WabaOverview | null>(null);

  const [tplName, setTplName] = useState('');
  const [tplLang, setTplLang] = useState('en_US');
  const [tplCategory, setTplCategory] = useState<'UTILITY' | 'MARKETING' | 'AUTHENTICATION'>('UTILITY');
  const [tplBody, setTplBody] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdResult, setCreatedResult] = useState<{ id: string; status: string; name: string; category: string } | null>(null);

  const getToken = async (): Promise<string> => {
    if (!supabase) throw new Error('Supabase auth is not configured.');
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) throw new Error('Administrator session expired. Please sign in again.');
    return token;
  };

  const loadManagement = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/whatsapp-management', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = (await res.json().catch(() => ({}))) as WabaOverview & { error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Failed to load WhatsApp management (${res.status}).`);
      }
      setData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load WhatsApp management.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !data && !loading) {
      void loadManagement();
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) return;
    setCreating(true);
    setError('');
    setCreatedResult(null);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/whatsapp-management', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: tplName.trim(),
          language: tplLang.trim() || 'en_US',
          category: tplCategory,
          bodyText: tplBody.trim()
        })
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        status?: string;
        name?: string;
        category?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Template creation failed (${res.status}).`);
      }
      setCreatedResult({
        id: json.id || '',
        status: json.status || 'PENDING',
        name: json.name || tplName.trim(),
        category: json.category || tplCategory
      });
      setTplName('');
      setTplBody('');
      await loadManagement();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create template.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="bg-white border border-[#E4DFD5] rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#0B1426]">
            WhatsApp Business Management (Test WABA 1847528936263438)
          </h3>
          <p className="text-xs text-[#526176]">
            Live Meta Graph API v22.0 account, phone numbers, webhook subscription, and message templates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {open && (
            <button
              type="button"
              onClick={() => void loadManagement()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E4DFD5] rounded-lg text-[#0B1426] hover:bg-[#F6F5F1] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggle}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0B1426] text-white hover:bg-[#1A2844] cursor-pointer"
          >
            <span>{open ? 'Hide Management' : 'Open WhatsApp Management'}</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-4 pt-2 border-t border-[#E4DFD5]">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && !data && (
            <p className="text-xs text-[#526176]">Loading live Meta WABA details...</p>
          )}

          {data && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5] space-y-1">
                  <p className="font-bold text-[#0B1426]">Connected WABA</p>
                  <p>Name: <span className="font-semibold">{data.waba?.name || '—'}</span></p>
                  <p>ID: <span className="font-mono">{data.waba?.id || data.wabaId}</span></p>
                  <p>Review: <span className="font-semibold">{data.waba?.account_review_status || '—'}</span></p>
                  <p>Business Verification: <span className="font-semibold">{data.waba?.business_verification_status || '—'}</span></p>
                  <p>Currency: {data.waba?.currency || '—'}</p>
                </div>

                <div className="p-3 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5] space-y-1.5">
                  <p className="font-bold text-[#0B1426] flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> Business Phone Numbers
                  </p>
                  {data.phoneNumbers.length === 0 ? (
                    <p className="text-[#526176]">No phone numbers returned.</p>
                  ) : (
                    data.phoneNumbers.map((p) => (
                      <div key={p.id} className="pt-1 border-t border-[#E4DFD5] first:border-t-0 first:pt-0">
                        <p className="font-semibold">{p.display_phone_number || p.id}</p>
                        <p>Name: {p.verified_name || '—'} ({p.name_status || '—'})</p>
                        <p>Status: {p.status || '—'} · Quality: {p.quality_rating || '—'}</p>
                        <p className="font-mono text-[11px] text-[#526176]">ID: {p.id}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-3 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5] space-y-1.5">
                  <p className="font-bold text-[#0B1426] flex items-center gap-1">
                    <Webhook className="w-3.5 h-3.5" /> Webhook Subscriptions
                  </p>
                  {data.subscribedApps.length === 0 ? (
                    <p className="text-[#526176]">No subscribed apps returned.</p>
                  ) : (
                    data.subscribedApps.map((app, i) => (
                      <div key={`${app.id || i}`} className="pt-1 border-t border-[#E4DFD5] first:border-t-0 first:pt-0">
                        <p className="font-semibold">{app.name || 'App'} ({app.id || '—'})</p>
                        <p className="break-all text-[11px] text-[#526176]">
                          Callback: {app.override_callback_uri || 'App Default'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg border border-[#E4DFD5] space-y-2">
                  <p className="text-xs font-bold text-[#0B1426] flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> Existing Message Templates ({data.templates.length})
                  </p>
                  <div className="max-h-60 overflow-y-auto divide-y divide-[#E4DFD5] text-xs">
                    {data.templates.length === 0 ? (
                      <p className="py-2 text-[#526176]">No templates found.</p>
                    ) : (
                      data.templates.map((t) => (
                        <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#0B1426]">{t.name}</p>
                            <p className="text-[11px] text-[#526176]">
                              {t.category} · {t.language} · ID: <span className="font-mono">{t.id}</span>
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-[#F6F5F1] border border-[#E4DFD5] font-semibold">
                            {t.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <form onSubmit={handleCreateTemplate} className="p-3 rounded-lg border border-[#E4DFD5] space-y-2.5 text-xs">
                  <p className="font-bold text-[#0B1426] flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Create Text Message Template
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      disabled={!canModify || creating}
                      value={tplName}
                      onChange={(e) => setTplName(e.target.value)}
                      placeholder="template_name"
                      className="col-span-2 px-2.5 py-1.5 border border-[#E4DFD5] rounded text-[#0B1426]"
                    />
                    <select
                      disabled={!canModify || creating}
                      value={tplCategory}
                      onChange={(e) => setTplCategory(e.target.value as 'UTILITY' | 'MARKETING' | 'AUTHENTICATION')}
                      className="px-2 py-1.5 border border-[#E4DFD5] rounded text-[#0B1426]"
                    >
                      <option value="UTILITY">UTILITY</option>
                      <option value="MARKETING">MARKETING</option>
                      <option value="AUTHENTICATION">AUTHENTICATION</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    disabled={!canModify || creating}
                    value={tplLang}
                    onChange={(e) => setTplLang(e.target.value)}
                    placeholder="en_US"
                    className="w-full px-2.5 py-1.5 border border-[#E4DFD5] rounded text-[#0B1426]"
                  />
                  <textarea
                    required
                    rows={3}
                    disabled={!canModify || creating}
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                    placeholder="Template body text (no variables needed for simple text template)"
                    className="w-full px-2.5 py-1.5 border border-[#E4DFD5] rounded text-[#0B1426]"
                  />
                  <button
                    type="submit"
                    disabled={!canModify || creating}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0B1426] text-white font-semibold hover:bg-[#1A2844] disabled:opacity-50 cursor-pointer"
                  >
                    {creating ? 'Submitting to Meta...' : 'Create Template'}
                  </button>

                  {createdResult && (
                    <div className="flex items-start gap-2 p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Created: {createdResult.name} ({createdResult.category})</p>
                        <p className="font-mono text-[11px]">Meta ID: {createdResult.id}</p>
                        <p>Approval Status: <span className="font-bold">{createdResult.status}</span></p>
                      </div>
                    </div>
                  )}
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
