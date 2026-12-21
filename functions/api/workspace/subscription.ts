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

async function verifyMember(request: Request, env: ReceptionistRuntimeEnv, requestedWorkspaceId: string | null) {
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return auth;

  const cfg = resolveWorkerSupabaseConfig(env);
  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);
  const memRes = await fetch(
    `${cfg.url}/rest/v1/inbox360_workspace_members?select=workspace_id,role,status&user_id=eq.${encodeURIComponent(auth.user.id)}&status=eq.active`,
    { method: 'GET', headers }
  );
  if (!memRes.ok) return { ok: false as const, status: 503, error: 'Membership check failed.' };
  const memberships = (await memRes.json().catch(() => [])) as Array<{ workspace_id: string; role: string }>;
  const active = requestedWorkspaceId
    ? memberships.find((m) => m.workspace_id === requestedWorkspaceId)
    : memberships[0];
  if (!active) return { ok: false as const, status: 403, error: 'Unauthorized workspace access.' };
  return { ok: true as const, user: auth.user, cfg, membership: active };
}

export async function onRequestGet(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const url = new URL(context.request.url);
  const check = await verifyMember(context.request, context.env, url.searchParams.get('workspaceId'));
  if (check.ok === false) return json({ error: check.error }, check.status);

  // Client employees (workspace_agent) cannot access sensitive billing records
  const isBillingAuthorized = ['workspace_owner', 'workspace_admin'].includes(check.membership.role);
  if (!isBillingAuthorized) {
    return json({ error: 'Billing and subscription management requires workspace owner or admin privileges.' }, 403);
  }

  const wsId = check.membership.workspace_id;
  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey);
  const [subRes, quotaRes, invRes, promoRes] = await Promise.all([
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_subscriptions?select=*&workspace_id=eq.${encodeURIComponent(wsId)}&order=created_at.desc&limit=1`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_quota_usage?select=*&workspace_id=eq.${encodeURIComponent(wsId)}&order=period_key.desc&limit=3`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_invoices?select=*&workspace_id=eq.${encodeURIComponent(wsId)}&order=created_at.desc&limit=25`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_promotional_grants?select=*&workspace_id=eq.${encodeURIComponent(wsId)}&order=created_at.desc&limit=10`, { headers })
  ]);

  return json({
    ok: true,
    subscription: (subRes.ok ? await subRes.json().catch(() => []) : [])[0] || null,
    quotaUsage: quotaRes.ok ? await quotaRes.json().catch(() => []) : [],
    invoices: invRes.ok ? await invRes.json().catch(() => []) : [],
    promotions: promoRes.ok ? await promoRes.json().catch(() => []) : []
  });
}

export async function onRequestPost(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const check = await verifyMember(context.request, context.env, body?.workspace_id ? String(body.workspace_id) : null);
  if (check.ok === false) return json({ error: check.error }, check.status);

  if (!['workspace_owner', 'workspace_admin'].includes(check.membership.role)) {
    return json({ error: 'Workspace owner or admin authorization required.' }, 403);
  }

  const wsId = check.membership.workspace_id;
  const action = String(body?.action || '').trim();
  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, {
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  });

  if (action === 'request_export') {
    const expRes = await fetch(`${check.cfg.url}/rest/v1/inbox360_data_export_requests`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspace_id: wsId,
        requested_by: check.user.id,
        status: 'ready'
      })
    });
    if (!expRes.ok) return json({ error: 'Failed to create export request.' }, 400);
    return json({ ok: true, exportRequest: (await expRes.json().catch(() => []))[0] || null }, 201);
  }

  if (action === 'request_closure') {
    if (check.membership.role !== 'workspace_owner') {
      return json({ error: 'Only workspace owners can initiate account closure.' }, 403);
    }
    const phrase = String(body?.confirmation_phrase || '').trim();
    if (!phrase.startsWith('CLOSE ')) {
      return json({ error: 'Confirmation phrase must match CLOSE <workspace_slug>.' }, 400);
    }
    const clsRes = await fetch(`${check.cfg.url}/rest/v1/inbox360_account_closure_requests`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspace_id: wsId,
        requested_by: check.user.id,
        confirmation_phrase: phrase,
        status: 'requested'
      })
    });
    if (!clsRes.ok) return json({ error: 'Failed to record closure request.' }, 400);
    return json({ ok: true, closureRequest: (await clsRes.json().catch(() => []))[0] || null }, 201);
  }

  return json({ error: 'Unsupported action.' }, 400);
}
