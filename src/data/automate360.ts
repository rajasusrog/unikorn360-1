import type { CommercialDivision } from './commercialDivision';

export const AUTOMATE360: CommercialDivision = {
  code: 'AUTOMATE360',
  slug: 'automate360',
  directorySlug: 'ai-automation-business-systems',
  directoryLabel: 'AI, Automation & Business Systems',
  headline: 'Automate the routine. Amplify your business.',
  heroDescription: 'Five progressive AI and business automation packages, from interactive WhatsApp enquiry workflows to governed enterprise systems that connect customer communication, teams and business processes.',
  tamilDescription: 'வாடிக்கையாளர் தொடர்பு, பணிச்செயல்முறைகள் மற்றும் வணிக நிர்வாகத்தை இணைக்கும் செயற்கை நுண்ணறிவு மற்றும் தானியக்கத் தீர்வுகள்.',
  tiles: ['Customer communication & AI', 'Connected workflows & business systems'],
  packagesHeading: 'Five levels of intelligent automation',
  serviceHeading: 'What can we help you automate?',
  managementLabel: 'Automation management',
  priceNote: 'AI token usage, WhatsApp template and provider charges, telephony, third-party subscriptions, integrations and GST are separate unless explicitly included in a written quotation. Usage limits, delivery scope, monitoring, support and human approval requirements are defined before implementation. Product integrations are subject to technical feasibility, applicable provider approval and verified production readiness. No unlimited AI usage or guaranteed error-free automation.',
  plans: [
    {
      id: 'basic', name: 'AUTOMATE360 BASIC', title: 'Smart business communication',
      regular: '₹14,999', setup: '₹9,999', monthly: '₹1,999',
      audience: 'Retail shops and small businesses',
      outcome: 'Create an organized interactive customer enquiry experience with human handover.',
      inclusions: ['WhatsApp welcome automation', 'Interactive service menus', 'Business enquiry collection', 'Predefined automatic replies', 'Human handover', 'Basic enquiry dashboard'],
      management: 'Agreed rule-based enquiry workflow maintenance, review and support.'
    },
    {
      id: 'standard', name: 'AUTOMATE360 STANDARD', title: 'Intelligent customer engagement',
      regular: '₹34,999', setup: '₹24,999', monthly: '₹4,999',
      audience: 'Businesses receiving frequent customer enquiries',
      outcome: 'Introduce scoped multilingual AI assistance and structured lead qualification.',
      inclusions: ['Everything in BASIC within agreed scope', 'Inbox360 integration, subject to readiness', 'AI-powered customer replies', 'English, Tamil and Tanglish support', 'Business knowledge base', 'Intelligent lead qualification', 'Conversation analytics'],
      management: 'Agreed knowledge-base and reply workflow review, conversation reporting and human handover coordination.'
    },
    {
      id: 'premium', name: 'AUTOMATE360 PREMIUM', title: 'Connected business operations',
      regular: '₹74,999', setup: '₹49,999', monthly: '₹9,999',
      audience: 'Clinics, real estate agencies, dealers and service providers',
      outcome: 'Connect customer enquiries to the agreed operational and sales workflows.',
      inclusions: ['Everything in STANDARD within agreed scope', 'CRM integration', 'Appointment booking', 'Quotation workflow automation', 'Lead follow-up automation', 'Employee notifications', 'Business workflow dashboard'],
      management: 'Scoped workflow and integration maintenance, review of appointment and quotation processes, and reporting.'
    },
    {
      id: 'ultra', name: 'AUTOMATE360 ULTRA', title: 'AI-powered business operations',
      regular: '₹1,49,999', setup: '₹99,999', monthly: '₹24,999',
      audience: 'Companies with multiple employees and departments',
      outcome: 'Coordinate agreed departmental workflows with AI assistance and controlled staff access.',
      inclusions: ['Everything in PREMIUM within agreed scope', 'AI receptionist integration, subject to readiness', 'Departmental workflow automation', 'Document processing automation', 'Advanced business integrations', 'Role-based employee access', 'Operational intelligence dashboard'],
      management: 'Agreed cross-department workflow reviews, integration support, employee access coordination and operational reporting.'
    },
    {
      id: 'elite', name: 'AUTOMATE360 ELITE', title: 'Enterprise intelligent automation',
      regular: '₹2,99,999+', setup: '₹1,99,999+', monthly: '₹49,999+',
      audience: 'Enterprises requiring customized intelligent automation',
      outcome: 'Design a phased, supervised intelligent automation programme aligned with business governance.',
      inclusions: ['Everything in ULTRA within agreed scope', 'Custom AI agent development', 'Multi-department orchestration', 'Enterprise system integrations', 'Advanced approval workflows', 'Centralized AI governance', 'Custom business intelligence', 'Dedicated technical coordination'],
      management: 'Scoped custom agent and integration review, governance, expenditure control and technical coordination.'
    }
  ],
  capabilities: [
    { label: 'WhatsApp enquiry automation', detail: 'Welcome messages, interactive catalogues, predefined replies and human takeover, subject to applicable platform and account setup.', level: 0 },
    { label: 'Conversational AI & knowledge', detail: 'Scoped customer assistance, approved business knowledge, multilingual replies and lead qualification with human review.', level: 1 },
    { label: 'CRM, bookings & quotations', detail: 'Connect enquiries to customer records, appointment scheduling, quotation steps and follow-up workflows where available.', level: 2 },
    { label: 'Employee & document workflows', detail: 'Coordinate approved tasks, notifications, document management and role-based departmental access.', level: 3 },
    { label: 'AI receptionist & business integration', detail: 'Assess administrative reception and connected systems. Implementation depends on product acceptance and integration readiness.', level: 3 },
    { label: 'Custom agents & governance', detail: 'Design controlled, approved AI workflows, usage budgets, auditability, enterprise integrations and reporting.', level: 4 }
  ],
  comparison: [
    { label: 'WhatsApp automation', from: 0 },
    { label: 'Interactive service catalogue', from: 0 },
    { label: 'Enquiry collection', from: 0 },
    { label: 'Predefined automatic replies & human handover', from: 0 },
    { label: 'Basic enquiry dashboard', from: 0 },
    { label: 'AI customer replies', from: 1 },
    { label: 'Multilingual AI: English, Tamil, Tanglish', from: 1 },
    { label: 'Business knowledge base', from: 1 },
    { label: 'Lead qualification & conversation analytics', from: 1 },
    { label: 'CRM integration', from: 2 },
    { label: 'Appointment booking', from: 2 },
    { label: 'Quotation automation', from: 2 },
    { label: 'Follow-up automation', from: 2 },
    { label: 'Employee notifications & workflow dashboard', from: 2 },
    { label: 'AI receptionist integration', from: 3 },
    { label: 'Document automation', from: 3 },
    { label: 'Departmental automation', from: 3 },
    { label: 'Employee access controls', from: 3 },
    { label: 'Advanced business integrations & operational dashboard', from: 3 },
    { label: 'Custom AI agents', from: 4 },
    { label: 'Enterprise orchestration & integrations', from: 4 },
    { label: 'Advanced approval workflows & AI governance', from: 4 },
    { label: 'Custom business intelligence & technical coordination', from: 4 }
  ],
  supplementarySections: [
    {
      title: 'Automation maturity levels',
      description: 'Each level builds on the previous foundations within a defined scope. Choose the level that fits your operational needs and current technology readiness.',
      items: [
        { title: 'BASIC', value: 'Rule-based automation', detail: 'Interactive menus, predefined responses and human handover.' },
        { title: 'STANDARD', value: 'Conversational intelligence', detail: 'Knowledge-based, multilingual AI-assisted engagement.' },
        { title: 'PREMIUM', value: 'Business process automation', detail: 'Customer records, bookings, quotations and follow-up.' },
        { title: 'ULTRA', value: 'Cross-department automation', detail: 'Administrative reception and coordinated workflows.' },
        { title: 'ELITE', value: 'Governed AI orchestration', detail: 'Custom agents, approvals, enterprise integration and governance.' }
      ]
    },
    {
      title: 'UNIKORN360 product ecosystem',
      description: 'Proposed integration architecture — reuse applicable UNIKORN360 products instead of rebuilding separate systems. These are potential integration components, not a promise of immediate access or production readiness. Each integration requires its acceptance gate, technical scope and applicable provider approval.',
      items: [
        { title: 'Inbox360', detail: 'WhatsApp communication, interactive service discovery, lead qualification and human handover. Individual capabilities and connection eligibility are confirmed before activation.' },
        { title: 'CRMPro360 & Booking360', detail: 'Customer relationship, enquiry tracking and appointment workflow concepts; availability and integration scope must be verified.' },
        { title: 'Reception360 & Workflow360', detail: 'Administrative reception and connected departmental workflow concepts; production acceptance required before offering as live.' },
        { title: 'Agent360 & intelligent systems', detail: 'Custom agent, approval and orchestration concepts designed for scoped automation with human oversight.' }
      ]
    },
    {
      title: 'Responsible automation by design',
      description: 'Every implementation must have documented access, supervision, usage limits and a clear route to human assistance.',
      items: [
        { title: 'Human takeover', detail: 'Escalation and review for sensitive requests, commercial commitments and uncertain AI replies.' },
        { title: 'Usage and expenditure', detail: 'Approved AI consumption, message charges, monthly limits and cost controls.' },
        { title: 'Tenant isolation & permissions', detail: 'Scoped access to customer data, employee roles and appropriate tenant separation.' },
        { title: 'Verification & governance', detail: 'Readiness checks, approval workflows, testing and documented limitations before release.' }
      ]
    }
  ],
  examples: [
    ['Retail or local service business', 'Interactive WhatsApp service menu, enquiry collection and human handover.', 'basic'],
    ['Clinic or professional service provider', 'Appointment requests, scoped customer records and reviewed administrative notifications.', 'premium'],
    ['Multi-department company', 'Governed, scoped employee and document workflows, AI assistance and operational reporting.', 'ultra']
  ],
  steps: [
    ['Assess', 'Map your existing business processes, communication channels, systems, users and automation objectives.'],
    ['Define', 'Agree requirements, integration readiness, data access, usage limits, expenditure controls and human approval points.'],
    ['Implement & validate', 'Configure and test the agreed workflows in a controlled environment, with responsible access and acceptance checks.'],
    ['Launch & supervise', 'Activate approved capabilities only after readiness verification, monitor the agreed scope and maintain human takeover.']
  ],
  safeguards: 'AI token consumption, WhatsApp templates, telephony, provider subscriptions and third-party costs are separate. Automated customer communications require applicable account eligibility, consent, configuration and approved policies. Human takeover and approval apply to sensitive operations and commitments. Tenant isolation, role-based access, usage limits and expenditure controls are agreed in scope. AI outputs may be incomplete or inaccurate, and production integration requires verified readiness and technical feasibility.',
  relatedText: 'Need custom websites, software or digital infrastructure before connecting automated workflows? Use the appropriate BUILD360 development scope.',
  relatedHref: '/build360',
  relatedLabel: 'Explore BUILD360.',
  briefHeading: "Let's plan your intelligent automation.",
  briefDescription: 'Choose a package and the workflow you want to automate. Share only the broad business requirement, not account passwords, API keys, access tokens, customer records or other confidential information. We will assess integrations and readiness before activation.',
  projectLabel: 'Automation requirement',
  projectOptions: ['WhatsApp enquiries and interactive showroom', 'AI customer assistance and lead qualification', 'CRM, booking or quotation workflows', 'Customer follow-up and employee coordination', 'AI receptionist and document workflows', 'Cross-department automation', 'Custom enterprise AI agents', 'Help identify the right package'],
  timingOptions: ['Discuss timeline', 'As soon as feasible', 'Within 30 days', 'Within 90 days', 'Planning for later'],
  faqs: [
    ['What do the setup and monthly fees cover?', 'The prices cover the proposed setup and management scope for the selected level. Workflows, channels, authorized users, integration counts, support levels, usage limits and acceptance criteria are agreed in writing.'],
    ['Are AI tokens and WhatsApp message charges included?', 'AI usage, WhatsApp template and provider charges, telephony, third-party subscriptions and GST are separate unless explicitly included in the written quote. We establish usage and expenditure limits before activation.'],
    ['Can you connect my existing WhatsApp business account?', 'We assess the appropriate authorized connection route, eligibility and provider requirements. Account connection, number compatibility and messaging permissions must be confirmed before implementation.'],
    ['Are Inbox360 and Reception360 immediately available?', 'A package may propose these integrations; only individually validated and production-ready capabilities will be offered as live. We confirm acceptance, account setup and technical readiness before promising a delivery date.'],
    ['Can AI replace human review?', 'Not for sensitive operations, customer commitments or uncertain responses. We agree human review, escalation and takeover rules, and design the workflow around appropriate supervision.'],
    ['Can you integrate my current CRM or business tools?', 'Yes, where technical feasibility, authorized access, provider terms, data handling and commercial scope are confirmed. Integration work is assessed before implementation.'],
    ['Can I upgrade from rule-based automation to advanced AI?', 'Yes. We assess existing workflows, applicable product readiness and additional needs, then provide a scoped upgrade proposal with revised costs and usage limits.'],
    ['How do you protect customer information?', 'We define data handling, access controls, tenant isolation, retention, supervision and any applicable provider requirements within the agreed solution. Avoid submitting sensitive information in your initial enquiry.']
  ]
};
