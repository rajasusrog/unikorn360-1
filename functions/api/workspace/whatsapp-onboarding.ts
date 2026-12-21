import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig,
  verifySupabaseAdminBearerToken
} from '../../../src/lib/receptionistServerCore';
import { buildSupabasePrivilegedHeaders } from '../../../src/lib/supabaseRestAuth';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

async function verifyWorkspaceAdmin(request: Request, env: ReceptionistRuntimeEnv, workspaceId: string | null) {
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return auth;

  const cfg = resolveWorkerSupabaseConfig(env);
  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);
  const memRes = await fetch(
    `${cfg.url}/rest/v1/inbox360_workspace_members?select=workspace_id,role,status&user_id=eq.${encodeURIComponent(auth.user.id)}&status=eq.active`,
    { method: 'GET', headers }
  );
  if (!memRes.ok) return { ok: false as const, status: 503, error: 'Workspace membership check failed.' };
  const rows = (await memRes.json().catch(() => [])) as Array<{ workspace_id: string; role: string }>;
  const match = workspaceId ? rows.find((r) => r.workspace_id === workspaceId) : rows[0];
  if (!match || !['workspace_owner', 'workspace_admin'].includes(match.role)) {
    return { ok: false as const, status: 403, error: 'Workspace owner or admin privileges required.' };
  }
  return { ok: true as const, user: auth.user, cfg, workspaceId: match.workspace_id };
}

export async function onRequestGet(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const url = new URL(context.request.url);
  const check = await verifyWorkspaceAdmin(context.request, context.env, url.searchParams.get('workspaceId'));
  if (check.ok === false) return json({ error: check.error }, check.status);

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey);
  const [chRes, tplRes] = await Promise.all([
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_channels?select=id,waba_id,phone_number_id,display_phone_number,onboarding_state,onboarding_mode,coexistence_echo_guard,status&workspace_id=eq.${encodeURIComponent(check.workspaceId)}&channel_type=eq.whatsapp`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_templates?select=id,waba_id,template_name,language,category,meta_approval_status,meta_template_id,flow_id,flow_status&workspace_id=eq.${encodeURIComponent(check.workspaceId)}`, { headers })
  ]);

  return json({
    ok: true,
    workspaceId: check.workspaceId,
    channels: chRes.ok ? await chRes.json().catch(() => []) : [],
    templates: tplRes.ok ? await tplRes.json().catch(() => []) : []
  });
}

export async function onRequestPost(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const check = await verifyWorkspaceAdmin(context.request, context.env, body?.workspace_id ? String(body.workspace_id) : null);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const mode = String(body?.onboarding_mode || 'new_cloud_api');
  if (!['new_cloud_api', 'coexistence_biz_app', 'existing_cloud_api'].includes(mode)) {
    return json({ error: 'Unsupported onboarding mode.' }, 400);
  }

  // Server-generated single-use expiring state token (never execute live Meta OAuth without separate authorization)
  const stateToken = `onb_${crypto.randomUUID().replace(/-/g, '')}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, { 'Content-Type': 'application/json', Prefer: 'return=representation' });
  const insRes = await fetch(`${check.cfg.url}/rest/v1/inbox360_whatsapp_onboarding_sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      workspace_id: check.workspaceId,
      actor_user_id: check.user.id,
      state_token: stateToken,
      onboarding_mode: mode,
      onboarding_state: 'AUTHORIZATION_STARTED',
      expires_at: expiresAt
    })
  });
  if (!insRes.ok) return json({ error: 'Unable to create onboarding session.' }, 502);
  return json({ ok: true, stateToken, expiresAt, onboardingState: 'AUTHORIZATION_STARTED' }, 201);
}

export async function onRequestDelete(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const url = new URL(context.request.url);
  const check = await verifyWorkspaceAdmin(context.request, context.env, url.searchParams.get('workspaceId'));
  if (check.ok === false) return json({ error: check.error }, check.status);

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, { 'Content-Type': 'application/json' });
  await fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_channels?workspace_id=eq.${encodeURIComponent(check.workspaceId)}&channel_type=eq.whatsapp`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'inactive', onboarding_state: 'DISCONNECTED', updated_at: new Date().toISOString() })
  });
  return json({ ok: true, onboardingState: 'DISCONNECTED' });
}
