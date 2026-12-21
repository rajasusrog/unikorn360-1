/** Reusable service-page schema for the commercial catalogue. */
export interface CommercialPlan {
  id: string;
  name: string;
  title: string;
  setup?: string;
  regular?: string;
  monthly?: string;
  audience: string;
  outcome: string;
  inclusions: readonly string[];
  management: string;
}

export interface CommercialDivision {
  code: string;
  slug: string;
  directorySlug: string;
  directoryLabel: string;
  headline: string;
  heroDescription: string;
  tamilDescription: string;
  tiles: readonly [string, string];
  pricingMode?: 'quotation';
  initialFeeLabel?: string;
  optionalMonthlySupport?: boolean;
  priceNote: string;
  packagesHeading: string;
  serviceHeading: string;
  managementLabel: string;
  plans: readonly CommercialPlan[];
  capabilities: readonly { label: string; detail: string; level: number }[];
  comparison: readonly { label: string; from: number; values?: readonly string[] }[];
  supplementarySections?: readonly { title: string; description: string; items: readonly { title: string; value?: string; detail: string }[] }[];
  examples: readonly (readonly [string, string, string])[];
  steps: readonly (readonly [string, string])[];
  faqs: readonly (readonly [string, string])[];
  safeguards: string;
  relatedText: string;
  relatedHref: string;
  relatedLabel: string;
  briefHeading: string;
  briefDescription: string;
  projectLabel: string;
  projectOptions: readonly string[];
  timingOptions: readonly string[];
}
