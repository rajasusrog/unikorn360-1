import { ReceptionistRuntimeEnv } from '../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin
} from '../../../_lib/edgeSecurity';
import { buildSupabasePrivilegedHeaders } from '../../../../src/lib/supabaseRestAuth';

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin', 'admin', 'evaluator']);
  if (admin.ok === false) return admin.response;

  let body: { storagePath?: string };
  try {
    body = (await request.json()) as { storagePath?: string };
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const storagePath = String(body.storagePath || '').trim();
  if (!storagePath || storagePath.includes('..') || !storagePath.startsWith('applications/')) {
    return jsonApiResponse({ error: 'Invalid storagePath.' }, 400);
  }

  const encodedPath = storagePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  try {
    const signRes = await fetch(
      `${admin.cfg.url}/storage/v1/object/sign/creator-submissions/${encodedPath}`,
      {
        method: 'POST',
        headers: buildSupabasePrivilegedHeaders(admin.cfg.privilegedKey, {
          'Content-Type': 'application/json'
        }),
        body: JSON.stringify({ expiresIn: 60 })
      }
    );

    if (!signRes.ok) {
      return jsonApiResponse({ error: 'Failed to generate signed download URL.' }, 502);
    }

    const data = (await signRes.json().catch(() => null)) as { signedURL?: string; signedUrl?: string } | null;
    const rawUrl = data?.signedURL || data?.signedUrl || '';
    if (!rawUrl) {
      return jsonApiResponse({ error: 'Storage signer returned an empty URL.' }, 502);
    }

    const signedUrl = rawUrl.startsWith('http')
      ? rawUrl
      : `${admin.cfg.url}/storage/v1${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;

    return jsonApiResponse({ signedUrl }, 200);
  } catch (err) {
    console.error('POST /api/admin/creators/signed-download error:', err);
    return jsonApiResponse({ error: 'Failed to generate signed download URL.' }, 500);
  }
}
