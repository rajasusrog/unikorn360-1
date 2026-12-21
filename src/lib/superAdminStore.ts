export type WorkspaceType = 'internal_ops' | 'build360_bundle' | 'saas_subscriber';
export type WorkspaceLifecycle = 'provisioning' | 'active' | 'suspended' | 'archived';
export type WorkspaceRole = 'workspace_owner' | 'workspace_admin' | 'workspace_agent';

export interface SuperAdminWorkspace {
  id: string;
  slug: string;
  name: string;
  workspace_type: WorkspaceType;
  lifecycle_status: WorkspaceLifecycle;
  business_profile: {
    contactEmail?: string;
    contactPhone?: string;
    timezone?: string;
    preferredLanguages?: string[];
  };
  created_at: string;
}

export interface SuperAdminMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  status: 'active' | 'suspended';
  created_at: string;
}

export interface SuperAdminChannel {
  id: string;
  workspace_id: string;
  channel_type: 'whatsapp' | 'website_widget';
  waba_id?: string | null;
  phone_number_id?: string | null;
  widget_key?: string | null;
  allowed_origins: string[];
  credential_ref_masked: string | null;
  status: 'active' | 'inactive';
}

export interface SuperAdminAuditEntry {
  id: string;
  workspace_id: string;
  actor_user_id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface SuperAdminUsageSummary {
  workspace_id: string;
  ai_enabled: boolean;
  ai_daily_budget_paise: number;
  ai_spent_paise: number;
  templates_enabled: boolean;
  template_daily_budget_paise: number;
  template_spent_paise: number;
}

export interface SuperAdminState {
  platformAdminUserIds: string[];
  workspaces: SuperAdminWorkspace[];
  members: SuperAdminMember[];
  channels: SuperAdminChannel[];
  usageByWorkspace: SuperAdminUsageSummary[];
  auditLogs: SuperAdminAuditEntry[];
}

export function maskSecretRef(raw: string | null | undefined): string | null {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('CF_SECRET:') || s.startsWith('VAULT:')) {
    return s;
  }
  return s.length <= 4 ? '***' : `***${s.slice(-4)}`;
}

export function isPlatformAdminUser(userId: string | null | undefined, state: SuperAdminState): boolean {
  if (!userId) return false;
  return state.platformAdminUserIds.includes(userId);
}

export function provisionWorkspaceInState(
  state: SuperAdminState,
  actorUserId: string,
  input: {
    slug: string;
    name: string;
    workspaceType: WorkspaceType;
    ownerUserId: string;
    contactEmail?: string;
    contactPhone?: string;
    timezone?: string;
    preferredLanguages?: string[];
    lifecycleStatus?: WorkspaceLifecycle;
  }
): { ok: true; workspace: SuperAdminWorkspace; state: SuperAdminState } | { ok: false; code: string; error: string } {
  if (!isPlatformAdminUser(actorUserId, state)) {
    return { ok: false, code: 'FORBIDDEN_PLATFORM_ADMIN_REQUIRED', error: 'Platform administrator privileges required.' };
  }
  const slug = String(input.slug || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/.test(slug)) {
    return { ok: false, code: 'INVALID_SLUG', error: 'Workspace slug must be 3-64 lowercase alphanumeric/hyphen characters.' };
  }
  if (state.workspaces.some((w) => w.slug === slug)) {
    return { ok: false, code: 'DUPLICATE_SLUG', error: `Workspace slug '${slug}' already exists.` };
  }
  const name = String(input.name || '').trim();
  if (!name) {
    return { ok: false, code: 'INVALID_NAME', error: 'Business name is required.' };
  }
  if (!input.ownerUserId) {
    return { ok: false, code: 'OWNER_REQUIRED', error: 'Initial workspace owner user ID is required.' };
  }

  const now = new Date().toISOString();
  const ws: SuperAdminWorkspace = {
    id: crypto.randomUUID(),
    slug,
    name,
    workspace_type: input.workspaceType,
    lifecycle_status: input.lifecycleStatus || 'provisioning',
    business_profile: {
      contactEmail: input.contactEmail || undefined,
      contactPhone: input.contactPhone || undefined,
      timezone: input.timezone || 'Asia/Kolkata',
      preferredLanguages: input.preferredLanguages?.length ? input.preferredLanguages : ['en']
    },
    created_at: now
  };

  const ownerMember: SuperAdminMember = {
    id: crypto.randomUUID(),
    workspace_id: ws.id,
    user_id: input.ownerUserId,
    role: 'workspace_owner',
    status: 'active',
    created_at: now
  };

  const defaultUsage: SuperAdminUsageSummary = {
    workspace_id: ws.id,
    ai_enabled: false,
    ai_daily_budget_paise: 0,
    ai_spent_paise: 0,
    templates_enabled: false,
    template_daily_budget_paise: 0,
    template_spent_paise: 0
  };

  const audit: SuperAdminAuditEntry = {
    id: crypto.randomUUID(),
    workspace_id: ws.id,
    actor_user_id: actorUserId,
    action: 'workspace_provisioned',
    details: { slug, workspace_type: ws.workspace_type, lifecycle_status: ws.lifecycle_status },
    created_at: now
  };

  return {
    ok: true,
    workspace: ws,
    state: {
      ...state,
      workspaces: [ws, ...state.workspaces],
      members: [ownerMember, ...state.members],
      usageByWorkspace: [defaultUsage, ...state.usageByWorkspace],
      auditLogs: [audit, ...state.auditLogs]
    }
  };
}

export function updateWorkspaceLifecycleInState(
  state: SuperAdminState,
  actorUserId: string,
  workspaceId: string,
  nextStatus: WorkspaceLifecycle
): { ok: true; state: SuperAdminState } | { ok: false; code: string; error: string } {
  if (!isPlatformAdminUser(actorUserId, state)) {
    return { ok: false, code: 'FORBIDDEN_PLATFORM_ADMIN_REQUIRED', error: 'Platform administrator privileges required.' };
  }
  const target = state.workspaces.find((w) => w.id === workspaceId);
  if (!target) {
    return { ok: false, code: 'WORKSPACE_NOT_FOUND', error: 'Workspace not found.' };
  }
  const now = new Date().toISOString();
  return {
    ok: true,
    state: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === workspaceId ? { ...w, lifecycle_status: nextStatus } : w)),
      auditLogs: [
        {
          id: crypto.randomUUID(),
          workspace_id: workspaceId,
          actor_user_id: actorUserId,
          action: 'workspace_lifecycle_updated',
          details: { from: target.lifecycle_status, to: nextStatus },
          created_at: now
        },
        ...state.auditLogs
      ]
    }
  };
}

export function assignOrUpdateMemberInState(
  state: SuperAdminState,
  actorUserId: string,
  input: { workspaceId: string; userId: string; role: WorkspaceRole; status?: 'active' | 'suspended' }
): { ok: true; state: SuperAdminState } | { ok: false; code: string; error: string } {
  if (!isPlatformAdminUser(actorUserId, state)) {
    return { ok: false, code: 'FORBIDDEN_PLATFORM_ADMIN_REQUIRED', error: 'Platform administrator privileges required.' };
  }
  const existing = state.members.find((m) => m.workspace_id === input.workspaceId && m.user_id === input.userId);
  if (existing && existing.role === 'workspace_owner' && (input.role !== 'workspace_owner' || input.status === 'suspended')) {
    const activeOwners = state.members.filter(
      (m) => m.workspace_id === input.workspaceId && m.role === 'workspace_owner' && m.status === 'active'
    );
    if (activeOwners.length <= 1) {
      return { ok: false, code: 'LAST_OWNER_PROTECTED', error: 'Cannot demote or suspend the last active workspace owner.' };
    }
  }
  const now = new Date().toISOString();
  const nextMembers = existing
    ? state.members.map((m) =>
        m.id === existing.id ? { ...m, role: input.role, status: input.status || m.status } : m
      )
    : [
        {
          id: crypto.randomUUID(),
          workspace_id: input.workspaceId,
          user_id: input.userId,
          role: input.role,
          status: input.status || 'active',
          created_at: now
        },
        ...state.members
      ];

  return {
    ok: true,
    state: {
      ...state,
      members: nextMembers,
      auditLogs: [
        {
          id: crypto.randomUUID(),
          workspace_id: input.workspaceId,
          actor_user_id: actorUserId,
          action: existing ? 'member_updated' : 'member_assigned',
          details: { target_user_id: input.userId, role: input.role },
          created_at: now
        },
        ...state.auditLogs
      ]
    }
  };
}

export function revokeMemberInState(
  state: SuperAdminState,
  actorUserId: string,
  workspaceId: string,
  userId: string
): { ok: true; state: SuperAdminState } | { ok: false; code: string; error: string } {
  if (!isPlatformAdminUser(actorUserId, state)) {
    return { ok: false, code: 'FORBIDDEN_PLATFORM_ADMIN_REQUIRED', error: 'Platform administrator privileges required.' };
  }
  const target = state.members.find((m) => m.workspace_id === workspaceId && m.user_id === userId);
  if (!target) {
    return { ok: false, code: 'MEMBER_NOT_FOUND', error: 'Member not found.' };
  }
  if (target.role === 'workspace_owner') {
    const activeOwners = state.members.filter(
      (m) => m.workspace_id === workspaceId && m.role === 'workspace_owner' && m.status === 'active'
    );
    if (activeOwners.length <= 1) {
      return { ok: false, code: 'LAST_OWNER_PROTECTED', error: 'Cannot remove the last active workspace owner.' };
    }
  }
  return {
    ok: true,
    state: {
      ...state,
      members: state.members.filter((m) => m.id !== target.id),
      auditLogs: [
        {
          id: crypto.randomUUID(),
          workspace_id: workspaceId,
          actor_user_id: actorUserId,
          action: 'member_revoked',
          details: { target_user_id: userId, role: target.role },
          created_at: new Date().toISOString()
        },
        ...state.auditLogs
      ]
    }
  };
}

export function upsertChannelInState(
  state: SuperAdminState,
  actorUserId: string,
  input: {
    workspaceId: string;
    channelType: 'whatsapp' | 'website_widget';
    wabaId?: string | null;
    phoneNumberId?: string | null;
    widgetKey?: string | null;
    allowedOrigins?: string[];
    credentialRef?: string | null;
    status?: 'active' | 'inactive';
  }
): { ok: true; channel: SuperAdminChannel; state: SuperAdminState } | { ok: false; code: string; error: string } {
  if (!isPlatformAdminUser(actorUserId, state)) {
    return { ok: false, code: 'FORBIDDEN_PLATFORM_ADMIN_REQUIRED', error: 'Platform administrator privileges required.' };
  }

  if (input.channelType === 'whatsapp') {
    const pid = String(input.phoneNumberId || '').trim();
    if (!pid) return { ok: false, code: 'PHONE_NUMBER_ID_REQUIRED', error: 'WhatsApp Phone Number ID is required.' };
    const conflict = state.channels.find(
      (c) => c.channel_type === 'whatsapp' && c.phone_number_id === pid && c.workspace_id !== input.workspaceId
    );
    if (conflict) {
      return { ok: false, code: 'CHANNEL_HIJACK_BLOCKED', error: 'Phone Number ID is already bound to another workspace.' };
    }
  } else {
    const wk = String(input.widgetKey || '').trim();
    if (!wk) return { ok: false, code: 'WIDGET_KEY_REQUIRED', error: 'Widget key is required.' };
    const conflict = state.channels.find(
      (c) => c.channel_type === 'website_widget' && c.widget_key === wk && c.workspace_id !== input.workspaceId
    );
    if (conflict) {
      return { ok: false, code: 'CHANNEL_HIJACK_BLOCKED', error: 'Widget key is already bound to another workspace.' };
    }
  }

  const ch: SuperAdminChannel = {
    id: crypto.randomUUID(),
    workspace_id: input.workspaceId,
    channel_type: input.channelType,
    waba_id: input.wabaId || null,
    phone_number_id: input.channelType === 'whatsapp' ? String(input.phoneNumberId).trim() : null,
    widget_key: input.channelType === 'website_widget' ? String(input.widgetKey).trim() : null,
    allowed_origins: Array.isArray(input.allowedOrigins) ? input.allowedOrigins.filter(Boolean) : [],
    credential_ref_masked: maskSecretRef(input.credentialRef),
    status: input.status || 'active'
  };

  return {
    ok: true,
    channel: ch,
    state: {
      ...state,
      channels: [ch, ...state.channels],
      auditLogs: [
        {
          id: crypto.randomUUID(),
          workspace_id: input.workspaceId,
          actor_user_id: actorUserId,
          action: 'channel_configured',
          details: { channel_type: ch.channel_type, status: ch.status },
          created_at: new Date().toISOString()
        },
        ...state.auditLogs
      ]
    }
  };
}
