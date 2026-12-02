import { ReceptionistRuntimeEnv } from '../../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../../_lib/edgeSecurity';

const ALLOWED_CREATOR_STATUSES = [
  'pending',
  'under_review',
  'shortlisted',
  'approved',
  'rejected',
  'inactive'
];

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

  let body: { status?: string; adminNotes?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const status = String(body.status || '').trim();
  if (!ALLOWED_CREATOR_STATUSES.includes(status)) {
    return jsonApiResponse({ error: 'Invalid creator application status.' }, 400);
  }

  const headers = {
    'Content-Type': 'application/json',
    apikey: admin.cfg.privilegedKey,
    Authorization: `Bearer ${admin.cfg.privilegedKey}`
  };

  try {
    const existingRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?select=activity_log&id=eq.${encodeURIComponent(id)}&limit=1`,
      { method: 'GET', headers }
    );
    const existingRows = existingRes.ok
      ? ((await existingRes.json().catch(() => [])) as Array<{ activity_log?: unknown[] }>)
      : [];
    const currentLog = Array.isArray(existingRows?.[0]?.activity_log) ? existingRows[0].activity_log : [];
    const nextLog = [
      ...currentLog,
      {
        id: `act-${Date.now()}`,
        action: `Status updated to ${status}`,
        actor_email: admin.user.email,
        timestamp: new Date().toISOString(),
        details: typeof body.adminNotes === 'string' && body.adminNotes.trim() ? 'Admin notes updated.' : 'Status changed.'
      }
    ];

    const patchBody: Record<string, unknown> = {
      application_status: status,
      activity_log: nextLog,
      updated_at: new Date().toISOString()
    };
    if (typeof body.adminNotes === 'string') {
      patchBody.admin_notes = body.adminNotes.slice(0, 4000);
    }

    const patchRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify(patchBody)
      }
    );

    if (!patchRes.ok) {
      return jsonApiResponse({ error: 'Failed to update creator status.' }, 502);
    }

    const rows = (await patchRes.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) {
      return jsonApiResponse({ error: 'Creator application not found.' }, 404);
    }

    return jsonApiResponse({ success: true, application: rows[0] }, 200);
  } catch (err) {
    console.error('PATCH /api/admin/creators/:id/status error:', err);
    return jsonApiResponse({ error: 'Failed to update creator status.' }, 500);
  }
}
