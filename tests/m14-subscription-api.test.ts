import assert from 'node:assert/strict';
import { calculateRevenueBreakdown, SYNTHETIC_M14_PLANS } from '../src/lib/superAdminSubscriptionStore';

// 1. Revenue separation: draft/pending potential & unpaid invoices NEVER appear as collected
const rev = calculateRevenueBreakdown(
  [
    {
      id: 's1',
      workspace_id: 'w1',
      plan_code: 'SYNTH_SAAS_MONTHLY',
      plan_version: 1,
      subscription_status: 'pending_activation',
      billing_interval: 'monthly',
      currency: 'INR',
      contracted_amount_paise: 249900,
      activated_at: null,
      expiry_date: null,
      promo_granted: false,
      promo_months: null,
      order_reference: null
    },
    {
      id: 's2',
      workspace_id: 'w2',
      plan_code: 'SYNTH_SAAS_MONTHLY',
      plan_version: 1,
      subscription_status: 'active_paid',
      billing_interval: 'monthly',
      currency: 'INR',
      contracted_amount_paise: 249900,
      activated_at: '2026-12-01T00:00:00Z',
      expiry_date: '2027-01-01T00:00:00Z',
      promo_granted: false,
      promo_months: null,
      order_reference: null
    }
  ],
  [
    {
      id: 'i1',
      workspace_id: 'w2',
      invoice_number: 'INV-1',
      currency: 'INR',
      total_paise: 294882,
      amount_paid_paise: 0,
      status: 'issued',
      issued_at: '2026-12-01T00:00:00Z',
      is_synthetic_test: true
    }
  ],
  102
);

assert.equal(rev.potentialPaise, 249900);
assert.equal(rev.contractedRecurringPaise, 249900);
assert.equal(rev.invoicedPaise, 294882);
assert.equal(rev.collectedPaymentsPaise, 0);
assert.equal(rev.outstandingReceivablesPaise, 294882);
assert.equal(rev.providerExpenditurePaise, 102);

// 2. All BUILD360 planned packages remain inactive (is_commercial_approved = false)
const b360Plans = SYNTHETIC_M14_PLANS.filter((p) => p.plan_category === 'build360_bundle');
assert.ok(b360Plans.length >= 3);
for (const p of b360Plans) {
  assert.equal(p.is_commercial_approved, false);
}

console.log('PASS: m14-subscription-api.test.ts (revenue separation & inactive promo guard verified)');
