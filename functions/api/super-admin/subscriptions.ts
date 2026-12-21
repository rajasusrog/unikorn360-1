import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig,
  verifySupabaseUserBearerToken
} from '../../../src/lib/receptionistServerCore';
import { buildSupabasePrivilegedHeaders } from '../../../src/lib/supabaseRestAuth';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

async function verifyPlatformAdmin(request: Request, env: ReceptionistRuntimeEnv) {
  const auth = await verifySupabaseUserBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return auth;

  const cfg = resolveWorkerSupabaseConfig(env);
  const res = await fetch(
    `${cfg.url}/rest/v1/inbox360_platform_admins?select=user_id&user_id=eq.${encodeURIComponent(auth.user.id)}&limit=1`,
    { method: 'GET', headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey) }
  );
  if (!res.ok) return { ok: false as const, status: 503, error: 'Platform admin table unavailable.' };
  const rows = (await res.json().catch(() => [])) as Array<{ user_id: string }>;
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false as const, status: 403, error: 'Platform administrator authorization required.' };
  }
  return { ok: true as const, user: auth.user, cfg };
}

export async function onRequestGet(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const check = await verifyPlatformAdmin(context.request, context.env);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey);
  const [plansRes, subsRes, promosRes, invRes, payRes, eventsRes] = await Promise.all([
    fetch(`${check.cfg.url}/rest/v1/inbox360_subscription_plans?select=*&order=plan_code.asc,version.desc`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_subscriptions?select=*&order=created_at.desc`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_promotional_grants?select=*&order=created_at.desc`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_invoices?select=*&order=created_at.desc&limit=100`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_payment_transactions?select=id,workspace_id,invoice_id,provider,amount_paise,currency,status,verified_server_side,created_at&order=created_at.desc&limit=100`, { headers }),
    fetch(`${check.cfg.url}/rest/v1/inbox360_subscription_lifecycle_events?select=*&order=created_at.desc&limit=100`, { headers })
  ]);

  if (!plansRes.ok || !subsRes.ok) {
    return json({ error: 'Unable to load subscription records.' }, 502);
  }

  return json({
    ok: true,
    plans: await plansRes.json().catch(() => []),
    subscriptions: await subsRes.json().catch(() => []),
    promotions: promosRes.ok ? await promosRes.json().catch(() => []) : [],
    invoices: invRes.ok ? await invRes.json().catch(() => []) : [],
    payments: payRes.ok ? await payRes.json().catch(() => []) : [],
    lifecycleEvents: eventsRes.ok ? await eventsRes.json().catch(() => []) : []
  });
}

export async function onRequestPost(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const check = await verifyPlatformAdmin(context.request, context.env);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = String(body?.action || '').trim();
  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, {
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  });

  if (action === 'assign_subscription') {
    const workspaceId = String(body?.workspace_id || '').trim();
    const planId = String(body?.plan_id || '').trim();
    if (!workspaceId || !planId) {
      return json({ error: 'workspace_id and plan_id are required.' }, 400);
    }

    const planRes = await fetch(
      `${check.cfg.url}/rest/v1/inbox360_subscription_plans?id=eq.${encodeURIComponent(planId)}&limit=1`,
      { headers }
    );
    const planRows = (await planRes.json().catch(() => [])) as Array<Record<string, unknown>>;
    const plan = planRows[0];
    if (!plan) return json({ error: 'Subscription plan not found.' }, 404);

    const status = String(body?.subscription_status || 'pending_activation');
    const subRes = await fetch(`${check.cfg.url}/rest/v1/inbox360_workspace_subscriptions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspace_id: workspaceId,
        plan_id: plan.id,
        plan_code: plan.plan_code,
        plan_version: plan.version,
        subscription_status: status,
        billing_interval: body?.billing_interval || plan.billing_interval,
        currency: plan.currency || 'INR',
        contracted_amount_paise: plan.recurring_price_paise || 0,
        entitlement_snapshot: plan.entitlements || {},
        order_reference: body?.order_reference ? String(body.order_reference) : null,
        created_by: check.user.id
      })
    });
    const created = (await subRes.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!subRes.ok || !created[0]) return json({ error: 'Failed to assign subscription.' }, 400);

    await fetch(`${check.cfg.url}/rest/v1/inbox360_subscription_lifecycle_events`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspace_id: workspaceId,
        subscription_id: created[0].id,
        from_status: null,
        to_status: status,
        event_type: 'subscription_assigned',
        actor_user_id: check.user.id,
        details: { plan_code: plan.plan_code, plan_version: plan.version }
      })
    }).catch(() => {});

    return json({ ok: true, subscription: created[0] }, 201);
  }

  if (action === 'consume_synthetic_quota') {
    const reqHost = new URL(context.request.url).hostname.toLowerCase();
    const envName = String((context.env as Record<string, unknown>)?.ENVIRONMENT || '').trim().toLowerCase();
    const isAcceptanceHost =
      envName === 'saas_acceptance' ||
      reqHost === 'inbox360-saas-acceptance.pages.dev' ||
      reqHost.endsWith('.inbox360-saas-acceptance.pages.dev');
    if (!isAcceptanceHost) {
      return json({ error: 'Synthetic test actions are forbidden outside the isolated acceptance environment.', code: 'SYNTHETIC_ACTION_FORBIDDEN' }, 403);
    }
    const workspaceId = String(body?.workspace_id || '').trim();
    const periodKey = String(body?.period_key || '').trim();
    const metric = String(body?.metric || 'ai_requests').trim();
    const limit = Math.max(0, Math.trunc(Number(body?.limit ?? 3)));
    if (!workspaceId || !periodKey) {
      return json({ error: 'workspace_id and period_key are required.' }, 400);
    }
    const rpcRes = await fetch(`${check.cfg.url}/rest/v1/rpc/inbox360_check_and_consume_quota`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        p_workspace_id: workspaceId,
        p_period_key: periodKey,
        p_metric: metric,
        p_increment: 1,
        p_limit: limit
      })
    });
    const rows = (await rpcRes.json().catch(() => [])) as Array<{ allowed: boolean; current_used: number; quota_limit: number; reason: string }>;
    if (!rpcRes.ok || !Array.isArray(rows) || !rows[0]) {
      return json({ error: 'Quota RPC failed.' }, 502);
    }
    const row = rows[0];
    return json({ ok: row.allowed, ...row }, row.allowed ? 200 : 429);
  }

  return json({ error: 'Unsupported subscription action.' }, 400);
}

export async function onRequestPatch(context: { request: Request; env: ReceptionistRuntimeEnv }): Promise<Response> {
  const check = await verifyPlatformAdmin(context.request, context.env);
  if (check.ok === false) return json({ error: check.error }, check.status);

  const body = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
  const subscriptionId = String(body?.subscription_id || '').trim();
  const nextStatus = String(body?.subscription_status || '').trim();
  if (!subscriptionId || !nextStatus) {
    return json({ error: 'subscription_id and subscription_status are required.' }, 400);
  }

  const headers = buildSupabasePrivilegedHeaders(check.cfg.privilegedKey, {
    'Content-Type': 'application/json',
    Prefer: 'return=representation'
  });
  const updRes = await fetch(
    `${check.cfg.url}/rest/v1/inbox360_workspace_subscriptions?id=eq.${encodeURIComponent(subscriptionId)}`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ subscription_status: nextStatus, updated_at: new Date().toISOString() })
    }
  );
  if (!updRes.ok) return json({ error: 'Failed to update subscription status.' }, 400);
  const rows = (await updRes.json().catch(() => [])) as Array<Record<string, unknown>>;
  return json({ ok: true, subscription: rows[0] || null });
}
