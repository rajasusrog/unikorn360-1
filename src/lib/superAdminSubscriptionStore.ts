export type SubscriptionStatus =
  | 'draft'
  | 'pending_activation'
  | 'active_promotional'
  | 'active_paid'
  | 'renewal_due'
  | 'grace_period'
  | 'past_due'
  | 'expired'
  | 'suspended'
  | 'cancelled'
  | 'closed';

export interface SubscriptionPlanRecord {
  id: string;
  plan_code: string;
  version: number;
  name: string;
  plan_category: 'internal_ops' | 'build360_bundle' | 'saas_subscriber';
  billing_interval: 'internal' | 'promotional' | 'monthly' | 'annual';
  currency: string;
  setup_fee_paise: number;
  recurring_price_paise: number;
  promo_duration_months: number | null;
  is_commercial_approved: boolean;
  is_synthetic_test: boolean;
}

export interface WorkspaceSubscriptionRecord {
  id: string;
  workspace_id: string;
  plan_code: string;
  plan_version: number;
  subscription_status: SubscriptionStatus;
  billing_interval: 'internal' | 'promotional' | 'monthly' | 'annual';
  currency: string;
  contracted_amount_paise: number;
  activated_at: string | null;
  expiry_date: string | null;
  promo_granted: boolean;
  promo_months: number | null;
  order_reference: string | null;
}

export interface InvoiceRecord {
  id: string;
  workspace_id: string;
  invoice_number: string;
  currency: string;
  total_paise: number;
  amount_paid_paise: number;
  status: 'draft' | 'issued' | 'partially_paid' | 'paid' | 'void' | 'refunded';
  issued_at: string;
  is_synthetic_test: boolean;
}

export interface RevenueBreakdown {
  potentialPaise: number;
  contractedRecurringPaise: number;
  invoicedPaise: number;
  collectedPaymentsPaise: number;
  outstandingReceivablesPaise: number;
  providerExpenditurePaise: number;
}

export function calculateRevenueBreakdown(
  subscriptions: WorkspaceSubscriptionRecord[],
  invoices: InvoiceRecord[],
  providerExpenditurePaise: number
): RevenueBreakdown {
  const potentialPaise = subscriptions
    .filter((s) => ['draft', 'pending_activation'].includes(s.subscription_status))
    .reduce((acc, s) => acc + s.contracted_amount_paise, 0);

  const contractedRecurringPaise = subscriptions
    .filter((s) => ['active_paid', 'renewal_due', 'grace_period'].includes(s.subscription_status))
    .reduce((acc, s) => acc + s.contracted_amount_paise, 0);

  const invoicedPaise = invoices
    .filter((i) => i.status !== 'void')
    .reduce((acc, i) => acc + i.total_paise, 0);

  const collectedPaymentsPaise = invoices
    .filter((i) => i.status === 'paid' || i.status === 'partially_paid')
    .reduce((acc, i) => acc + i.amount_paid_paise, 0);

  const outstandingReceivablesPaise = Math.max(0, invoicedPaise - collectedPaymentsPaise);

  return {
    potentialPaise,
    contractedRecurringPaise,
    invoicedPaise,
    collectedPaymentsPaise,
    outstandingReceivablesPaise,
    providerExpenditurePaise
  };
}

export function formatPaiseInr(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

export const SYNTHETIC_M14_PLANS: SubscriptionPlanRecord[] = [
  {
    id: 'plan_internal_v1',
    plan_code: 'INTERNAL_UNIKORN360',
    version: 1,
    name: 'UNIKORN360 Internal Operations',
    plan_category: 'internal_ops',
    billing_interval: 'internal',
    currency: 'INR',
    setup_fee_paise: 0,
    recurring_price_paise: 0,
    promo_duration_months: null,
    is_commercial_approved: true,
    is_synthetic_test: false
  },
  {
    id: 'plan_b360_basic_v1',
    plan_code: 'BUILD360_BASIC',
    version: 1,
    name: 'BUILD360 Basic Bundle (Planned 12m)',
    plan_category: 'build360_bundle',
    billing_interval: 'promotional',
    currency: 'INR',
    setup_fee_paise: 0,
    recurring_price_paise: 0,
    promo_duration_months: 12,
    is_commercial_approved: false,
    is_synthetic_test: false
  },
  {
    id: 'plan_b360_premium_v1',
    plan_code: 'BUILD360_PREMIUM',
    version: 1,
    name: 'BUILD360 Premium Bundle (Planned 24m)',
    plan_category: 'build360_bundle',
    billing_interval: 'promotional',
    currency: 'INR',
    setup_fee_paise: 0,
    recurring_price_paise: 0,
    promo_duration_months: 24,
    is_commercial_approved: false,
    is_synthetic_test: false
  },
  {
    id: 'plan_b360_elite_v1',
    plan_code: 'BUILD360_ELITE',
    version: 1,
    name: 'BUILD360 Elite Bundle (Planned 36m)',
    plan_category: 'build360_bundle',
    billing_interval: 'promotional',
    currency: 'INR',
    setup_fee_paise: 0,
    recurring_price_paise: 0,
    promo_duration_months: 36,
    is_commercial_approved: false,
    is_synthetic_test: false
  },
  {
    id: 'plan_synth_monthly_v1',
    plan_code: 'SYNTH_SAAS_MONTHLY',
    version: 1,
    name: 'Synthetic SaaS Monthly (TEST ONLY)',
    plan_category: 'saas_subscriber',
    billing_interval: 'monthly',
    currency: 'INR',
    setup_fee_paise: 100000,
    recurring_price_paise: 249900,
    promo_duration_months: null,
    is_commercial_approved: false,
    is_synthetic_test: true
  }
];
