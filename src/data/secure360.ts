import type { CommercialDivision } from './commercialDivision';

export const SECURE360: CommercialDivision = {
  code: 'SECURE360',
  slug: 'secure360',
  directorySlug: 'security-maintenance',
  directoryLabel: 'Security & Maintenance',
  headline: 'Protect your business. Secure your future.',
  heroDescription: 'Five progressive security and maintenance packages — from an essential website assessment to scoped, managed enterprise security and incident readiness.',
  tamilDescription: 'உங்கள் இணையதளம், மென்பொருள் மற்றும் வணிகத் தரவுகளைப் பாதுகாக்க திட்டமிட்ட பாதுகாப்பு மற்றும் பராமரிப்பு சேவைகள்.',
  tiles: ['Website & application protection', 'Cloud & infrastructure security'],
  packagesHeading: 'Five levels of business protection',
  serviceHeading: 'What can we help you secure?',
  managementLabel: 'Security management',
  priceNote: 'GST and third-party licences or services are extra unless explicitly included. Scope, website and application counts, scanning and monitoring frequency, backup coverage, remediation allowance, support hours and response times are confirmed in a written quotation. No plan guarantees absolute protection against cyberattacks.',
  plans: [
    {
      id: 'basic', name: 'SECURE360 BASIC', title: 'Essential security',
      regular: '₹7,499', setup: '₹4,999', monthly: '₹999',
      audience: 'Small businesses with a website that needs a baseline security review',
      outcome: 'Identify security gaps and establish a practical protection baseline.',
      inclusions: ['Website security assessment', 'SSL configuration review', 'Malware scanning', 'Vulnerability assessment', 'Security recommendations'],
      management: 'Periodic scoped security review, agreed checks and recommendations.'
    },
    {
      id: 'standard', name: 'SECURE360 STANDARD', title: 'Business protection',
      regular: '₹14,999', setup: '₹9,999', monthly: '₹1,999',
      audience: 'Businesses requiring routine website hardening and maintenance',
      outcome: 'Strengthen your website configuration and prepare for recovery.',
      inclusions: ['Everything in BASIC within agreed scope', 'Website security hardening', 'Firewall configuration', 'Automated backups', 'Monthly security review'],
      management: 'Agreed website security maintenance, backup checks and monthly review.'
    },
    {
      id: 'premium', name: 'SECURE360 PREMIUM', title: 'Proactive security',
      regular: '₹34,999', setup: '₹24,999', monthly: '₹4,999',
      audience: 'Growing businesses with customer-facing websites and sensitive operations',
      outcome: 'Improve proactive detection, web protection and access controls.',
      inclusions: ['Everything in STANDARD within agreed scope', 'Advanced WAF configuration', 'Access control hardening', 'Security monitoring', 'Malware remediation allowance (scope confirmed)'],
      management: 'Scoped monitoring, agreed WAF and access review, and defined remediation allowance.'
    },
    {
      id: 'ultra', name: 'SECURE360 ULTRA', title: 'Advanced protection',
      regular: '₹74,999', setup: '₹49,999', monthly: '₹9,999',
      audience: 'Businesses with custom applications, databases, APIs or cloud environments',
      outcome: 'Extend protection to the agreed application and infrastructure estate.',
      inclusions: ['Everything in PREMIUM within agreed scope', 'Application and API assessment', 'Database security review', 'Cloud infrastructure hardening', 'Incident response planning'],
      management: 'Agreed application and cloud security reviews, monitoring and incident readiness support.'
    },
    {
      id: 'elite', name: 'SECURE360 ELITE', title: 'Enterprise security',
      regular: '₹1,49,999+', setup: '₹99,999+', monthly: '₹24,999+',
      audience: 'Enterprises with multiple systems requiring coordinated security management',
      outcome: 'Establish a managed, risk-prioritized security and recovery programme.',
      inclusions: ['Everything in ULTRA within agreed scope', 'Multi-application protection', 'Centralized security monitoring', 'Disaster recovery planning', 'Managed security advisory'],
      management: 'Scoped centralized monitoring, managed advisory and recovery readiness coordination.'
    }
  ],
  capabilities: [
    { label: 'Security audit & assessments', detail: 'Review authorized websites, identify potential weaknesses and prioritize actionable recommendations.', level: 0 },
    { label: 'Malware protection & remediation', detail: 'Scoped scanning, configuration review and defined remediation support where included.', level: 0 },
    { label: 'Website maintenance & backups', detail: 'Agreed updates, security hardening, backups and recovery readiness checks.', level: 1 },
    { label: 'Firewall & WAF management', detail: 'Configure applicable web protection and review access controls within plan limits.', level: 2 },
    { label: 'Application, API & cloud security', detail: 'Assess authorized applications, databases and cloud services, and prioritize scoped hardening.', level: 3 },
    { label: 'Monitoring, incident & recovery readiness', detail: 'Scoped monitoring, escalation and planned recovery coordination; service hours and response terms agreed in writing.', level: 4 }
  ],
  comparison: [
    { label: 'Security assessment', from: 0 },
    { label: 'Malware scanning', from: 0 },
    { label: 'SSL review', from: 0 },
    { label: 'Vulnerability assessment & recommendations', from: 0 },
    { label: 'Security hardening', from: 1 },
    { label: 'Firewall configuration', from: 1 },
    { label: 'Automated backups', from: 1 },
    { label: 'Monthly security review', from: 1 },
    { label: 'Advanced WAF', from: 2 },
    { label: 'Access control hardening', from: 2 },
    { label: 'Security monitoring', from: 2 },
    { label: 'Malware remediation allowance', from: 2 },
    { label: 'Application & API security', from: 3 },
    { label: 'Database security review', from: 3 },
    { label: 'Cloud security', from: 3 },
    { label: 'Incident response planning', from: 3 },
    { label: 'Multi-application security', from: 4 },
    { label: 'Centralized security monitoring', from: 4 },
    { label: 'Disaster recovery planning', from: 4 },
    { label: 'Managed security advisory', from: 4 }
  ],
  examples: [
    ['Small business website', 'A focused website assessment, SSL review, malware scanning and prioritized recommendations.', 'basic'],
    ['E-commerce or customer portal', 'Scoped WAF, access hardening, backup checks and ongoing security monitoring.', 'premium'],
    ['Multi-application enterprise', 'Authorized application and cloud reviews, centralized monitoring and recovery planning.', 'elite']
  ],
  steps: [
    ['Assess', 'Confirm ownership or authorization, inventory agreed assets and establish the baseline.'],
    ['Prioritize', 'Agree on risk priorities, remediation scope, access requirements, costs and service levels.'],
    ['Protect', 'Perform approved assessments and implement agreed configuration changes with change controls.'],
    ['Monitor & improve', 'Review agreed controls, backups and findings; coordinate escalation and recovery where in scope.']
  ],
  safeguards: 'Security assessment and testing require explicit authorization and a defined scope. Changes, backups, data handling, monitoring frequency, incident escalation and response times are agreed before work. We do not promise absolute security, guaranteed detection, uninterrupted service or recovery of every lost file. Active incident response, emergency recovery and specialized forensics require separately confirmed scope.',
  relatedText: 'Building or upgrading a website or application? We can assess your development and security management needs separately.',
  relatedHref: '/build360',
  relatedLabel: 'Explore BUILD360 website and software packages.',
  briefHeading: "Let's assess your security requirements.",
  briefDescription: 'Select your package and the assets or support you need. Share only a high-level description in the initial enquiry; never include passwords, API keys, access tokens, sensitive logs or confidential customer data.',
  projectLabel: 'Security requirement',
  projectOptions: ['Website security assessment', 'Website hardening and maintenance', 'Malware protection or remediation', 'WAF and access control', 'Backup and recovery readiness', 'Application, API and cloud security', 'Multi-application security programme', 'Active incident — discuss availability', 'Help identify the right solution'],
  timingOptions: ['Discuss timeline', 'As soon as feasible', 'Within 30 days', 'Within 90 days', 'Planning for later'],
  faqs: [
    ['What does the setup price cover?', 'The introductory setup price covers the proposed package scope. Regular setup pricing and recurring management are shown separately. The quote confirms authorized assets, assessments, changes, deliverables and quantities.'],
    ['What does monthly security management include?', 'The selected plan determines the proposed recurring services. Website or application counts, monitoring frequency, support hours, response times, backup schedule and remediation allowance must be confirmed in writing.'],
    ['Are GST and third-party licences included?', 'GST, paid security tools, WAF, hosting, infrastructure, backup storage, software licences and other third-party fees are extra unless explicitly included in the written quotation.'],
    ['Can you guarantee that my website will never be hacked?', 'No. Security management reduces risk through agreed measures and reviews, but no service can guarantee complete protection, detection, uptime or recovery.'],
    ['Can you perform testing on any website?', 'No. We assess only assets that you own or are expressly authorized to have assessed, within a documented and agreed scope.'],
    ['What if my website is already compromised?', 'Request a separate assessment of the incident and available remediation scope. Emergency response, forensic investigations, recovery outcomes and timelines are not automatically included or guaranteed.'],
    ['Can I upgrade or protect more applications later?', 'Yes. We will reassess your asset inventory, requirements and existing controls and provide a scoped proposal for the additional systems and management.']
  ]
};
