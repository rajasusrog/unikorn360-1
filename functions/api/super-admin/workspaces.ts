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

async function verifyPlatformAdmin(request: Request, env: ReceptionistRuntimeEnv) {
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return auth;

  const cfg = resolveWorkerSupabaseConfig(env);
  const res = await fetch(
    `${cfg.url}/rest/v1/inbox360_platform_admins?select=user_id&user_id=eq.${encodeURIComponent(auth.user.id)}&limit=1`,
    { method: 'GET', headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey) }
  );
  if (!res.ok) {
    return { ok: false as const, status: 503, error: 'Platform administrator table unavailable.' };
  }
  const rows = (await res.json().catch(() => [])) as Array<{ user_id: string }>;
  if (!Array.isArray(rows) || rows.length === 0) {
    // Website admins without explicit inbox360_platform_admins row are strictly rejected (403)
    return { ok: false as const, status: 403, error: 'Platform administrator authorization required.' };
  }
  return { ok: true as const, user: auth.user, cfg };
}

export async function onRequestGet(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const check = await verifyPlatformAdmin(context.request, context.env);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey);
  const [wsRes, memRes, chRes, auditRes] = await Promise.all([
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspaces?select=*&order=created_at.desc`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_members?select=*&order=created_at.desc`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_channels?select=id,workspace_id,channel_type,waba_id,phone_number_id,widget_key,allowed_origins,status,created_at`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_audit_logs?select=*&order=created_at.desc&limit=50`, { headers })
  ]);

  if (!wsRes.ok) return json({ error: 'Unable to load workspaces.' }, 502);
  return json({
    ok: true,
    workspaces: await wsRes.json().catch(() => []),
    members: memRes.ok ? await memRes.json().catch(() => []) : [],
    channels: chRes.ok ? await chRes.json().catch(() => []) : [],
    auditLogs: auditRes.ok ? await auditRes.json().catch(() => []) : []
  });
}

export async function onRequestPost(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const check = await verifyPlatformAdmin(context.request, context.env);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !body.slug || !body.name || !body.workspace_type || !body.owner_user_id) {
    return json({ error: 'Missing required workspace provisioning fields.' }, 400);
  }

  const rpcRes = await fetch(`${check.cfg.url}/rest/v1/rpc/inbox360_provision_workspace`, {
    method: 'POST',
    headers: buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      p_actor_user_id: check.user.id,
      p_slug: String(body.slug).trim().toLowerCase(),
      p_name: String(body.name).trim(),
      p_workspace_type: String(body.workspace_type),
      p_owner_user_id: String(body.owner_user_id),
      p_business_profile: body.business_profile || {},
      p_lifecycle_status: body.lifecycle_status || 'provisioning'
    })
  });
  const data = await rpcRes.json().catch(() => ({}));
  if (!rpcRes.ok) return json({ error: data?.message || 'Workspace provisioning failed.' }, 400);
  return json({ ok: true, result: data }, 201);
}

export async function onRequestPatch(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const check = await verifyPlatformAdmin(context.request, context.env);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const workspaceId = String(body?.workspace_id || '').trim();
  const lifecycleStatus = String(body?.lifecycle_status || '').trim();
  if (!workspaceId || !['provisioning', 'active', 'suspended', 'archived'].includes(lifecycleStatus)) {
    return json({ error: 'Valid workspace_id and lifecycle_status are required.' }, 400);
  }

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, { 'Content-Type': 'application/json', Prefer: 'return=representation' });
  const updRes = await fetch(
    `${check.cfg.url}/rest/v1/inbox360_workspaces?id=eq.${encodeURIComponent(workspaceId)}`,
    { method: 'PATCH', headers, body: JSON.stringify({ lifecycle_status: lifecycleStatus, updated_at: new Date().toISOString() }) }
  );
  if (!updRes.ok) return json({ error: 'Failed to update workspace lifecycle.' }, 400);

  await fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_audit_logs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      workspace_id: workspaceId,
      actor_user_id: check.user.id,
      action: 'workspace_lifecycle_updated',
      details: { lifecycle_status: lifecycleStatus }
    })
  });
  return json({ ok: true, workspace_id: workspaceId, lifecycle_status: lifecycleStatus });
}
