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

async function verifyWorkspaceAccess(request: Request, env: ReceptionistRuntimeEnv, requestedWorkspaceId: string | null) {
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return auth;

  const cfg = resolveWorkerSupabaseConfig(env);
  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);
  const memRes = await fetch(
    `${cfg.url}/rest/v1/inbox360_workspace_members?select=workspace_id,role,status&user_id=eq.${encodeURIComponent(auth.user.id)}&status=eq.active`,
    { method: 'GET', headers }
  );
  if (!memRes.ok) return { ok: false as const, status: 503, error: 'Workspace membership lookup failed.' };

  const memberships = (await memRes.json().catch(() => [])) as Array<{ workspace_id: string; role: string; status: string }>;
  if (!Array.isArray(memberships) || memberships.length === 0) {
    return { ok: false as const, status: 403, error: 'No active workspace membership found.' };
  }

  // Never trust arbitrary client workspaceId without verified membership row
  const activeMembership = requestedWorkspaceId
    ? memberships.find((m) => m.workspace_id === requestedWorkspaceId)
    : memberships[0];
  if (!activeMembership) {
    return { ok: false as const, status: 403, error: 'Unauthorized workspace access rejected.' };
  }

  return { ok: true as const, user: auth.user, cfg, activeMembership, memberships };
}

export async function onRequestGet(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const url = new URL(context.request.url);
  const check = await verifyWorkspaceAccess(context.request, context.env, url.searchParams.get('workspaceId'));
  if (check.ok === false) return json({ error: check.error }, check.status);

  const wsId = check.activeMembership.workspace_id;
  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey);
  const [wsRes, convRes, enqRes] = await Promise.all([
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspaces?select=id,slug,name,workspace_type,lifecycle_status,business_profile,knowledge_config,catalogue_config,workspace_settings&id=eq.${encodeURIComponent(wsId)}&limit=1`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/receptionist_conversations?select=*&workspace_id=eq.${encodeURIComponent(wsId)}&order=last_message_at.desc&limit=50`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/receptionist_enquiries?select=*&workspace_id=eq.${encodeURIComponent(wsId)}&order=created_at.desc&limit=50`, { headers })
  ]);

  const wsRows = (await wsRes.json().catch(() => [])) as Array<{ lifecycle_status?: string }>;
  if (!wsRows[0] || wsRows[0].lifecycle_status !== 'active') {
    return json({ error: 'Workspace is suspended or inactive.' }, 403);
  }

  return json({
    ok: true,
    activeWorkspace: wsRows[0],
    role: check.activeMembership.role,
    memberships: check.memberships,
    conversations: convRes.ok ? await convRes.json().catch(() => []) : [],
    enquiries: enqRes.ok ? await enqRes.json().catch(() => []) : []
  });
}

export async function onRequestPatch(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const check = await verifyWorkspaceAccess(context.request, context.env, body?.workspace_id ? String(body.workspace_id) : null);
  if (check.ok === false) return json({ error: check.error }, check.status);

  // Agents cannot modify workspace configuration/settings
  if (!['workspace_owner', 'workspace_admin'].includes(check.activeMembership.role)) {
    return json({ error: 'Workspace administrator privileges required to update configuration.' }, 403);
  }

  const wsId = check.activeMembership.workspace_id;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body?.business_profile && typeof body.business_profile === 'object') patch.business_profile = body.business_profile;
  if (body?.knowledge_config && typeof body.knowledge_config === 'object') patch.knowledge_config = body.knowledge_config;
  if (body?.catalogue_config && typeof body.catalogue_config === 'object') patch.catalogue_config = body.catalogue_config;
  if (body?.workspace_settings && typeof body.workspace_settings === 'object') patch.workspace_settings = body.workspace_settings;

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, { 'Content-Type': 'application/json', Prefer: 'return=representation' });
  const updRes = await fetch(`${check.cfg.url}/rest/v1/inbox360_workspaces?id=eq.${encodeURIComponent(wsId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(patch)
  });
  if (!updRes.ok) return json({ error: 'Failed to save workspace configuration.' }, 400);

  return json({ ok: true, workspace: (await updRes.json().catch(() => []))[0] || null });
}
