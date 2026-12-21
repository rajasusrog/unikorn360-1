import { isHoneypotTriggered } from '../../../src/lib/securityPolicy';
import { validateEnquirySubmissionPayload } from '../../../src/lib/receptionistKnowledge';
import { linkEnquiryToConversation } from '../../../src/lib/receptionistConversationStore';
import {
  forwardEnquiryToReception360IfConfigured,
  insertEnquiryIntoSupabaseRest,
  ReceptionistRuntimeEnv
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
    const saved = await insertEnquiryIntoSupabaseRest(validation.data, env);
    if (saved.ok === false) {
      return jsonApiResponse(
        {
          error: saved.error,
          code: saved.tableMissing ? 'MIGRATION_REQUIRED' : 'STORAGE_UNAVAILABLE'
        },
        503
      );
    }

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

    // Best-effort deduplicated operational notification (no customer PII in title/summary)
    if (env.SUPABASE_URL && (env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY)) {
      const privKey = String(env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY).trim();
      const sbUrl = String(env.SUPABASE_URL).trim().replace(/\/$/, '');
      await fetch(`${sbUrl}/rest/v1/inbox360_operational_notifications`, {
        method: 'POST',
        headers: {
          apikey: privKey,
          Authorization: `Bearer ${privKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          event_key: `enquiry:${saved.record.reference_code}`,
          category: 'new_qualified_enquiry',
          severity: 'info',
          title: `New Qualified Enquiry (${saved.record.reference_code})`,
          summary: `Service: ${validation.data.enquiry.serviceRequired} (${validation.data.detectedLanguage.toUpperCase()})`
        })
      }).catch(() => {});
    }

    return jsonApiResponse(
      {
        success: true,
        referenceCode: saved.record.reference_code,
        enquiryId: saved.record.id,
        storage: 'supabase',
        createdAt: saved.record.created_at
      },
      201
    );
  } catch (err) {
    console.error('Cloudflare Worker /api/receptionist/enquiry error:', err);
    return jsonApiResponse(
      { error: 'Unable to save your enquiry right now. Please try again or reach us on WhatsApp.' },
      500
    );
  }
}
