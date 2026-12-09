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
    return jsonApiResponse({ error: 'Invalid service UUID.' }, 400);
  }

  let body: { status?: string };
  try {
    body = (await request.json()) as { status?: string };
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const status = String(body.status || '').trim();
  if (!['draft', 'published', 'archived'].includes(status)) {
    return jsonApiResponse({ error: 'Invalid status code.' }, 400);
  }

  const nowIso = new Date().toISOString();
  const updatePayload: Record<string, unknown> = {
    status,
    updated_at: nowIso
  };
  if (status === 'published') {
    updatePayload.published_at = nowIso;
  } else if (status === 'draft') {
    updatePayload.published_at = null;
  }

  try {
    const res = await fetch(
      `${admin.cfg.url}/rest/v1/service_catalog?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: buildSupabasePrivilegedHeaders(admin.cfg.privilegedKey, {
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        }),
        body: JSON.stringify(updatePayload)
      }
    );

    if (!res.ok) {
      return jsonApiResponse({ error: 'Failed to update service status.' }, 502);
    }

    const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    if (!Array.isArray(rows) || rows.length === 0) {
      return jsonApiResponse({ error: 'Service record not found.' }, 404);
    }

    return jsonApiResponse({ success: true, service: rows[0] }, 200);
  } catch (err) {
    console.error('PATCH /api/admin/services/:id/status error:', err);
    return jsonApiResponse({ error: 'Failed to update service status.' }, 500);
  }
}
