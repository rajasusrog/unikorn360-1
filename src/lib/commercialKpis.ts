/**
 * Pure, zero-denominator-safe commercial KPI calculation engine for UNIKORN360.
 * - Strictly separates cash acquisition spend from fully loaded spend (including founder effort).
 * - Never returns NaN or Infinity; returns null when denominators are zero or data is insufficient.
 * - Explicitly flags small sample sizes (`n < 10`) so noisy percentages are never misrepresented.
 */

export interface CommercialPeriodInput {
  commercialEnquiries: number;
  qualifiedLeads: number;
  quotationsIssued: number;
  newPayingCustomers: number;
  netCollectedRevenueExGstInr: number;
  refundsExGstInr: number;
  directDeliveryCostInr: number;
  paidAdSpendInr: number;
  agencyFeeInr: number;
  contentProductionCostInr: number;
  founderHours: number;
  founderHourlyRateInr: number;
}

export interface ComputedCommercialKpis {
  cashAcquisitionSpendInr: number;
  fullyLoadedAcquisitionSpendInr: number;
  netRevenueAfterRefundsInr: number;
  contributionMarginInr: number;
  costPerCommercialEnquiryInr: number | null;
  costPerQualifiedLeadInr: number | null;
  customerAcquisitionCostCashInr: number | null;
  customerAcquisitionCostLoadedInr: number | null;
  enquiryToQualifiedRate: number | null;
  quotationToCustomerRate: number | null;
  roas: number | null;
  marketingRoiPercent: number | null;
  contributionPerFounderHourInr: number | null;
  insufficientSampleSize: boolean;
}

function safeDiv(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return numerator / denominator;
}

export function computeCommercialKpis(input: CommercialPeriodInput): ComputedCommercialKpis {
  const cashAcquisitionSpendInr =
    Math.max(0, input.paidAdSpendInr) +
    Math.max(0, input.agencyFeeInr) +
    Math.max(0, input.contentProductionCostInr);

  const founderCostInr = Math.max(0, input.founderHours) * Math.max(0, input.founderHourlyRateInr);
  const fullyLoadedAcquisitionSpendInr = cashAcquisitionSpendInr + founderCostInr;

  const netRevenueAfterRefundsInr =
    Math.max(0, input.netCollectedRevenueExGstInr) - Math.max(0, input.refundsExGstInr);

  const contributionMarginInr =
    netRevenueAfterRefundsInr - Math.max(0, input.directDeliveryCostInr) - cashAcquisitionSpendInr;

  const rawRoas = safeDiv(netRevenueAfterRefundsInr, Math.max(0, input.paidAdSpendInr));
  const rawRoi = safeDiv(
    netRevenueAfterRefundsInr - Math.max(0, input.directDeliveryCostInr) - fullyLoadedAcquisitionSpendInr,
    fullyLoadedAcquisitionSpendInr
  );

  return {
    cashAcquisitionSpendInr,
    fullyLoadedAcquisitionSpendInr,
    netRevenueAfterRefundsInr,
    contributionMarginInr,
    costPerCommercialEnquiryInr: safeDiv(cashAcquisitionSpendInr, input.commercialEnquiries),
    costPerQualifiedLeadInr: safeDiv(cashAcquisitionSpendInr, input.qualifiedLeads),
    customerAcquisitionCostCashInr: safeDiv(cashAcquisitionSpendInr, input.newPayingCustomers),
    customerAcquisitionCostLoadedInr: safeDiv(
      fullyLoadedAcquisitionSpendInr,
      input.newPayingCustomers
    ),
    enquiryToQualifiedRate: safeDiv(input.qualifiedLeads, input.commercialEnquiries),
    quotationToCustomerRate: safeDiv(input.newPayingCustomers, input.quotationsIssued),
    roas: rawRoas,
    marketingRoiPercent: rawRoi === null ? null : rawRoi * 100,
    contributionPerFounderHourInr: safeDiv(contributionMarginInr, input.founderHours),
    insufficientSampleSize: input.commercialEnquiries < 10
  };
}
