import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from '../../../src/lib/receptionistServerCore';
import {
  buildSupabasePrivilegedHeaders,
  checkSupabaseProjectAlignment,
  createSupportCorrelationId,
  inspectSupabaseRestFailure,
  logSafeSupabaseDiagnostic
} from '../../../src/lib/supabaseRestAuth';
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
  const correlationId = createSupportCorrelationId('u360');

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `creator_session:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      {
        success: false,
        error: 'Too many session requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
        correlationId,
        retryable: true
      },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return jsonApiResponse(
      {
        success: false,
        error: 'Creator upload service is temporarily unavailable. Please try again shortly.',
        code: 'STORAGE_UNAVAILABLE',
        correlationId,
        retryable: true
      },
      503
    );
  }

  const alignment = checkSupabaseProjectAlignment(cfg.url, cfg.privilegedKey);
  if (!alignment.aligned) {
    logSafeSupabaseDiagnostic({
      correlationId,
      endpoint: 'POST /api/creators/upload-session',
      runtime: 'cloudflare_pages',
      projectRef: alignment.urlProjectRef,
      keyType: alignment.keyType,
      httpStatus: 0,
      supabaseRequestId: null,
      postgrestCode: alignment.reason || 'SUPABASE_PROJECT_MISMATCH'
    });
    return jsonApiResponse(
      {
        success: false,
        error: 'Creator registration storage configuration is temporarily unavailable. Please retry shortly.',
        code: 'SUPABASE_PROJECT_MISMATCH',
        correlationId,
        retryable: true
      },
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

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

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
        const failure = await inspectSupabaseRestFailure(insertRes, {
          correlationId,
          endpoint: 'POST /api/creators/upload-session',
          url: cfg.url,
          privilegedKey: cfg.privilegedKey,
          runtime: 'cloudflare_pages',
          defaultCode: 'SESSION_PERSISTENCE_FAILED',
          defaultMessage: 'Unable to initialize your secure upload session right now. Please try again.'
        });
        logSafeSupabaseDiagnostic(failure.diagnostic);
        return jsonApiResponse(
          {
            success: false,
            error: failure.userMessage,
            code: failure.apiCode,
            correlationId: failure.diagnostic.correlationId,
            retryable: failure.retryable
          },
          failure.apiStatus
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
        {
          success: false,
          error: 'Invalid upload session ID format.',
          code: 'INVALID_SESSION_ID',
          correlationId,
          retryable: false
        },
        400
      );
    }

    if (!body.submissionSecret) {
      return jsonApiResponse(
        {
          success: false,
          error: 'submissionSecret is required for existing session access.',
          code: 'MISSING_SUBMISSION_SECRET',
          correlationId,
          retryable: false
        },
        400
      );
    }

    const lookupRes = await fetch(
      `${cfg.url}/rest/v1/creator_upload_sessions?select=id,submission_secret,status,expires_at&id=eq.${encodeURIComponent(body.uploadSessionId)}&limit=1`,
      { method: 'GET', headers }
    );

    if (!lookupRes.ok) {
      const failure = await inspectSupabaseRestFailure(lookupRes, {
        correlationId,
        endpoint: 'POST /api/creators/upload-session (lookup)',
        url: cfg.url,
        privilegedKey: cfg.privilegedKey,
        runtime: 'cloudflare_pages',
        defaultCode: 'SESSION_LOOKUP_FAILED',
        defaultMessage: 'Unable to verify your upload session right now. Please retry.'
      });
      logSafeSupabaseDiagnostic(failure.diagnostic);
      return jsonApiResponse(
        {
          success: false,
          error: failure.userMessage,
          code: failure.apiCode,
          correlationId: failure.diagnostic.correlationId,
          retryable: failure.retryable
        },
        failure.apiStatus
      );
    }

    const rows = (await lookupRes.json().catch(() => [])) as UploadSessionRow[];
    const sess = rows?.[0];
    if (!sess || new Date(sess.expires_at).getTime() < Date.now() || sess.status === 'expired') {
      return jsonApiResponse(
        {
          success: false,
          error: 'Upload session is invalid or has expired.',
          code: 'EXPIRED_SESSION',
          correlationId,
          retryable: true
        },
        400
      );
    }

    if (sess.submission_secret !== body.submissionSecret) {
      return jsonApiResponse(
        {
          success: false,
          error: 'Invalid submission secret.',
          code: 'INVALID_SUBMISSION_SECRET',
          correlationId,
          retryable: false
        },
        403
      );
    }

    return jsonApiResponse({
      success: true,
      uploadSessionId: sess.id,
      expiresAt: sess.expires_at
    });
  } catch {
    logSafeSupabaseDiagnostic({
      correlationId,
      endpoint: 'POST /api/creators/upload-session',
      runtime: 'cloudflare_pages',
      projectRef: alignment.urlProjectRef,
      keyType: alignment.keyType,
      httpStatus: 0,
      supabaseRequestId: null,
      postgrestCode: 'NETWORK_OR_RUNTIME_ERROR'
    });
    return jsonApiResponse(
      {
        success: false,
        error: 'Unable to reach upload session storage right now. Please retry.',
        code: 'SESSION_NETWORK_ERROR',
        correlationId,
        retryable: true
      },
      503
    );
  }
}
