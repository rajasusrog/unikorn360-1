import { ReceptionistRuntimeEnv } from '../../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../../_lib/edgeSecurity';
import {
  normalizeCreatorStatusForWrite,
  projectCreatorRecordForRole
} from '../../../../../src/lib/creatorShared';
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

  let body: { status?: string; adminNotes?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const normalizedStatus = normalizeCreatorStatusForWrite(body.status);
  if (!normalizedStatus) {
    return jsonApiResponse({ error: 'Invalid creator application status.' }, 400);
  }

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
    const currentLog = Array.isArray(existingRows?.[0]?.activity_log) ? existingRows[0].activity_log : [];
    const newActivity = {
      id: `act_${Date.now()}`,
      event_type: 'status_updated',
      action: `Status Changed to ${normalizedStatus.toUpperCase()}`,
      actor_email: admin.user.email,
      timestamp: new Date().toISOString(),
      details:
        typeof body.adminNotes === 'string' && body.adminNotes.trim()
          ? body.adminNotes.trim().slice(0, 500)
          : `Workflow status updated to ${normalizedStatus}.`
    };
    const nextLog = [newActivity, ...currentLog];

    const patchBody: Record<string, unknown> = {
      application_status: normalizedStatus,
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

    return jsonApiResponse(
      { success: true, application: projectCreatorRecordForRole(rows[0], admin.role) },
      200
    );
  } catch (err) {
    console.error('PATCH /api/admin/creators/:id/status error:', err);
    return jsonApiResponse({ error: 'Failed to update creator status.' }, 500);
  }
}
