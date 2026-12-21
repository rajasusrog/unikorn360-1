export type PortalRole = 'workspace_owner' | 'workspace_admin' | 'workspace_agent';

export interface ClientCatalogueItem {
  id: string;
  category: string;
  kind: 'service' | 'product' | 'package';
  name: string;
  tier?: 'BASIC' | 'STANDARD' | 'PREMIUM' | 'ULTRA' | 'ELITE';
  description: string;
  setupPriceInr?: number | null;
  recurringPriceInr?: number | null;
  showPrice: boolean;
  available: boolean;
  approvedUrl?: string;
  status: 'draft' | 'published';
}

export interface ClientShowroomConfig {
  welcomeMessage: string;
  quickReplyButtons: Array<{ id: string; title: string }>;
  categories: string[];
  status: 'draft' | 'validated' | 'submitted' | 'approved' | 'live';
}

export interface ClientWorkspaceConfig {
  workspaceId: string;
  slug: string;
  lifecycleStatus: 'provisioning' | 'active' | 'suspended' | 'archived';
  distributionMode: 'internal_ops' | 'build360_bundle' | 'saas_subscriber';
  branding: {
    businessName: string;
    logoUrl: string;
    description: string;
    industry: string;
    contactEmail: string;
    contactPhone: string;
    websiteUrl: string;
    location: string;
    timezone: string;
    businessHours: string;
    supportedLanguages: Array<'en' | 'ta' | 'tanglish'>;
    brandColor: string;
    accentColor: string;
    assistantName: string;
    welcomeMessage: string;
    humanSupportContact: string;
  };
  knowledge: {
    businessKnowledge: string;
    faqs: string;
    approvedInstructions: string;
    tone: 'professional' | 'friendly' | 'concise';
    escalationConditions: string;
    doNotInventRules: string;
    draftVersion: number;
    activeVersion: number;
  };
  catalogue: ClientCatalogueItem[];
  showroom: ClientShowroomConfig;
  qualification: {
    requiredFields: string[];
    assignDefaultTo: string;
    autoEscalateOnHumanRequest: boolean;
  };
  team: Array<{ userId: string; email: string; role: PortalRole; status: 'active' | 'suspended' }>;
  usage: {
    aiRequests: number;
    aiTokens: number;
    aiEstimatedPaise: number;
    templateSpentPaise: number;
    dailyAiBudgetPaise: number;
    dailyTemplateBudgetPaise: number;
  };
  channels: {
    widgetKey: string;
    allowedOrigins: string[];
    whatsappConnected: boolean;
    phoneNumberMasked: string | null;
  };
}

export interface ClientConversation {
  id: string;
  workspaceId: string;
  channel: 'whatsapp' | 'website';
  customerName: string;
  customerHandle: string;
  unreadCount: number;
  humanTakeoverActive: boolean;
  assignedEmployee: string | null;
  qualificationStatus: 'HOT' | 'WARM' | 'COLD' | 'SUPPORT';
  pipelineStatus: 'new_enquiry' | 'service_identified' | 'qualified' | 'consultation_requested' | 'quotation_requested' | 'quotation_sent' | 'won' | 'lost' | 'customer_support';
  lastMessageAt: string;
  internalNotes: string[];
  messages: Array<{ id: string; sender: 'customer' | 'assistant' | 'agent'; text: string; at: string }>;
}

export const SYNTHETIC_CLIENT_FIXTURES: {
  workspaces: ClientWorkspaceConfig[];
  conversations: ClientConversation[];
} = {
  workspaces: [
    {
      workspaceId: '00000000-0000-4000-8000-000000000360',
      slug: 'unikorn360',
      lifecycleStatus: 'active',
      distributionMode: 'internal_ops',
      branding: {
        businessName: 'UNIKORN360 Business Intelligence',
        logoUrl: '',
        description: 'Official UNIKORN360 AI & Digital Systems',
        industry: 'Technology & Consulting',
        contactEmail: 'ops@unikorn360.com',
        contactPhone: '+91 98848 24360',
        websiteUrl: 'https://www.unikorn360.com',
        location: 'Vaniyambadi, TN',
        timezone: 'Asia/Kolkata',
        businessHours: '9:30 AM – 6:30 PM IST',
        supportedLanguages: ['en', 'ta', 'tanglish'],
        brandColor: '#081020',
        accentColor: '#D4AF37',
        assistantName: 'UNIKORN360 Assistant',
        welcomeMessage: 'Welcome to UNIKORN360 Business Intelligence!',
        humanSupportContact: '+91 98848 24360'
      },
      knowledge: {
        businessKnowledge: 'BASIC360 Website Development ₹14,999 + ₹1,999/mo.',
        faqs: 'First assessment meeting is free.',
        approvedInstructions: 'Never invent prices or delivery timelines.',
        tone: 'professional',
        escalationConditions: 'Discount requests, custom scope, or human request',
        doNotInventRules: 'No unapproved package prices or promo commitments.',
        draftVersion: 1,
        activeVersion: 1
      },
      catalogue: [
        { id: 'u-basic360', category: 'BUILD360', kind: 'package', name: 'BASIC360', tier: 'BASIC', description: 'Starter business website', setupPriceInr: 14999, recurringPriceInr: 1999, showPrice: true, available: true, approvedUrl: 'https://www.unikorn360.com/services/websites-software', status: 'published' }
      ],
      showroom: {
        welcomeMessage: 'Welcome to UNIKORN360! Choose an option below.',
        quickReplyButtons: [
          { id: 'nav_explore_services', title: 'Explore Services' },
          { id: 'nav_professional_solutions', title: 'Professionals' },
          { id: 'action_talk_to_human', title: 'Talk to Our Team' }
        ],
        categories: ['BUILD360', 'SECURE360', 'GROW360'],
        status: 'validated'
      },
      qualification: { requiredFields: ['customerName', 'businessName', 'city'], assignDefaultTo: 'Founder Desk', autoEscalateOnHumanRequest: true },
      team: [{ userId: 'u-admin', email: 'ops@unikorn360.com', role: 'workspace_owner', status: 'active' }],
      usage: { aiRequests: 2, aiTokens: 1965, aiEstimatedPaise: 12, templateSpentPaise: 102, dailyAiBudgetPaise: 100, dailyTemplateBudgetPaise: 200 },
      channels: { widgetKey: 'wk_unikorn360_internal', allowedOrigins: ['https://www.unikorn360.com'], whatsappConnected: true, phoneNumberMasked: '+91 ****4360' }
    },
    {
      workspaceId: 'aaaa0000-0000-4000-8000-00000000000a',
      slug: 'client-a-dental',
      lifecycleStatus: 'active',
      distributionMode: 'build360_bundle',
      branding: {
        businessName: 'Alpha Dental Care',
        logoUrl: '',
        description: 'Family & Cosmetic Dentistry (Synthetic Client A)',
        industry: 'Healthcare / Dental',
        contactEmail: 'care@alphadental.example',
        contactPhone: '+91 90000 11111',
        websiteUrl: 'https://alphadental.example',
        location: 'Chennai, TN',
        timezone: 'Asia/Kolkata',
        businessHours: '10:00 AM – 8:00 PM IST',
        supportedLanguages: ['en', 'ta'],
        brandColor: '#0F4C81',
        accentColor: '#38BDF8',
        assistantName: 'Alpha Care Desk',
        welcomeMessage: 'Welcome to Alpha Dental Care! Book a checkup or ask about treatments.',
        humanSupportContact: '+91 90000 11111'
      },
      knowledge: {
        businessKnowledge: 'Routine dental consultation, scaling, and root canal appointments.',
        faqs: 'Open Mon–Sat 10 AM to 8 PM.',
        approvedInstructions: 'Do not give medical diagnoses; refer clinical questions to Dr. Meera.',
        tone: 'friendly',
        escalationConditions: 'Severe pain, emergency, or patient requests dentist callback',
        doNotInventRules: 'Never invent treatment prices or guarantee outcomes.',
        draftVersion: 1,
        activeVersion: 1
      },
      catalogue: [
        { id: 'a-svc-1', category: 'Dental Care', kind: 'service', name: 'Dental Checkup & Scaling', description: '30-minute consultation & cleaning', setupPriceInr: 800, recurringPriceInr: null, showPrice: true, available: true, approvedUrl: 'https://alphadental.example/checkup', status: 'published' },
        { id: 'a-svc-2', category: 'Dental Care', kind: 'service', name: 'Aligner Consultation', description: 'Draft orthodontics assessment', setupPriceInr: null, recurringPriceInr: null, showPrice: false, available: true, status: 'draft' }
      ],
      showroom: {
        welcomeMessage: 'Welcome to Alpha Dental Care! How can we assist you?',
        quickReplyButtons: [
          { id: 'btn_book', title: 'Book Checkup' },
          { id: 'btn_hours', title: 'Clinic Hours' },
          { id: 'btn_human', title: 'Talk to Reception' }
        ],
        categories: ['Dental Care'],
        status: 'draft'
      },
      qualification: { requiredFields: ['customerName', 'city'], assignDefaultTo: 'Front Desk', autoEscalateOnHumanRequest: true },
      team: [
        { userId: 'owner-a', email: 'owner@alphadental.example', role: 'workspace_owner', status: 'active' },
        { userId: 'agent-a', email: 'desk@alphadental.example', role: 'workspace_agent', status: 'active' }
      ],
      usage: { aiRequests: 0, aiTokens: 0, aiEstimatedPaise: 0, templateSpentPaise: 0, dailyAiBudgetPaise: 0, dailyTemplateBudgetPaise: 0 },
      channels: { widgetKey: 'wk_alpha_dental', allowedOrigins: ['http://localhost:4173', 'https://alphadental.example'], whatsappConnected: false, phoneNumberMasked: null }
    },
    {
      workspaceId: 'bbbb0000-0000-4000-8000-00000000000b',
      slug: 'client-b-legal',
      lifecycleStatus: 'active',
      distributionMode: 'saas_subscriber',
      branding: {
        businessName: 'Beta Legal Chambers',
        logoUrl: '',
        description: 'Corporate & Property Legal Advisory (Synthetic Client B)',
        industry: 'Legal Services',
        contactEmail: 'office@betalegal.example',
        contactPhone: '+91 90000 22222',
        websiteUrl: 'https://betalegal.example',
        location: 'Bengaluru, KA',
        timezone: 'Asia/Kolkata',
        businessHours: '10:00 AM – 7:00 PM IST',
        supportedLanguages: ['en'],
        brandColor: '#1E293B',
        accentColor: '#F59E0B',
        assistantName: 'Beta Chambers Desk',
        welcomeMessage: 'Welcome to Beta Legal Chambers. Request a consultation or document review.',
        humanSupportContact: '+91 90000 22222'
      },
      knowledge: {
        businessKnowledge: 'Property title verification and corporate contract drafting.',
        faqs: 'Consultations by appointment.',
        approvedInstructions: 'Do not provide binding legal advice.',
        tone: 'concise',
        escalationConditions: 'Urgent court notice or fee negotiation',
        doNotInventRules: 'Never guarantee legal outcomes.',
        draftVersion: 1,
        activeVersion: 1
      },
      catalogue: [
        { id: 'b-svc-1', category: 'Legal Advisory', kind: 'service', name: 'Property Title Review', description: '30-year EC & deed scrutiny', setupPriceInr: null, recurringPriceInr: null, showPrice: false, available: true, approvedUrl: 'https://betalegal.example/title-review', status: 'published' }
      ],
      showroom: {
        welcomeMessage: 'Welcome to Beta Legal Chambers.',
        quickReplyButtons: [
          { id: 'btn_title', title: 'Title Review' },
          { id: 'btn_consult', title: 'Book Consult' },
          { id: 'btn_team', title: 'Speak to Advocate' }
        ],
        categories: ['Legal Advisory'],
        status: 'draft'
      },
      qualification: { requiredFields: ['customerName', 'businessName'], assignDefaultTo: 'Associate Desk', autoEscalateOnHumanRequest: true },
      team: [{ userId: 'owner-b', email: 'partner@betalegal.example', role: 'workspace_owner', status: 'active' }],
      usage: { aiRequests: 0, aiTokens: 0, aiEstimatedPaise: 0, templateSpentPaise: 0, dailyAiBudgetPaise: 0, dailyTemplateBudgetPaise: 0 },
      channels: { widgetKey: 'wk_beta_legal', allowedOrigins: ['http://localhost:4173', 'https://betalegal.example'], whatsappConnected: false, phoneNumberMasked: null }
    }
  ],
  conversations: [
    {
      id: 'conv-alpha-1',
      workspaceId: 'aaaa0000-0000-4000-8000-00000000000a',
      channel: 'whatsapp',
      customerName: 'Priya S.',
      customerHandle: '+91 ****3210',
      unreadCount: 1,
      humanTakeoverActive: false,
      assignedEmployee: 'desk@alphadental.example',
      qualificationStatus: 'HOT',
      pipelineStatus: 'consultation_requested',
      lastMessageAt: '2026-12-21T10:15:00Z',
      internalNotes: ['Prefers evening slot'],
      messages: [
        { id: 'm1', sender: 'customer', text: 'Hi, need a dental checkup appointment this week.', at: '10:14 AM' },
        { id: 'm2', sender: 'assistant', text: 'Happy to help! Would you prefer an online consultation or clinic visit?', at: '10:15 AM' }
      ]
    },
    {
      id: 'conv-beta-1',
      workspaceId: 'bbbb0000-0000-4000-8000-00000000000b',
      channel: 'website',
      customerName: 'Rohan K.',
      customerHandle: 'Web Visitor',
      unreadCount: 1,
      humanTakeoverActive: false,
      assignedEmployee: null,
      qualificationStatus: 'WARM',
      pipelineStatus: 'service_identified',
      lastMessageAt: '2026-12-21T10:20:00Z',
      internalNotes: [],
      messages: [
        { id: 'm3', sender: 'customer', text: 'Looking for property title review in Bengaluru.', at: '10:20 AM' }
      ]
    }
  ]
};

export function validateShowroomSpec(showroom: ClientShowroomConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!showroom.welcomeMessage.trim() || showroom.welcomeMessage.length > 1024) {
    errors.push('Welcome message must be 1–1024 characters.');
  }
  if (showroom.quickReplyButtons.length > 3) {
    errors.push('WhatsApp quick replies cannot exceed 3 buttons.');
  }
  for (const b of showroom.quickReplyButtons) {
    if (!b.title.trim() || b.title.length > 20) {
      errors.push(`Button '${b.title}' exceeds Meta 20-character limit.`);
    }
  }
  if (showroom.categories.length > 10) {
    errors.push('WhatsApp interactive list cannot exceed 10 rows.');
  }
  return { valid: errors.length === 0, errors };
}

export function generateWidgetInstallSnippet(widgetKey: string, apiOrigin = 'https://inbox360-whatsapp-webhook.raj-asusrog.workers.dev'): string {
  return `<script src="${apiOrigin}/widget.js" data-inbox360-widget="${widgetKey}" async></script>`;
}

export function resolvePublicWidgetConfigFromStore(
  workspaces: ClientWorkspaceConfig[],
  widgetKey: string,
  origin: string
): { ok: true; config: { workspaceId: string; branding: ClientWorkspaceConfig['branding']; catalogue: ClientCatalogueItem[]; showroom: ClientShowroomConfig } } | { ok: false; code: string } {
  const ws = workspaces.find((w) => w.channels.widgetKey === widgetKey);
  if (!ws) return { ok: false, code: 'WIDGET_UNMAPPED' };
  if (ws.lifecycleStatus !== 'active') return { ok: false, code: 'WORKSPACE_INACTIVE' };
  const normalizedOrigin = origin.trim().toLowerCase();
  const allowed = ws.channels.allowedOrigins.map((o) => o.trim().toLowerCase());
  if (!normalizedOrigin || !allowed.includes(normalizedOrigin)) {
    return { ok: false, code: 'ORIGIN_NOT_ALLOWED' };
  }
  return {
    ok: true,
    config: {
      workspaceId: ws.workspaceId,
      branding: ws.branding,
      catalogue: ws.catalogue.filter((c) => c.status === 'published' && c.available),
      showroom: ws.showroom
    }
  };
}

export function mutateWorkspaceTeamMember(
  ws: ClientWorkspaceConfig,
  actorRole: PortalRole,
  action: 'add' | 'remove',
  target: { userId: string; email?: string; role?: PortalRole }
): { ok: true; workspace: ClientWorkspaceConfig } | { ok: false; code: string; error: string } {
  if (!['workspace_owner', 'workspace_admin'].includes(actorRole)) {
    return { ok: false, code: 'FORBIDDEN_ROLE', error: 'Only workspace owners or admins can manage team members.' };
  }
  if (action === 'add') {
    if (target.role === 'workspace_owner' && actorRole !== 'workspace_owner') {
      return { ok: false, code: 'ROLE_ESCALATION_BLOCKED', error: 'Only a workspace owner can assign another owner.' };
    }
    const nextTeam = ws.team.filter((m) => m.userId !== target.userId);
    nextTeam.push({
      userId: target.userId,
      email: target.email || `${target.userId}@workspace.local`,
      role: target.role || 'workspace_agent',
      status: 'active'
    });
    return { ok: true, workspace: { ...ws, team: nextTeam } };
  }
  const existing = ws.team.find((m) => m.userId === target.userId);
  if (!existing) return { ok: false, code: 'NOT_FOUND', error: 'Member not found.' };
  if (existing.role === 'workspace_owner') {
    const activeOwners = ws.team.filter((m) => m.role === 'workspace_owner' && m.status === 'active');
    if (activeOwners.length <= 1) {
      return { ok: false, code: 'LAST_OWNER_PROTECTED', error: 'Cannot remove the last active workspace owner.' };
    }
  }
  return { ok: true, workspace: { ...ws, team: ws.team.filter((m) => m.userId !== target.userId) } };
}
