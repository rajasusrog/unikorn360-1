import {
  ReceptionistRuntimeEnv,
  verifySupabaseAdminBearerToken
} from '../../../src/lib/receptionistServerCore';

type WhatsAppManagementEnv = ReceptionistRuntimeEnv & {
  WHATSAPP_SEND_UPSTREAM_URL?: string;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function resolveStagingWorkerOrigin(env: WhatsAppManagementEnv): { ok: true; origin: string; secret: string } | { ok: false; status: number; error: string } {
  const secret = String(env.RECEPTIONIST_GATEWAY_SECRET || '').trim();
  const sendUrl = String(env.WHATSAPP_SEND_UPSTREAM_URL || '').trim();
  if (!secret || !sendUrl) {
    return { ok: false, status: 503, error: 'Staging WhatsApp management gateway is not configured.' };
  }
  try {
    const origin = new URL(sendUrl).origin;
    if (!origin.includes('staging')) {
      return { ok: false, status: 403, error: 'WhatsApp management is restricted to staging test WABA 1847528936263438.' };
    }
    return { ok: true, origin, secret };
  } catch {
    return { ok: false, status: 503, error: 'Invalid WHATSAPP_SEND_UPSTREAM_URL.' };
  }
}

export async function onRequestGet(context: {
  request: Request;
  env: WhatsAppManagementEnv;
}): Promise<Response> {
  const { request, env } = context;
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return jsonResponse({ error: auth.error }, auth.status);
  if (auth.role !== 'superadmin' && auth.role !== 'admin') {
    return jsonResponse({ error: 'Only admin or superadmin users can view WhatsApp management.' }, 403);
  }

  const gw = resolveStagingWorkerOrigin(env);
  if (gw.ok === false) return jsonResponse({ ok: false, error: gw.error }, gw.status);

  const res = await fetch(`${gw.origin}/api/whatsapp/management`, {
    method: 'GET',
    headers: { 'X-Unikorn-Gateway-Token': gw.secret }
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid upstream response.' }));
  return jsonResponse(data, res.status);
}

export async function onRequestPost(context: {
  request: Request;
  env: WhatsAppManagementEnv;
}): Promise<Response> {
  const { request, env } = context;
  const auth = await verifySupabaseAdminBearerToken(request.headers.get('Authorization'), env);
  if (auth.ok === false) return jsonResponse({ error: auth.error }, auth.status);
  if (auth.role !== 'superadmin' && auth.role !== 'admin') {
    return jsonResponse({ error: 'Only admin or superadmin users can create WhatsApp templates.' }, 403);
  }

  const gw = resolveStagingWorkerOrigin(env);
  if (gw.ok === false) return jsonResponse({ ok: false, error: gw.error }, gw.status);

  const rawBody = await request.text();
  const res = await fetch(`${gw.origin}/api/whatsapp/management/templates`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Unikorn-Gateway-Token': gw.secret
    },
    body: rawBody
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'Invalid upstream response.' }));
  return jsonResponse(data, res.status);
}
