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
  randomHex,
  SESSION_ID_REGEX,
  sha256Hex,
  validateCreatorFileConstraints,
  verifyEdgeTurnstileToken
} from '../../_lib/edgeSecurity';

interface SubmittedAssetInput {
  storagePath?: string;
  originalFilename?: string;
  name?: string;
  fileSize?: number;
  size?: number;
  mimeType?: string;
  type?: string;
  category?: string;
}

export async function onRequestPost(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `creator_apply:${clientIp}`, 10, 60 * 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      { error: 'Too many creator applications from this network. Please try again later.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  let payload: Record<string, any>;
  try {
    payload = (await request.json()) as Record<string, any>;
  } catch {
    return jsonApiResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  // Silent honeypot check against automated spam bots
  if (isHoneypotTriggered(payload.website_hp) || isHoneypotTriggered(payload.companyWebsiteHp)) {
    return jsonApiResponse({ error: 'Invalid form submission.' }, 400);
  }

  // Verify Cloudflare Turnstile server-side (fails closed on production hosts if unconfigured)
  const turnstileCheck = await verifyEdgeTurnstileToken(
    typeof payload.turnstileToken === 'string' ? payload.turnstileToken : undefined,
    clientIp,
    env,
    { requestUrl: request.url }
  );
  if (turnstileCheck.ok === false) {
    return jsonApiResponse({ error: turnstileCheck.error, code: turnstileCheck.code }, turnstileCheck.status);
  }

  const { uploadSessionId, submissionSecret } = payload;
  if (!uploadSessionId || !SESSION_ID_REGEX.test(String(uploadSessionId))) {
    return jsonApiResponse(
      { error: 'A valid uploadSessionId is required.', code: 'INVALID_SESSION_ID' },
      400
    );
  }
  if (!submissionSecret || typeof submissionSecret !== 'string') {
    return jsonApiResponse(
      { error: 'submissionSecret is required.', code: 'MISSING_SUBMISSION_SECRET' },
      400
    );
  }

  const fullName = String(payload.fullName || '').trim();
  const whatsapp = String(payload.whatsapp || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const district = String(payload.district || '').trim();
  const cityTown = String(payload.cityTown || '').trim();

  if (!fullName || fullName.length < 2) {
    return jsonApiResponse({ error: 'Full name is required.' }, 400);
  }
  if (!whatsapp || whatsapp.replace(/\D/g, '').length < 8) {
    return jsonApiResponse({ error: 'A valid WhatsApp number is required.' }, 400);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonApiResponse({ error: 'A valid email address is required.' }, 400);
  }
  if (!district || !cityTown) {
    return jsonApiResponse({ error: 'District and city/town are required.' }, 400);
  }
  if (payload.is18Plus === false) {
    return jsonApiResponse({ error: 'Applicants must confirm they are at least 18 years old.' }, 400);
  }
  if (
    payload.consentAccuracy !== true ||
    payload.consentProcessing !== true ||
    payload.consentContact !== true ||
    payload.consentBrandSharing !== true
  ) {
    return jsonApiResponse({ error: 'All mandatory declarations and privacy consents are required.' }, 400);
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return jsonApiResponse(
      { error: 'Creator application database is currently unavailable.', code: 'DATABASE_TRANSACTION_UNAVAILABLE' },
      503
    );
  }

  // Collect and validate submitted assets
  const collectedAssets: Array<{
    application_id: string;
    file_type: string;
    storage_path: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
  }> = [];

  const insertedId = crypto.randomUUID();

  const appendAssets = (items: SubmittedAssetInput[], fileType: 'video_sample' | 'audience_insight' | 'media_kit') => {
    for (const item of items) {
      if (!item || !item.storagePath) continue;
      const mime = item.mimeType || item.type || 'application/octet-stream';
      const size = Number(item.fileSize || item.size || 0);
      const check = validateCreatorFileConstraints(mime, size, fileType);
      if (!check.valid) {
        return check.error || 'Invalid uploaded asset.';
      }
      collectedAssets.push({
        application_id: insertedId,
        file_type: fileType,
        storage_path: item.storagePath,
        original_filename: item.originalFilename || item.name || 'upload',
        file_size: size,
        mime_type: mime
      });
    }
    return null;
  };

  const vidErr = appendAssets(Array.isArray(payload.uploadedVideos) ? payload.uploadedVideos : [], 'video_sample');
  if (vidErr) return jsonApiResponse({ error: vidErr, code: 'MALFORMED_FILE' }, 400);
  const insErr = appendAssets(Array.isArray(payload.uploadedInsights) ? payload.uploadedInsights : [], 'audience_insight');
  if (insErr) return jsonApiResponse({ error: insErr, code: 'MALFORMED_FILE' }, 400);
  if (payload.uploadedMediaKit && payload.uploadedMediaKit.storagePath) {
    const mkErr = appendAssets([payload.uploadedMediaKit], 'media_kit');
    if (mkErr) return jsonApiResponse({ error: mkErr, code: 'MALFORMED_FILE' }, 400);
  }

  const referenceNumber = `U360-CR-${randomHex(3).toUpperCase()}`;
  const ipHash = await sha256Hex(`${clientIp}:unikorn360-creator`);
  const parseSafeHttpUrl = (raw: unknown): string | null => {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
      return parsed.toString();
    } catch {
      return null;
    }
  };

  for (const [label, val] of [
    ['Instagram URL', payload.instagramUrl],
    ['YouTube URL', payload.youtubeUrl],
    ['Other platform URL', payload.otherPlatformUrl]
  ] as const) {
    if (typeof val === 'string' && val.trim().length > 0 && !parseSafeHttpUrl(val)) {
      return jsonApiResponse(
        { error: `${label} must be a valid https:// or http:// link.` },
        400
      );
    }
  }

  const rawLinks = Array.isArray(payload.sampleLinks) ? payload.sampleLinks : [];
  const validLinks: string[] = [];
  for (const item of rawLinks) {
    if (typeof item !== 'string' || !item.trim()) continue;
    const parsed = parseSafeHttpUrl(item);
    if (!parsed) {
      return jsonApiResponse(
        { error: 'Every portfolio link must be a valid https:// or http:// URL.' },
        400
      );
    }
    validLinks.push(parsed);
  }

  const readyVideoCount = collectedAssets.filter((a) => a.file_type === 'video_sample').length;
  if (validLinks.length + readyVideoCount < 2) {
    return jsonApiResponse(
      { error: 'At least two portfolio examples (video links or uploaded videos) are required.' },
      400
    );
  }

  const sanitizedEquipment = Array.isArray(payload.equipmentSummary)
    ? payload.equipmentSummary
        .map((item: unknown) => (typeof item === 'string' ? item.trim().slice(0, 120) : ''))
        .filter(Boolean)
        .slice(0, 15)
    : [];

  const newRecordData = {
    application_reference: referenceNumber,
    full_name: fullName,
    whatsapp_number: whatsapp,
    email,
    state: String(payload.state || 'Tamil Nadu').trim(),
    district,
    town: cityTown,
    contact_language: String(payload.contactLanguage || 'Tamil').trim(),
    social_platforms: payload.primaryPlatform ? [String(payload.primaryPlatform)] : ['Instagram'],
    instagram_url: String(payload.instagramUrl || '').trim(),
    youtube_url: String(payload.youtubeUrl || '').trim(),
    other_profile_urls: payload.otherPlatformUrl ? [String(payload.otherPlatformUrl).trim()] : [],
    follower_count: String(payload.followerCount || '').trim(),
    subscriber_count: String(payload.subscriberCount || '').trim(),
    average_views: String(payload.averageViewsLast10 || '').trim(),
    publishing_frequency: String(payload.publishingFrequency || '').trim(),
    creator_categories: Array.isArray(payload.categories) ? payload.categories : [],
    languages: [
      String(payload.primaryLanguage || 'Tamil').trim(),
      ...(Array.isArray(payload.additionalLanguages) ? payload.additionalLanguages : [])
    ],
    dialects: Array.isArray(payload.regionalDialects) ? payload.regionalDialects : [],
    creator_classification: String(payload.classification || 'l1_community').trim(),
    audience_location: String(payload.audienceLocation || '').trim(),
    audience_insights: {
      genderBreakdown: String(payload.genderBreakdown || '').trim(),
      topAgeGroup: String(payload.topAgeGroup || '').trim(),
      is18Plus: payload.is18Plus !== false,
      otherCategoryText: String(payload.otherCategoryText || '').trim().slice(0, 200),
      preferredCampaignLocations: String(payload.preferredCampaignLocations || '').trim().slice(0, 300),
      equipmentSummary: sanitizedEquipment,
      equipmentOther: String(payload.equipmentOther || '').trim().slice(0, 200),
      additionalNotes: String(payload.additionalNotes || '').trim().slice(0, 1500)
    },
    collaboration_preferences: Array.isArray(payload.collaborationTypes) ? payload.collaborationTypes : [],
    expected_rates: {
      ugc: String(payload.rateUgcVideo || '').trim(),
      sponsoredReel: String(payload.rateSponsoredReel || '').trim(),
      story: String(payload.rateStory || '').trim(),
      additionalProduction: String(payload.rateAdditionalProduction || '').trim(),
      onLocationDaily: String(payload.rateOnLocationDaily || '').trim()
    },
    travel_availability: String(payload.travelAvailability || '').trim(),
    previous_collaborations: {
      hasPrior: payload.hasPriorCollabs === 'yes',
      details: String(payload.priorCollabDetails || '').trim()
    },
    portfolio_urls: validLinks,
    privacy_consent: true,
    contact_consent: true,
    brand_sharing_consent: true,
    application_status: 'pending',
    admin_notes: '',
    activity_log: [
      {
        id: `act-${Date.now()}`,
        event_type: 'application_submitted',
        action: 'Application Submitted',
        actor_email: 'portal@unikorn360.com',
        timestamp: new Date().toISOString(),
        details: 'Creator registration recorded via UNIKORN360 Creator Network portal.'
      }
    ],
    ip_hash: ipHash
  };

  const correlationId = createSupportCorrelationId('u360');
  const rpcHeaders = buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

  try {
    const rpcRes = await fetch(`${cfg.url}/rest/v1/rpc/submit_creator_application`, {
      method: 'POST',
      headers: rpcHeaders,
      body: JSON.stringify({
        p_session_id: uploadSessionId,
        p_submission_secret: submissionSecret,
        p_app_id: insertedId,
        p_app_data: newRecordData,
        p_assets: collectedAssets
      })
    });

    if (!rpcRes.ok) {
      const clonedForDiag = rpcRes.clone();
      const errBody = (await rpcRes.json().catch(() => ({}))) as { message?: string };
      const msg = errBody?.message || '';
      if (msg.includes('DUPLICATE_APPLICATION')) {
        return jsonApiResponse(
          {
            success: false,
            error: 'An application already exists for this email address or phone number.',
            code: 'DUPLICATE_APPLICATION',
            correlationId,
            retryable: false
          },
          409
        );
      }
      if (msg.includes('EXPIRED_SESSION') || msg.includes('MISSING_UPLOAD_SESSION') || msg.includes('INVALID_SESSION_STATE')) {
        return jsonApiResponse(
          {
            success: false,
            error: 'Upload session is invalid or has expired. Please retry to initialize a fresh session.',
            code: 'EXPIRED_SESSION',
            correlationId,
            retryable: true
          },
          400
        );
      }
      if (msg.includes('INVALID_SUBMISSION_SECRET')) {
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
      if (msg.includes('FOREIGN_ASSET_PATH')) {
        return jsonApiResponse(
          {
            success: false,
            error: 'Every uploaded asset must be issued by the server in an active upload session.',
            code: 'FOREIGN_ASSET_PATH',
            correlationId,
            retryable: false
          },
          403
        );
      }

      const failure = await inspectSupabaseRestFailure(clonedForDiag, {
        correlationId,
        endpoint: 'POST /api/creators/apply (rpc)',
        url: cfg.url,
        privilegedKey: cfg.privilegedKey,
        runtime: 'cloudflare_pages',
        defaultCode: 'DATABASE_TRANSACTION_UNAVAILABLE',
        defaultMessage: 'Unable to finalize your application right now. Please try again shortly.'
      });
      logSafeSupabaseDiagnostic(failure.diagnostic);
      return jsonApiResponse(
        {
          success: false,
          error: failure.userMessage,
          code:
            failure.apiCode === 'SESSION_STORAGE_SCHEMA_MISSING' ||
            failure.apiCode === 'SUPABASE_AUTH_FAILED' ||
            failure.apiCode === 'SESSION_PERMISSION_DENIED'
              ? failure.apiCode
              : 'DATABASE_TRANSACTION_UNAVAILABLE',
          correlationId: failure.diagnostic.correlationId,
          retryable: true
        },
        503
      );
    }

    const rpcData = (await rpcRes.json().catch(() => ({}))) as {
      success?: boolean;
      id?: string;
      reference_number?: string;
    };

    return jsonApiResponse(
      {
        success: true,
        referenceNumber: rpcData.reference_number || referenceNumber,
        id: rpcData.id || insertedId,
        message: 'Application recorded into UNIKORN360 Creator Network pipeline.'
      },
      201
    );
  } catch {
    return jsonApiResponse(
      {
        success: false,
        error: 'Failed to process creator application right now. Please retry.',
        code: 'APPLICATION_SUBMIT_ERROR',
        correlationId,
        retryable: true
      },
      503
    );
  }
}
