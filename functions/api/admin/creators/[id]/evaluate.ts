import { ReceptionistRuntimeEnv } from '../../../../../src/lib/receptionistServerCore';
import {
  jsonApiResponse,
  requireEdgeAdmin,
  UUID_REGEX
} from '../../../../_lib/edgeSecurity';

function clampScore(value: unknown, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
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

  const cameraConfidence = clampScore(body.camera_confidence ?? body.cameraConfidence, 20);
  const speechClarity = clampScore(body.speech_clarity ?? body.speechClarity, 20);
  const videoProduction = clampScore(body.video_production ?? body.videoProduction, 20);
  const storytellingHook = clampScore(body.storytelling_hook ?? body.storytellingHook, 20);
  const brandSuitability = clampScore(body.brand_suitability ?? body.brandSuitability, 20);
  const totalScore =
    cameraConfidence + speechClarity + videoProduction + storytellingHook + brandSuitability;
  const evaluatorNotes = String(body.evaluator_notes ?? body.evaluatorNotes ?? '').trim().slice(0, 2000);

  const headers = {
    'Content-Type': 'application/json',
    apikey: admin.cfg.privilegedKey,
    Authorization: `Bearer ${admin.cfg.privilegedKey}`
  };

  try {
    const evalRes = await fetch(`${admin.cfg.url}/rest/v1/creator_evaluations`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify({
        application_id: id,
        evaluator_email: admin.user.email,
        camera_confidence: cameraConfidence,
        speech_clarity: speechClarity,
        video_production: videoProduction,
        storytelling_hook: storytellingHook,
        brand_suitability: brandSuitability,
        total_score: totalScore,
        evaluator_notes: evaluatorNotes
      })
    });

    if (!evalRes.ok) {
      return jsonApiResponse({ error: 'Failed to save creator evaluation.' }, 502);
    }

    await fetch(
      `${admin.cfg.url}/rest/v1/creator_applications?id=eq.${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          latest_score: totalScore,
          updated_at: new Date().toISOString()
        })
      }
    ).catch(() => {});

    return jsonApiResponse({ success: true, total_score: totalScore }, 201);
  } catch (err) {
    console.error('POST /api/admin/creators/:id/evaluate error:', err);
    return jsonApiResponse({ error: 'Failed to save creator evaluation.' }, 500);
  }
}
