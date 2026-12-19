import {
  ReceptionistAdminAssigneeOption,
  ReceptionistAdminConversationDetailResponse,
  ReceptionistAdminConversationsListResponse,
  ReceptionistConversationRecord,
  ReceptionistConversationStatus,
  ReceptionistLanguage,
  ReceptionistMessageRecord,
  ReceptionistMode,
  ReceptionistPersistTurnRequest,
  ReceptionistPersistTurnResponse,
  ReceptionistSessionHydrationMessage,
  ReceptionistSessionHydrationResponse,
  ReceptionistSourceChannel
} from '../types/receptionist';
import {
  normalizeReceptionistChannel,
  normalizeReceptionistLanguage,
  sanitizeConversationMetadata,
  sanitizePlainText
} from './receptionistKnowledge';
import {
  ReceptionistApiError,
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from './receptionistServerCore';
import { buildSupabasePrivilegedHeaders } from './supabaseRestAuth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CONVERSATION_PUBLIC_COLUMNS = [
  'id',
  'session_id',
  'source_channel',
  'source_mode',
  'customer_identifier',
  'detected_language',
  'current_page',
  'conversation_status',
  'assigned_employee',
  'enquiry_id',
  'human_takeover_active',
  'human_takeover_at',
  'human_takeover_by',
  'opted_out',
  'opted_out_at',
  'created_at',
  'updated_at',
  'last_message_at'
].join(',');

const CONVERSATION_INTERNAL_COLUMNS = `${CONVERSATION_PUBLIC_COLUMNS},session_token_hash`;

const MESSAGE_COLUMNS = [
  'id',
  'conversation_id',
  'message_id',
  'sender_type',
  'message_content',
  'message_metadata',
  'ai_model',
  'delivery_status',
  'created_at'
].join(',');

interface StoredMemoryConversation extends ReceptionistConversationRecord {
  session_token_hash: string | null;
}

const memoryConversations = new Map<string, StoredMemoryConversation>();
const memoryMessagesByConversation = new Map<string, ReceptionistMessageRecord[]>();

export function clearPreviewConversationStore(): void {
  memoryConversations.clear();
  memoryMessagesByConversation.clear();
}

function makeConversationKey(
  sessionId: string,
  channel: ReceptionistSourceChannel,
  mode: ReceptionistMode
): string {
  return `${channel}:${mode}:${sessionId}`;
}

export async function hashSessionToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isProductionRuntime(env: ReceptionistRuntimeEnv & { NODE_ENV?: string }): boolean {
  if (typeof env.NODE_ENV === 'string') {
    return env.NODE_ENV === 'production';
  }
  if (typeof process !== 'undefined' && process.env?.NODE_ENV) {
    return process.env.NODE_ENV === 'production';
  }
  return false;
}

function isPreviewFallbackAllowed(env: ReceptionistRuntimeEnv & { NODE_ENV?: string }): boolean {
  if (typeof process !== 'undefined' && process.env?.DISABLE_TEST_MEMORY_FALLBACK === 'true') {
    return false;
  }
  return !isProductionRuntime(env);
}

function stripInternalConversationFields(
  row: StoredMemoryConversation | (ReceptionistConversationRecord & { session_token_hash?: unknown })
): ReceptionistConversationRecord {
  return {
    id: row.id,
    session_id: row.session_id,
    source_channel: normalizeReceptionistChannel(row.source_channel),
    source_mode: row.source_mode === 'demo' ? 'demo' : 'live',
    customer_identifier: row.customer_identifier || null,
    detected_language: normalizeReceptionistLanguage(row.detected_language),
    current_page: row.current_page || '/',
    conversation_status: row.conversation_status || 'active',
    assigned_employee: row.assigned_employee || null,
    enquiry_id: row.enquiry_id || null,
    human_takeover_active: Boolean(row.human_takeover_active),
    human_takeover_at: row.human_takeover_at || null,
    human_takeover_by: row.human_takeover_by || null,
    opted_out: Boolean(row.opted_out),
    opted_out_at: row.opted_out_at || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_message_at: row.last_message_at,
    message_count: row.message_count,
    failed_count: row.failed_count,
    last_message_preview: row.last_message_preview,
    enquiry_reference_code: row.enquiry_reference_code
  };
}

function isMissingRelationResponse(status: number, bodyText: string): boolean {
  return status === 404 || /42P01|PGRST205|does not exist|Could not find the table/i.test(bodyText);
}

export async function persistConversationMessages(
  payload: ReceptionistPersistTurnRequest,
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<ReceptionistPersistTurnResponse> {
  const cfg = resolveWorkerSupabaseConfig(env);
  const tokenHash = await hashSessionToken(payload.sessionToken);
  const nowIso = new Date().toISOString();

  if (!cfg.isPrivilegedConfigured) {
    if (!isPreviewFallbackAllowed(env)) {
      throw new ReceptionistApiError(
        'Supabase server credentials are not configured for conversation storage.',
        503,
        'STORAGE_UNAVAILABLE'
      );
    }
    return persistInMemory(payload, tokenHash, nowIso);
  }

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
    'Content-Type': 'application/json'
  });

  // 1. Lookup existing thread by unique (session_id, source_channel, source_mode)
  const lookupUrl =
    `${cfg.url}/rest/v1/receptionist_conversations` +
    `?select=${CONVERSATION_INTERNAL_COLUMNS}` +
    `&session_id=eq.${encodeURIComponent(payload.sessionId)}` +
    `&source_channel=eq.${encodeURIComponent(payload.sourceChannel)}` +
    `&source_mode=eq.${encodeURIComponent(payload.sourceMode)}` +
    `&limit=1`;

  const existingRes = await fetchImpl(lookupUrl, { method: 'GET', headers });
  if (!existingRes.ok) {
    const errText = await existingRes.text().catch(() => '');
    if (isMissingRelationResponse(existingRes.status, errText) && isPreviewFallbackAllowed(env)) {
      return persistInMemory(payload, tokenHash, nowIso);
    }
    throw new ReceptionistApiError(
      isMissingRelationResponse(existingRes.status, errText)
        ? 'Run migration 20261126_ai_receptionist_conversations.sql to enable conversation storage.'
        : `Failed to query receptionist conversation (${existingRes.status}).`,
      503,
      'MIGRATION_REQUIRED'
    );
  }

  const existingRows = (await existingRes.json().catch(() => [])) as Array<
    ReceptionistConversationRecord & { session_token_hash?: string | null }
  >;
  let conversation = Array.isArray(existingRows) ? existingRows[0] : undefined;

  if (conversation) {
    if (
      conversation.session_token_hash &&
      !timingSafeEqualHex(conversation.session_token_hash, tokenHash)
    ) {
      throw new ReceptionistApiError(
        'Invalid session verification token for this conversation.',
        403,
        'INVALID_SESSION_TOKEN'
      );
    }

    const patchBody: Record<string, unknown> = {
      detected_language: payload.detectedLanguage,
      current_page: payload.currentPage || conversation.current_page || '/',
      updated_at: nowIso
    };
    if (!conversation.session_token_hash) {
      patchBody.session_token_hash = tokenHash;
    }
    if (payload.customerIdentifier && !conversation.customer_identifier) {
      patchBody.customer_identifier = payload.customerIdentifier;
    }

    await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_conversations?id=eq.${encodeURIComponent(conversation.id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify(patchBody)
      }
    );
  } else {
    const insertConvRes = await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_conversations?on_conflict=session_id,source_channel,source_mode`,
      {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'resolution=merge-duplicates,return=representation'
        },
        body: JSON.stringify({
          session_id: payload.sessionId,
          source_channel: payload.sourceChannel,
          source_mode: payload.sourceMode,
          customer_identifier: payload.customerIdentifier || null,
          detected_language: payload.detectedLanguage,
          current_page: payload.currentPage || '/',
          conversation_status: 'active',
          session_token_hash: tokenHash,
          last_message_at: nowIso
        })
      }
    );

    if (!insertConvRes.ok) {
      const errText = await insertConvRes.text().catch(() => '');
      console.error('Supabase conversation insert failed:', insertConvRes.status, sanitizePlainText(errText, 240));
      throw new ReceptionistApiError(
        'Unable to initialize conversation record right now. Please try again shortly.',
        502,
        'CONVERSATION_PERSIST_FAILED'
      );
    }

    const createdRows = (await insertConvRes.json().catch(() => [])) as Array<
      ReceptionistConversationRecord & { session_token_hash?: string | null }
    >;
    conversation = Array.isArray(createdRows) ? createdRows[0] : undefined;
    if (!conversation) {
      throw new ReceptionistApiError(
        'Conversation record could not be initialized.',
        502,
        'CONVERSATION_PERSIST_FAILED'
      );
    }
  }

  // 2. Idempotently insert each message using unique (conversation_id, message_id)
  const savedMessageIds: string[] = [];
  const duplicateSkippedIds: string[] = [];

  for (const msg of payload.messages) {
    const insertMsgRes = await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_messages?on_conflict=conversation_id,message_id`,
      {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'resolution=ignore-duplicates,return=representation'
        },
        body: JSON.stringify({
          conversation_id: conversation.id,
          message_id: msg.messageId,
          sender_type: msg.senderType,
          message_content: msg.messageContent,
          message_metadata: sanitizeConversationMetadata(msg.messageMetadata),
          ai_model: msg.aiModel || null,
          delivery_status:
            msg.deliveryStatus || (msg.senderType === 'customer' ? 'received' : 'delivered')
        })
      }
    );

    if (!insertMsgRes.ok) {
      const errText = await insertMsgRes.text().catch(() => '');
      console.error('Supabase message insert failed:', insertMsgRes.status, sanitizePlainText(errText, 240));
      throw new ReceptionistApiError(
        'Unable to store conversation message right now. Please try again shortly.',
        502,
        'MESSAGE_PERSIST_FAILED'
      );
    }

    const inserted = (await insertMsgRes.json().catch(() => [])) as ReceptionistMessageRecord[];
    if (Array.isArray(inserted) && inserted.length > 0) {
      savedMessageIds.push(msg.messageId);
    } else {
      duplicateSkippedIds.push(msg.messageId);
    }
  }

  if (savedMessageIds.length > 0) {
    await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_conversations?id=eq.${encodeURIComponent(conversation.id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          last_message_at: nowIso,
          updated_at: nowIso
        })
      }
    ).catch(() => {});
  }

  return {
    ok: true,
    conversationId: conversation.id,
    storage: 'supabase',
    savedMessageIds,
    duplicateSkippedIds,
    lastMessageAt: nowIso
  };
}

function persistInMemory(
  payload: ReceptionistPersistTurnRequest,
  tokenHash: string,
  nowIso: string
): ReceptionistPersistTurnResponse {
  const key = makeConversationKey(payload.sessionId, payload.sourceChannel, payload.sourceMode);
  let conv = memoryConversations.get(key);

  if (conv) {
    if (conv.session_token_hash && !timingSafeEqualHex(conv.session_token_hash, tokenHash)) {
      throw new ReceptionistApiError(
        'Invalid session verification token for this conversation.',
        403,
        'INVALID_SESSION_TOKEN'
      );
    }
    if (!conv.session_token_hash) {
      conv.session_token_hash = tokenHash;
    }
    conv.detected_language = payload.detectedLanguage;
    conv.current_page = payload.currentPage || conv.current_page || '/';
    if (payload.customerIdentifier && !conv.customer_identifier) {
      conv.customer_identifier = payload.customerIdentifier;
    }
    conv.updated_at = nowIso;
  } else {
    conv = {
      id: crypto.randomUUID(),
      session_id: payload.sessionId,
      source_channel: payload.sourceChannel,
      source_mode: payload.sourceMode,
      customer_identifier: payload.customerIdentifier || null,
      detected_language: payload.detectedLanguage,
      current_page: payload.currentPage || '/',
      conversation_status: 'active',
      assigned_employee: null,
      enquiry_id: null,
      session_token_hash: tokenHash,
      created_at: nowIso,
      updated_at: nowIso,
      last_message_at: nowIso
    };
    memoryConversations.set(key, conv);
    memoryMessagesByConversation.set(conv.id, []);
  }

  const list = memoryMessagesByConversation.get(conv.id) || [];
  const savedMessageIds: string[] = [];
  const duplicateSkippedIds: string[] = [];

  for (const msg of payload.messages) {
    if (list.some((existing) => existing.message_id === msg.messageId)) {
      duplicateSkippedIds.push(msg.messageId);
      continue;
    }

    const msgTime = new Date().toISOString();
    list.push({
      id: crypto.randomUUID(),
      conversation_id: conv.id,
      message_id: msg.messageId,
      sender_type: msg.senderType,
      message_content: msg.messageContent,
      message_metadata: sanitizeConversationMetadata(msg.messageMetadata),
      ai_model: msg.aiModel || null,
      delivery_status:
        msg.deliveryStatus || (msg.senderType === 'customer' ? 'received' : 'delivered'),
      created_at: msgTime
    });
    conv.last_message_at = msgTime;
    conv.updated_at = msgTime;
    savedMessageIds.push(msg.messageId);
  }

  memoryMessagesByConversation.set(conv.id, list);

  return {
    ok: true,
    conversationId: conv.id,
    storage: 'preview_memory',
    savedMessageIds,
    duplicateSkippedIds,
    lastMessageAt: conv.last_message_at
  };
}

export async function hydrateVisitorSessionMessages(
  params: {
    sessionId: string;
    sessionToken: string;
    sourceChannel: ReceptionistSourceChannel;
    sourceMode: ReceptionistMode;
  },
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<ReceptionistSessionHydrationResponse> {
  const tokenHash = await hashSessionToken(params.sessionToken);
  const cfg = resolveWorkerSupabaseConfig(env);

  if (!cfg.isPrivilegedConfigured) {
    if (!isPreviewFallbackAllowed(env)) {
      throw new ReceptionistApiError(
        'Conversation retrieval service is unavailable.',
        503,
        'STORAGE_UNAVAILABLE'
      );
    }
    return hydrateInMemory(params, tokenHash);
  }

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);

  const convRes = await fetchImpl(
    `${cfg.url}/rest/v1/receptionist_conversations` +
      `?select=${CONVERSATION_INTERNAL_COLUMNS}` +
      `&session_id=eq.${encodeURIComponent(params.sessionId)}` +
      `&source_channel=eq.${encodeURIComponent(params.sourceChannel)}` +
      `&source_mode=eq.${encodeURIComponent(params.sourceMode)}` +
      `&limit=1`,
    { method: 'GET', headers }
  );

  if (!convRes.ok) {
    const errText = await convRes.text().catch(() => '');
    if (isMissingRelationResponse(convRes.status, errText) && isPreviewFallbackAllowed(env)) {
      return hydrateInMemory(params, tokenHash);
    }
    throw new ReceptionistApiError(
      'Unable to restore conversation history right now.',
      503,
      'STORAGE_UNAVAILABLE'
    );
  }

  const convRows = (await convRes.json().catch(() => [])) as Array<
    ReceptionistConversationRecord & { session_token_hash?: string | null }
  >;
  const conv = Array.isArray(convRows) ? convRows[0] : undefined;

  if (!conv) {
    return {
      ok: true,
      found: false,
      storage: 'supabase',
      messages: []
    };
  }

  if (!conv.session_token_hash || !timingSafeEqualHex(conv.session_token_hash, tokenHash)) {
    throw new ReceptionistApiError(
      'Session token does not authorize access to this conversation.',
      403,
      'INVALID_SESSION_TOKEN'
    );
  }

  const msgRes = await fetchImpl(
    `${cfg.url}/rest/v1/receptionist_messages` +
      `?select=${MESSAGE_COLUMNS}` +
      `&conversation_id=eq.${encodeURIComponent(conv.id)}` +
      `&order=created_at.asc&limit=100`,
    { method: 'GET', headers }
  );

  if (!msgRes.ok) {
    throw new ReceptionistApiError('Unable to fetch session messages.', 502, 'STORAGE_UNAVAILABLE');
  }

  const msgRows = (await msgRes.json().catch(() => [])) as ReceptionistMessageRecord[];
  const messages = toHydrationMessages(
    Array.isArray(msgRows) ? msgRows : [],
    conv.source_mode,
    conv.detected_language
  );

  return {
    ok: true,
    found: true,
    conversationId: conv.id,
    detectedLanguage: normalizeReceptionistLanguage(conv.detected_language),
    storage: 'supabase',
    messages
  };
}

function hydrateInMemory(
  params: {
    sessionId: string;
    sourceChannel: ReceptionistSourceChannel;
    sourceMode: ReceptionistMode;
  },
  tokenHash: string
): ReceptionistSessionHydrationResponse {
  const key = makeConversationKey(params.sessionId, params.sourceChannel, params.sourceMode);
  const conv = memoryConversations.get(key);

  if (!conv) {
    return {
      ok: true,
      found: false,
      storage: 'preview_memory',
      messages: []
    };
  }

  if (!conv.session_token_hash || !timingSafeEqualHex(conv.session_token_hash, tokenHash)) {
    throw new ReceptionistApiError(
      'Session token does not authorize access to this conversation.',
      403,
      'INVALID_SESSION_TOKEN'
    );
  }

  const rows = memoryMessagesByConversation.get(conv.id) || [];
  return {
    ok: true,
    found: true,
    conversationId: conv.id,
    detectedLanguage: normalizeReceptionistLanguage(conv.detected_language),
    storage: 'preview_memory',
    messages: toHydrationMessages(rows, conv.source_mode, conv.detected_language)
  };
}

function toHydrationMessages(
  rows: ReceptionistMessageRecord[],
  mode: ReceptionistMode,
  fallbackLang: ReceptionistLanguage
): ReceptionistSessionHydrationMessage[] {
  return rows.map((row) => {
    const meta = sanitizeConversationMetadata(row.message_metadata);
    return {
      id: row.id,
      messageId: row.message_id,
      senderType: row.sender_type,
      content: row.message_content,
      timestamp: row.created_at,
      mode: mode === 'demo' ? 'demo' : 'live',
      language: meta.detectedLanguage || fallbackLang,
      aiModel: row.ai_model || undefined,
      recommendedLinks: meta.recommendedLinks,
      quickActionId: meta.quickActionId,
      suggestEnquiryForm: meta.suggestEnquiryForm
    };
  });
}

export async function linkEnquiryToConversation(
  params: {
    sessionId: string;
    sourceMode: ReceptionistMode;
    enquiryId: string;
    customerName: string;
    contactNumber?: string;
    detectedLanguage?: ReceptionistLanguage;
  },
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const customerIdentifier = params.contactNumber
    ? sanitizePlainText(`${params.customerName} (${params.contactNumber})`, 160)
    : sanitizePlainText(params.customerName, 160);

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    if (!isPreviewFallbackAllowed(env)) return;
    const key = makeConversationKey(params.sessionId, 'website', params.sourceMode);
    const conv = memoryConversations.get(key);
    if (conv) {
      conv.enquiry_id = params.enquiryId;
      conv.customer_identifier = customerIdentifier || conv.customer_identifier;
      if (conv.conversation_status === 'active') {
        conv.conversation_status = 'new';
      }
      if (params.detectedLanguage) {
        conv.detected_language = params.detectedLanguage;
      }
      conv.updated_at = new Date().toISOString();
    }
    return;
  }

  try {
    const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
      'Content-Type': 'application/json'
    });

    const lookupRes = await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_conversations` +
        `?select=id,conversation_status` +
        `&session_id=eq.${encodeURIComponent(params.sessionId)}` +
        `&source_channel=eq.website` +
        `&source_mode=eq.${encodeURIComponent(params.sourceMode)}` +
        `&limit=1`,
      { method: 'GET', headers }
    );
    if (!lookupRes.ok) return;
    const rows = (await lookupRes.json().catch(() => [])) as Array<{
      id: string;
      conversation_status: ReceptionistConversationStatus;
    }>;
    const conv = rows?.[0];
    if (!conv) return;

    const patch: Record<string, unknown> = {
      enquiry_id: params.enquiryId,
      updated_at: new Date().toISOString()
    };
    if (customerIdentifier) patch.customer_identifier = customerIdentifier;
    if (conv.conversation_status === 'active') patch.conversation_status = 'new';
    if (params.detectedLanguage) patch.detected_language = params.detectedLanguage;

    await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_conversations?id=eq.${encodeURIComponent(conv.id)}`,
      {
        method: 'PATCH',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify(patch)
      }
    );
  } catch (err) {
    console.warn('Non-fatal error linking enquiry to conversation:', err);
  }
}

export function computeConversationStats(conversations: ReceptionistConversationRecord[]) {
  let liveThreads = 0;
  let demoThreads = 0;
  let activeOrFollowUp = 0;
  let unassigned = 0;

  for (const item of conversations) {
    if (item.source_mode === 'demo') {
      demoThreads += 1;
    } else {
      liveThreads += 1;
    }
    if (
      item.conversation_status === 'active' ||
      item.conversation_status === 'new' ||
      item.conversation_status === 'follow_up'
    ) {
      activeOrFollowUp += 1;
    }
    if (!item.assigned_employee || !item.assigned_employee.trim()) {
      unassigned += 1;
    }
  }

  return {
    total: conversations.length,
    liveThreads,
    demoThreads,
    activeOrFollowUp,
    unassigned
  };
}

export async function listAdminConversations(
  filters: {
    channel?: string;
    mode?: string;
    status?: string;
    language?: string;
    search?: string;
  },
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<ReceptionistAdminConversationsListResponse> {
  const cfg = resolveWorkerSupabaseConfig(env);

  if (!cfg.isPrivilegedConfigured) {
    if (!isPreviewFallbackAllowed(env)) {
      throw new ReceptionistApiError(
        'Supabase server credentials are not configured.',
        503,
        'STORAGE_UNAVAILABLE'
      );
    }
    return listInMemoryConversations(filters);
  }

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);

  const convRes = await fetchImpl(
    `${cfg.url}/rest/v1/receptionist_conversations?select=${CONVERSATION_PUBLIC_COLUMNS}&order=last_message_at.desc&limit=250`,
    { method: 'GET', headers }
  );

  if (!convRes.ok) {
    const errText = await convRes.text().catch(() => '');
    if (isMissingRelationResponse(convRes.status, errText) && isPreviewFallbackAllowed(env)) {
      return listInMemoryConversations(filters, 'Run migration 20261126_ai_receptionist_conversations.sql in Supabase to enable permanent CRM conversation storage.');
    }
    throw new ReceptionistApiError(
      isMissingRelationResponse(convRes.status, errText)
        ? 'Run migration 20261126_ai_receptionist_conversations.sql in Supabase to enable permanent CRM conversation storage.'
        : `Failed to load receptionist conversations (${convRes.status}).`,
      isMissingRelationResponse(convRes.status, errText) ? 503 : 500,
      isMissingRelationResponse(convRes.status, errText) ? 'MIGRATION_REQUIRED' : 'STORAGE_UNAVAILABLE'
    );
  }

  const convRows = (await convRes.json().catch(() => [])) as ReceptionistConversationRecord[];
  const safeConvs = (Array.isArray(convRows) ? convRows : []).map((c) =>
    stripInternalConversationFields(c)
  );

  // Fetch recent messages for counts/previews/search + admin assignees + linked enquiry codes cleanly
  const [msgRes, assigneeRes, enquiryRes] = await Promise.all([
    fetchImpl(
      `${cfg.url}/rest/v1/receptionist_messages?select=conversation_id,message_content,sender_type,delivery_status,created_at&order=created_at.desc&limit=1000`,
      { method: 'GET', headers }
    ).catch(() => null),
    fetchImpl(
      `${cfg.url}/rest/v1/creator_admin_users?select=email,role&order=role.asc`,
      { method: 'GET', headers }
    ).catch(() => null),
    fetchImpl(
      `${cfg.url}/rest/v1/receptionist_enquiries?select=id,reference_code&limit=250`,
      { method: 'GET', headers }
    ).catch(() => null)
  ]);

  const msgSummary = new Map<
    string,
    { count: number; failedCount: number; latestPreview: string | null; textBlob: string }
  >();
  if (msgRes && msgRes.ok) {
    const msgRows = (await msgRes.json().catch(() => [])) as Array<{
      conversation_id: string;
      message_content: string;
      delivery_status?: string;
    }>;
    if (Array.isArray(msgRows)) {
      for (const m of msgRows) {
        const entry = msgSummary.get(m.conversation_id) || {
          count: 0,
          failedCount: 0,
          latestPreview: m.message_content || null,
          textBlob: ''
        };
        entry.count += 1;
        if (m.delivery_status === 'failed') {
          entry.failedCount += 1;
        }
        if (!entry.latestPreview && m.message_content) {
          entry.latestPreview = m.message_content;
        }
        if (entry.textBlob.length < 3000 && m.message_content) {
          entry.textBlob += ` ${m.message_content}`;
        }
        msgSummary.set(m.conversation_id, entry);
      }
    }
  }

  const enquiryCodeById = new Map<string, string>();
  if (enquiryRes && enquiryRes.ok) {
    const eqRows = (await enquiryRes.json().catch(() => [])) as Array<{
      id: string;
      reference_code: string;
    }>;
    if (Array.isArray(eqRows)) {
      for (const e of eqRows) {
        enquiryCodeById.set(e.id, e.reference_code);
      }
    }
  }

  const assignees: ReceptionistAdminAssigneeOption[] = [];
  if (assigneeRes && assigneeRes.ok) {
    const userRows = (await assigneeRes.json().catch(() => [])) as Array<{
      email?: string;
      role?: string;
    }>;
    if (Array.isArray(userRows)) {
      for (const u of userRows) {
        if (
          u.email &&
          (u.role === 'superadmin' || u.role === 'admin' || u.role === 'evaluator')
        ) {
          assignees.push({ email: u.email, role: u.role });
        }
      }
    }
  }

  const enriched = safeConvs.map((conv) => {
    const summary = msgSummary.get(conv.id);
    return {
      ...conv,
      message_count: summary?.count ?? 0,
      failed_count: summary?.failedCount ?? 0,
      last_message_preview: summary?.latestPreview ?? null,
      enquiry_reference_code: conv.enquiry_id ? enquiryCodeById.get(conv.enquiry_id) || null : null
    };
  });

  const filtered = filterConversationsList(enriched, filters, (id) => msgSummary.get(id)?.textBlob || '');

  return {
    conversations: filtered,
    assignees,
    storage: 'supabase',
    stats: computeConversationStats(enriched)
  };
}

function listInMemoryConversations(
  filters: {
    channel?: string;
    mode?: string;
    status?: string;
    language?: string;
    search?: string;
  },
  notice?: string
): ReceptionistAdminConversationsListResponse {
  const all = Array.from(memoryConversations.values())
    .sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime())
    .map((conv) => {
      const msgs = memoryMessagesByConversation.get(conv.id) || [];
      const lastMsg = msgs[msgs.length - 1];
      const failedCount = msgs.filter((m) => m.delivery_status === 'failed').length;
      return {
        ...stripInternalConversationFields(conv),
        message_count: msgs.length,
        failed_count: failedCount,
        last_message_preview: lastMsg?.message_content || null
      };
    });

  const filtered = filterConversationsList(all, filters, (id) => {
    const msgs = memoryMessagesByConversation.get(id) || [];
    return msgs.map((m) => m.message_content).join(' ');
  });

  return {
    conversations: filtered,
    assignees: [
      { email: 'superadmin@unikorn360.com', role: 'superadmin' },
      { email: 'operations@unikorn360.com', role: 'admin' }
    ],
    storage: 'preview_memory',
    notice,
    stats: computeConversationStats(all)
  };
}

function filterConversationsList(
  list: ReceptionistConversationRecord[],
  filters: {
    channel?: string;
    mode?: string;
    status?: string;
    language?: string;
    search?: string;
  },
  getMessageTextBlob: (conversationId: string) => string
): ReceptionistConversationRecord[] {
  const q = sanitizePlainText(filters.search, 160).toLowerCase();

  return list.filter((conv) => {
    if (filters.channel && filters.channel !== 'all' && conv.source_channel !== filters.channel) {
      return false;
    }
    if (filters.mode && filters.mode !== 'all' && conv.source_mode !== filters.mode) {
      return false;
    }
    if (filters.status && filters.status !== 'all' && conv.conversation_status !== filters.status) {
      return false;
    }
    if (filters.language && filters.language !== 'all' && conv.detected_language !== filters.language) {
      return false;
    }
    if (q) {
      const haystack = [
        conv.customer_identifier || '',
        conv.session_id,
        conv.assigned_employee || '',
        conv.current_page || '',
        conv.enquiry_reference_code || '',
        conv.last_message_preview || '',
        getMessageTextBlob(conv.id)
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    }
    return true;
  });
}

export async function getAdminConversationDetail(
  conversationId: string,
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<ReceptionistAdminConversationDetailResponse> {
  if (!UUID_REGEX.test(conversationId)) {
    throw new ReceptionistApiError('Invalid conversation ID format.', 400, 'VALIDATION_ERROR');
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    if (!isPreviewFallbackAllowed(env)) {
      throw new ReceptionistApiError('Supabase credentials are not configured.', 503, 'STORAGE_UNAVAILABLE');
    }
    const found = Array.from(memoryConversations.values()).find((c) => c.id === conversationId);
    if (!found) {
      throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
    }
    return {
      conversation: stripInternalConversationFields(found),
      messages: [...(memoryMessagesByConversation.get(found.id) || [])],
      storage: 'preview_memory'
    };
  }

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);

  const [convRes, msgRes] = await Promise.all([
    fetchImpl(
      `${cfg.url}/rest/v1/receptionist_conversations?select=${CONVERSATION_PUBLIC_COLUMNS}&id=eq.${encodeURIComponent(conversationId)}&limit=1`,
      { method: 'GET', headers }
    ),
    fetchImpl(
      `${cfg.url}/rest/v1/receptionist_messages?select=${MESSAGE_COLUMNS}&conversation_id=eq.${encodeURIComponent(conversationId)}&order=created_at.asc&limit=250`,
      { method: 'GET', headers }
    )
  ]);

  if (!convRes.ok) {
    const errText = await convRes.text().catch(() => '');
    if (isMissingRelationResponse(convRes.status, errText) && isPreviewFallbackAllowed(env)) {
      const found = Array.from(memoryConversations.values()).find((c) => c.id === conversationId);
      if (!found) throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
      return {
        conversation: stripInternalConversationFields(found),
        messages: [...(memoryMessagesByConversation.get(found.id) || [])],
        storage: 'preview_memory'
      };
    }
    throw new ReceptionistApiError('Failed to fetch conversation details.', 500, 'STORAGE_UNAVAILABLE');
  }

  const convRows = (await convRes.json().catch(() => [])) as ReceptionistConversationRecord[];
  const conv = convRows?.[0];
  if (!conv) {
    throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
  }

  const msgRows = msgRes.ok
    ? ((await msgRes.json().catch(() => [])) as ReceptionistMessageRecord[])
    : [];

  return {
    conversation: {
      ...stripInternalConversationFields(conv),
      message_count: Array.isArray(msgRows) ? msgRows.length : 0
    },
    messages: Array.isArray(msgRows) ? msgRows : [],
    storage: 'supabase'
  };
}

export async function updateAdminConversation(
  conversationId: string,
  updates: {
    conversation_status?: ReceptionistConversationStatus;
    assigned_employee?: string | null;
    human_takeover_active?: boolean;
    acting_employee?: string | null;
  },
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<ReceptionistConversationRecord> {
  if (!UUID_REGEX.test(conversationId)) {
    throw new ReceptionistApiError('Invalid conversation ID format.', 400, 'VALIDATION_ERROR');
  }

  const nowIso = new Date().toISOString();
  const dbUpdates: Record<string, unknown> = {
    updated_at: nowIso
  };
  if (updates.conversation_status !== undefined) {
    dbUpdates.conversation_status = updates.conversation_status;
  }
  if (updates.assigned_employee !== undefined) {
    dbUpdates.assigned_employee = updates.assigned_employee;
  }
  if (updates.human_takeover_active !== undefined) {
    dbUpdates.human_takeover_active = updates.human_takeover_active;
    dbUpdates.human_takeover_at = updates.human_takeover_active ? nowIso : null;
    dbUpdates.human_takeover_by = updates.human_takeover_active
      ? updates.acting_employee || null
      : null;
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    if (!isPreviewFallbackAllowed(env)) {
      throw new ReceptionistApiError('Supabase credentials are not configured.', 503, 'STORAGE_UNAVAILABLE');
    }
    const found = Array.from(memoryConversations.values()).find((c) => c.id === conversationId);
    if (!found) {
      throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
    }
    if (updates.conversation_status !== undefined) {
      found.conversation_status = updates.conversation_status;
    }
    if (updates.assigned_employee !== undefined) {
      found.assigned_employee = updates.assigned_employee;
    }
    if (updates.human_takeover_active !== undefined) {
      found.human_takeover_active = updates.human_takeover_active;
      found.human_takeover_at = updates.human_takeover_active ? nowIso : null;
      found.human_takeover_by = updates.human_takeover_active
        ? updates.acting_employee || null
        : null;
    }
    found.updated_at = nowIso;
    return stripInternalConversationFields(found);
  }

  const res = await fetchImpl(
    `${cfg.url}/rest/v1/receptionist_conversations?id=eq.${encodeURIComponent(conversationId)}&select=${CONVERSATION_PUBLIC_COLUMNS}`,
    {
      method: 'PATCH',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }),
      body: JSON.stringify(dbUpdates)
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (isMissingRelationResponse(res.status, errText) && isPreviewFallbackAllowed(env)) {
      const found = Array.from(memoryConversations.values()).find((c) => c.id === conversationId);
      if (!found) throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
      if (updates.conversation_status !== undefined) {
        found.conversation_status = updates.conversation_status;
      }
      if (updates.assigned_employee !== undefined) {
        found.assigned_employee = updates.assigned_employee;
      }
      if (updates.human_takeover_active !== undefined) {
        found.human_takeover_active = updates.human_takeover_active;
        found.human_takeover_at = updates.human_takeover_active ? nowIso : null;
        found.human_takeover_by = updates.human_takeover_active
          ? updates.acting_employee || null
          : null;
      }
      found.updated_at = nowIso;
      return stripInternalConversationFields(found);
    }
    throw new ReceptionistApiError('Failed to update conversation.', res.status || 500, 'UPDATE_FAILED');
  }

  const rows = (await res.json().catch(() => [])) as ReceptionistConversationRecord[];
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
  }

  const updatedConv = stripInternalConversationFields(rows[0]);
  if (updates.human_takeover_active === true) {
    await fetchImpl(`${cfg.url}/rest/v1/inbox360_operational_notifications`, {
      method: 'POST',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        event_key: `handover:${updatedConv.id}:${updatedConv.human_takeover_at || nowIso}`,
        category: 'human_handover',
        severity: 'warning',
        conversation_id: updatedConv.id,
        title: 'Human Handover Activated',
        summary: `AI paused for ${updatedConv.source_channel} thread by ${updates.acting_employee || 'staff'}.`
      })
    }).catch(() => {});
  }

  return updatedConv;
}

export interface Inbox360OperationalOverview {
  expenditure: {
    aiEnabled: boolean;
    activeModel: string;
    usageDate: string;
    dailyBudgetPaise: number;
    dailyCostPaise: number;
    reservedCostPaise: number;
    remainingDailyPaise: number;
    monthlyBudgetPaise: number;
  };
  notifications: Array<{
    id: string;
    event_key: string;
    category: string;
    severity: string;
    conversation_id: string | null;
    title: string;
    summary: string;
    acknowledged: boolean;
    created_at: string;
  }>;
}

export async function getAdminOperationalOverview(
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string },
  fetchImpl: typeof fetch = fetch
): Promise<Inbox360OperationalOverview> {
  const istDate = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    return {
      expenditure: {
        aiEnabled: false,
        activeModel: 'gemini-3.5-flash-lite',
        usageDate: istDate,
        dailyBudgetPaise: 5000,
        dailyCostPaise: 0,
        reservedCostPaise: 0,
        remainingDailyPaise: 5000,
        monthlyBudgetPaise: 50000
      },
      notifications: []
    };
  }

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);
  const [policyRes, usageRes, notifRes] = await Promise.all([
    fetchImpl(`${cfg.url}/rest/v1/inbox360_ai_spend_policy?select=*&id=eq.default&limit=1`, { method: 'GET', headers }),
    fetchImpl(`${cfg.url}/rest/v1/inbox360_ai_usage_daily?select=*&usage_date=eq.${istDate}&limit=1`, { method: 'GET', headers }),
    fetchImpl(`${cfg.url}/rest/v1/inbox360_operational_notifications?select=*&order=created_at.desc&limit=20`, { method: 'GET', headers })
  ]);

  const policyRows = policyRes.ok ? ((await policyRes.json().catch(() => [])) as Array<Record<string, unknown>>) : [];
  const usageRows = usageRes.ok ? ((await usageRes.json().catch(() => [])) as Array<Record<string, unknown>>) : [];
  const notifRows = notifRes.ok ? ((await notifRes.json().catch(() => [])) as Inbox360OperationalOverview['notifications']) : [];

  const policy = policyRows[0] || {};
  const usage = usageRows[0] || {};
  const dailyBudgetPaise = Number(policy.daily_budget_paise ?? 5000);
  const dailyCostPaise = Number(usage.estimated_cost_paise ?? 0);
  const reservedCostPaise = Number(usage.reserved_cost_paise ?? 0);

  return {
    expenditure: {
      aiEnabled: Boolean(policy.ai_enabled),
      activeModel: String(policy.active_model || 'gemini-3.5-flash-lite'),
      usageDate: istDate,
      dailyBudgetPaise,
      dailyCostPaise,
      reservedCostPaise,
      remainingDailyPaise: Math.max(0, dailyBudgetPaise - dailyCostPaise - reservedCostPaise),
      monthlyBudgetPaise: Number(policy.monthly_budget_paise ?? 50000)
    },
    notifications: Array.isArray(notifRows) ? notifRows : []
  };
}

export async function acknowledgeOperationalNotification(
  notificationId: string,
  actingEmployee: string,
  env: ReceptionistRuntimeEnv,
  fetchImpl: typeof fetch = fetch
): Promise<{ acknowledged: boolean }> {
  if (!UUID_REGEX.test(notificationId)) {
    throw new ReceptionistApiError('Invalid notification ID.', 400, 'VALIDATION_ERROR');
  }
  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    throw new ReceptionistApiError('Supabase credentials are not configured.', 503, 'STORAGE_UNAVAILABLE');
  }
  const res = await fetchImpl(
    `${cfg.url}/rest/v1/inbox360_operational_notifications?id=eq.${encodeURIComponent(notificationId)}`,
    {
      method: 'PATCH',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        acknowledged: true,
        acknowledged_by: actingEmployee,
        acknowledged_at: new Date().toISOString()
      })
    }
  );
  if (!res.ok) {
    throw new ReceptionistApiError('Failed to acknowledge notification.', res.status || 500, 'UPDATE_FAILED');
  }
  return { acknowledged: true };
}

const DEFAULT_WORKER_WHATSAPP_SEND_URL =
  'https://inbox360-whatsapp-webhook.raj-asusrog.workers.dev/api/whatsapp/send';

export async function sendAdminManualReply(
  input: {
    conversationId: string;
    messageContent: string;
    actingEmployee: string;
    clientMessageId?: string;
    richMessage?: Record<string, unknown> | null;
  },
  env: ReceptionistRuntimeEnv & { NODE_ENV?: string; WHATSAPP_SEND_UPSTREAM_URL?: string },
  fetchImpl: typeof fetch = fetch
): Promise<{
  message: ReceptionistMessageRecord;
  deliveryOutcome: 'sent' | 'failed' | 'pending';
  errorCode?: string;
  errorMessage?: string;
}> {
  if (!UUID_REGEX.test(input.conversationId)) {
    throw new ReceptionistApiError('Invalid conversation ID format.', 400, 'VALIDATION_ERROR');
  }
  const richMessage =
    input.richMessage && typeof input.richMessage === 'object' ? input.richMessage : null;
  if (richMessage && richMessage.type === 'media') {
    const mime = String(richMessage.mimeType || '').toLowerCase();
    const mediaType = String(richMessage.mediaType || '').toLowerCase();
    if (mediaType === 'image' && mime && mime !== 'image/jpeg' && mime !== 'image/png') {
      throw new ReceptionistApiError(
        'WhatsApp image messages require JPEG (image/jpeg) or PNG (image/png).',
        400,
        'UNSUPPORTED_MIME_TYPE'
      );
    }
  }
  const cleanText = sanitizePlainText(input.messageContent, 4096);
  if (!cleanText) {
    throw new ReceptionistApiError('Reply message cannot be empty.', 400, 'VALIDATION_ERROR');
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  if (!cfg.isPrivilegedConfigured) {
    throw new ReceptionistApiError('Supabase credentials are not configured.', 503, 'STORAGE_UNAVAILABLE');
  }

  const headers = buildSupabasePrivilegedHeaders(cfg.privilegedKey);
  const convRes = await fetchImpl(
    `${cfg.url}/rest/v1/receptionist_conversations?select=${CONVERSATION_PUBLIC_COLUMNS}&id=eq.${encodeURIComponent(input.conversationId)}&limit=1`,
    { method: 'GET', headers }
  );
  if (!convRes.ok) {
    throw new ReceptionistApiError('Failed to load conversation.', 500, 'STORAGE_UNAVAILABLE');
  }
  const convRows = (await convRes.json().catch(() => [])) as ReceptionistConversationRecord[];
  const conv = convRows?.[0];
  if (!conv) {
    throw new ReceptionistApiError('Conversation not found.', 404, 'NOT_FOUND');
  }
  if (conv.opted_out) {
    throw new ReceptionistApiError(
      'Customer has opted out (STOP) and cannot receive outbound messages.',
      403,
      'CUSTOMER_OPTED_OUT'
    );
  }

  const msgId = input.clientMessageId || `agt_${crypto.randomUUID()}`;
  const isWhatsApp = conv.source_channel === 'whatsapp';
  const initialStatus = isWhatsApp ? 'pending' : 'sent';

  const insertRes = await fetchImpl(`${cfg.url}/rest/v1/receptionist_messages`, {
    method: 'POST',
    headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    }),
    body: JSON.stringify({
      conversation_id: conv.id,
      message_id: msgId,
      sender_type: 'agent',
      message_content: cleanText,
      message_metadata: {
        actingEmployee: input.actingEmployee,
        channel: conv.source_channel,
        ...(richMessage ? { richMessageType: String(richMessage.type || 'unknown') } : {})
      },
      delivery_status: initialStatus
    })
  });

  if (!insertRes.ok) {
    throw new ReceptionistApiError('Failed to persist manual reply.', 500, 'STORAGE_UNAVAILABLE');
  }
  const insertedRows = (await insertRes.json().catch(() => [])) as ReceptionistMessageRecord[];
  let savedMsg = insertedRows[0];

  if (!isWhatsApp) {
    return { message: savedMsg, deliveryOutcome: 'sent' };
  }

  const gatewaySecret = (env.RECEPTIONIST_GATEWAY_SECRET || '').trim();
  if (!gatewaySecret) {
    await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_messages?id=eq.${encodeURIComponent(savedMsg.id)}`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          delivery_status: 'failed',
          message_metadata: {
            actingEmployee: input.actingEmployee,
            errorCode: 'MISSING_GATEWAY_SECRET',
            errorMessage: 'WhatsApp dispatch gateway secret is not configured.'
          }
        })
      }
    );
    throw new ReceptionistApiError(
      'WhatsApp dispatch gateway secret is not configured.',
      503,
      'OUTBOUND_DISABLED'
    );
  }

  const waMatch = conv.session_id.match(/^rec-wa-[^-]+-(\d{8,16})$/);
  const recipientPhone = waMatch?.[1] || (conv.customer_identifier || '').replace(/\D/g, '');
  const sendUrl = (env.WHATSAPP_SEND_UPSTREAM_URL || '').trim() || DEFAULT_WORKER_WHATSAPP_SEND_URL;

  const sendRes = await fetchImpl(sendUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Unikorn-Gateway-Token': gatewaySecret
    },
    body: JSON.stringify({
      conversationId: conv.id,
      recipientPhone,
      text: cleanText,
      ...(richMessage ? { richMessage } : {})
    })
  });

  const sendData = (await sendRes.json().catch(() => ({}))) as {
    ok?: boolean;
    providerMessageId?: string;
    httpStatus?: number | null;
    code?: string;
    errorSubcode?: string | null;
    errorDetails?: string | null;
    fbtraceId?: string | null;
    error?: string;
  };

  if (!sendRes.ok || !sendData.ok) {
    const patchRes = await fetchImpl(
      `${cfg.url}/rest/v1/receptionist_messages?id=eq.${encodeURIComponent(savedMsg.id)}&select=${MESSAGE_COLUMNS}`,
      {
        method: 'PATCH',
        headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        }),
        body: JSON.stringify({
          delivery_status: 'failed',
          message_metadata: {
            actingEmployee: input.actingEmployee,
            httpStatus: sendData.httpStatus ?? sendRes.status,
            errorCode: sendData.code || `HTTP_${sendRes.status}`,
            errorSubcode: sendData.errorSubcode ?? null,
            errorDetails: sendData.errorDetails ?? null,
            fbtraceId: sendData.fbtraceId ?? null,
            errorMessage: sendData.error || 'WhatsApp dispatch failed.'
          }
        })
      }
    );
    const patched = patchRes.ok ? ((await patchRes.json().catch(() => [])) as ReceptionistMessageRecord[]) : [];
    if (patched[0]) savedMsg = patched[0];
    return {
      message: savedMsg,
      deliveryOutcome: 'failed',
      errorCode: sendData.code || `HTTP_${sendRes.status}`,
      errorMessage: sendData.error || 'WhatsApp dispatch failed.'
    };
  }

  const okPatch = await fetchImpl(
    `${cfg.url}/rest/v1/receptionist_messages?id=eq.${encodeURIComponent(savedMsg.id)}&select=${MESSAGE_COLUMNS}`,
    {
      method: 'PATCH',
      headers: buildSupabasePrivilegedHeaders(cfg.privilegedKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation'
      }),
      body: JSON.stringify({
        delivery_status: 'sent',
        message_metadata: {
          actingEmployee: input.actingEmployee,
          providerMessageId: sendData.providerMessageId || null
        }
      })
    }
  );
  const okRows = okPatch.ok ? ((await okPatch.json().catch(() => [])) as ReceptionistMessageRecord[]) : [];
  if (okRows[0]) savedMsg = okRows[0];
  return { message: savedMsg, deliveryOutcome: 'sent' };
}
