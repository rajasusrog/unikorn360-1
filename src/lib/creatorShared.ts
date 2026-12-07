/**
 * Shared Creator Network taxonomy, validation, RBAC redaction, and analytics helpers.
 * Zero browser/Node-only dependencies so Cloudflare Pages Functions, Express server.ts,
 * and React frontend stay 100% in sync.
 */

export const CREATOR_DISTRICTS: readonly string[] = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kancheepuram',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Kanniyakumari',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
  'Other State / UT'
];

export const CREATOR_CATEGORIES: readonly string[] = [
  'Food & Culinary',
  'Travel & Staycations',
  'Automotive & Bikes',
  'Fashion & Apparel',
  'Beauty & Skincare',
  'Technology & Gadgets',
  'Education & Career',
  'Fitness & Wellness',
  'Property & Real Estate',
  'Agriculture & Rural Life',
  'Business & MSME',
  'Lifestyle & Vlogging',
  'Entertainment & Comedy',
  'Family & Parenting',
  'Shopping & Retail Deals',
  'Photography & Filmmaking',
  'Product Reviews',
  'Other'
];

export const ALLOWED_CREATOR_STATUSES = [
  'new',
  'pending',
  'reviewing',
  'reviewed',
  'shortlisted',
  'approved',
  'rejected',
  'inactive'
] as const;

export type ValidCreatorStatus = (typeof ALLOWED_CREATOR_STATUSES)[number];

export const ALLOWED_CREATOR_CLASSIFICATIONS = [
  'l1_community',
  'l2_nano',
  'l3_micro',
  'l4_regional',
  'l5_mid_tier',
  'l6_established',
  // Legacy compatibility
  'ugc',
  'nano',
  'micro',
  'mid',
  'macro'
] as const;

export function normalizeCreatorStatusFilter(status?: string | null): string[] | null {
  const clean = String(status || '').trim().toLowerCase();
  if (!clean || clean === 'all') return null;
  if (clean === 'new' || clean === 'pending') return ['new', 'pending'];
  if (clean === 'reviewing' || clean === 'reviewed' || clean === 'under_review') {
    return ['reviewing', 'reviewed'];
  }
  return [clean];
}

export function normalizeCreatorStatusForWrite(status?: string | null): ValidCreatorStatus | null {
  const clean = String(status || '').trim().toLowerCase();
  if (clean === 'under_review') return 'reviewing';
  if ((ALLOWED_CREATOR_STATUSES as readonly string[]).includes(clean)) {
    return clean as ValidCreatorStatus;
  }
  return null;
}

export function parseApproximateCount(raw?: string | null): number {
  if (!raw) return 0;
  const cleaned = String(raw).trim().toLowerCase().replace(/,/g, '');
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(lakhs?|l|[km])?/);
  if (!match) return 0;
  const base = Number.parseFloat(match[1]);
  if (!Number.isFinite(base)) return 0;
  const unit = match[2];
  if (unit === 'm') return Math.round(base * 1_000_000);
  if (unit === 'l' || unit === 'lakh' || unit === 'lakhs') return Math.round(base * 100_000);
  if (unit === 'k') return Math.round(base * 1_000);
  return Math.round(base);
}

export function matchesFollowerRange(
  followerCount?: string | null,
  subscriberCount?: string | null,
  range?: string | null
): boolean {
  if (!range || range === 'all') return true;
  const count = Math.max(
    parseApproximateCount(followerCount),
    parseApproximateCount(subscriberCount)
  );
  if (range === '<10k') return count < 10_000;
  if (range === '10k-50k') return count >= 10_000 && count <= 50_000;
  if (range === '50k-100k') return count >= 50_000 && count <= 100_000;
  if (range === '100k-500k') return count >= 100_000 && count <= 500_000;
  if (range === '500k+') return count >= 500_000;
  return true;
}

export function isFinancialActivityEntry(entry: unknown): boolean {
  if (!entry || typeof entry !== 'object') return false;
  const rec = entry as Record<string, unknown>;
  if (rec.event_type === 'payment_recorded') return true;
  const text = `${String(rec.action || '')} ${String(rec.details || '')}`.toLowerCase();
  return (
    text.includes('payment recorded') ||
    text.includes('payment') ||
    text.includes('paid ') ||
    text.includes('upi') ||
    text.includes('utr:') ||
    text.includes('utr ') ||
    text.includes('inr ') ||
    text.includes('₹')
  );
}

export function projectCreatorRecordForRole<T extends Record<string, any>>(
  app: T,
  role: 'superadmin' | 'admin' | 'evaluator'
): T {
  const clone: Record<string, any> = { ...app };
  delete clone.ip_hash;

  if (role === 'evaluator') {
    delete clone.admin_notes;
    delete clone.payments;
    if (Array.isArray(clone.activity_log)) {
      clone.activity_log = clone.activity_log.filter((entry: unknown) => !isFinancialActivityEntry(entry));
    }
  }
  return clone as T;
}

export interface CreatorAnalyticsStats {
  total: number;
  newCount: number;
  reviewingCount: number;
  shortlistedCount: number;
  approvedCount: number;
  rejectedCount: number;
  inactiveCount: number;
  // Backwards-compatible shorthand fields
  pending: number;
  approved: number;
  shortlisted: number;
  districtCounts: Record<string, number>;
  categoryCounts: Record<string, number>;
  levelCounts: Record<string, number>;
}

export function computeCreatorAnalyticsStats(apps: Array<Record<string, any>>): CreatorAnalyticsStats {
  const newCount = apps.filter(
    (a) => a.application_status === 'new' || a.application_status === 'pending'
  ).length;
  const reviewingCount = apps.filter(
    (a) => a.application_status === 'reviewing' || a.application_status === 'reviewed'
  ).length;
  const shortlistedCount = apps.filter((a) => a.application_status === 'shortlisted').length;
  const approvedCount = apps.filter((a) => a.application_status === 'approved').length;
  const rejectedCount = apps.filter((a) => a.application_status === 'rejected').length;
  const inactiveCount = apps.filter((a) => a.application_status === 'inactive').length;

  const districtCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  const levelCounts: Record<string, number> = {
    l1_community: 0,
    l2_nano: 0,
    l3_micro: 0,
    l4_regional: 0,
    l5_mid_tier: 0,
    l6_established: 0
  };

  for (const app of apps) {
    if (app.district) {
      districtCounts[app.district] = (districtCounts[app.district] || 0) + 1;
    }
    const cls = app.creator_classification;
    if (cls === 'l1_community' || cls === 'ugc') levelCounts.l1_community += 1;
    else if (cls === 'l2_nano' || cls === 'nano') levelCounts.l2_nano += 1;
    else if (cls === 'l3_micro' || cls === 'micro') levelCounts.l3_micro += 1;
    else if (cls === 'l4_regional') levelCounts.l4_regional += 1;
    else if (cls === 'l5_mid_tier' || cls === 'mid') levelCounts.l5_mid_tier += 1;
    else if (cls === 'l6_established' || cls === 'macro') levelCounts.l6_established += 1;

    if (Array.isArray(app.creator_categories)) {
      for (const cat of app.creator_categories) {
        if (typeof cat === 'string' && cat.trim()) {
          categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
        }
      }
    }
  }

  return {
    total: apps.length,
    newCount,
    reviewingCount,
    shortlistedCount,
    approvedCount,
    rejectedCount,
    inactiveCount,
    pending: newCount,
    approved: approvedCount,
    shortlisted: shortlistedCount,
    districtCounts,
    categoryCounts,
    levelCounts
  };
}

export interface PublicCreatorStatusSummary {
  stageKey: 'submitted' | 'under_review' | 'shortlisted' | 'approved' | 'closed' | 'paused';
  stageLabel: string;
  stepIndex: number; // 1 to 4 for progress indicator
  summary: string;
  nextStep: string;
}

export function mapWorkflowStatusToPublicStage(rawStatus?: string | null): PublicCreatorStatusSummary {
  const status = String(rawStatus || 'pending').toLowerCase();
  switch (status) {
    case 'new':
    case 'pending':
      return {
        stageKey: 'submitted',
        stageLabel: 'Application Received',
        stepIndex: 1,
        summary: 'Your creator application is safely logged in the UNIKORN360 Creator Network review queue.',
        nextStep: 'Our creator relations desk will audit your video samples and channel metrics within 3–5 business days.'
      };
    case 'reviewing':
    case 'reviewed':
      return {
        stageKey: 'under_review',
        stageLabel: 'Under Human Evaluation',
        stepIndex: 2,
        summary: 'An authorized UNIKORN360 evaluator is reviewing your presentation style, audio-video quality, and niche fit.',
        nextStep: 'No action is needed from you right now. You will be contacted via WhatsApp or Email once evaluation completes.'
      };
    case 'shortlisted':
      return {
        stageKey: 'shortlisted',
        stageLabel: 'Shortlisted for Brand Pitches',
        stepIndex: 3,
        summary: 'Your profile passed initial quality checks and is shortlisted for upcoming brand campaign rosters.',
        nextStep: 'Keep your WhatsApp and email accessible—we will reach out directly when a matching campaign brief opens.'
      };
    case 'approved':
      return {
        stageKey: 'approved',
        stageLabel: 'Approved Network Creator',
        stepIndex: 4,
        summary: 'Congratulations! You are an approved creator in the private UNIKORN360 Creator Network directory.',
        nextStep: 'We present your profile to verified brand clients matching your district, dialect, and category.'
      };
    case 'inactive':
      return {
        stageKey: 'paused',
        stageLabel: 'Profile Paused',
        stepIndex: 2,
        summary: 'Your creator profile is currently paused in the active campaign roster.',
        nextStep: 'Contact contact.unikorn360@gmail.com with your reference code if you would like to reactivate your profile.'
      };
    case 'rejected':
    default:
      return {
        stageKey: 'closed',
        stageLabel: 'Not Selected This Cycle',
        stepIndex: 2,
        summary: 'Thank you for applying. Your profile was not selected for the current campaign cycle after human review.',
        nextStep: 'You are welcome to refine your video portfolio and reapply in future recruitment windows.'
      };
  }
}

export function normalizeInrDisplay(raw?: string | null, fallback = 'Negotiable'): string {
  const value = String(raw || '').trim();
  if (!value) return fallback;
  if (value.startsWith('₹') || /^inr\b/i.test(value)) {
    return value;
  }
  const rsMatch = value.match(/^rs\.?\s*(.+)$/i);
  if (rsMatch && rsMatch[1]) {
    return `₹${rsMatch[1].trim()}`;
  }
  if (!/\d/.test(value)) {
    return value;
  }
  return `₹${value}`;
}
