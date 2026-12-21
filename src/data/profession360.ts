export const PROFESSION360_PLANS = [
  { name: 'BASIC', setup: '₹14,999', monthly: '₹1,999', purpose: 'Professional digital identity' },
  { name: 'STANDARD', setup: '₹29,999', monthly: '₹5,999', purpose: 'Digital practice management' },
  { name: 'PREMIUM', setup: '₹59,999', monthly: '₹14,999', purpose: 'Connected professional practice' },
  { name: 'ULTRA', setup: '₹1,49,999', monthly: '₹34,999', purpose: 'Intelligent practice automation' },
  { name: 'ELITE', setup: '₹3,99,999', monthly: '₹79,999', purpose: 'Enterprise practice transformation' }
] as const;

export const PROFESSION360_SECTORS = [
  'Accounting & compliance', 'Legal & documentation', 'Medical & healthcare',
  'Architecture & engineering', 'Education & training', 'Real estate & property',
  'Finance & insurance', 'Creative professionals', 'Consulting & HR', 'Fitness & wellness'
] as const;

export interface Profession360Profile {
  code: string;
  name: string;
  sector: typeof PROFESSION360_SECTORS[number];
  audience: string;
  outcome: string;
  headline: string;
  levels: [string[], string[], string[], string[], string[]];
  boundary?: string;
}

export const PROFESSION360_PROFILES: Profession360Profile[] = [
  {
    code: 'CA360', name: 'Chartered accountants', sector: 'Accounting & compliance', audience: 'CA firms and accounting practices',
    outcome: 'Tax calendars, client documents and compliance workflows', headline: 'Transform your accounting practice into a digital practice.',
    levels: [
      ['Professional information website', 'CA profile and service information', 'Permitted WhatsApp enquiries', 'Appointment requests', 'Professional email setup'],
      ['Client management system', 'Controlled document collection', 'Client onboarding forms', 'Compliance reminder system'],
      ['Client portal with access controls', 'Document request workflows', 'GST and tax deadline tracking', 'Invoice and payment tracking', 'Employee task management'],
      ['AI administrative receptionist', 'Reviewed client follow-ups', 'Compliance workflow automation', 'Accounting software integration assessment', 'Practice intelligence dashboard'],
      ['Multi-branch practice management', 'Advanced access controls', 'Custom practice management platform', 'Partner-level dashboards', 'Scoped enterprise workflow integrations']
    ],
    boundary: 'Professional communications, filings, tax advice and certifications remain subject to the practice’s applicable professional obligations and qualified review.'
  },
  {
    code: 'ADVOCATE360', name: 'Advocates & law firms', sector: 'Legal & documentation', audience: 'Advocates and legal chambers',
    outcome: 'Cases, hearings, documents and matter management', headline: 'Modern technology for professional legal practice.',
    levels: [
      ['Permitted professional information website', 'Office information', 'Appointment requests', 'Contact and enquiry management', 'Professional email setup'],
      ['Client intake management', 'Matter registration', 'Hearing calendar', 'Confidential document organization'],
      ['Case management dashboard', 'Lawyer-approved document templates', 'Controlled client communication portal', 'Hearing reminders', 'Fee and expense tracking'],
      ['Legal research assistance with human verification', 'Drafting assistance for advocate review', 'Case workflow automation', 'AI administrative receptionist', 'Junior advocate task management'],
      ['Multi-advocate firm management', 'Advanced matter management', 'Confidential document repository', 'Role-based access controls', 'Custom legal practice platform']
    ],
    boundary: 'Only permitted professional information and non-solicitation workflows are in scope. Advocates retain responsibility for legal advice, filings and professional communications under applicable rules.'
  },
  {
    code: 'HEALTH360', name: 'Doctors & healthcare', sector: 'Medical & healthcare', audience: 'Doctors, clinics and hospitals',
    outcome: 'Appointments, patient records and clinic administration', headline: 'Connected healthcare. Smarter practice management.',
    levels: [
      ['Clinic information website', 'Doctor profile', 'Clinic timings and location', 'Appointment requests', 'Administrative WhatsApp replies'],
      ['Appointment management', 'Patient registration workflow', 'Queue management', 'Appointment reminders', 'Reception dashboard'],
      ['Scoped patient-record management with privacy safeguards', 'Billing and invoicing', 'Administrative follow-up reminders', 'Clinical document organization', 'Staff management'],
      ['AI administrative receptionist', 'Multi-doctor scheduling', 'Clinical workflow coordination', 'Laboratory integration assessment', 'Clinic operations dashboard'],
      ['Multi-location clinic management', 'Scoped healthcare integrations', 'Advanced patient access controls', 'Departmental workflows', 'Healthcare operations intelligence']
    ],
    boundary: 'No automated diagnosis, prescriptions or clinical decisions. Work involving patient information requires appropriate authorization, privacy, consent and security safeguards; qualified clinicians retain responsibility.'
  },
  {
    code: 'DENTAL360', name: 'Dentists', sector: 'Medical & healthcare', audience: 'Dentists and dental clinics',
    outcome: 'Appointment coordination, dental charts and follow-ups', headline: 'Organize your dental practice from the first appointment to follow-up.',
    levels: [['Permitted clinic information website', 'Appointment requests and timings', 'Administrative contact workflow'], ['Reception calendar', 'Patient intake and consent workflow', 'Appointment reminders'], ['Clinician-managed dental chart records', 'Treatment schedule and billing workflow', 'Controlled client document access'], ['Multi-chair scheduling', 'Reviewed administrative reminders', 'Clinic operations dashboard'], ['Multi-clinic workflow design', 'Scoped clinical integrations', 'Role-based records and management reports']],
    boundary: 'Dental assessment and treatment decisions stay with qualified dental professionals. Patient records require authorized, privacy-aware handling.'
  },
  {
    code: 'PHYSIO360', name: 'Physiotherapists', sector: 'Medical & healthcare', audience: 'Physiotherapists and rehabilitation centres',
    outcome: 'Therapy schedules, rehabilitation records and progress tracking', headline: 'Spend less time scheduling and more time supporting your clients.',
    levels: [['Practice information website', 'Appointment requests', 'Service information and contact details'], ['Session booking calendar', 'Consent and administrative intake', 'Session reminders'], ['Practitioner-managed rehabilitation records', 'Session package and payment tracking', 'Progress record workflow'], ['Therapist scheduling automation', 'Reviewed follow-up workflows', 'Practice dashboard'], ['Multi-centre coordination', 'Custom rehabilitation record workflows', 'Scoped integrations and access policies']],
    boundary: 'The practitioner decides treatment and rehabilitation plans; the system helps organize authorized records and administrative tasks.'
  },
  {
    code: 'ARCHITECT360', name: 'Architects & interior designers', sector: 'Architecture & engineering', audience: 'Architecture and interior design practices',
    outcome: 'Project portfolios, drawings, estimates and approvals', headline: 'Keep design projects, client approvals and site records connected.',
    levels: [['Permitted practice information and portfolio', 'Project enquiry form', 'Professional email setup'], ['Client brief and project register', 'Estimate and meeting tracking', 'Drawing version organization'], ['Controlled client project portal', 'Revision and approval workflows', 'Milestone invoices'], ['Workflow automation for revisions and deadlines', 'Project resource and cost dashboard', 'Approved document sharing'], ['Multi-project and multi-office platform', 'Scoped design-tool integrations', 'Partner and project controls']],
    boundary: 'Professional designs, statutory submissions and certifications remain under appropriately qualified professionals.'
  },
  {
    code: 'ENGINEER360', name: 'Engineers & technical consultants', sector: 'Architecture & engineering', audience: 'Engineering and technical consulting firms',
    outcome: 'Technical projects, inspections, reports and quotations', headline: 'Turn technical project administration into a repeatable workflow.',
    levels: [['Professional capability website', 'Project enquiry form', 'Quotation request workflow'], ['Project and inspection register', 'Task schedules', 'Report template organization'], ['Controlled technical document workspace', 'Inspection evidence and revision workflow', 'Quotation and invoice tracking'], ['Inspection scheduling and reviewed reminders', 'Project performance dashboard', 'Scoped tool integrations'], ['Multi-team project platform', 'Role-based technical records', 'Custom reporting and integration architecture']],
    boundary: 'Engineering judgments, inspection sign-offs and technical certification remain the responsibility of qualified professionals.'
  },
  {
    code: 'CONSULTANT360', name: 'Consultants & advisory firms', sector: 'Consulting & HR', audience: 'Independent consultants and advisory practices',
    outcome: 'Client projects, proposals, retainers and deliverables', headline: 'Manage engagements from the first enquiry through delivery.',
    levels: [['Professional profile website', 'Consultation request form', 'Proposal enquiry workflow'], ['Client onboarding and CRM', 'Engagement and retainer tracker', 'Meeting calendar'], ['Client portal and deliverable tracking', 'Proposal and invoice workflow', 'Project task management'], ['Reviewed enquiry and follow-up automation', 'Capacity and revenue dashboard', 'Reusable engagement workflow'], ['Multi-consultant practice management', 'Custom reporting and access policies', 'Scoped enterprise integrations']]
  },
  {
    code: 'TUTOR360', name: 'Tutors & teachers', sector: 'Education & training', audience: 'Tutors, teachers and coaching centres',
    outcome: 'Student management, attendance, tests and fees', headline: 'Make student, class and fee administration easier to manage.',
    levels: [['Course information website', 'Admission enquiry form', 'Class schedule and contact details'], ['Admission and student register', 'Attendance and class schedules', 'Fee reminders'], ['Student or guardian portal', 'Assignments and test record workflows', 'Fee and attendance dashboard'], ['Timetable and reviewed administrative reminders', 'Batch performance reporting', 'Scoped learning-tool integrations'], ['Multi-centre learning administration', 'Role-based access for staff and guardians', 'Custom academic and fee reporting']],
    boundary: 'Student information, especially children’s records, requires appropriate guardian authorization, privacy and access controls.'
  },
  {
    code: 'REALTY360', name: 'Real estate professionals', sector: 'Real estate & property', audience: 'Real estate agents and property consultants',
    outcome: 'Listings, leads, site visits and transaction coordination', headline: 'Organize property enquiries without losing track of follow-ups.',
    levels: [['Authorized property catalogue website', 'Property enquiry form', 'Site visit request workflow'], ['Lead and listing register', 'Site visit calendar', 'Follow-up tracking'], ['Controlled property document workspace', 'Buyer requirement matching workflow', 'Quotation and transaction milestone tracker'], ['Reviewed lead assignment and reminders', 'Listing and enquiry performance dashboard', 'Scoped CRM integrations'], ['Multi-agent or multi-location platform', 'Role-based transaction records', 'Custom reporting and integrations']],
    boundary: 'Only authorized listing information; title verification, legal advice and regulated transaction responsibilities remain with competent professionals.'
  },
  {
    code: 'FINANCE360', name: 'Financial & insurance professionals', sector: 'Finance & insurance', audience: 'Financial and insurance practices',
    outcome: 'Client onboarding, renewals and document management', headline: 'Streamline administrative work while keeping professional judgment human.',
    levels: [['Permitted professional information website', 'Consultation request form', 'Administrative contact workflow'], ['Client onboarding and document checklist', 'Renewal calendar', 'Appointment tracking'], ['Controlled client portal', 'Service and renewal progress records', 'Fee and task tracking'], ['Reviewed administrative follow-ups', 'Operations dashboard', 'Scoped CRM and document integrations'], ['Multi-team access policies', 'Custom practice reporting and workflow controls', 'Scoped enterprise integrations']],
    boundary: 'No investment recommendation, insurance suitability decision, regulated advice or automated transaction execution is provided by this service.'
  },
  {
    code: 'VET360', name: 'Veterinarians', sector: 'Medical & healthcare', audience: 'Veterinarians and animal clinics',
    outcome: 'Animal records, vaccinations and appointment coordination', headline: 'Connect animal care appointments and clinic administration.',
    levels: [['Clinic information website', 'Appointment requests', 'Timings and contact information'], ['Pet owner and animal registration', 'Appointment calendar', 'Practitioner-approved reminder workflow'], ['Veterinarian-managed health records', 'Vaccination schedule records', 'Billing and follow-up coordination'], ['Multi-vet scheduling', 'Reviewed administrative follow-ups', 'Clinic operations dashboard'], ['Multi-clinic access controls', 'Scoped laboratory or system integrations', 'Custom animal and practice reporting']],
    boundary: 'Diagnosis, treatment and vaccination decisions remain with qualified veterinarians.'
  },
  {
    code: 'DESIGNER360', name: 'Designers', sector: 'Creative professionals', audience: 'Graphic, fashion and creative designers',
    outcome: 'Portfolios, briefs, design revisions and approvals', headline: 'Unify your portfolio, project briefs and creative delivery.',
    levels: [['Portfolio website', 'Project enquiry form', 'Service and contact information'], ['Client brief register', 'Quote and revision tracker', 'Project schedule'], ['Client approval portal', 'Asset and version organization', 'Invoice and milestone tracking'], ['Reviewed project reminders', 'Reusable approval workflows', 'Capacity dashboard'], ['Multi-designer studio platform', 'Scoped asset and design integrations', 'Team access controls']]
  },
  {
    code: 'PHOTO360', name: 'Photographers & videographers', sector: 'Creative professionals', audience: 'Photo and video studios',
    outcome: 'Event bookings, galleries, quotations and delivery', headline: 'Keep events, shoots, client approvals and delivery on track.',
    levels: [['Portfolio and service website', 'Event enquiry form', 'Booking requests'], ['Booking and client calendar', 'Quotation and shoot brief tracker', 'Payment milestone records'], ['Authorized client gallery and approvals', 'Delivery tracking', 'Project invoicing'], ['Reviewed booking reminders', 'Shoot assignment and delivery workflow', 'Studio dashboard'], ['Multi-team production platform', 'Scoped gallery and storage integrations', 'Access and retention controls']]
  },
  {
    code: 'FITNESS360', name: 'Fitness & wellness professionals', sector: 'Fitness & wellness', audience: 'Trainers, fitness studios and wellness practitioners',
    outcome: 'Memberships, session schedules and progress records', headline: 'Make membership and session administration simpler.',
    levels: [['Professional information website', 'Membership or session enquiries', 'Schedule and contact details'], ['Member onboarding', 'Session calendar', 'Membership and fee tracking'], ['Controlled member portal', 'Trainer-managed session and progress records', 'Attendance and payment dashboard'], ['Reviewed class and renewal reminders', 'Trainer assignment workflow', 'Studio operations dashboard'], ['Multi-location membership administration', 'Role-based access controls', 'Scoped integrations and reporting']],
    boundary: 'Health or fitness guidance stays with appropriate professionals; no automated health decisions or promised outcomes.'
  },
  {
    code: 'THERAPIST360', name: 'Psychologists & counsellors', sector: 'Fitness & wellness', audience: 'Psychologists and counselling practices',
    outcome: 'Confidential appointments, consent and session records', headline: 'Give confidential practice administration the care it deserves.',
    levels: [['Permitted practice information website', 'Appointment request workflow', 'Office and contact details'], ['Administrative intake and consent workflow', 'Session calendar', 'Discreet appointment reminders'], ['Controlled practitioner-managed records', 'Billing and session tracking', 'Confidential document access design'], ['Reviewed administrative scheduling', 'Practice workload dashboard', 'Access and retention workflow'], ['Multi-practitioner access controls', 'Custom practice administration', 'Scoped security and integration review']],
    boundary: 'No diagnosis, therapy or automated counselling. Sensitive records require strict authorization, consent and confidentiality safeguards.'
  },
  {
    code: 'CS360', name: 'Company secretaries', sector: 'Accounting & compliance', audience: 'Company secretaries and secretarial firms',
    outcome: 'Corporate records, statutory calendars and document workflows', headline: 'Organize entity records and statutory workflow administration.',
    levels: [['Permitted professional information website', 'Consultation enquiries', 'Professional email setup'], ['Entity and client register', 'Statutory task calendar', 'Document request checklist'], ['Controlled client portal', 'Board and corporate document workflow', 'Fee and task management'], ['Reviewed deadline reminders', 'Workflow and evidence tracker', 'Practice dashboard'], ['Multi-entity and multi-office management', 'Role-based confidential records', 'Scoped enterprise integrations']],
    boundary: 'Official filings, legal compliance judgments and certifications remain with authorized qualified professionals.'
  },
  {
    code: 'CMA360', name: 'Cost & management accountants', sector: 'Accounting & compliance', audience: 'Cost and management accounting firms',
    outcome: 'Cost analysis, reporting and client management', headline: 'Build a more organized cost and management accounting practice.',
    levels: [['Permitted professional information website', 'Consultation enquiries', 'Professional email setup'], ['Client and engagement register', 'Data request calendar', 'Report tracker'], ['Controlled data and report workspace', 'Cost reporting template workflows', 'Invoice and task management'], ['Reviewed reporting and deadline reminders', 'Engagement dashboard', 'Scoped accounting integration assessment'], ['Multi-office practice management', 'Advanced access and evidence controls', 'Custom reporting integrations']],
    boundary: 'Cost analysis judgments, official reports and certifications require qualified professional review.'
  },
  {
    code: 'SURVEYOR360', name: 'Surveyors & valuers', sector: 'Real estate & property', audience: 'Land surveyors and property valuation professionals',
    outcome: 'Survey records, maps, field reports and project tracking', headline: 'Connect fieldwork, authorized maps and client project records.',
    levels: [['Professional capability website', 'Survey enquiry form', 'Appointment request workflow'], ['Project and site visit register', 'Field record organization', 'Quotation tracking'], ['Controlled map and document workspace', 'Field evidence and report version workflow', 'Invoice and milestone tracking'], ['Reviewed visit and deadline reminders', 'Project and fieldwork dashboard', 'Scoped GIS integration assessment'], ['Multi-team survey administration', 'Role-based evidence management', 'Custom authorized data integrations']],
    boundary: 'Survey boundaries, valuation opinions and official certifications remain under appropriately qualified professionals and authorities.'
  },
  {
    code: 'RECRUITER360', name: 'Recruiters & HR consultants', sector: 'Consulting & HR', audience: 'HR consultants and recruitment practices',
    outcome: 'Candidates, interviews, job openings and placements', headline: 'Coordinate recruitment workflows and candidate communication.',
    levels: [['Professional information website', 'Employer and candidate enquiry forms', 'Contact workflow'], ['Authorized candidate and vacancy register', 'Interview scheduling', 'Employer follow-up tracking'], ['Controlled client portal', 'Placement and interview workflow', 'Invoice and task tracking'], ['Reviewed scheduling and administrative reminders', 'Hiring pipeline operations dashboard', 'Scoped recruitment-tool integrations'], ['Multi-team recruitment platform', 'Role-based candidate access and retention controls', 'Custom reporting and integrations']],
    boundary: 'Hiring decisions remain human-led, with appropriate candidate consent, privacy and fair employment practices.'
  }
];
