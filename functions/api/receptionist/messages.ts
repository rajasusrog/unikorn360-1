import {
  normalizeReceptionistChannel,
  sanitizePlainText,
  validateModeScopedSessionIsolation,
  validatePersistMessagesPayload
} from '../../../src/lib/receptionistKnowledge';
import {
  hydrateVisitorSessionMessages,
  persistConversationMessages
} from '../../../src/lib/receptionistConversationStore';
import {
  ReceptionistApiError,
  ReceptionistRuntimeEnv
} from '../../../src/lib/receptionistServerCore';
import {
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse
} from '../../_lib/edgeSecurity';

const SAFE_TOKEN_REGEX = /^[a-zA-Z0-9_.:-]{16,128}$/;
const SAFE_SESSION_REGEX = /^[a-zA-Z0-9_.:-]{4,80}$/;

export async function onRequestGet(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;
  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `hydrate:${clientIp}`, 40, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      {
        error: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds.`,
        code: 'RATE_LIMITED'
      },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const url = new URL(request.url);
  const sessionId = sanitizePlainText(url.searchParams.get('sessionId'), 80);
  const sessionToken = sanitizePlainText(
    request.headers.get('X-Receptionist-Session-Token'),
    128
  );
  const sourceChannel = normalizeReceptionistChannel(url.searchParams.get('sourceChannel'), 'website');
  const sourceMode = url.searchParams.get('sourceMode') === 'demo' ? 'demo' : 'live';

  if (!sessionId || !SAFE_SESSION_REGEX.test(sessionId)) {
    return jsonApiResponse({ error: 'A valid sessionId query parameter is required.', code: 'VALIDATION_ERROR' }, 400);
  }

  const isolationError = validateModeScopedSessionIsolation(sessionId, sourceMode, sourceChannel);
  if (isolationError) {
    return jsonApiResponse({ error: isolationError, code: 'SESSION_ISOLATION_VIOLATION' }, 400);
  }

  if (!sessionToken || !SAFE_TOKEN_REGEX.test(sessionToken)) {
    return jsonApiResponse(
      { error: 'A valid X-Receptionist-Session-Token header is required.', code: 'SESSION_TOKEN_REQUIRED' },
      401
    );
  }

  try {
    const result = await hydrateVisitorSessionMessages(
      {
        sessionId,
        sessionToken,
        sourceChannel,
        sourceMode
      },
      env
    );
    return jsonApiResponse(result, 200);
  } catch (err: unknown) {
    if (err instanceof ReceptionistApiError) {
      return jsonApiResponse({ error: err.message, code: err.code }, err.status);
    }
    console.error('GET /api/receptionist/messages error:', err);
    return jsonApiResponse({ error: 'Unable to restore session conversation.' }, 500);
  }
}

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;
  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `persist:${clientIp}`, 30, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      {
        error: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds.`,
        code: 'RATE_LIMITED'
      },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.', code: 'INVALID_JSON' }, 400);
  }

  const validation = validatePersistMessagesPayload(body);
  if (validation.ok === false) {
    return jsonApiResponse({ error: validation.error, code: 'VALIDATION_ERROR' }, 400);
  }

  try {
    const result = await persistConversationMessages(validation.data, env);
    return jsonApiResponse(result, 200);
  } catch (err: unknown) {
    if (err instanceof ReceptionistApiError) {
      return jsonApiResponse({ error: err.message, code: err.code }, err.status);
    }
    console.error('POST /api/receptionist/messages error:', err);
    return jsonApiResponse({ error: 'Failed to persist conversation messages.' }, 500);
  }
}
