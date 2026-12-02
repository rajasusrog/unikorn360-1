import { ReceptionistRuntimeEnv } from '../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin
} from '../../../_lib/edgeSecurity';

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
}): Promise<Response> {
  const { request, env } = context;
  const admin = await requireEdgeAdmin(request, env, ['superadmin', 'admin', 'evaluator']);
  if (admin.ok === false) return admin.response;

  const url = new URL(request.url);
  const status = url.searchParams.get('status') || '';
  const classification = url.searchParams.get('classification') || url.searchParams.get('tier') || '';
  const district = url.searchParams.get('district') || '';
  const town = (url.searchParams.get('town') || '').toLowerCase();
  const language = url.searchParams.get('language') || '';
  const dialect = url.searchParams.get('dialect') || '';
  const category = url.searchParams.get('category') || '';
  const platform = url.searchParams.get('platform') || '';
  const search = (url.searchParams.get('search') || '').trim().toLowerCase();

  const includeRestrictedFields = admin.role !== 'evaluator';
  const selectColumns = [
    ...BASE_CREATOR_COLUMNS,
    ...(includeRestrictedFields ? ['admin_notes', 'payments'] : []),
    'assets:creator_assets(id,file_type,storage_path,original_filename,file_size,mime_type,created_at)'
  ].join(',');

  try {
    const queryParts = [`select=${encodeURIComponent(selectColumns)}`, 'order=created_at.desc', 'limit=500'];
    if (status && status !== 'all') {
      queryParts.push(`application_status=eq.${encodeURIComponent(status)}`);
    }
    if (classification && classification !== 'all') {
      queryParts.push(`creator_classification=eq.${encodeURIComponent(classification)}`);
    }
    if (district && district !== 'all') {
      queryParts.push(`district=eq.${encodeURIComponent(district)}`);
    }

    const res = await fetch(`${admin.cfg.url}/rest/v1/creator_applications?${queryParts.join('&')}`, {
      method: 'GET',
      headers: {
        apikey: admin.cfg.privilegedKey,
        Authorization: `Bearer ${admin.cfg.privilegedKey}`
      }
    });

    if (!res.ok) {
      return jsonApiResponse({ error: 'Failed to retrieve creator applications.' }, 502);
    }

    const rawApps = (await res.json().catch(() => [])) as Array<Record<string, any>>;
    const filtered = rawApps
      .filter((app) => {
        if (town && !String(app.town || '').toLowerCase().includes(town)) return false;
        if (language && language !== 'all' && !(Array.isArray(app.languages) && app.languages.includes(language))) return false;
        if (dialect && dialect !== 'all' && !(Array.isArray(app.dialects) && app.dialects.includes(dialect))) return false;
        if (category && category !== 'all' && !(Array.isArray(app.creator_categories) && app.creator_categories.includes(category))) return false;
        if (platform && platform !== 'all' && !(Array.isArray(app.social_platforms) && app.social_platforms.includes(platform))) return false;
        if (search) {
          const hay = [
            app.full_name,
            app.application_reference,
            app.email,
            app.whatsapp_number,
            app.district,
            app.town
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .map((app) => {
        if (!includeRestrictedFields) {
          const { admin_notes: _notes, payments: _payments, ...safeApp } = app;
          return safeApp;
        }
        return app;
      });

    const stats = {
      total: filtered.length,
      pending: filtered.filter((a) => a.application_status === 'pending').length,
      approved: filtered.filter((a) => a.application_status === 'approved').length,
      shortlisted: filtered.filter((a) => a.application_status === 'shortlisted').length
    };

    return jsonApiResponse({ applications: filtered, stats }, 200);
  } catch (err) {
    console.error('GET /api/admin/creators error:', err);
    return jsonApiResponse({ error: 'Failed to retrieve creator applications.' }, 500);
  }
}
