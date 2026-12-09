import { ReceptionistRuntimeEnv } from '../../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../../_lib/edgeSecurity';
import { buildSupabasePrivilegedHeaders } from '../../../../../src/lib/supabaseRestAuth';

export async function onRequestPatch(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
  params: { id?: string };
}): Promise<Response> {
  const { request, env, params } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin', 'admin']);
  if (admin.ok === false) return admin.response;

  const id = String(params?.id || '').trim();
  if (!UUID_REGEX.test(id)) {
    return jsonApiResponse({ error: 'Invalid creator application ID.' }, 400);
  }

  let body: { campaignMatches?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  if (!Array.isArray(body.campaignMatches)) {
    return jsonApiResponse({ error: 'campaignMatches must be an array.' }, 400);
  }

  const sanitizedMatches = body.campaignMatches
    .map((c) => (typeof c === 'string' ? c.trim().slice(0, 120) : ''))
    .filter(Boolean)
    .slice(0, 50);

  const headers = buildSupabasePrivilegedHeaders(admin.cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

  try {
    const existingRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?select=activity_log&id=eq.${encodeURIComponent(id)}&limit=1`,
      { method: 'GET', headers }
    );
    const existingRows = existingRes.ok
      ? ((await existingRes.json().catch(() => [])) as Array<{ activity_log?: unknown[] }>)
      : [];
    const currentLog = Array.isArray(existingRows?.[0]?.activity_log)
      ? existingRows[0].activity_log
      : [];
    const newActivity = {
      id: `act_${Date.now()}`,
      event_type: 'campaigns_updated',
      action: 'Campaign Tags Updated',
      actor_email: admin.user.email,
      timestamp: new Date().toISOString(),
      details: `Active campaigns: ${sanitizedMatches.join(', ') || 'None'}`
    };

    const patchRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify({
          campaign_matches: sanitizedMatches,
          activity_log: [newActivity, ...currentLog],
          updated_at: new Date().toISOString()
        })
      }
    );

    if (!patchRes.ok) {
      return jsonApiResponse({ error: 'Failed to update campaign matches.' }, 502);
    }

    const rows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) {
      return jsonApiResponse({ error: 'Creator application not found.' }, 404);
    }

    return jsonApiResponse({ success: true, campaign_matches: sanitizedMatches }, 200);
  } catch (err) {
    console.error('PATCH /api/admin/creators/:id/campaigns error:', err);
    return jsonApiResponse({ error: 'Failed to update campaign matches.' }, 500);
  }
}
