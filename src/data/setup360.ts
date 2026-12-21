import type { CommercialDivision } from './commercialDivision';

export const SETUP360: CommercialDivision = {
  code: 'SETUP360',
  slug: 'setup360',
  directorySlug: 'business-setup-documentation',
  directoryLabel: 'Business Setup & Documentation',
  headline: 'From business idea to business reality.',
  heroDescription: 'Five business establishment packages covering planning, registration coordination, digital setup, operating systems and launch preparation.',
  tamilDescription: 'வணிகத் திட்டமிடல், பதிவு ஒருங்கிணைப்பு, டிஜிட்டல் அமைப்பு மற்றும் தொடக்கச் செயல்பாடுகளுக்கான சேவைகள்.',
  tiles: ['Business establishment & documentation', 'Digital infrastructure & launch'],
  packagesHeading: 'Five business establishment packages',
  serviceHeading: 'What do you need to launch your business?',
  managementLabel: 'Optional business support',
  optionalMonthlySupport: true,
  priceNote: 'Proposed preview pricing. The one-time establishment fee and optional monthly support are quoted separately. Government fees, professional charges and GST are extra. Hosting, subscriptions and API usage are itemized in the written scope.',
  plans: [
    {
      id: 'basic', name: 'SETUP360 BASIC', title: "Business foundation",
      regular: '₹4,999', setup: '₹2,999', monthly: '₹999',
      audience: "Aspiring and first-time entrepreneurs",
      outcome: "Turn a business idea into an actionable establishment checklist.",
      inclusions: ["Business establishment consultation", "Business structure guidance", "Registration requirements checklist", "Documentation assistance", "Business launch checklist", "Basic digital identity guidance"],
      management: "Business guidance and deadline reminders."
    },
    {
      id: 'standard', name: 'SETUP360 STANDARD', title: "Business establishment",
      regular: '₹11,999', setup: '₹7,999', monthly: '₹1,999',
      audience: "New proprietorships and small businesses",
      outcome: "Coordinate the agreed registrations and establish a professional business presence.",
      inclusions: ["Everything in BASIC", "Business registration coordination", "Udyam registration assistance", "GST registration coordination", "Business banking guidance", "Professional business email setup", "Google Business Profile assistance"],
      management: "Documentation and compliance coordination."
    },
    {
      id: 'premium', name: 'SETUP360 PREMIUM', title: "Complete business launch",
      regular: '₹29,999', setup: '₹19,999', monthly: '₹4,999',
      audience: "Startups, retail outlets and professional service businesses",
      outcome: "Prepare a launch plan, brand identity and starter digital tools.",
      inclusions: ["Everything in STANDARD", "Business plan preparation", "Basic project report preparation", "Brand identity development", "Starter website setup", "WhatsApp Business configuration", "Digital invoicing setup", "Business launch roadmap"],
      management: "Digital business and operational support."
    },
    {
      id: 'ultra', name: 'SETUP360 ULTRA', title: "Connected business infrastructure",
      regular: '₹74,999', setup: '₹49,999', monthly: '₹9,999',
      audience: "SMEs establishing structured business operations",
      outcome: "Connect customer enquiries, staff onboarding, documents and operating workflows.",
      inclusions: ["Everything in PREMIUM", "Detailed project report preparation", "Business process documentation", "CRM and enquiry system setup", "Employee onboarding framework", "Digital document management", "Operational workflow setup", "Business performance dashboard"],
      management: "Business systems and workflow management."
    },
    {
      id: 'elite', name: 'SETUP360 ELITE', title: "End-to-end business establishment",
      regular: '₹1,49,999+', setup: '₹99,999+', monthly: '₹24,999+',
      audience: "Companies launching new ventures, branches or business divisions",
      outcome: "Coordinate launch readiness across departments, vendors and digital systems.",
      inclusions: ["Everything in ULTRA", "Comprehensive business establishment plan", "Multi-department operational framework", "Advanced digital infrastructure", "Vendor and partner coordination", "Compliance calendar setup", "Business automation planning", "Launch and expansion roadmap", "Dedicated establishment coordination"],
      management: "Dedicated business infrastructure coordination."
    }
  ],
  capabilities: [
    { label: 'Business foundation', detail: 'Structure guidance, documentation assistance and a launch checklist.', level: 0 },
    { label: 'Registration coordination', detail: 'Registration and banking coordination, professional email and Google Business Profile assistance.', level: 1 },
    { label: 'Brand and digital launch', detail: 'Prepare a business plan, brand identity, starter website, WhatsApp Business and invoicing.', level: 2 },
    { label: 'Connected operations', detail: 'Scope CRM, onboarding, document management and business performance reporting.', level: 3 },
    { label: 'Coordinated establishment', detail: 'Plan multi-department operations, vendor coordination, automation and phased expansion.', level: 4 }
  ],
  comparison: [
    { label: "Business consultation", from: 0 },
    { label: "Business structure guidance", from: 0 },
    { label: "Documentation checklist", from: 0 },
    { label: "Registration coordination", from: 1 },
    { label: "Udyam assistance", from: 1 },
    { label: "GST coordination", from: 1 },
    { label: "Business banking guidance", from: 1 },
    { label: "Professional email", from: 1 },
    { label: "Google Business Profile", from: 1 },
    { label: "Business plan", from: 2 },
    { label: "Brand identity", from: 2 },
    { label: "Starter website", from: 2 },
    { label: "WhatsApp Business setup", from: 2 },
    { label: "Digital invoicing", from: 2 },
    { label: "Detailed project report", from: 3 },
    { label: "CRM setup", from: 3 },
    { label: "Employee onboarding", from: 3 },
    { label: "Document management", from: 3 },
    { label: "Operational workflows", from: 3 },
    { label: "Performance dashboard", from: 3 },
    { label: "Multi-department framework", from: 4 },
    { label: "Vendor coordination", from: 4 },
    { label: "Automation planning", from: 4 },
    { label: "Expansion roadmap", from: 4 }
  ],
  supplementarySections: [
    {
      title: "SETUP360 establishment framework",
      description: "The stages cover planning, registration coordination, launch and ongoing support. Each package covers its agreed scope.",
      items: [
        { title: "IDEA360", detail: "Business concept, objectives and initial feasibility." },
        { title: "STRUCTURE360", detail: "Business entity selection and establishment planning." },
        { title: "REGISTER360", detail: "Registration, documentation and professional coordination." },
        { title: "IDENTITY360", detail: "Branding, domain, email and digital business identity." },
        { title: "INFRA360", detail: "Website, software, communication and operational infrastructure." },
        { title: "OPERATE360", detail: "Employees, workflows, invoicing and business processes." },
        { title: "LAUNCH360", detail: "Market entry and business launch preparation." },
        { title: "SUSTAIN360", detail: "Ongoing support, compliance reminders and improvement." }
      ]
    },
    {
      title: "Estimated service delivery",
      description: "Estimates are in working days and exclude government processing, external approvals and customer-side delays. The written quotation confirms the schedule.",
      items: [
        { title: "BASIC", value: "2–3 working days", detail: "Business foundation" },
        { title: "STANDARD", value: "5–15 working days", detail: "Business establishment" },
        { title: "PREMIUM", value: "15–30 working days", detail: "Complete business launch" },
        { title: "ULTRA", value: "30–45 working days", detail: "Connected business infrastructure" },
        { title: "ELITE", value: "45–90 working days", detail: "End-to-end business establishment" }
      ]
    },
    {
      title: "Business establishment services",
      description: "Choose the services that match your launch requirements.",
      items: [
        { title: "Business Registration", detail: "Proprietorship, partnership, LLP and company registration coordination." },
        { title: "Tax & Compliance", detail: "GST, Udyam, applicable registrations and compliance calendar assistance." },
        { title: "Business Documentation", detail: "Business plans, project reports, proposals and operational documentation." },
        { title: "Brand Establishment", detail: "Logo, business identity, stationery and brand guidelines." },
        { title: "Digital Establishment", detail: "Domain, professional email, website and online business presence." },
        { title: "Financial Setup", detail: "Business banking guidance, invoicing and accounting system setup." },
        { title: "Technology Setup", detail: "CRM, business software, communication and cloud infrastructure." },
        { title: "Employee Setup", detail: "Organizational structure, employee onboarding and role documentation." },
        { title: "Operational Setup", detail: "Standard operating procedures, workflows and business controls." },
        { title: "Business Launch", detail: "Launch planning, readiness assessment and initial marketing coordination." }
      ]
    }
  ],
  examples: [
    ['First-time founder', 'Clarify the business structure and documents to prepare before making commitments.', 'basic'],
    ['New retail outlet', 'Coordinate the launch plan, brand identity and essential digital tools.', 'premium'],
    ['Company opening a new branch', 'Plan vendor coordination, departmental operations and launch readiness.', 'elite']
  ],
  steps: [
    ['Assess your plan', 'Review the business concept, current stage and launch requirements.'],
    ['Confirm scope', 'Agree responsibilities, deliverables, dependencies, estimates and optional support.'],
    ['Coordinate setup', 'Prepare agreed documents and digital tools, and coordinate any work assigned to qualified professionals.'],
    ['Review launch readiness', 'Check deliverables, complete handover and agree any follow-up support.']
  ],
  safeguards: 'Government and statutory fees, professional charges, office rent, equipment, hardware, inventory and working capital are excluded. Regulatory approvals, licences, subsidies and bank loans depend on the relevant authorities or providers. Regulated professional work is handled by appropriately qualified professionals.',
  relatedText: 'The starter website is scoped in the SETUP360 quotation. Dedicated development and other UNIKORN360 division services are scoped separately unless expressly included.',
  relatedHref: '/build360',
  relatedLabel: 'Explore BUILD360.',
  briefHeading: 'Plan your business establishment',
  briefDescription: 'Choose a package and describe your launch requirements. Share only the business stage and broad scope in your initial enquiry.',
  projectLabel: 'Business setup requirement',
  projectOptions: ['Business structure and documentation', 'Registration coordination', 'Brand and digital launch', 'Operational systems setup', 'New branch or venture launch', 'Help identify the right package'],
  timingOptions: ['Discuss timeline', 'Within 30 days', 'Within 90 days', 'Planning for later'],
  faqs: [
    ['Is monthly business support required?', 'Monthly support is optional. The quotation confirms the one-time establishment scope and any recurring support you choose.'],
    ['Which fees are separate?', 'Government and statutory fees, qualified professional charges and GST are separate. Any software subscriptions, hosting and API usage are specified in the quotation.'],
    ['Does the timeline include government processing?', 'Published timelines estimate service execution. Government processing, external approvals and customer-side delays are outside those estimates.'],
    ['Who carries out regulated professional work?', 'Appropriately qualified professionals handle regulated work. SETUP360 provides the documentation assistance and coordination agreed in the quotation.'],
    ['What is included in the starter website?', 'The quotation specifies the starter website deliverables. Dedicated development requirements can be scoped through BUILD360.']
  ]
};
