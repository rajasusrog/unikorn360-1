import { ReceptionistRuntimeEnv } from '../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../_lib/edgeSecurity';
import { projectCreatorRecordForRole } from '../../../../src/lib/creatorShared';

const BASE_CREATOR_COLUMNS = [
  'id',
  'application_reference',
  'full_name',
  'whatsapp_number',
  'email',
  'state',
  'district',
  'town',
  'contact_language',
  'social_platforms',
  'instagram_url',
  'youtube_url',
  'other_profile_urls',
  'follower_count',
  'subscriber_count',
  'average_views',
  'publishing_frequency',
  'creator_categories',
  'languages',
  'dialects',
  'creator_classification',
  'audience_location',
  'audience_insights',
  'collaboration_preferences',
  'expected_rates',
  'travel_availability',
  'previous_collaborations',
  'portfolio_urls',
  'application_status',
  'campaign_matches',
  'latest_score',
  'activity_log',
  'created_at',
  'updated_at'
];

export async function onRequestGet(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
  params: { id?: string };
}): Promise<Response> {
  const { request, env, params } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin', 'admin', 'evaluator']);
  if (admin.ok === false) return admin.response;

  const id = String(params?.id || '').trim();
  if (!UUID_REGEX.test(id)) {
    return jsonApiResponse({ error: 'Invalid creator application ID.' }, 400);
  }

  const includeRestrictedFields = admin.role !== 'evaluator';
  const selectColumns = [
    ...BASE_CREATOR_COLUMNS,
    ...(includeRestrictedFields ? ['admin_notes', 'payments'] : []),
    'assets:creator_assets(id,file_type,storage_path,original_filename,file_size,mime_type,created_at)',
    'evaluations:creator_evaluations(*)'
  ].join(',');

  try {
    const res = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?select=${encodeURIComponent(selectColumns)}&id=eq.${encodeURIComponent(id)}&limit=1`,
      {
        method: 'GET',
        headers: {
          apikey: admin.cfg.privilegedKey,
          Authorization: `Bearer ${admin.cfg.privilegedKey}`
        }
      }
    );

    if (!res.ok) {
      return jsonApiResponse({ error: 'Failed to retrieve creator dossier.' }, 502);
    }

    const rows = (await res.json().catch(() => [])) as Array<Record<string, any>>;
    const app = rows?.[0];
    if (!app) {
      return jsonApiResponse({ error: 'Creator application not found.' }, 404);
    }

    if (Array.isArray(app.evaluations)) {
      app.evaluations = [...app.evaluations].sort((a, b) =>
        String(b?.created_at || '').localeCompare(String(a?.created_at || ''))
      );
    }

    return jsonApiResponse({ application: projectCreatorRecordForRole(app, admin.role) }, 200);
  } catch (err) {
    console.error('GET /api/admin/creators/:id error:', err);
    return jsonApiResponse({ error: 'Failed to retrieve creator dossier.' }, 500);
  }
}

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
    return jsonApiResponse({ error: 'Invalid creator application ID.' }, 400);
  }

  const headers = {
    'Content-Type': 'application/json',
    apikey: admin.cfg.privilegedKey,
    Authorization: `Bearer ${admin.cfg.privilegedKey}`
  };

  try {
    const assetsRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_assets?select=storage_path&application_id=eq.${encodeURIComponent(id)}`,
      { method: 'GET', headers }
    );
    if (assetsRes.ok) {
      const assets = (await assetsRes.json().catch(() => [])) as Array<{ storage_path?: string }>;
      const paths = assets.map((a) => a.storage_path).filter((p): p is string => Boolean(p));
      if (paths.length > 0) {
        await fetch(`${admin.cfg.url}/storage/v1/object/creator-submissions`, {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ prefixes: paths })
        }).catch(() => {});
      }
    }

    const delRes = await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?id=eq.${encodeURIComponent(id)}`,
      { method: 'DELETE', headers }
    );

    if (!delRes.ok) {
      return jsonApiResponse({ error: 'Failed to delete creator application.' }, 502);
    }

    return jsonApiResponse({ success: true, message: 'Application deleted.' }, 200);
  } catch (err) {
    console.error('DELETE /api/admin/creators/:id error:', err);
    return jsonApiResponse({ error: 'Failed to delete creator application.' }, 500);
  }
}
