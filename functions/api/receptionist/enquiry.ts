import { isHoneypotTriggered } from '../../../src/lib/securityPolicy';
import { validateEnquirySubmissionPayload } from '../../../src/lib/receptionistKnowledge';
import { linkEnquiryToConversation } from '../../../src/lib/receptionistConversationStore';
import {
  forwardEnquiryToReception360IfConfigured,
  insertEnquiryIntoSupabaseRest,
  recordInbox360EnquiryNotification,
  ReceptionistRuntimeEnv,
  verifySupabaseAdminBearerToken
} from '../../../src/lib/receptionistServerCore';
import {
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse,
  verifyEdgeTurnstileToken
} from '../../_lib/edgeSecurity';

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `enquiry:${clientIp}`, 6, 5 * 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      {
        error: `Please wait ${rate.retryAfterSeconds} seconds before submitting another enquiry.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds: rate.retryAfterSeconds
      },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.', code: 'INVALID_JSON' }, 400);
  }

  // Silent honeypot protection against automated lead spam
  if (isHoneypotTriggered(body.website_hp) || isHoneypotTriggered(body.companyWebsiteHp)) {
    return jsonApiResponse({ error: 'Invalid enquiry submission.', code: 'VALIDATION_ERROR' }, 400);
  }

  // Verify Cloudflare Turnstile server-side (fails closed on production hosts if unconfigured)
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

  const validation = validateEnquirySubmissionPayload(body);
  if (validation.ok === false) {
    return jsonApiResponse(
      {
        error: validation.error,
        fieldErrors: validation.fieldErrors,
        code: 'VALIDATION_ERROR'
      },
      400
    );
  }

  try {
    // Restricted QA attribution requires server-verified admin/superadmin Bearer auth.
    // Missing/invalid auth NEVER blocks a normal customer enquiry; it simply disables attribution persistence.
    let qaAuthorized = false;
    const authHeader = request.headers.get('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ') && validation.data.attribution) {
      const authCheck = await verifySupabaseAdminBearerToken(authHeader, env).catch(() => ({
        ok: false as const,
        status: 401,
        error: 'Auth check failed'
      }));
      qaAuthorized =
        authCheck.ok === true &&
        (authCheck.role === 'superadmin' || authCheck.role === 'admin');
    }

    const saved = await insertEnquiryIntoSupabaseRest(validation.data, env, fetch, {
      qaAuthorized
    });
    if (saved.ok === false) {
      return jsonApiResponse(
        {
          error: saved.error,
          code: saved.tableMissing
            ? 'MIGRATION_REQUIRED'
            : saved.status === 409
              ? 'ENQUIRY_CONFLICT'
              : 'STORAGE_UNAVAILABLE'
        },
        saved.status === 409 ? 409 : 503
      );
    }

    if (!saved.deduplicated) {
      await linkEnquiryToConversation(
        {
          sessionId: validation.data.sessionId,
          sourceMode: validation.data.sourceMode,
          enquiryId: saved.record.id,
          customerName: validation.data.enquiry.customerName,
          contactNumber: validation.data.enquiry.contactNumber,
          detectedLanguage: validation.data.detectedLanguage
        },
        env
      );

      await forwardEnquiryToReception360IfConfigured(saved.record, env);
    }

    // Best-effort deduplicated operational notification (no customer PII in title/summary)
    // Never misrepresents a persisted enquiry as unsaved if secondary notification fails.
    const notification = await recordInbox360EnquiryNotification(
      {
        referenceCode: saved.record.reference_code,
        serviceRequired: validation.data.enquiry.serviceRequired,
        detectedLanguage: validation.data.detectedLanguage
      },
      env
    );

    const attributionSubmitted = body.attribution !== undefined && body.attribution !== null;
    const finalAttributionStatus =
      attributionSubmitted && !validation.data.attribution
        ? 'rejected'
        : saved.attributionStatus;

    return jsonApiResponse(
      {
        success: true,
        referenceCode: saved.record.reference_code,
        enquiryId: saved.record.id,
        storage: 'supabase',
        deduplicated: Boolean(saved.deduplicated),
        notificationRecorded: notification.recorded,
        attributionPersisted: saved.attributionPersisted,
        attributionStatus: finalAttributionStatus,
        createdAt: saved.record.created_at
      },
      saved.deduplicated ? 200 : 201
    );
  } catch (err) {
    console.error('Cloudflare Worker /api/receptionist/enquiry error:', err);
    return jsonApiResponse(
      { error: 'Unable to save your enquiry right now. Please try again or reach us on WhatsApp.' },
      500
    );
  }
}
