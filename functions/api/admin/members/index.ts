import { ReceptionistRuntimeEnv } from '../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../_lib/edgeSecurity';

export async function onRequestGet(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin']);
  if (admin.ok === false) return admin.response;

  try {
    const res = await fetch(
      `${admin.cfg.url}/rest/v1/creator_admin_users?select=id,authenticated_user_id,email,role,created_at&order=created_at.desc`,
      {
        method: 'GET',
        headers: {
          apikey: admin.cfg.privilegedKey,
          Authorization: `Bearer ${admin.cfg.privilegedKey}`
        }
      }
    );

    if (!res.ok) {
      return jsonApiResponse({ error: 'Failed to retrieve admin members.' }, 502);
    }

    const members = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    return jsonApiResponse({ members }, 200);
  } catch (err) {
    console.error('GET /api/admin/members error:', err);
    return jsonApiResponse({ error: 'Failed to retrieve admin members.' }, 500);
  }
}

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin']);
  if (admin.ok === false) return admin.response;

  let body: { authenticated_user_id?: string; email?: string; role?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const userId = String(body.authenticated_user_id || '').trim();
  const role = String(body.role || '').trim();
  const email = body.email ? String(body.email).trim().toLowerCase() : null;

  if (!userId || !UUID_REGEX.test(userId) || !role) {
    return jsonApiResponse({ error: 'Valid authenticated_user_id UUID and role are required.' }, 400);
  }
  if (!['superadmin', 'admin', 'evaluator'].includes(role)) {
    return jsonApiResponse({ error: 'Invalid role. Must be superadmin, admin, or evaluator.' }, 400);
  }

  try {
    const res = await fetch(`${admin.cfg.url}/rest/v1/creator_admin_users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: admin.cfg.privilegedKey,
        Authorization: `Bearer ${admin.cfg.privilegedKey}`,
        Prefer: 'return=representation'
      },
      body: JSON.stringify({
        authenticated_user_id: userId,
        email,
        role
      })
    });

    if (!res.ok) {
      return jsonApiResponse({ error: 'Failed to add administrator member.' }, res.status === 409 ? 409 : 502);
    }

    const rows = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    return jsonApiResponse({ success: true, member: rows[0] || null }, 201);
  } catch (err) {
    console.error('POST /api/admin/members error:', err);
    return jsonApiResponse({ error: 'Failed to add administrator member.' }, 500);
  }
}
