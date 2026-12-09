import { isHoneypotTriggered } from '../../../src/lib/securityPolicy';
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
  verifyEdgeTurnstileToken
} from '../../_lib/edgeSecurity';
import { mapWorkflowStatusToPublicStage } from '../../../src/lib/creatorShared';

const REFERENCE_REGEX = /^U360-CR-[A-Z0-9-]{4,24}$/i;
const GENERIC_NOT_FOUND_MESSAGE =
  'No matching application was found for that reference number and email/WhatsApp combination.';

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

/**
 * Privacy-safe public status lookup for creators.
 * Requires:
 *  1. Rate limit check per client IP
 *  2. Server-side Cloudflare Turnstile verification (fail-closed on production hosts)
 *  3. Exact application_reference AND matching registered email or WhatsApp digits
 *
 * Returns unified { success: true, application: { ... } } matching Express server.ts.
 * Never exposes email, phone, full name, admin notes, internal scores, payments, or other applicants' data.
 */
export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `creator_status:${clientIp}`, 15, 10 * 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      { error: 'Too many status lookup attempts. Please try again in a few minutes.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  let body: {
    referenceNumber?: string;
    contact?: string;
    turnstileToken?: string;
    website_hp?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  if (isHoneypotTriggered(body?.website_hp)) {
    return jsonApiResponse({ error: 'Invalid lookup request.' }, 400);
  }

  const ref = String(body.referenceNumber || '').trim().toUpperCase();
  const contactRaw = String(body.contact || '').trim();
  if (!ref || !REFERENCE_REGEX.test(ref)) {
    return jsonApiResponse(
      { error: 'Enter a valid application reference code (e.g. U360-CR-XXXXXX).' },
      400
    );
  }
  if (!contactRaw || contactRaw.length < 5) {
    return jsonApiResponse(
      { error: 'Enter the email address or WhatsApp number used during registration.' },
      400
    );
  }

  const turnstileCheck = await verifyEdgeTurnstileToken(
    typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined,
    clientIp,
    env,
    { requestUrl: request.url }
  );
  if (turnstileCheck.ok === false) {
    return jsonApiResponse(
      { error: turnstileCheck.error, code: turnstileCheck.code },
      turnstileCheck.status
    );
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return jsonApiResponse(
      { error: 'Status lookup service is temporarily unavailable.', code: 'SERVICE_UNAVAILABLE' },
      503
    );
  }

  const correlationId = createSupportCorrelationId('u360');

  try {
    const queryUrl =
      `${cfg.url}/rest/v1/creator_applications` +
      `?select=application_reference,full_name,email,whatsapp_number,district,creator_classification,application_status,created_at,updated_at` +
      `&application_reference=eq.${encodeURIComponent(ref)}&limit=1`;

    const res = await fetch(queryUrl, {
      method: 'GET',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey)
    });

    if (!res.ok) {
      const failure = await inspectSupabaseRestFailure(res, {
        correlationId,
        endpoint: 'POST /api/creators/status',
        url: cfg.url,
        privilegedKey: cfg.privilegedKey,
        runtime: 'cloudflare_pages',
        defaultCode: 'STATUS_LOOKUP_FAILED',
        defaultMessage: 'Unable to check application status right now. Please retry shortly.'
      });
      logSafeSupabaseDiagnostic(failure.diagnostic);
      return jsonApiResponse(
        {
          success: false,
          error: failure.userMessage,
          code: failure.apiCode,
          correlationId: failure.diagnostic.correlationId,
          retryable: true
        },
        failure.apiStatus
      );
    }

    const rows = (await res.json().catch(() => [])) as Array<Record<string, any>>;
    const app = rows?.[0];

    const contactLower = contactRaw.toLowerCase();
    const contactDigits = normalizeDigits(contactRaw);
    const appEmail = String(app?.email || '').trim().toLowerCase();
    const appDigits = normalizeDigits(String(app?.whatsapp_number || ''));

    const emailMatch = Boolean(appEmail && contactLower === appEmail);
    const phoneMatch = Boolean(
      contactDigits.length >= 8 &&
        appDigits.length >= 8 &&
        (appDigits === contactDigits || appDigits.slice(-10) === contactDigits.slice(-10))
    );

    if (!app || (!emailMatch && !phoneMatch)) {
      return jsonApiResponse(
        {
          error: GENERIC_NOT_FOUND_MESSAGE,
          code: 'NOT_FOUND'
        },
        404
      );
    }

    const stage = mapWorkflowStatusToPublicStage(app.application_status);
    const firstName = String(app.full_name || 'Creator').trim().split(/\s+/)[0] || 'Creator';

    return jsonApiResponse(
      {
        success: true,
        application: {
          referenceNumber: app.application_reference,
          firstName,
          district: app.district || '',
          classification: app.creator_classification || 'l1_community',
          submittedAt: app.created_at,
          updatedAt: app.updated_at || app.created_at,
          stage
        }
      },
      200
    );
  } catch (err) {
    console.error('POST /api/creators/status error:', err);
    return jsonApiResponse({ error: 'Failed to check application status.' }, 500);
  }
}
