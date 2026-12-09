import { ReceptionistRuntimeEnv } from '../../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../../_lib/edgeSecurity';
import { buildSupabasePrivilegedHeaders } from '../../../../../src/lib/supabaseRestAuth';

function clampScore(value: unknown, max: number, fallback: number): number {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(max, Math.round(n)));
}

export async function onRequestPost(context: {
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  // Official 10-Factor 100-Point UNIKORN360 Creator Intelligence Rubric
  const engagementQuality = clampScore(body.engagement_quality ?? body.engagementQuality, 15, 0);
  const averageViewsScore = clampScore(body.average_views_score ?? body.averageViewsScore, 10, 0);
  const contentQuality = clampScore(body.content_quality ?? body.contentQuality, 10, 0);
  const authenticity = clampScore(body.authenticity, 10, 0);
  const presentation = clampScore(body.presentation, 10, 0);
  const audienceBrandFit = clampScore(body.audience_brand_fit ?? body.audienceBrandFit, 15, 0);
  const localRelevance = clampScore(body.local_relevance ?? body.localRelevance, 10, 0);
  const historicalPerformance = clampScore(
    body.historical_performance ?? body.historicalPerformance,
    10,
    0
  );
  const costEfficiency = clampScore(body.cost_efficiency ?? body.costEfficiency, 5, 0);
  const reliability = clampScore(body.reliability, 5, 0);

  const totalScore =
    engagementQuality +
    averageViewsScore +
    contentQuality +
    authenticity +
    presentation +
    audienceBrandFit +
    localRelevance +
    historicalPerformance +
    costEfficiency +
    reliability;

  const evaluationNotes = String(
    body.evaluation_notes ?? body.evaluationNotes ?? body.evaluator_notes ?? ''
  )
    .trim()
    .slice(0, 2000);
  const evaluatedByName = String(
    body.evaluated_by_name ?? body.evaluatedByName ?? admin.user.email
  )
    .trim()
    .slice(0, 150);

  const headers = buildSupabasePrivilegedHeaders(admin.cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

  try {
    const evalRecord = {
      application_id: id,
      engagement_quality: engagementQuality,
      average_views_score: averageViewsScore,
      content_quality: contentQuality,
      authenticity,
      presentation,
      audience_brand_fit: audienceBrandFit,
      local_relevance: localRelevance,
      historical_performance: historicalPerformance,
      cost_efficiency: costEfficiency,
      reliability,
      total_score: totalScore,
      evaluation_notes: evaluationNotes,
      evaluated_by: UUID_REGEX.test(admin.user.id) ? admin.user.id : null,
      evaluated_by_name: evaluatedByName || admin.user.email
    };

    const evalRes = await fetch(`${admin.cfg.url}/rest/v1/creator_evaluations`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify(evalRecord)
    });

    if (!evalRes.ok) {
      return jsonApiResponse({ error: 'Failed to save creator evaluation.' }, 502);
    }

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
      event_type: 'evaluation_recorded',
      action: `UNIKORN360 Creator Score Recorded (${totalScore}/100)`,
      actor_email: admin.user.email,
      timestamp: new Date().toISOString(),
      details: evaluationNotes
        ? `Reviewer: ${evaluatedByName} | Notes: ${evaluationNotes.slice(0, 300)}`
        : `Evaluated by ${evaluatedByName}.`
    };

    await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          latest_score: totalScore,
          activity_log: [newActivity, ...currentLog],
          updated_at: new Date().toISOString()
        })
      }
    ).catch(() => {});

    return jsonApiResponse(
      { success: true, total_score: totalScore, evaluation: evalRecord },
      201
    );
  } catch (err) {
    console.error('POST /api/admin/creators/:id/evaluate error:', err);
    return jsonApiResponse({ error: 'Failed to save creator evaluation.' }, 500);
  }
}
