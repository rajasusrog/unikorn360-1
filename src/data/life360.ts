export const LIFE360_DOMAINS = [
  'Personal administration', 'Property & land', 'Legal & documentation',
  'Taxation & finance', 'Government & civic services'
] as const;

export type Life360Domain = typeof LIFE360_DOMAINS[number];

export interface Life360ServiceGroup {
  id: string;
  domain: Life360Domain;
  title: string;
  solution: string;
  description: string;
  tasks: string[];
  deliverable: string;
  boundary: string;
}

export const LIFE360_GROUPS: Life360ServiceGroup[] = [
  {
    id: 'identity', domain: 'Personal administration', title: 'Identity & civil records', solution: 'Document360 · SETUP360',
    description: 'Organize personal identity documents and understand how to request, renew or correct official records.',
    tasks: ['Aadhaar, PAN, voter ID or passport document checklist', 'Birth, death or marriage certificate navigation', 'Name, address or details correction checklist', 'Renewal calendar and document expiry reminders', 'Document inventory and missing-record checklist'],
    deliverable: 'Personal document checklist and official-channel roadmap',
    boundary: 'Only the holder or authorized representative may complete identity verification. No passwords, OTPs or ID numbers in the initial enquiry.'
  },
  {
    id: 'family', domain: 'Personal administration', title: 'Family, education & employment paperwork', solution: 'Document360 · Reception360',
    description: 'Coordinate administrative records for everyday family responsibilities and important life transitions.',
    tasks: ['School, college and admission document checklist', 'Scholarship and education application organization', 'Employment, experience and retirement records', 'Family and caregiver administrative paperwork', 'Travel, relocation and appointment coordination'],
    deliverable: 'Document inventory, action checklist and milestone tracker',
    boundary: 'Work involving a family member or child requires appropriate authorization, consent and privacy safeguards.'
  },
  {
    id: 'digital', domain: 'Personal administration', title: 'Personal digital records & security', solution: 'Document360 · SECURE360 · Reception360',
    description: 'Reduce scattered files, missed deadlines and unsafe sharing with a structured personal administration routine.',
    tasks: ['Personal document folder and naming structure', 'Digitization and secure record handover planning', 'Household renewal, appointment and reminder calendar', 'Backup and privacy settings guidance', 'Official account recovery and suspicious-message navigation'],
    deliverable: 'Organized file index, reminder plan and privacy checklist',
    boundary: 'Do not disclose credentials, recovery codes, OTPs or financial secrets. You retain account access and control.'
  },
  {
    id: 'property-records', domain: 'Property & land', title: 'Property records & land information', solution: 'Property360',
    description: 'Identify which authorized official property records are relevant and organize them for professional review.',
    tasks: ['Patta, Chitta, A-Register and related record navigation', 'Encumbrance certificate (EC) and registered document checklist', 'FMB, survey number and map record organization', 'Property tax and utility record index', 'Historical property record timeline and missing-record checklist'],
    deliverable: 'Property record inventory, sources and document-gap register',
    boundary: 'Record availability and terminology vary by jurisdiction. The output is not a legal title opinion or government certification.'
  },
  {
    id: 'property-transactions', domain: 'Property & land', title: 'Property purchase, sale & registration coordination', solution: 'Property360 · Deeds360',
    description: 'Prepare an administrative roadmap for a property transaction and coordinate document requests with qualified reviewers.',
    tasks: ['Property purchase or sale document checklist', 'Advocate-led title and document review coordination', 'Deed preparation inputs and registration appointment readiness', 'Post-registration record, mutation or name-change follow-up', 'Home loan and property-linked paperwork organization'],
    deliverable: 'Transaction document checklist, action owner list and progress timeline',
    boundary: 'No title certification, valuation, legal drafting approval, signing or transaction guarantee. Qualified professionals and authorities make relevant decisions.'
  },
  {
    id: 'land-discrepancies', domain: 'Property & land', title: 'Land record discrepancies & historical review', solution: 'CASEsolver360 · Property360',
    description: 'Bring scattered authorized records together so discrepancies can be explained and reviewed by the right professional or authority.',
    tasks: ['Survey number, subdivision or extent discrepancy register', 'Name or ownership-entry mismatch organization', 'Historical records comparison and evidence timeline', 'Surveyor or qualified professional coordination', 'Lawful correction request or grievance document checklist'],
    deliverable: 'Record discrepancy matrix, evidence index and next-step tracker',
    boundary: 'We do not determine property ownership or boundary disputes, alter official records or promise corrections.'
  },
  {
    id: 'legal-coordination', domain: 'Legal & documentation', title: 'Legal matters & advocate coordination', solution: 'Advocate360 · Document360',
    description: 'Organize your matter’s administrative information and help prepare a clear brief for a qualified advocate.',
    tasks: ['Legal matter document inventory and chronology', 'Advocate appointment and consultation preparation', 'Authorized official case-status and hearing-date tracking', 'Notice, correspondence and evidence organization', 'Consumer complaint or grievance paperwork coordination'],
    deliverable: 'Matter chronology, evidence index and consultation checklist',
    boundary: 'No legal opinion, litigation strategy, court representation or guarantee. A qualified advocate provides and reviews legal advice and filings.'
  },
  {
    id: 'family-estate', domain: 'Legal & documentation', title: 'Inheritance, estate & family documentation', solution: 'Deeds360 · Advocate360 · Document360',
    description: 'Prepare and organize records for sensitive family and estate administration with authorized professional involvement.',
    tasks: ['Legal heir or succession-related document checklist', 'Estate, nomination and family record inventory', 'Will or power-of-attorney consultation preparation', 'Marriage, separation or other family record coordination', 'Authorized advocate-led documentation and follow-up'],
    deliverable: 'Family or estate record index and professional-review checklist',
    boundary: 'No will, succession, transfer or family-law advice; no signing, certification or execution on your behalf. Qualified professionals review substantive decisions.'
  },
  {
    id: 'tax', domain: 'Taxation & finance', title: 'Personal tax & compliance paperwork', solution: 'CA360 · Document360',
    description: 'Prepare organized paperwork for tax compliance, deadline tracking and review by a qualified tax professional.',
    tasks: ['Income tax return document checklist and CA coordination', 'Form 16, TDS, AIS and Form 26AS record organization', 'Income, expense and deduction-supporting record index', 'Tax notice correspondence and deadline tracker', 'PAN or personal/proprietor compliance paperwork coordination'],
    deliverable: 'Tax document index, missing-items checklist and professional handoff',
    boundary: 'No tax calculation advice, filing approval, liability determination or financial recommendation. A qualified tax professional reviews and handles regulated work.'
  },
  {
    id: 'financial-admin', domain: 'Taxation & finance', title: 'Banking, insurance & personal finance administration', solution: 'Document360 · Reception360',
    description: 'Keep routine financial paperwork organized while leaving decisions, transactions and account permissions in your hands.',
    tasks: ['Banking and KYC documentation checklist', 'Insurance policy, premium renewal and claim paperwork', 'Loan application document organization', 'Pension, nominee and beneficiary paperwork navigation', 'Personal financial document and due-date inventory'],
    deliverable: 'Administrative checklist and reminder tracker',
    boundary: 'No investment, credit, insurance suitability or financial advice; no account access, financial transactions, mandate changes or benefit elections.'
  },
  {
    id: 'government', domain: 'Government & civic services', title: 'Government applications, benefits & grievances', solution: 'SETUP360 · Reception360',
    description: 'Identify relevant official channels and prepare a structured approach to applications, status checks and lawful follow-up.',
    tasks: ['Official e-service portal and application checklist', 'Income, residence, community and other certificate navigation', 'Pension, welfare and public-benefit application paperwork', 'Application status tracking and appointment preparation', 'RTI or official grievance process document organization'],
    deliverable: 'Official-channel checklist, application tracker and follow-up log',
    boundary: 'Government eligibility, processing, issuance and approval depend on the competent authorities. You retain control of your account, declarations and submissions.'
  },
  {
    id: 'civic', domain: 'Government & civic services', title: 'Municipal, utility & transport administration', solution: 'SETUP360 · Document360',
    description: 'Coordinate everyday public-service documentation and follow-up for home, local services and vehicle records.',
    tasks: ['Municipal tax, water and local-body paperwork checklist', 'Electricity connection or service-request document organization', 'Ration card and household service navigation', 'Driving licence, vehicle registration and renewal checklist', 'Local civic service request or complaint tracking'],
    deliverable: 'Service request checklist, records index and status tracker',
    boundary: 'No unofficial access, privileged service, payment to officials or promise of expedited outcomes. Official services follow authorized processes.'
  }
];

export const LIFE360_TASKS = LIFE360_GROUPS.flatMap(group =>
  group.tasks.map((label, i) => ({ id: group.id + '-' + i, groupId: group.id, groupTitle: group.title, label }))
);
