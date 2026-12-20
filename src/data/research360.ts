import type { CommercialDivision } from './commercialDivision';

export const RESEARCH360: CommercialDivision = {
  code: 'RESEARCH360',
  slug: 'research360',
  directorySlug: 'research-business-strategy',
  directoryLabel: 'Research & Business Strategy',
  headline: 'Make business decisions with better evidence.',
  heroDescription: 'Compare five research packages for assessing markets, benchmarking competitors, validating demand and planning your next move.',
  tamilDescription: 'சந்தை, வாடிக்கையாளர்கள் மற்றும் போட்டியாளர்களைப் பற்றி ஆய்வு செய்து, ஆதாரங்களின் அடிப்படையில் வணிக முடிவுகளை எடுங்கள்.',
  tiles: ['Market & competitor intelligence', 'Feasibility & growth strategy'],
  packagesHeading: 'Five levels of business research',
  serviceHeading: 'What can we help you investigate?',
  pricingMode: 'quotation',
  managementLabel: 'Research deliverables',
  priceNote: 'Pricing is by written quotation. Fees depend on the markets, research methods, sample scope and deliverables. Any applicable taxes, paid data, participant incentives and fieldwork expenses are itemized in the quotation.',
  plans: [
    {
      id: 'basic', name: 'RESEARCH360 BASIC', title: 'Market snapshot',
      audience: 'Founders and small businesses screening an idea',
      outcome: 'Decide whether an opportunity merits a deeper study.',
      inclusions: ['One agreed market and decision question', 'Public-source market snapshot', 'Initial competitor scan', 'Sources, gaps and next steps'],
      management: 'A decision brief with the strongest findings and open questions.'
    },
    {
      id: 'standard', name: 'RESEARCH360 STANDARD', title: 'Competitive intelligence',
      audience: 'MSMEs comparing offers, pricing and positioning',
      outcome: 'Identify where your offer could stand out.',
      inclusions: ['BASIC scope plus structured competitor benchmarking', 'Public pricing and positioning review', 'Advertising and customer review analysis', 'Preliminary market sizing with stated assumptions'],
      management: 'A competitor matrix and a prioritized list of gaps to validate.'
    },
    {
      id: 'premium', name: 'RESEARCH360 PREMIUM', title: 'Customer demand validation',
      audience: 'Product teams preparing a launch or testing a new segment',
      outcome: 'Test key demand assumptions with prospective buyers.',
      inclusions: ['STANDARD scope plus primary research design', 'Agreed buyer interviews or survey', 'Customer segments and buying criteria', 'Demand evidence and positioning recommendations'],
      management: 'A research report with methodology, sample limitations and recommended launch tests.'
    },
    {
      id: 'ultra', name: 'RESEARCH360 ULTRA', title: 'Feasibility & growth strategy',
      audience: 'Established companies assessing expansion or diversification',
      outcome: 'Compare expansion options and test the assumptions behind them.',
      inclusions: ['PREMIUM scope plus channel and value-chain analysis', 'Unit economics and scenario modelling', 'Sensitivity analysis and risk register', 'Phased go-to-market roadmap'],
      management: 'A feasibility report, scenario model and decision workshop.'
    },
    {
      id: 'elite', name: 'RESEARCH360 ELITE', title: 'Strategic research programme',
      audience: 'Enterprises with multi-market or cross-functional decisions',
      outcome: 'Build a phased research programme around a complex business decision.',
      inclusions: ['ULTRA scope adapted to agreed markets', 'Cross-market and stakeholder analysis', 'Executive options appraisal', 'Phased validation and agreed monitoring plan'],
      management: 'An executive briefing, supporting evidence and a decision tracking plan.'
    }
  ],
  capabilities: [
    { label: 'Market screening', detail: 'Frame the decision and summarize available demand and industry signals.', level: 0 },
    { label: 'Competitor benchmarking', detail: 'Compare publicly available offers, pricing, advertising and positioning.', level: 1 },
    { label: 'Customer research', detail: 'Use scoped interviews or surveys to examine buyer needs and purchase criteria.', level: 2 },
    { label: 'Feasibility analysis', detail: 'Compare commercial scenarios, channels and unit economics using stated assumptions.', level: 3 },
    { label: 'Multi-market strategy', detail: 'Compare options across agreed markets and define what to validate next.', level: 4 }
  ],
  comparison: [
    { label: 'Public-source market snapshot', from: 0 },
    { label: 'Competitor pricing and positioning matrix', from: 1 },
    { label: 'Preliminary market sizing', from: 1 },
    { label: 'Buyer interviews or survey', from: 2 },
    { label: 'Customer segmentation and buying criteria', from: 2 },
    { label: 'Channel and value-chain analysis', from: 3 },
    { label: 'Unit economics, scenarios and growth roadmap', from: 3 },
    { label: 'Cross-market assessment and monitoring plan', from: 4 }
  ],
  examples: [
    ['Founder assessing a new product', 'Screen the market and identify which assumptions need testing.', 'basic'],
    ['Manufacturer entering a new segment', 'Interview potential buyers and compare demand across target customer groups.', 'premium'],
    ['Business assessing regional expansion', 'Compare channels, financial scenarios and the conditions for a phased launch.', 'ultra']
  ],
  steps: [
    ['Frame the decision', 'Agree the business question, geography, research methods and deliverables.'],
    ['Gather evidence', 'Use agreed public, client-provided or consented primary sources.'],
    ['Analyse findings', 'Document assumptions, evidence quality, limitations and conflicting findings.'],
    ['Review next steps', 'Present the findings and agree which decisions or validation steps follow.']
  ],
  safeguards: 'Reports document source dates, assumptions and gaps. Market estimates and financial scenarios are conditional on the available evidence. Primary research methods, participant consent and data handling are agreed before fieldwork.',
  relatedText: 'Ready to test your positioning or reach the customers identified in the study?',
  relatedHref: '/grow360',
  relatedLabel: 'Explore GROW360.',
  briefHeading: 'Scope your research project',
  briefDescription: 'Choose a package and tell us which business decision you need to make. A broad description of the market, audience and research goal is enough for the first enquiry.',
  projectLabel: 'Research requirement',
  projectOptions: ['Market opportunity assessment', 'Competitor and advertising research', 'Customer demand validation', 'Business feasibility and expansion strategy', 'Multi-market research programme', 'Help identify the right package'],
  timingOptions: ['Discuss timeline', 'Within 30 days', 'Within 90 days', 'Planning for later'],
  faqs: [
    ['How is RESEARCH360 priced?', 'Each package is priced by written quotation based on the research scope, markets, methods, sample and deliverables. Optional follow-up work is scoped separately.'],
    ['Does every package include interviews or surveys?', 'Primary research starts with PREMIUM. The method, recruitment criteria and sample size are agreed during scoping.'],
    ['Can you estimate the size of my market?', 'STANDARD and above include preliminary market sizing where adequate evidence exists. The report explains the inputs, assumptions and uncertainty.'],
    ['How long will the study take?', 'The quotation includes an estimated schedule based on scope, data access and any participant recruitment.'],
    ['What information should I share to get started?', 'Share the decision you face, target geography, customer segment and deadline. Sensitive commercial or personal data can be discussed through an agreed process after scoping.']
  ]
};
