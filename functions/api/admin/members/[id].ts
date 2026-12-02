import { ReceptionistRuntimeEnv } from '../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../_lib/edgeSecurity';

export async function onRequestDelete(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
  params: { id?: string };
}): Promise<Response> {
  const { request, env, params } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin']);
  if (admin.ok === false) return admin.response;

  const id = String(params?.id || '').trim();
  if (!UUID_REGEX.test(id)) {
    return jsonApiResponse({ error: 'Invalid member ID format.' }, 400);
  }

  try {
    // Prevent deleting self
    const lookupRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_admin_users?select=id,authenticated_user_id&id=eq.${encodeURIComponent(id)}&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: admin.cfg.privilegedKey,
          Authorization: `Bearer ${admin.cfg.privilegedKey}`
        }
      }
    );
    if (lookupRes.ok) {
      const rows = (await lookupRes.json().catch(() => [])) as Array<{ authenticated_user_id?: string }>;
      if (rows?.[0]?.authenticated_user_id === admin.user.id) {
        return jsonApiResponse({ error: 'You cannot revoke your own superadmin access.' }, 400);
      }
    }

    const delRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_admin_users?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: admin.cfg.privilegedKey,
          Authorization: `Bearer ${admin.cfg.privilegedKey}`
        }
      }
    );

    if (!delRes.ok) {
      return jsonApiResponse({ error: 'Failed to delete administrator member.' }, 502);
    }

    return jsonApiResponse({ success: true, message: 'Administrator member removed.' }, 200);
  } catch (err) {
    console.error('DELETE /api/admin/members/:id error:', err);
    return jsonApiResponse({ error: 'Failed to delete administrator member.' }, 500);
  }
}
