import {
  CentralBusinessKnowledgeResponse,
  ReceptionistChatRequest,
  ReceptionistChatResponse,
  ReceptionistEnquiryRecord,
  ReceptionistEnquirySubmissionRequest,
  ReceptionistLeadStatus
} from '../types/receptionist';
import type { ServiceCatalogItem, ServiceDivision } from '../types/database';
import {
  assembleCentralBusinessKnowledge,
  generateDemoReceptionistReply,
  inferReceptionistMetadataFromConversation,
  sanitizePlainText
} from './receptionistKnowledge';
import {
  buildSupabasePrivilegedHeaders,
  buildSupabasePublicReadHeaders,
  buildSupabaseUserAuthHeaders,
  classifySupabaseApiKey,
  createSupportCorrelationId,
  extractSupabaseProjectRef,
  inspectSupabaseRestFailure,
  logSafeSupabaseDiagnostic
} from './supabaseRestAuth';

export const CLOUDFLARE_RECEPTIONIST_CHAT_URL =
  'https://inbox360-whatsapp-webhook.raj-asusrog.workers.dev/api/chat';

export interface ReceptionistRuntimeEnv {
  GEMINI_API_KEY?: string;
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_ANON_KEY?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RECEPTIONIST_GATEWAY_SECRET?: string;
  KNOWLEDGE_API_TOKEN?: string;
  RECEPTIONIST_CHAT_UPSTREAM_URL?: string;
  RECEPTION360_ENQUIRY_WEBHOOK_URL?: string;
  RECEPTION360_ENQUIRY_WEBHOOK_TOKEN?: string;
  WEBSITE_AI_ENABLED?: string;
  EXPENDITURE_CONTROLS_ENABLED?: string;
  /**
   * Explicit default-disabled activation flag for persisting validated `attribution` JSONB.
   * MUST remain unset / `'false'` until `20261231_step07_record_kind_and_attribution.sql`
   * has been executed and verified on the target Supabase database.
   */
  ATTRIBUTION_PERSISTENCE_ENABLED?: string;
  /**
   * Mandatory comma-separated campaign allowlist (e.g. `u360_step07c_validation`).
   * Missing, empty, or invalid allowlist configuration FAILS CLOSED (disables attribution persistence)
   * rather than enabling unrestricted public collection.
   */
  ATTRIBUTION_ALLOWED_CAMPAIGNS?: string;
  ENVIRONMENT?: string;
  CF_PAGES?: string;
  RATE_LIMIT_KV?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
}

export class ReceptionistApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'ReceptionistApiError';
    this.status = status;
    this.code = code;
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateReferenceCode(): string {
  const randomPart = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `U360-REC-${randomPart}`;
}

export function resolveWorkerSupabaseConfig(env: ReceptionistRuntimeEnv) {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const isValidUrl =
    Boolean(url) &&
    url.startsWith('https://') &&
    !url.includes('example.com') &&
    !url.includes('your-project');

  const isPlaceholder = (v: string) =>
    !v || v.startsWith('your-') || v.includes('...') || v === 'sb_publishable_';

  const pubKeyCandidates = [
    env.SUPABASE_PUBLISHABLE_KEY,
    env.VITE_SUPABASE_PUBLISHABLE_KEY,
    env.SUPABASE_ANON_KEY,
    env.VITE_SUPABASE_ANON_KEY
  ];
  let publishableKey = '';
  for (const raw of pubKeyCandidates) {
    const val = (raw || '').trim();
    if (val && !val.startsWith('sb_secret_') && !isPlaceholder(val)) {
      publishableKey = val;
      break;
    }
  }

  let privilegedKey = '';
  const secretKey = (env.SUPABASE_SECRET_KEY || '').trim();
  const legacyRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (secretKey && !isPlaceholder(secretKey) && !secretKey.startsWith('sb_publishable_')) {
    privilegedKey = secretKey;
  } else if (
    legacyRoleKey &&
    !isPlaceholder(legacyRoleKey) &&
    !legacyRoleKey.startsWith('sb_publishable_')
  ) {
    privilegedKey = legacyRoleKey;
  }

  return {
    url,
    publishableKey,
    privilegedKey,
    isPrivilegedConfigured: Boolean(isValidUrl && privilegedKey),
    isAuthConfigured: Boolean(isValidUrl && (publishableKey || privilegedKey))
  };
}

export interface CloudflareWorkerChatPayload {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  turnstileToken: string;
  clientMessageId?: string;
}

export function isWebsiteLiveAiAuthorized(env: ReceptionistRuntimeEnv): boolean {
  return (
    String(env.WEBSITE_AI_ENABLED || '').trim().toLowerCase() === 'true' &&
    String(env.EXPENDITURE_CONTROLS_ENABLED || '').trim().toLowerCase() === 'true'
  );
}

export function buildCloudflareChatPayload(
  req: Pick<ReceptionistChatRequest, 'message' | 'history' | 'turnstileToken' | 'clientMessageId'>
): CloudflareWorkerChatPayload {
  const token = (req.turnstileToken || '').trim();
  const clientMessageId = (req.clientMessageId || '').trim();
  return {
    message: req.message,
    history: req.history.slice(-14).map((turn) => ({
      role: turn.role,
      text: turn.content
    })),
    turnstileToken: token,
    ...(clientMessageId ? { clientMessageId } : {})
  };
}

/**
 * Generates a UNIKORN360 receptionist reply using either Demo Mode
 * (only when explicitly requested) or Live AI routed strictly to the
 * UNIKORN360 Cloudflare Worker backend. Never fabricates AI responses
 * when the Cloudflare backend is unavailable or returns an error, and
 * never calls Live AI without a valid Turnstile token.
 */
export async function handleReceptionistChat(
  req: ReceptionistChatRequest,
  env: ReceptionistRuntimeEnv,
  fetchImpl: typeof fetch = fetch
): Promise<ReceptionistChatResponse> {
  if (req.mode === 'demo') {
    return generateDemoReceptionistReply(req);
  }

  const upstreamPayload = buildCloudflareChatPayload(req);
  if (!upstreamPayload.turnstileToken) {
    throw new ReceptionistApiError(
      'Security verification (Cloudflare Turnstile) is required before contacting Live AI.',
      400,
      'TURNSTILE_TOKEN_REQUIRED'
    );
  }

  if (!isWebsiteLiveAiAuthorized(env)) {
    throw new ReceptionistApiError(
      'Website Live AI is disabled or expenditure controls are not enabled in this environment.',
      503,
      'WEBSITE_AI_DISABLED'
    );
  }

  const configuredUpstream = (env.RECEPTIONIST_CHAT_UPSTREAM_URL || '').trim();
  if (!configuredUpstream && String(env.ENVIRONMENT || '').trim().toLowerCase() === 'staging') {
    throw new ReceptionistApiError(
      'Staging chat upstream URL is not configured; refusing fallback to production.',
      503,
      'STAGING_UPSTREAM_NOT_CONFIGURED'
    );
  }
  const upstreamUrl = configuredUpstream || CLOUDFLARE_RECEPTIONIST_CHAT_URL;
  const gatewaySecret = (env.RECEPTIONIST_GATEWAY_SECRET || '').trim();
  const upstreamHeaders: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (gatewaySecret) {
    upstreamHeaders['X-Unikorn-Gateway-Token'] = gatewaySecret;
  }

  let upstreamRes: Response;
  try {
    upstreamRes = await fetchImpl(upstreamUrl, {
      method: 'POST',
      headers: upstreamHeaders,
      body: JSON.stringify(upstreamPayload)
    });
  } catch (err) {
    console.error('Cloudflare AI backend network error:', err);
    throw new ReceptionistApiError(
      'Unable to connect to the UNIKORN360 Live AI service right now. Please try again or reach us on WhatsApp.',
      502,
      'CLOUDFLARE_NETWORK_ERROR'
    );
  }

  const data = (await upstreamRes.json().catch(() => null)) as {
    ok?: boolean;
    reply?: string;
    text?: string;
    model?: string;
    error?: string;
  } | null;

  if (!upstreamRes.ok || !data || data.ok !== true) {
    const upstreamMsg = sanitizePlainText(data?.error, 300);
    const status = upstreamRes.status >= 400 && upstreamRes.status < 600 ? upstreamRes.status : 502;
    throw new ReceptionistApiError(
      upstreamMsg || 'The UNIKORN360 Live AI service is temporarily unavailable. Please try again shortly.',
      status,
      status === 429 ? 'CLOUDFLARE_RATE_LIMITED' : 'CLOUDFLARE_BACKEND_ERROR'
    );
  }

  const replyText = sanitizePlainText(data.reply || data.text, 4000);
  if (!replyText) {
    throw new ReceptionistApiError(
      'The UNIKORN360 Live AI service returned an empty reply. Please try again.',
      502,
      'CLOUDFLARE_EMPTY_REPLY'
    );
  }

  const inferred = inferReceptionistMetadataFromConversation(
    req.message,
    replyText,
    req.quickActionId,
    req.collectedDraft
  );

  return {
    reply: replyText,
    mode: 'live',
    simulated: false,
    detectedLanguage: inferred.detectedLanguage,
    recommendedLinks: inferred.recommendedLinks,
    extractedFields: inferred.extractedFields,
    suggestEnquiryForm: inferred.suggestEnquiryForm,
    suggestHumanHandover: inferred.suggestHumanHandover,
    model: sanitizePlainText(data.model, 80) || 'gemini-3.8-flash'
  };
}

// ====================================================================
// CENTRAL BUSINESS KNOWLEDGE ENGINE FETCHER (SUPABASE + SEED FALLBACK)
// ====================================================================
const KNOWLEDGE_DIVISION_COLUMNS = [
  'id',
  'name',
  'slug',
  'short_description',
  'full_description',
  'seo_title',
  'seo_description',
  'status',
  'display_order',
  'created_at',
  'updated_at'
].join(',');

const KNOWLEDGE_SERVICE_COLUMNS = [
  'id',
  'division_id',
  'service_name',
  'slug',
  'short_description',
  'full_description',
  'problems_solved',
  'target_customers',
  'benefits',
  'deliverables',
  'packages',
  'faqs',
  'status',
  'display_order',
  'published_at',
  'created_at',
  'updated_at'
].join(',');

export async function fetchCentralBusinessKnowledge(
  env: ReceptionistRuntimeEnv,
  fetchImpl: typeof fetch = fetch
): Promise<CentralBusinessKnowledgeResponse> {
  const cfg = resolveWorkerSupabaseConfig(env);
  const readKey = cfg.publishableKey || cfg.privilegedKey;

  if (!cfg.isAuthConfigured || !readKey) {
    return assembleCentralBusinessKnowledge({ catalogSource: 'canonical_seed' });
  }

  try {
    const headers = buildSupabasePublicReadHeaders(cfg);

    const [divRes, svcRes] = await Promise.all([
      fetchImpl(
        `${cfg.url}/rest/v1/service_divisions?select=${KNOWLEDGE_DIVISION_COLUMNS}&status=eq.published&order=display_order.asc`,
        { method: 'GET', headers }
      ),
      fetchImpl(
        `${cfg.url}/rest/v1/service_catalog?select=${KNOWLEDGE_SERVICE_COLUMNS}&status=eq.published&order=display_order.asc`,
        { method: 'GET', headers }
      )
    ]);

    if (!divRes.ok || !svcRes.ok) {
      return assembleCentralBusinessKnowledge({ catalogSource: 'canonical_seed' });
    }

    const divRows = (await divRes.json().catch(() => null)) as ServiceDivision[] | null;
    const svcRows = (await svcRes.json().catch(() => null)) as ServiceCatalogItem[] | null;

    if (
      !Array.isArray(divRows) ||
      !Array.isArray(svcRows) ||
      divRows.length === 0 ||
      svcRows.length === 0
    ) {
      return assembleCentralBusinessKnowledge({ catalogSource: 'canonical_seed' });
    }

    const assembled = assembleCentralBusinessKnowledge({
      divisions: divRows,
      services: svcRows,
      catalogSource: 'supabase_published'
    });

    if (assembled.divisions.length === 0 || assembled.services.length === 0) {
      return assembleCentralBusinessKnowledge({ catalogSource: 'canonical_seed' });
    }

    return assembled;
  } catch (err) {
    console.warn('Central knowledge Supabase fetch fell back to canonical seed:', err);
    return assembleCentralBusinessKnowledge({ catalogSource: 'canonical_seed' });
  }
}

// ====================================================================
// SUPABASE REST STORAGE HELPERS (CLOUDFLARE WORKER + NODE COMPATIBLE)
// ====================================================================
export interface SupabaseWriteResult {
  record: ReceptionistEnquiryRecord;
  storage: 'supabase' | 'preview_memory';
}

const ALLOWED_CAMPAIGN_TOKEN_REGEX = /^[a-z0-9._-]{1,80}$/i;

/**
 * Parses `ATTRIBUTION_ALLOWED_CAMPAIGNS` in strict fail-closed mode.
 * Returns an empty Set if missing, empty, or containing no valid campaign tokens.
 */
export function parseAllowedAttributionCampaigns(raw: string | undefined): Set<string> {
  const allowed = new Set<string>();
  if (!raw || typeof raw !== 'string') return allowed;
  for (const part of raw.split(',')) {
    const token = part.trim().toLowerCase();
    if (token && ALLOWED_CAMPAIGN_TOKEN_REGEX.test(token)) {
      allowed.add(token);
    }
  }
  return allowed;
}

export async function insertEnquiryIntoSupabaseRest(
  submission: ReceptionistEnquirySubmissionRequest,
  env: ReceptionistRuntimeEnv,
  fetchImpl: typeof fetch = fetch,
  options?: { qaAuthorized?: boolean }
): Promise<
  | {
      ok: true;
      record: ReceptionistEnquiryRecord;
      deduplicated?: boolean;
      attributionPersisted: boolean;
      attributionStatus: 'persisted' | 'migration_pending' | 'disabled' | 'rejected' | 'none';
    }
  | { ok: false; status?: number; tableMissing?: boolean; unconfigured?: boolean; error: string }
> {
  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return {
      ok: false,
      unconfigured: true,
      error: 'Supabase server credentials are not configured.'
    };
  }

  const attributionEnabled =
    String(env.ATTRIBUTION_PERSISTENCE_ENABLED || '').trim().toLowerCase() === 'true';
  const allowedCampaigns = parseAllowedAttributionCampaigns(env.ATTRIBUTION_ALLOWED_CAMPAIGNS);
  const hasValidatedAttribution = Boolean(submission.attribution);
  const lastCampaign = (submission.attribution?.last_touch?.utm_campaign || '').trim().toLowerCase();
  const firstCampaign = (submission.attribution?.first_touch?.utm_campaign || '').trim().toLowerCase();
  const campaignAllowed =
    allowedCampaigns.size > 0 &&
    ((lastCampaign !== '' && allowedCampaigns.has(lastCampaign)) ||
      (firstCampaign !== '' && allowedCampaigns.has(firstCampaign)));
  // Fail-closed: requires flag=true AND valid non-empty allowlist AND campaign match
  // AND server-verified internal QA authorisation (`verifySupabaseAdminBearerToken`).
  const qaAuthorized = options?.qaAuthorized === true;
  const willPersistAttribution =
    attributionEnabled && hasValidatedAttribution && campaignAllowed && qaAuthorized;
  const attributionStatus: 'persisted' | 'migration_pending' | 'disabled' | 'none' =
    willPersistAttribution
      ? 'persisted'
      : !hasValidatedAttribution
        ? 'none'
        : !attributionEnabled
          ? 'migration_pending'
          : 'disabled';

  const dedupeKey =
    submission.clientSubmissionId &&
    /^web-sub:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      submission.clientSubmissionId
    )
      ? submission.clientSubmissionId
      : null;

  const referenceCode = generateReferenceCode();
  const payload: Record<string, unknown> = {
    reference_code: referenceCode,
    session_id: submission.sessionId,
    source_mode: submission.sourceMode,
    detected_language: submission.detectedLanguage,
    page_url: submission.pageUrl || '/',
    customer_name: submission.enquiry.customerName,
    business_name: submission.enquiry.businessName || null,
    contact_number: submission.enquiry.contactNumber,
    email: submission.enquiry.email,
    service_required: submission.enquiry.serviceRequired,
    project_description: submission.enquiry.projectDescription,
    budget_range: submission.enquiry.budgetRange || null,
    expected_timeline: submission.enquiry.expectedTimeline || null,
    lead_status: 'new' as ReceptionistLeadStatus,
    follow_up_required: true,
    conversation_history: submission.conversationHistory,
    ...(dedupeKey ? { enquiry_dedupe_key: dedupeKey } : {}),
    // Never accept `record_kind` from public clients; only write validated `attribution`
    // when explicitly enabled after migration deployment.
    ...(willPersistAttribution ? { attribution: submission.attribution } : {})
  };

  const res = await fetchImpl(`${cfg.url}/rest/v1/receptionist_enquiries`, {
    method: 'POST',
    headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    }),
    body: JSON.stringify(payload)
  });

  if (res.status === 409 && dedupeKey) {
    const rawConflict = await res.text().catch(() => '');
    let postgrestCode = '';
    if (rawConflict.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(rawConflict) as { code?: unknown };
        postgrestCode = typeof parsed.code === 'string' ? parsed.code.trim().toUpperCase() : '';
      } catch {
        // Non-JSON conflict body — fall through as unverified failure below
      }
    }

    if (postgrestCode === '23505') {
      // Server-side payload consistency verification on exact dedupe key.
      // Compare email, service_required, and expected_timeline in memory without ever returning PII.
      const lookupRes = await fetchImpl(
        `${cfg.url}/rest/v1/receptionist_enquiries?select=id,reference_code,created_at,email,service_required,expected_timeline&enquiry_dedupe_key=eq.${encodeURIComponent(dedupeKey)}&limit=1`,
        {
          method: 'GET',
          headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey)
        }
      );
      if (lookupRes.ok) {
        const rows = (await lookupRes.json().catch(() => [])) as Array<{
          id?: string;
          reference_code?: string;
          created_at?: string;
          email?: string | null;
          service_required?: string | null;
          expected_timeline?: string | null;
        }>;
        const match = Array.isArray(rows) ? rows[0] : null;
        if (match?.id && match?.reference_code) {
          const emailMatches =
            String(match.email || '').trim().toLowerCase() ===
            submission.enquiry.email.trim().toLowerCase();
          const serviceMatches =
            String(match.service_required || '').trim() ===
            submission.enquiry.serviceRequired.trim();
          const timelineMatches =
            String(match.expected_timeline || '').trim() ===
            String(submission.enquiry.expectedTimeline || '').trim();

          if (!emailMatches || !serviceMatches || !timelineMatches) {
            return {
              ok: false,
              status: 409,
              error: 'This submission identifier was already used for a different enquiry. Please review your details and submit again.'
            };
          }

          return {
            ok: true,
            deduplicated: true,
            attributionPersisted: false,
            attributionStatus: hasValidatedAttribution ? 'disabled' : 'none',
            record: {
              id: match.id,
              reference_code: match.reference_code,
              created_at: match.created_at || new Date().toISOString()
            } as ReceptionistEnquiryRecord
          };
        }
      }
    }

    return {
      ok: false,
      status: 409,
      error: 'A conflicting enquiry request could not be verified. Please retry shortly.'
    };
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const tableMissing =
      res.status === 404 || /42P01|PGRST205|does not exist|Could not find the table/i.test(errText);
    return {
      ok: false,
      status: res.status,
      tableMissing,
      error: tableMissing
        ? 'The receptionist_enquiries table is not yet migrated in Supabase.'
        : `Supabase insert failed (${res.status}).`
    };
  }

  const rows = (await res.json()) as ReceptionistEnquiryRecord[];
  const record = Array.isArray(rows) ? rows[0] : (rows as unknown as ReceptionistEnquiryRecord);
  return {
    ok: true,
    record,
    deduplicated: false,
    attributionPersisted: willPersistAttribution,
    attributionStatus
  };
}

export async function listEnquiriesFromSupabaseRest(
  env: ReceptionistRuntimeEnv
): Promise<{ ok: true; enquiries: ReceptionistEnquiryRecord[] } | { ok: false; tableMissing?: boolean; unconfigured?: boolean; error: string }> {
  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return {
      ok: false,
      unconfigured: true,
      error: 'Supabase server credentials are not configured.'
    };
  }

  const res = await fetch(
    `${cfg.url}/rest/v1/receptionist_enquiries?select=*&order=created_at.desc&limit=250`,
    {
      method: 'GET',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey)
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const tableMissing =
      res.status === 404 || /42P01|PGRST205|does not exist|Could not find the table/i.test(errText);
    return {
      ok: false,
      tableMissing,
      error: tableMissing
        ? 'Run migration 20261125_ai_receptionist_enquiries.sql in Supabase to enable permanent enquiry storage.'
        : `Failed to fetch receptionist enquiries (${res.status}).`
    };
  }

  const rows = (await res.json()) as ReceptionistEnquiryRecord[];
  return { ok: true, enquiries: Array.isArray(rows) ? rows : [] };
}

export async function updateEnquiryInSupabaseRest(
  enquiryId: string,
  updates: {
    lead_status?: ReceptionistLeadStatus;
    follow_up_required?: boolean;
    follow_up_notes?: string | null;
    follow_up_date?: string | null;
  },
  env: ReceptionistRuntimeEnv
): Promise<{ ok: true; record: ReceptionistEnquiryRecord } | { ok: false; status?: number; tableMissing?: boolean; unconfigured?: boolean; error: string }> {
  if (!UUID_REGEX.test(enquiryId)) {
    return { ok: false, status: 400, error: 'Invalid enquiry ID format.' };
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return {
      ok: false,
      unconfigured: true,
      error: 'Supabase server credentials are not configured.'
    };
  }

  const res = await fetch(
    `${cfg.url}/rest/v1/receptionist_enquiries?id=eq.${encodeURIComponent(enquiryId)}`,
    {
      method: 'PATCH',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }),
      body: JSON.stringify({
        ...updates,
        updated_at: new Date().toISOString()
      })
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const tableMissing =
      res.status === 404 || /42P01|PGRST205|does not exist|Could not find the table/i.test(errText);
    return {
      ok: false,
      status: res.status,
      tableMissing,
      error: tableMissing
        ? 'The receptionist_enquiries table is not yet migrated in Supabase.'
        : `Failed to update enquiry (${res.status}).`
    };
  }

  const rows = (await res.json()) as ReceptionistEnquiryRecord[];
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, status: 404, error: 'Enquiry not found.' };
  }
  return { ok: true, record: rows[0] };
}

export async function verifySupabaseAdminBearerToken(
  authHeader: string | null,
  env: ReceptionistRuntimeEnv
): Promise<
  | { ok: true; user: { id: string; email: string }; role: 'superadmin' | 'admin' | 'evaluator' }
  | { ok: false; status: number; error: string }
> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing administrator authentication token.' };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Empty administrator authentication token.' };
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isAuthConfigured || !cfg.isPrivilegedConfigured) {
    return { ok: false, status: 503, error: 'Supabase authentication is not configured.' };
  }

  let userAuthHeaders: Record<string, string>;
  try {
    userAuthHeaders = buildSupabaseUserAuthHeaders(cfg, token);
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired administrator session.' };
  }

  const userRes = await fetch(`${cfg.url}/auth/v1/user`, {
    method: 'GET',
    headers: userAuthHeaders
  });

  if (!userRes.ok) {
    return { ok: false, status: 401, error: 'Invalid or expired administrator session.' };
  }

  const userData = (await userRes.json()) as { id?: string; email?: string };
  if (!userData?.id || !UUID_REGEX.test(userData.id)) {
    return { ok: false, status: 401, error: 'Unable to verify administrator identity.' };
  }

  const roleRes = await fetch(
    `${cfg.url}/rest/v1/creator_admin_users?select=role&authenticated_user_id=eq.${encodeURIComponent(userData.id)}&limit=1`,
    {
      method: 'GET',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey)
    }
  );

  if (!roleRes.ok) {
    return { ok: false, status: 403, error: 'Unable to verify administrator role.' };
  }

  const roleRows = (await roleRes.json()) as Array<{ role?: string }>;
  const role = roleRows?.[0]?.role;
  if (role !== 'superadmin' && role !== 'admin' && role !== 'evaluator') {
    return { ok: false, status: 403, error: 'Administrator privileges are required.' };
  }

  return {
    ok: true,
    user: { id: userData.id, email: userData.email || '' },
    role
  };
}

export function computeEnquiryStats(enquiries: ReceptionistEnquiryRecord[]) {
  let newLeads = 0;
  let followUpRequired = 0;
  let qualifiedOrWon = 0;

  for (const item of enquiries) {
    if (item.lead_status === 'new') newLeads += 1;
    if (item.follow_up_required || item.lead_status === 'follow_up') followUpRequired += 1;
    if (item.lead_status === 'qualified' || item.lead_status === 'won') qualifiedOrWon += 1;
  }

  return {
    total: enquiries.length,
    newLeads,
    followUpRequired,
    qualifiedOrWon
  };
}

export function buildInMemoryEnquiryRecord(
  submission: ReceptionistEnquirySubmissionRequest
): ReceptionistEnquiryRecord {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    reference_code: generateReferenceCode(),
    session_id: submission.sessionId,
    source_mode: submission.sourceMode,
    detected_language: submission.detectedLanguage,
    page_url: submission.pageUrl || '/',
    customer_name: submission.enquiry.customerName,
    business_name: submission.enquiry.businessName || null,
    contact_number: submission.enquiry.contactNumber,
    email: submission.enquiry.email,
    service_required: submission.enquiry.serviceRequired,
    project_description: submission.enquiry.projectDescription,
    budget_range: submission.enquiry.budgetRange || null,
    expected_timeline: submission.enquiry.expectedTimeline || null,
    lead_status: 'new',
    follow_up_required: true,
    follow_up_notes: null,
    follow_up_date: null,
    conversation_history: submission.conversationHistory,
    created_at: now,
    updated_at: now
  };
}

/**
 * Optionally forwards persisted website enquiries/quotations to an external
 * Reception360 webhook endpoint when `RECEPTION360_ENQUIRY_WEBHOOK_URL` is configured.
 * Best-effort and non-blocking so Inbox360 persistence never fails if downstream is unreachable.
 */
export async function forwardEnquiryToReception360IfConfigured(
  record: Pick<
    ReceptionistEnquiryRecord,
    | 'id'
    | 'reference_code'
    | 'session_id'
    | 'source_mode'
    | 'detected_language'
    | 'page_url'
    | 'customer_name'
    | 'business_name'
    | 'contact_number'
    | 'email'
    | 'service_required'
    | 'project_description'
    | 'budget_range'
    | 'expected_timeline'
    | 'created_at'
  >,
  env: ReceptionistRuntimeEnv
): Promise<{ forwarded: boolean; status?: number }> {
  const targetUrl = sanitizePlainText(env.RECEPTION360_ENQUIRY_WEBHOOK_URL, 500);
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return { forwarded: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    const token = sanitizePlainText(env.RECEPTION360_ENQUIRY_WEBHOOK_TOKEN, 500);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        source: 'unikorn360_website',
        event: 'website_quote_enquiry_submitted',
        enquiry: {
          id: record.id,
          referenceCode: record.reference_code,
          sessionId: record.session_id,
          sourceMode: record.source_mode,
          detectedLanguage: record.detected_language,
          pageUrl: record.page_url,
          customerName: record.customer_name,
          businessName: record.business_name,
          contactNumber: record.contact_number,
          email: record.email,
          serviceRequired: record.service_required,
          projectDescription: record.project_description,
          budgetRange: record.budget_range,
          expectedTimeline: record.expected_timeline,
          createdAt: record.created_at
        }
      })
    });

    return { forwarded: res.ok, status: res.status };
  } catch {
    return { forwarded: false };
  } finally {
    clearTimeout(timer);
  }
}

export interface OperationalNotificationResult {
  recorded: boolean;
  duplicate?: boolean;
  status?: number;
  code?: string;
}

/**
 * Records a deduplicated, non-PII Inbox360 operational notification for a persisted enquiry.
 *  - Uses `resolveWorkerSupabaseConfig` and `buildSupabasePrivilegedHeaders` so modern opaque
 *    `sb_secret_...` keys are sent strictly in `apikey` (never `Authorization: Bearer`), while
 *    legacy JWT `service_role` keys continue to include both headers.
 *  - Explicitly checks HTTP status codes and enforces a bounded timeout.
 *  - Treats HTTP 409 (`event_key` unique constraint) as idempotent already-recorded.
 *  - Logs only safe, non-PII diagnostic metadata on failure and never throws, so a successfully
 *    persisted enquiry is never misrepresented as unsaved.
 */
export async function recordInbox360EnquiryNotification(
  input: {
    referenceCode: string;
    serviceRequired: string;
    detectedLanguage: string;
  },
  env: ReceptionistRuntimeEnv,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 3000
): Promise<OperationalNotificationResult> {
  const endpoint = 'POST /rest/v1/inbox360_operational_notifications';
  const correlationId = createSupportCorrelationId('notif');
  const cfg = resolveWorkerSupabaseConfig(env);

  if (!cfg.isPrivilegedConfigured) {
    console.error(
      '[INBOX360_NOTIFICATION_FAILURE]',
      JSON.stringify({
        correlationId,
        endpoint,
        runtime: 'cloudflare_pages',
        projectRef: extractSupabaseProjectRef(cfg.url),
        keyType: classifySupabaseApiKey(cfg.privilegedKey),
        errorCode: 'UNCONFIGURED'
      })
    );
    return { recorded: false, code: 'UNCONFIGURED' };
  }

  let headers: Record<string, string>;
  try {
    headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
      'Content-Type': 'application/json'
    });
  } catch {
    console.error(
      '[INBOX360_NOTIFICATION_FAILURE]',
      JSON.stringify({
        correlationId,
        endpoint,
        runtime: 'cloudflare_pages',
        projectRef: extractSupabaseProjectRef(cfg.url),
        keyType: classifySupabaseApiKey(cfg.privilegedKey),
        errorCode: 'INVALID_PRIVILEGED_KEY'
      })
    );
    return { recorded: false, code: 'INVALID_PRIVILEGED_KEY' };
  }

  const referenceCode = sanitizePlainText(input.referenceCode, 64);
  const serviceRequired = sanitizePlainText(input.serviceRequired, 120) || 'General Enquiry';
  const languageTag = (sanitizePlainText(input.detectedLanguage, 16) || 'en').toUpperCase();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchImpl(`${cfg.url}/rest/v1/inbox360_operational_notifications`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        event_key: `enquiry:${referenceCode}`,
        category: 'new_qualified_enquiry',
        severity: 'info',
        title: `New Qualified Enquiry (${referenceCode})`,
        summary: `Service: ${serviceRequired} (${languageTag})`
      })
    });

    if (res.ok) {
      return { recorded: true, status: res.status };
    }

    if (res.status === 409) {
      const eventKey = `enquiry:${referenceCode}`;
      const rawConflictBody = await res.text().catch(() => '');
      let postgrestCode = '';
      let conflictText = rawConflictBody;
      if (rawConflictBody.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(rawConflictBody) as {
            code?: unknown;
            message?: unknown;
            details?: unknown;
          };
          postgrestCode = typeof parsed.code === 'string' ? parsed.code.trim().toUpperCase() : '';
          conflictText = [parsed.message, parsed.details]
            .filter((part): part is string => typeof part === 'string')
            .join(' ');
        } catch {
          // Treat non-JSON conflict body as unverified unless GET confirms the exact event_key.
        }
      }

      const mentionsEventKeyConstraint =
        postgrestCode === '23505' &&
        (conflictText.includes('event_key') ||
          conflictText.includes('inbox360_operational_notifications_event_key_key'));
      const matchesExactEventKeyInBody = mentionsEventKeyConstraint && conflictText.includes(eventKey);

      let confirmedSameEventKey = matchesExactEventKeyInBody;
      if (!confirmedSameEventKey && postgrestCode === '23505') {
        try {
          const verifyRes = await fetchImpl(
            `${cfg.url}/rest/v1/inbox360_operational_notifications?select=event_key&event_key=eq.${encodeURIComponent(eventKey)}&limit=1`,
            {
              method: 'GET',
              headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey),
              signal: controller.signal
            }
          );
          if (verifyRes.ok) {
            const existingRows = (await verifyRes.json().catch(() => [])) as Array<{
              event_key?: unknown;
            }>;
            confirmedSameEventKey =
              Array.isArray(existingRows) &&
              existingRows.some((row) => row && row.event_key === eventKey);
          }
        } catch {
          confirmedSameEventKey = false;
        }
      }

      if (confirmedSameEventKey) {
        return {
          recorded: true,
          duplicate: true,
          status: 409,
          code: 'DUPLICATE_EVENT_KEY'
        };
      }

      console.error(
        '[INBOX360_NOTIFICATION_FAILURE]',
        JSON.stringify({
          correlationId,
          endpoint,
          runtime: 'cloudflare_pages',
          projectRef: extractSupabaseProjectRef(cfg.url),
          keyType: classifySupabaseApiKey(cfg.privilegedKey),
          httpStatus: 409,
          postgrestCode: postgrestCode || null,
          errorCode: 'NOTIFICATION_CONFLICT_UNVERIFIED'
        })
      );
      return {
        recorded: false,
        status: 409,
        code: 'NOTIFICATION_CONFLICT_UNVERIFIED'
      };
    }

    const failure = await inspectSupabaseRestFailure(res, {
      correlationId,
      endpoint,
      url: cfg.url,
      privilegedKey: cfg.privilegedKey,
      runtime: 'cloudflare_pages'
    });
    logSafeSupabaseDiagnostic(failure.diagnostic);

    const code =
      res.status === 401
        ? 'NOTIFICATION_AUTH_FAILED'
        : res.status === 403
          ? 'NOTIFICATION_PERMISSION_DENIED'
          : res.status === 429
            ? 'NOTIFICATION_RATE_LIMITED'
            : res.status >= 500
              ? 'NOTIFICATION_UPSTREAM_ERROR'
              : 'NOTIFICATION_REJECTED';

    return { recorded: false, status: res.status, code };
  } catch (err) {
    const isTimeout =
      (err instanceof Error && err.name === 'AbortError') ||
      (typeof err === 'object' && err !== null && 'name' in err && (err as { name?: unknown }).name === 'AbortError');
    const errorCode = isTimeout ? 'NOTIFICATION_TIMEOUT' : 'NOTIFICATION_NETWORK_ERROR';
    console.error(
      '[INBOX360_NOTIFICATION_FAILURE]',
      JSON.stringify({
        correlationId,
        endpoint,
        runtime: 'cloudflare_pages',
        projectRef: extractSupabaseProjectRef(cfg.url),
        keyType: classifySupabaseApiKey(cfg.privilegedKey),
        errorCode
      })
    );
    return { recorded: false, code: errorCode };
  } finally {
    clearTimeout(timer);
  }
}
