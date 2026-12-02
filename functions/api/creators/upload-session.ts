import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from '../../../src/lib/receptionistServerCore';
import {
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse,
  randomHex,
  SESSION_ID_REGEX
} from '../../_lib/edgeSecurity';

interface UploadSessionRow {
  id: string;
  submission_secret: string;
  status: string;
  expires_at: string;
}

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `creator_session:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      { error: 'Too many session requests. Please wait a moment.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return jsonApiResponse(
      { error: 'Creator upload service is not configured.', code: 'STORAGE_UNAVAILABLE' },
      503
    );
  }

  let body: { uploadSessionId?: string; submissionSecret?: string } = {};
  try {
    body = (await request.json().catch(() => ({}))) as {
      uploadSessionId?: string;
      submissionSecret?: string;
    };
  } catch {
    body = {};
  }

  const headers = {
    'Content-Type': 'application/json',
    apikey: cfg.privilegedKey,
    Authorization: `Bearer ${cfg.privilegedKey}`
  };

  try {
    if (!body.uploadSessionId) {
      const now = Date.now();
      const newId = `upsess_${now}_${randomHex(8)}`;
      const newSecret = `subsec_${randomHex(16)}`;
      const expiresAtIso = new Date(now + 30 * 60 * 1000).toISOString();

      const insertRes = await fetch(`${cfg.url}/rest/v1/creator_upload_sessions`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify({
          id: newId,
          submission_secret: newSecret,
          status: 'created',
          assets: [],
          expires_at: expiresAtIso
        })
      });

      if (!insertRes.ok) {
        console.error('creator_upload_sessions insert failed:', insertRes.status);
        return jsonApiResponse(
          { error: 'Failed to create upload session.', code: 'SESSION_PERSISTENCE_FAILED' },
          500
        );
      }

      return jsonApiResponse({
        success: true,
        uploadSessionId: newId,
        submissionSecret: newSecret,
        expiresAt: expiresAtIso
      });
    }

    if (!SESSION_ID_REGEX.test(body.uploadSessionId)) {
      return jsonApiResponse(
        { error: 'Invalid upload session ID format.', code: 'INVALID_SESSION_ID' },
        400
      );
    }

    if (!body.submissionSecret) {
      return jsonApiResponse(
        { error: 'submissionSecret is required for existing session access.', code: 'MISSING_SUBMISSION_SECRET' },
        400
      );
    }

    const lookupRes = await fetch(
      `${cfg.url}/rest/v1/creator_upload_sessions?select=id,submission_secret,status,expires_at&id=eq.${encodeURIComponent(body.uploadSessionId)}&limit=1`,
      { method: 'GET', headers }
    );

    if (!lookupRes.ok) {
      return jsonApiResponse(
        { error: 'Failed to look up upload session.', code: 'SESSION_LOOKUP_FAILED' },
        502
      );
    }

    const rows = (await lookupRes.json().catch(() => [])) as UploadSessionRow[];
    const sess = rows?.[0];
    if (!sess || new Date(sess.expires_at).getTime() < Date.now() || sess.status === 'expired') {
      return jsonApiResponse(
        { error: 'Upload session is invalid or has expired.', code: 'EXPIRED_SESSION' },
        400
      );
    }

    if (sess.submission_secret !== body.submissionSecret) {
      return jsonApiResponse(
        { error: 'Invalid submission secret.', code: 'INVALID_SUBMISSION_SECRET' },
        403
      );
    }

    return jsonApiResponse({
      success: true,
      uploadSessionId: sess.id,
      expiresAt: sess.expires_at
    });
  } catch (err) {
    console.error('Cloudflare Worker /api/creators/upload-session error:', err);
    return jsonApiResponse({ error: 'Failed to access upload session.' }, 500);
  }
}
