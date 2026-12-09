import { ReceptionistRuntimeEnv } from '../../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../../_lib/edgeSecurity';
import { buildSupabasePrivilegedHeaders } from '../../../../../src/lib/supabaseRestAuth';

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
  params: { id?: string };
}): Promise<Response> {
  const { request, env, params } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin']);
  if (admin.ok === false) return admin.response;

  const id = String(params?.id || '').trim();
  if (!UUID_REGEX.test(id)) {
    return jsonApiResponse({ error: 'Invalid creator application ID.' }, 400);
  }

  let body: {
    campaign_name?: string;
    amount?: number;
    status?: string;
    payment_date?: string;
    reference_utr?: string;
    notes?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const campaignName = String(body.campaign_name || '').trim().slice(0, 160);
  const amount = Number(body.amount);
  const status = String(body.status || 'pending').trim();
  if (!campaignName || !Number.isFinite(amount) || amount < 0) {
    return jsonApiResponse({ error: 'Valid campaign_name and non-negative amount are required.' }, 400);
  }
  if (!['paid', 'processing', 'pending'].includes(status)) {
    return jsonApiResponse({ error: 'Invalid payment status.' }, 400);
  }

  const headers = buildSupabasePrivilegedHeaders(admin.cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

  try {
    const existingRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?select=payments,activity_log&id=eq.${encodeURIComponent(id)}&limit=1`,
      { method: 'GET', headers }
    );
    if (!existingRes.ok) {
      return jsonApiResponse({ error: 'Failed to look up creator application.' }, 502);
    }

    const existingRows = (await existingRes.json().catch(() => [])) as Array<{
      payments?: unknown[];
      activity_log?: unknown[];
    }>;
    const current = existingRows?.[0];
    if (!current) {
      return jsonApiResponse({ error: 'Creator application not found.' }, 404);
    }

    const newPayment = {
      id: `pay-${Date.now()}`,
      campaign_name: campaignName,
      amount,
      status,
      payment_date: String(body.payment_date || new Date().toISOString().slice(0, 10)).slice(0, 40),
      reference_utr: body.reference_utr ? String(body.reference_utr).trim().slice(0, 80) : '',
      notes: body.notes ? String(body.notes).trim().slice(0, 500) : '',
      recorded_by: admin.user.email,
      recorded_at: new Date().toISOString()
    };

    const nextPayments = [newPayment, ...(Array.isArray(current.payments) ? current.payments : [])];
    const nextLog = [
      {
        id: `act_${Date.now()}`,
        event_type: 'payment_recorded',
        action: `Payment Recorded: ₹${amount.toLocaleString('en-IN')}`,
        actor_email: admin.user.email,
        timestamp: new Date().toISOString(),
        details: `Campaign: ${campaignName} | Status: ${status} | UTR: ${newPayment.reference_utr || 'N/A'}${newPayment.notes ? ` | Notes: ${newPayment.notes}` : ''}`
      },
      ...(Array.isArray(current.activity_log) ? current.activity_log : [])
    ];

    const patchRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify({
          payments: nextPayments,
          activity_log: nextLog,
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!patchRes.ok) {
      return jsonApiResponse({ error: 'Failed to record creator payment.' }, 502);
    }

    return jsonApiResponse({ success: true, payment: newPayment }, 201);
  } catch (err) {
    console.error('POST /api/admin/creators/:id/payments error:', err);
    return jsonApiResponse({ error: 'Failed to record creator payment.' }, 500);
  }
}
