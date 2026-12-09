import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from '../../../src/lib/receptionistServerCore';
import {
  buildSupabasePrivilegedHeaders,
  createSupportCorrelationId,
  inspectSupabaseRestFailure,
  logSafeSupabaseDiagnostic
} from '../../../src/lib/supabaseRestAuth';
import {
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse,
  sanitizeStorageFilename,
  SESSION_ID_REGEX,
  validateCreatorFileConstraints
} from '../../_lib/edgeSecurity';

interface UploadSessionRow {
  id: string;
  submission_secret: string;
  status: string;
  assets: Array<Record<string, unknown>>;
  expires_at: string;
}

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `creator_sign:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      { error: 'Too many upload signature requests. Please wait a moment.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return jsonApiResponse(
      { error: 'Creator storage signing is not configured.', code: 'STORAGE_UNAVAILABLE' },
      503
    );
  }

  let body: {
    uploadSessionId?: string;
    submissionSecret?: string;
    filename?: string;
    fileType?: string;
    fileSize?: number;
    category?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const { uploadSessionId, submissionSecret, filename, fileType, fileSize, category } = body;
  if (!filename || !fileType || !fileSize || !category) {
    return jsonApiResponse({ error: 'Missing required file metadata.' }, 400);
  }
  if (!uploadSessionId) {
    return jsonApiResponse({ error: 'uploadSessionId is required.', code: 'MISSING_UPLOAD_SESSION' }, 400);
  }
  if (!SESSION_ID_REGEX.test(uploadSessionId)) {
    return jsonApiResponse({ error: 'Invalid upload session ID format.', code: 'INVALID_SESSION_ID' }, 400);
  }
  if (!submissionSecret) {
    return jsonApiResponse(
      { error: 'submissionSecret is required for upload signature generation.', code: 'MISSING_SUBMISSION_SECRET' },
      400
    );
  }

  const fileCheck = validateCreatorFileConstraints(fileType, Number(fileSize), category);
  if (!fileCheck.valid) {
    return jsonApiResponse({ error: fileCheck.error, code: 'FILE_TOO_LARGE' }, 400);
  }

  const correlationId = createSupportCorrelationId('u360');
  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

  try {
    const sessRes = await fetch(
      `${cfg.url}/rest/v1/creator_upload_sessions?select=id,submission_secret,status,assets,expires_at&id=eq.${encodeURIComponent(uploadSessionId)}&limit=1`,
      { method: 'GET', headers }
    );
    if (!sessRes.ok) {
      const failure = await inspectSupabaseRestFailure(sessRes, {
        correlationId,
        endpoint: 'POST /api/creators/upload-sign (session-lookup)',
        url: cfg.url,
        privilegedKey: cfg.privilegedKey,
        runtime: 'cloudflare_pages',
        defaultCode: 'SESSION_LOOKUP_FAILED',
        defaultMessage: 'Unable to validate upload session right now. Please try again.'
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

    const rows = (await sessRes.json().catch(() => [])) as UploadSessionRow[];
    const sess = rows?.[0];
    if (!sess) {
      return jsonApiResponse(
        { error: 'Upload session has expired or is invalid. Please refresh your upload session.', code: 'EXPIRED_SESSION' },
        400
      );
    }
    if (sess.status === 'completed') {
      return jsonApiResponse(
        { error: 'Upload session has already been completed.', code: 'COMPLETED_SESSION' },
        400
      );
    }
    if (sess.status === 'expired' || new Date(sess.expires_at).getTime() < Date.now()) {
      return jsonApiResponse({ error: 'Upload session has expired.', code: 'EXPIRED_SESSION' }, 400);
    }
    if (sess.submission_secret !== submissionSecret) {
      return jsonApiResponse({ error: 'Invalid submission secret.', code: 'INVALID_SUBMISSION_SECRET' }, 403);
    }

    const sanitizedName = sanitizeStorageFilename(filename);
    const storagePath = `applications/uploads/${sess.id}/${category}/${Date.now()}_${sanitizedName}`;

    // Request direct signed upload URL from Supabase Storage API (zero Worker RAM buffering)
    const encodedObjectPath = storagePath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');

    const signRes = await fetch(
      `${cfg.url}/storage/v1/object/upload/sign/creator-submissions/${encodedObjectPath}`,
      {
        method: 'POST',
        headers: {
          ...headers,
          'x-upsert': 'false'
        },
        body: JSON.stringify({})
      }
    );

    if (!signRes.ok) {
      const failure = await inspectSupabaseRestFailure(signRes, {
        correlationId,
        endpoint: 'POST /api/creators/upload-sign (storage-sign)',
        url: cfg.url,
        privilegedKey: cfg.privilegedKey,
        runtime: 'cloudflare_pages',
        defaultCode: 'UPLOAD_SIGN_FAILED',
        defaultMessage: 'Unable to issue a secure upload URL right now. Please try again.'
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

    const signJson = (await signRes.json().catch(() => null)) as { url?: string; token?: string } | null;
    if (!signJson?.url) {
      return jsonApiResponse(
        {
          success: false,
          error: 'Storage signer returned an invalid response. Please try again.',
          code: 'UPLOAD_SIGN_FAILED',
          correlationId,
          retryable: true
        },
        502
      );
    }

    const signedUrl = signJson.url.startsWith('http')
      ? signJson.url
      : `${cfg.url}/storage/v1${signJson.url.startsWith('/') ? '' : '/'}${signJson.url}`;

    const existingAssets = Array.isArray(sess.assets) ? sess.assets : [];
    const assetEntry = {
      storagePath,
      category,
      originalFilename: filename,
      mimeType: fileType,
      fileSize: Number(fileSize),
      consumed: false
    };
    const updatedAssets = [
      ...existingAssets,
      [storagePath, assetEntry]
    ];

    const patchRes = await fetch(
      `${cfg.url}/rest/v1/creator_upload_sessions?id=eq.${encodeURIComponent(sess.id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          status: 'registered',
          assets: updatedAssets
        })
      }
    );

    if (!patchRes.ok) {
      const failure = await inspectSupabaseRestFailure(patchRes, {
        correlationId,
        endpoint: 'POST /api/creators/upload-sign (session-patch)',
        url: cfg.url,
        privilegedKey: cfg.privilegedKey,
        runtime: 'cloudflare_pages',
        defaultCode: 'SESSION_PERSISTENCE_FAILED',
        defaultMessage: 'Unable to register uploaded file right now. Please retry.'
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
      mode: 'direct_signed_url',
      uploadSessionId: sess.id,
      submissionSecret: sess.submission_secret,
      storagePath,
      sanitizedName,
      signedUrl,
      token: signJson.token || null
    });
  } catch (err) {
    console.error('Cloudflare Worker /api/creators/upload-sign error:', err);
    return jsonApiResponse({ error: 'Failed to generate upload signature.' }, 500);
  }
}
