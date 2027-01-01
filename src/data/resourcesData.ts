export interface ResourceGuide {
  id: string;
  slug: string;
  title: string;
  category: 'Compliance' | 'Subsidies' | 'Finance' | 'Industrial' | 'Automation' | 'Security';
  readTime: string;
  metaTitle: string;
  metaDescription: string;
  publishedDate: string;
  summary: string;
  author: string;
  keyTakeaways: string[];
  sections: {
    heading: string;
    subheading?: string;
    content: string[];
    checklistItems?: string[];
    calloutBox?: { title: string; text: string };
  }[];
  relatedServices: string[];
  relatedSolutions: string[];
  directLinks?: { label: string; href: string; description?: string }[];
}

export const RESOURCE_GUIDES: Record<string, ResourceGuide> = {
  'gst-compliance-checklist-tamil-nadu': {
    id: 'gst-compliance-checklist-tamil-nadu',
    slug: 'gst-compliance-checklist-tamil-nadu',
    title: 'Complete GST Compliance Checklist for MSMEs in Tamil Nadu (2025–2026)',
    category: 'Compliance',
    readTime: '8 min read',
    metaTitle: 'MSME GST Compliance Checklist Tamil Nadu | Unikorn360',
    metaDescription: 'Essential GST compliance guide for Tamil Nadu businesses: monthly GSTR-1 & 3B timelines, GSTR-2B ITC reconciliation rules, E-Invoicing, and Rule 37 vendor payment penalties.',
    publishedDate: 'January 2025 (Updated)',
    summary: 'A step-by-step practical guide for manufacturers, wholesalers, and service providers in Tamil Nadu to avoid tax notices, maximize eligible input credit, and eliminate late fee exposure.',
    author: 'Unikorn360 Statutory Compliance Desk',
    keyTakeaways: [
      'Strict monthly timeline: GSTR-1 before 11th, GSTR-3B before 20th',
      'Under Section 16(2)(aa), never claim ITC unless invoice reflects in GSTR-2B',
      'Rule 37: Reversal of ITC + 18% interest if supplier is not paid within 180 days',
      'Mandatory E-Invoicing for taxpayers exceeding ₹5 Crore aggregate turnover in any preceding FY'
    ],
    sections: [
      {
        heading: '1. Monthly & Quarterly Filing Calendar',
        subheading: 'Critical dates every business owner must enforce',
        content: [
          'Late fees and interest on delayed GST payments accumulate rapidly. While the late fee is capped per day per Act, the compounding 18% per annum interest on net tax liability severely impacts cash reserves.',
          'Under the regular monthly scheme, outward sales (GSTR-1) must be finalized by the 11th of every month. For quarterly QRMP filers, the Invoice Furnishing Facility (IFF) is available till the 13th.'
        ],
        checklistItems: [
          '11th of month: GSTR-1 outward supply return filed',
          '13th of month: IFF cutoff for quarterly filers',
          '14th of month: GSTR-2B auto-generation and review',
          '20th of month: GSTR-3B summary return and cash tax offset'
        ]
      },
      {
        heading: '2. The GSTR-2B Reconciliation Protocol',
        subheading: 'How to prevent losing lakhs in uncredited input tax',
        content: [
          'Since the introduction of Section 16(2)(aa) of the CGST Act, Input Tax Credit (ITC) can only be availed if your supplier has uploaded the invoice in their GSTR-1 and it appears in your auto-drafted GSTR-2B.',
          'If you rely solely on purchase bills entered into Tally without checking GSTR-2B, any excess claim will trigger an automated DRC-01B or ASMT-10 scrutiny notice from the department demanding tax repayment plus interest.'
        ],
        calloutBox: {
          title: 'Unikorn360 Operating Rule',
          text: 'Never pay suppliers their final GST portion until the corresponding invoice is verified in your GSTR-2B portal report for the month.'
        }
      },
      {
        heading: '3. Rule 37: The 180-Day Vendor Payment Trap',
        subheading: 'A major cause of unexpected tax recoveries during audits',
        content: [
          'Under Rule 37 of the CGST Rules, if a recipient fails to pay the supplier the invoice value along with tax within 180 days from the invoice date, the ITC availed must be reversed in GSTR-3B along with interest at 18%.',
          'Once the payment is eventually made to the supplier, the ITC can be re-claimed. However, the interest paid to the government is permanently lost.'
        ]
      },
      {
        heading: '4. E-Invoicing & E-Way Bill Synchronization',
        subheading: 'Thresholds applicable to growing enterprises',
        content: [
          'Enterprises with aggregate turnover exceeding ₹5 Crore in any financial year from 2017–18 onwards must mandatorily generate Invoice Reference Numbers (IRN) with a signed QR code via the IRP portal.',
          'B2B invoices issued without an IRN are legally invalid under Rule 48(4), meaning the buyer cannot claim ITC and the supplier faces a penalty of up to ₹25,000 per invoice.'
        ]
      }
    ],
    relatedServices: ['gst-returns', 'itc-reconciliation', 'e-invoicing', 'gst-registration'],
    relatedSolutions: ['run-and-stay-compliant', 'start-a-business']
  },

  'msme-government-subsidy-schemes-tamil-nadu': {
    id: 'msme-government-subsidy-schemes-tamil-nadu',
    slug: 'msme-government-subsidy-schemes-tamil-nadu',
    title: 'Central & Tamil Nadu Government Subsidy Schemes for MSMEs (PMEGP, NEEDS, Capital Subsidy)',
    category: 'Subsidies',
    readTime: '10 min read',
    metaTitle: 'Tamil Nadu MSME Subsidies: PMEGP & NEEDS Guide | UNIKORN360',
    metaDescription: 'Practical guide to PMEGP, NEEDS, and Tamil Nadu state capital subsidies for MSMEs. Review eligibility, required documents, and official portals before filing.',
    publishedDate: 'January 2025',
    summary: 'Everything Tamil Nadu entrepreneurs need to know about securing legitimate central and state subsidies, calculating eligible amounts, avoiding middleman traps, and unlocking stalled claims.',
    author: 'Unikorn360 Government Incentives Team',
    keyTakeaways: [
      'PMEGP provides 25% to 35% margin money subsidy on project costs up to ₹50 Lakhs (Manufacturing)',
      'NEEDS (Tamil Nadu) provides 25% subsidy up to ₹75 Lakhs + 3% interest subvention for educated youth',
      'Tamil Nadu State Capital Subsidy provides 25% subsidy on eligible plant and machinery',
      'Crucial rule: Applications must be initiated before commercial production starts'
    ],
    sections: [
      {
        heading: '1. Prime Minister’s Employment Generation Programme (PMEGP)',
        subheading: 'Central Government Flagship Credit-Linked Scheme',
        content: [
          'Administered by KVIC, PMEGP is one of the most reliable subsidy routes for micro-enterprises. For manufacturing projects up to ₹50 Lakhs and service projects up to ₹20 Lakhs, the government provides margin money assistance deposited directly into a 3-year term deposit in your lending bank.',
          'In rural areas and for special categories (including SC/ST, Women, Minorities, and Ex-servicemen), the subsidy percentage reaches 35% of total project cost. In urban centers, it is 25%.'
        ],
        checklistItems: [
          'Age: Above 18 years (no upper age limit)',
          'Education: Minimum 8th standard pass for manufacturing projects above ₹10L',
          'Own Contribution: 5% for special categories; 10% for general categories',
          'Lock-in Period: 3 years under bank fixed deposit lien'
        ]
      },
      {
        heading: '2. NEEDS Scheme (New Entrepreneur-cum-Enterprise Development Scheme)',
        subheading: 'Tamil Nadu State Government Special Incentive',
        content: [
          'Designed specifically for first-generation educated entrepreneurs in Tamil Nadu, the NEEDS scheme offers 25% subsidy on project costs between ₹10 Lakhs and ₹5 Crores, subject to a maximum subsidy cap of ₹75 Lakhs.',
          'In addition to the capital subsidy, beneficiaries receive a 3% interest subvention on the term loan for the entire repayment tenure, significantly reducing monthly EMI outgo.'
        ]
      },
      {
        heading: '3. Tamil Nadu State MSME Capital Subsidy (25%)',
        subheading: 'Direct assistance on factory plant and machinery',
        content: [
          'Existing or new manufacturing MSMEs installing new plant and machinery in Tamil Nadu are eligible for a 25% capital subsidy on the value of eligible equipment.',
          'Units located in backward industrial blocks or specialized clusters (such as leather in Tirupathur/Ranipet districts) may receive additional special capital subsidies.'
        ]
      },
      {
        heading: '4. How to Recover Stalled or Delayed Subsidies',
        subheading: 'Administrative escalation without paying unauthorized commissions',
        content: [
          'Many genuine MSMEs submit subsidy files that remain stuck for 12 to 24 months in District Industries Centres (DIC) or regional bank offices due to minor clerical mismatches or lack of active follow-up.',
          'Unikorn360 prepares structured administrative appeals, Right to Information (RTI) status inquiries, and Central Public Grievance Redress and Monitoring System (CPGRAMS) escalation petitions to track and unlock stalled subsidy disbursements legally.'
        ]
      },
      {
        heading: '5. Official Portals & Eligibility Verification Notice',
        subheading: 'Always confirm current scheme thresholds before filing',
        content: [
          'Scheme ceilings, category percentages, and application windows are revised periodically by the competent government authorities. Before preparing an application, confirm current circulars directly on official portals: PMEGP (kviconline.gov.in/pmegpeportal), Tamil Nadu MSME / NEEDS & State Capital Subsidy (msmeonline.tn.gov.in), and Udyam Registration (udyamregistration.gov.in).',
          'UNIKORN360 provides documentation readiness and application coordination support only. Eligibility determination, sanction, and subsidy disbursement rest solely with the relevant government agency and lending bank.'
        ]
      }
    ],
    relatedServices: ['pmegp-subsidy', 'needs-scheme', 'capital-subsidy', 'generator-subsidy'],
    relatedSolutions: ['get-business-funding', 'expand-your-business']
  },

  'dpr-preparation-guide-msme-bank-loans': {
    id: 'dpr-preparation-guide-msme-bank-loans',
    slug: 'dpr-preparation-guide-msme-bank-loans',
    title: 'How to Prepare a Bank-Ready Detailed Project Report (DPR) & CMA Data',
    category: 'Finance',
    readTime: '9 min read',
    metaTitle: 'Bank-Ready DPR & CMA Data Guide for MSME Loans | UNIKORN360',
    metaDescription: 'Step-by-step MSME DPR & CMA guide covering project cost, DSCR, break-even, and bank checklists for term loans and working capital in Tamil Nadu.',
    publishedDate: 'February 2025',
    summary: 'A financial architect’s guide to structuring project costs, DSCR calculations, cash flows, and working capital limits that pass bank credit committee scrutiny on the first submission.',
    author: 'Unikorn360 Financial Advisory Desk',
    keyTakeaways: [
      'Credit managers judge viability on Debt Service Coverage Ratio (DSCR), ideally between 1.5 and 2.0',
      'Never copy-paste generic industry financial ratios; projections must balance against your historical GST turnover',
      'Working capital must be justified using the Nayak Committee turnover method (20% bank finance minimum)',
      'Include 3 competitive supplier machinery quotations and architect cost estimates for civil works'
    ],
    sections: [
      {
        heading: '1. What Credit Officers Actually Look For in a DPR',
        subheading: 'Beyond pretty covers and executive summaries',
        content: [
          'When a bank branch credit officer reviews a loan file, they look for answers to three fundamental questions: Can this factory produce and sell the projected volume? Will the cash flow cover principal and interest comfortably? If something goes wrong, what is the security and promoter net worth?',
          'A generic 5-page write-up cannot answer these questions. A bankable DPR includes promoter background, process flowcharts, machine specifications, raw material supplier details, power/water sanction proofs, and 5-year audited financial models.'
        ]
      },
      {
        heading: '2. Building Realistic CMA (Credit Monitoring Arrangement) Projections',
        subheading: 'The mathematical backbone of your loan appraisal',
        content: [
          'CMA data forms the core submission required by all public and private commercial banks. It consists of past audited figures (2-3 years) and projections for the proposed loan tenure.',
          'The most critical ratio is the Average Debt Service Coverage Ratio (DSCR). If DSCR is below 1.25, the bank considers repayment risky. If it is shown as an unrealistic 4.0+, the credit officer suspects artificially inflated margins. A healthy DSCR range is 1.50 to 1.85.'
        ]
      },
      {
        heading: '3. Sizing Working Capital: Nayak vs Tandon Formulas',
        subheading: 'How to prevent your Cash Credit (CC) limit from being cut',
        content: [
          'For MSME manufacturing and trading units with limits up to ₹5–10 Crores, banks apply the Nayak Committee Turnover Method: total working capital requirement is calculated as 25% of projected annual turnover, where the promoter brings in 5% as margin and the bank finances 20%.',
          'For larger or inventory-heavy units, the Traditional MPBF (Maximum Permissible Bank Finance) method applies, assessing raw material holding periods, work-in-progress days, and debtor collection periods.'
        ]
      },
      {
        heading: '4. Common Documentation Checklist Before Approaching a Bank',
        subheading: 'Organize promoter, technical, and financial records early',
        content: [
          'Banks evaluate DPRs and CMA projections alongside verifiable promoter and entity records. Preparing accurate supplier quotations and historical statements up front helps avoid avoidable back-and-forth during credit appraisal.',
          'UNIKORN360 prepares structured DPR and CMA documentation support; loan sanction, interest rate, collateral terms, and approval decisions rest solely with the lending bank or financial institution.'
        ],
        checklistItems: [
          'Udyam Registration, GST certificate, and entity incorporation records',
          'Last 2–3 years of audited financials, ITRs, and 12-month GST returns (for existing units)',
          'Machinery quotations with supplier GST details and civil construction estimates',
          'Proposed site ownership/lease documents and power/statutory clearance status'
        ]
      }
    ],
    relatedServices: ['dpr-preparation', 'cma-data', 'working-capital', 'business-loans'],
    relatedSolutions: ['get-business-funding', 'start-a-business']
  },

  'factory-licence-tnpcb-consent-guide': {
    id: 'factory-licence-tnpcb-consent-guide',
    slug: 'factory-licence-tnpcb-consent-guide',
    title: 'Industrial Licencing in Tamil Nadu: Factory Licence & TNPCB Consent (CTE / CTO) Explained',
    category: 'Industrial',
    readTime: '11 min read',
    metaTitle: 'Factory Licence & TNPCB CTE/CTO Guide (TN) | UNIKORN360',
    metaDescription: 'Complete roadmap for Factory Plan approvals, DIS licences, and TNPCB Consent to Establish (CTE) & Operate (CTO) in Tamil Nadu manufacturing clusters.',
    publishedDate: 'February 2025',
    summary: 'A practical compliance guide for factory promoters, tanners, and manufacturers in Vaniyambadi, Ambur, Ranipet, and across Tamil Nadu navigating environmental and industrial safety approvals.',
    author: 'Unikorn360 Industrial Projects Team',
    keyTakeaways: [
      'Factories Act applies to units with 10+ workers using electric power or 20+ workers without power',
      'TNPCB classifies units into Red, Orange, Green, and White categories based on pollution potential',
      'Never install machinery before obtaining Consent to Establish (CTE)',
      'Consent to Operate (CTO) requires prior zero-liquid discharge (ZLD) or ETP verification in leather clusters'
    ],
    sections: [
      {
        heading: '1. The Factories Act, 1948 Approval Process',
        subheading: 'Plan approval vs Licence to Operate',
        content: [
          'Before constructing a factory shed or installing industrial machinery, blue-print drawings must be submitted to the Directorate of Industrial Safety and Health (DISH) for Plan Approval under Form 1.',
          'The drawings must demonstrate adequate natural lighting, ventilation, emergency escape stairs, minimum working space per employee (14.2 cubic meters), and sanitary facilities.',
          'Once construction is completed, Form 2 is submitted for the grant of Factory Licence in Form 4.'
        ]
      },
      {
        heading: '2. Tamil Nadu Pollution Control Board (TNPCB) Consents',
        subheading: 'CTE vs CTO on the OCMMS Portal',
        content: [
          'Under the Water (Prevention & Control of Pollution) Act and Air Act, all manufacturing units must obtain Consent to Establish (CTE) before beginning site preparation or installing plant equipment.',
          'After plant completion and installation of pollution control devices (Effluent Treatment Plant or Bag Filters), the enterprise must apply for Consent to Operate (CTO) before commercial trials.'
        ]
      },
      {
        heading: '3. Special Cluster Regulations: Vaniyambadi & Palar Valley Basin',
        subheading: 'Leather, footwear, and textile specific environmental requirements',
        content: [
          'The leather tanning and processing cluster in Vaniyambadi, Ambur, and Ranipet is subject to stringent environmental oversight, including mandatory connection to Common Effluent Treatment Plants (CETPs) or individual Zero Liquid Discharge (ZLD) installations.',
          'Unikorn360 works with factory engineers to ensure trade effluent flow diagrams, hazardous waste authorization (Form 1), and water balance sheets comply with both National Green Tribunal (NGT) directives and TNPCB board standards.'
        ]
      },
      {
        heading: '4. Official Regulatory Portals & Compliance Notice',
        subheading: 'Confirm current filing rules and fee schedules directly',
        content: [
          'Verify active forms, category lists, and consent fees directly on official portals: Directorate of Industrial Safety and Health (dish.tn.gov.in) and Tamil Nadu Pollution Control Board / OCMMS (tnpcb.gov.in / tnocmms.nic.in).',
          'UNIKORN360 provides documentation coordination and engineering preparation support only; inspections, consent conditions, and licence approvals are issued solely by DISH, TNPCB, and competent statutory authorities.'
        ]
      }
    ],
    relatedServices: ['factory-licence', 'tnpcb-approvals', 'fire-noc', 'project-feasibility'],
    relatedSolutions: ['expand-your-business', 'run-and-stay-compliant']
  },

  'msme-business-automation-roadmap': {
    id: 'msme-business-automation-roadmap',
    slug: 'msme-business-automation-roadmap',
    title: 'Business Automation Roadmap for MSMEs: Moving from Paper & WhatsApp to Automated Control',
    category: 'Automation',
    readTime: '7 min read',
    metaTitle: 'MSME Business Automation Roadmap | Unikorn360 Systems',
    metaDescription: 'Step-by-step playbook for Indian MSMEs to automate customer order pipelines, WhatsApp billing notices, inventory tracking, and daily owner dashboards.',
    publishedDate: 'March 2025',
    summary: 'How small factory owners and traders can automate 80% of daily clerical routine without hiring software engineers or spending lakhs on complex ERPs.',
    author: 'Unikorn360 AI & Systems Desk',
    keyTakeaways: [
      'Do not buy heavyweight ERPs that your staff will abandon in 30 days',
      'Automate the 3 biggest friction points first: order logging, payment reminders, and dispatch status',
      'Integrate official WhatsApp Business API with Google Sheets to create a zero-friction CRM',
      'Build a single morning executive dashboard so you never have to ask "how much did we collect yesterday?"'
    ],
    sections: [
      {
        heading: '1. The "Human Router" Problem in Small Business',
        subheading: 'Why business owners stay trapped in daily operations',
        content: [
          'In most enterprises with 5 to 50 employees, the promoter acts as the single point of failure. Every price quotation, delivery question, supplier follow-up, and staff payment query routes through the owner’s mobile phone.',
          'This operational bottleneck prevents the founder from focusing on business development, key client relationships, or strategic capacity expansion.'
        ]
      },
      {
        heading: '2. Phase 1: Customer Lead & Order Automation',
        subheading: 'Capturing every enquiry without manual data entry',
        content: [
          'By connecting customer WhatsApp inquiries and website forms into a unified Google Workspace or Notion pipeline, every lead is automatically assigned a tracking ID, quotation template, and follow-up date.',
          'When an order is confirmed, the system auto-generates the proforma invoice and notifies the dispatch supervisor instantly.'
        ]
      },
      {
        heading: '3. Phase 2: Automated Accounts Receivable Pipelines',
        subheading: 'Recovering cash without awkward phone calls',
        content: [
          'Instead of office staff manually dialing customers about overdue invoices, automated polite WhatsApp notifications are triggered 3 days before the due date, on the due date, and at 7-day intervals post-due date with copy of invoice and UPI payment links.',
          'Clients who implement this systematic pipeline consistently reduce their Days Sales Outstanding (DSO) by 18 to 25 days within 90 days of rollout.'
        ]
      },
      {
        heading: '4. Phase 3: The Morning Executive Dashboard',
        subheading: 'One screen on your mobile phone at 8:00 AM',
        content: [
          'Connect billing data, bank balances, dispatch quantities, and pending factory orders into a single executive dashboard. Before walking onto the factory floor, the promoter knows exact cash positions, yesterday’s billings, and today’s delivery commitments.'
        ]
      }
    ],
    relatedServices: ['business-automation', 'business-dashboards', 'crm-setup', 'document-automation'],
    relatedSolutions: ['automate-your-business', 'digitise-your-business']
  },

  'supabase-rls-security-checklist': {
    id: 'supabase-rls-security-checklist',
    slug: 'supabase-rls-security-checklist',
    title: 'Supabase RLS Security Checklist Before Going Live (2027)',
    category: 'Security',
    readTime: '9 min read',
    metaTitle: 'Supabase RLS Security Checklist Before Launch (2027) | UNIKORN360',
    metaDescription: 'Practical pre-launch Supabase security checklist covering Row Level Security (RLS), anon vs service_role keys, Storage bucket rules, Edge Functions, and Auth.',
    publishedDate: 'January 2027',
    summary: 'A hands-on pre-launch review checklist for SaaS founders and developers using Supabase and PostgreSQL to catch common data exposure risks before real customers sign up.',
    author: 'UNIKORN360 Security Engineering Desk',
    keyTakeaways: [
      'Enable Row Level Security (RLS) on every exposed table and define explicit SELECT, INSERT, UPDATE, and DELETE policies',
      'Never expose service_role or sb_secret_ keys inside browser code, Vite builds, or public repositories',
      'Keep customer uploads in private Storage buckets with owner- or role-scoped object policies',
      'Verify every critical table using anon, authenticated User A, and cross-tenant User B tests before launch'
    ],
    sections: [
      {
        heading: '1. Row Level Security (RLS) on Every Exposed Table',
        subheading: 'Why client-side filters are never a security boundary',
        content: [
          'Supabase exposes PostgreSQL schemas through PostgREST using your public anon or publishable key. Any table without Row Level Security enabled—or with overly broad USING (true) policies—can be queried directly outside your UI.',
          'Review every table in the public schema separately for SELECT, INSERT, UPDATE, and DELETE. Official guidance: supabase.com/docs/guides/database/postgres/row-level-security.'
        ],
        checklistItems: [
          'RLS enabled on every PostgREST-exposed table',
          'Explicit role targets (TO authenticated / TO anon) instead of broad {public} defaults',
          'No accidental USING (true) on customer, payment, or internal operational tables',
          'INSERT and UPDATE policies include strict WITH CHECK clauses'
        ]
      },
      {
        heading: '2. Service Role Keys, Grants & SECURITY DEFINER Functions',
        subheading: 'Keep privileged credentials strictly server-side',
        content: [
          'Your service_role or secret key bypasses RLS completely. Confirm it lives only inside server-side runtime environments (Cloudflare Functions, backend APIs, or Edge Functions) and never appears inside VITE_* or NEXT_PUBLIC_* variables.',
          'Audit table-level GRANT privileges alongside RLS, and review every SECURITY DEFINER function to confirm explicit search_path and caller-role checks. Official reference: supabase.com/docs/guides/api/api-keys.'
        ],
        checklistItems: [
          'Search built dist/ bundles for service_role and sb_secret_ prefixes',
          'Revoke unnecessary anon / TRUNCATE grants on sensitive tables',
          'Verify SET search_path = \'\' on SECURITY DEFINER functions'
        ]
      },
      {
        heading: '3. Storage Buckets, Auth & Edge Functions',
        subheading: 'Protect files, admin endpoints, and webhook handlers',
        content: [
          'Store private customer files (IDs, invoices, contracts) inside private buckets (public = false) protected by storage.objects policies, and serve sensitive downloads via short-lived signed URLs.',
          'Verify JWT identity server-side (supabase.auth.getUser()) inside every admin API route and Edge Function. Never trust client-supplied user_id, email, or editable user_metadata for admin permissions.'
        ],
        calloutBox: {
          title: 'Security Limitation Notice',
          text: 'No checklist guarantees complete security. Verify every control against your application\'s actual threat model, user roles, and legal obligations. Need a focused review before launch? Explore /services/security-maintenance/database-supabase-security-review.'
        }
      }
    ],
    relatedServices: ['database-supabase-security-review', 'ai-generated-code-security-review', 'website-application-maintenance'],
    relatedSolutions: ['run-and-stay-compliant'],
    directLinks: [
      {
        label: 'Database & Supabase Security Review',
        href: '/services/security-maintenance/database-supabase-security-review',
        description: 'Scoped RLS, auth boundary, grants and secret-leakage review before launch.'
      },
      {
        label: 'Security & Maintenance Division',
        href: '/services/security-maintenance',
        description: 'Explore all UNIKORN360 security audits and ongoing maintenance retainers.'
      }
    ]
  },

  'auditing-ai-generated-apps-security': {
    id: 'auditing-ai-generated-apps-security',
    slug: 'auditing-ai-generated-apps-security',
    title: 'Auditing AI-Generated Apps: Cursor, Lovable, Bolt and v0',
    category: 'Security',
    readTime: '8 min read',
    metaTitle: 'Auditing AI-Generated Apps (Cursor, Lovable, Bolt, v0) | UNIKORN360',
    metaDescription: 'How to spot hardcoded secrets, missing auth checks, open Supabase RLS, unverified webhooks, and client-side pricing flaws in AI-generated web apps.',
    publishedDate: 'January 2027',
    summary: 'AI coding tools accelerate MVP delivery—but frequently skip authorisation boundaries and production hardening. Use this practical checklist before onboarding paying customers.',
    author: 'UNIKORN360 Security Engineering Desk',
    keyTakeaways: [
      'AI tools optimize for "it works on screen", not cross-tenant security boundaries',
      'Always check for hardcoded keys, unauthenticated admin routes, and client-calculated payment totals',
      'Verify payment and messaging webhook signatures using raw request bodies before mutating records',
      'Pair automated scans with a human walkthrough of every write endpoint and privileged database call'
    ],
    sections: [
      {
        heading: '1. Five Security Gaps Commonly Left Behind by AI Builders',
        subheading: 'What automated UI testing misses',
        content: [
          'Applications generated rapidly with Cursor, Lovable, Bolt.new, or v0 often pass visual QA while leaving dangerous gaps in their API and database layers.',
          'Before accepting real user signups or payments, inspect every endpoint that creates, updates, deletes, or exports data.'
        ],
        checklistItems: [
          'Hardcoded API keys or privileged database credentials committed inside frontend files',
          'Missing server-side ownership checks (User A modifying User B\'s record by changing an ID)',
          'Admin panels hidden only in the UI while underlying API routes accept unauthenticated calls',
          'Payment totals or discount logic computed on the client instead of verified on the server',
          'Webhook handlers (Razorpay, Stripe, WhatsApp) accepting unsigned POST requests'
        ]
      },
      {
        heading: '2. Quick Pre-Launch Audit Workflow',
        subheading: 'A practical 3-step manual pass before go-live',
        content: [
          'First, inspect your production build output (dist/) and environment variable prefixes to confirm zero secret leakage. Second, call every sensitive API route with no token (expect HTTP 401) and a standard non-admin token (expect HTTP 403). Third, test cross-account read/write access on database tables and private file buckets.',
          'Reference guidance: OWASP Top 10 (owasp.org/www-project-top-ten/) and Supabase Security Advisors inside your project dashboard.'
        ]
      },
      {
        heading: '3. When to Commission a Human-Led Security Review',
        subheading: 'Focused scope before real customer data enters production',
        content: [
          'If your AI-generated app collects customer PII, handles payments, exposes multi-tenant dashboards, or runs an admin portal, a focused human-led review catches business-logic and authorisation issues that generic linters miss.',
          'UNIKORN360 offers scoped pre-launch reviews covering AI-generated code and Supabase backends. Visit /services/security-maintenance/ai-generated-code-security-review to discuss your project scope.'
        ]
      }
    ],
    relatedServices: ['ai-generated-code-security-review', 'database-supabase-security-review', 'api-security-review'],
    relatedSolutions: ['run-and-stay-compliant'],
    directLinks: [
      {
        label: 'AI-Generated Code Security Review',
        href: '/services/security-maintenance/ai-generated-code-security-review',
        description: 'Human pre-launch review for Cursor, Lovable, Bolt, v0 and Copilot apps.'
      },
      {
        label: 'Security & Maintenance Division',
        href: '/services/security-maintenance',
        description: 'Explore all UNIKORN360 security audits and ongoing maintenance retainers.'
      }
    ]
  },

  'tamil-nadu-msme-subsidy-checklist': {
    id: 'tamil-nadu-msme-subsidy-checklist',
    slug: 'tamil-nadu-msme-subsidy-checklist',
    title: 'Tamil Nadu MSME Subsidy Eligibility & Documentation Checklist',
    category: 'Subsidies',
    readTime: '7 min read',
    metaTitle: 'Tamil Nadu MSME Subsidy Checklist: Eligibility & Documents | UNIKORN360',
    metaDescription: 'Actionable Tamil Nadu MSME subsidy checklist covering PMEGP, NEEDS & state capital subsidy pre-filing documents, official portals, and common delay mistakes.',
    publishedDate: 'January 2027',
    summary: 'A practical companion checklist to our main subsidy guide—use this to verify documents, supplier quotations, and official scheme rules before submitting a Tamil Nadu MSME subsidy file.',
    author: 'UNIKORN360 Government Incentives Team',
    keyTakeaways: [
      'Confirm live scheme thresholds on kviconline.gov.in/pmegpeportal and msmeonline.tn.gov.in before applying',
      'Apply before ordering machinery or starting commercial production',
      'Ensure promoter names match exactly across Aadhaar, PAN, Udyam, and bank accounts',
      'Avoid anyone promising guaranteed subsidy approvals'
    ],
    sections: [
      {
        heading: '1. Pre-Filing Document Checklist',
        subheading: 'Tick off each folder before portal submission',
        content: [
          'Many legitimate applications stall because of clerical mismatches or incomplete quotations rather than project viability. For detailed scheme explanations, read our companion guide at /resources/msme-government-subsidy-schemes-tamil-nadu.'
        ],
        checklistItems: [
          'Aadhaar & PAN of promoter(s) with identical spelling and DOB',
          'Educational qualification certificate (where required for PMEGP / NEEDS)',
          'Entity registration (Proprietorship / Partnership / LLP / Pvt Ltd) and Udyam Registration (udyamregistration.gov.in)',
          'Itemised GST-registered machinery quotations aligned with DPR project cost',
          'Registered lease deed or ownership proof + EB/power feasibility for manufacturing units',
          'Own-contribution bank readiness and last 6–12 months bank statements'
        ]
      },
      {
        heading: '2. Official Portals & Eligibility Notice',
        subheading: 'Always verify active government circulars directly',
        content: [
          'Verify active scheme limits and deadlines on official portals: PMEGP (kviconline.gov.in/pmegpeportal), Tamil Nadu MSME / NEEDS & Capital Subsidy (msmeonline.tn.gov.in), and Udyam (udyamregistration.gov.in).',
          'UNIKORN360 provides documentation readiness and coordination support only (SETUP360). Eligibility, sanction, and subsidy disbursement rest solely with the competent government agency and lending bank.'
        ]
      }
    ],
    relatedServices: ['government-scheme-application-support', 'dpr-loan-documentation', 'gst-udyam-assistance'],
    relatedSolutions: ['get-business-funding', 'expand-your-business']
  },

  'msme-bank-loan-dpr-checklist': {
    id: 'msme-bank-loan-dpr-checklist',
    slug: 'msme-bank-loan-dpr-checklist',
    title: 'MSME Bank Loan Documentation & DPR Preparation Checklist',
    category: 'Finance',
    readTime: '7 min read',
    metaTitle: 'MSME Bank Loan & DPR Documentation Checklist | UNIKORN360',
    metaDescription: 'Practical checklist of KYC, GST, financial statements, CMA data, and supplier quotations to organize before submitting an MSME bank loan DPR in Tamil Nadu.',
    publishedDate: 'January 2027',
    summary: 'An operational companion checklist to our DPR guide—align your GST turnover, bank credits, machinery quotations, and CMA projections before walking into the bank branch.',
    author: 'UNIKORN360 Financial Advisory Desk',
    keyTakeaways: [
      'Reconcile 12-month GSTR-3B turnover with bank statement credits before projecting revenue',
      'Keep DSCR and working-capital assumptions grounded in realistic operating margins',
      'Bundle KYC, financials, quotations, and property records into one indexed submission folder',
      'Loan approvals and terms rest solely with the lending bank'
    ],
    sections: [
      {
        heading: '1. Complete Bank Loan & DPR Document Checklist',
        subheading: 'Prepare cleanly before approaching credit appraisal',
        content: [
          'For full methodology on DSCR and working-capital sizing, read our main guide at /resources/dpr-preparation-guide-msme-bank-loans. Official MSME policy references: udyamregistration.gov.in, cgtmse.in, and rbi.org.in.'
        ],
        checklistItems: [
          'Promoter PAN, Aadhaar, address proof, and entity incorporation / GST / Udyam records',
          'Last 2–3 years audited financials & ITRs (for existing units)',
          'Last 12 months GSTR-3B / GSTR-1 summary and primary bank statements (PDF)',
          'DPR narrative covering business model, capacity, buyers, and implementation schedule',
          'CMA data with realistic DSCR, Debt-Equity, Current Ratio, and Break-Even calculations',
          'GST-registered machinery quotations, civil estimates, and site lease/ownership documents'
        ]
      },
      {
        heading: '2. Common Filing Limitation Notice',
        subheading: 'Documentation support without approval guarantees',
        content: [
          'UNIKORN360 provides structured DPR, CMA, and documentation preparation support only. Credit appraisal, collateral requirements, interest rates, and loan sanction decisions are made exclusively by the lending bank or financial institution.'
        ]
      }
    ],
    relatedServices: ['dpr-loan-documentation', 'business-planning-financial-feasibility', 'government-scheme-application-support'],
    relatedSolutions: ['get-business-funding', 'start-a-business']
  },

  'social-media-marketing-costs-tamil-nadu': {
    id: 'social-media-marketing-costs-tamil-nadu',
    slug: 'social-media-marketing-costs-tamil-nadu',
    title: 'Social Media Marketing Costs for Small Businesses in Tamil Nadu',
    category: 'Automation',
    readTime: '6 min read',
    metaTitle: 'Social Media Marketing Costs for Small Businesses in TN | UNIKORN360',
    metaDescription: 'Honest breakdown of monthly social media management costs in Tamil Nadu: what retainers include, separate ad spend, reels scripts, and hidden fees to avoid.',
    publishedDate: 'January 2027',
    summary: 'Small businesses across Chennai, Coimbatore, Vellore, and Tamil Nadu receive quotes ranging from ₹5,000/month to ₹50,000+/month. Here is what actually separates template posting from real growth retainers.',
    author: 'UNIKORN360 Growth Strategy Desk',
    keyTakeaways: [
      'Monthly cost depends on strategy, custom design, reels scripting/editing, and bilingual EN/TA copywriting',
      'Always keep Meta/Instagram ad spend billed directly to your own ad account card to avoid hidden markups',
      'Clarify approval workflows, raw creative ownership, and exclusions (24/7 DM handling, shoots, paid boosts) upfront',
      'Organic social builds trust and discoverability over months—avoid agencies promising overnight viral sales'
    ],
    sections: [
      {
        heading: '1. What Drives Monthly Social Media Pricing in Tamil Nadu',
        subheading: 'Comparing template posting against strategic content management',
        content: [
          'Two agencies can both quote "social media marketing" yet deliver completely different outcomes. Lower-cost packages typically recycle generic templates with minimal brand context, whereas structured retainers build consistent positioning across English and Tamil/Tanglish audiences.'
        ],
        checklistItems: [
          'Number of monthly static posts, carousels, and short-form reel scripts/edits',
          'Original English, Tamil, or Tanglish copywriting tailored to buyer objections',
          'Custom graphic design aligned with your brand identity rather than stock quotes',
          'Monthly reporting tied to reach, profile actions, and enquiry quality'
        ]
      },
      {
        heading: '2. Always Separate Management Fees from Ad Spend',
        subheading: 'Eliminate hidden media markups',
        content: [
          'Paid Meta, Instagram, or Google ad budgets should be paid directly on your own business ad account card. Keep the agency management fee clearly itemized so you always know how much reaches the ad platform versus creative production.'
        ]
      },
      {
        heading: '3. Questions to Ask Before Signing a Retainer',
        subheading: 'Protect your brand and creative assets',
        content: [
          'Ask whether you approve every post before publishing, who owns the raw editable creatives, and what is explicitly excluded from the monthly fee (on-site video shoots, 24/7 customer support replies, or paid influencer payouts).',
          'Organic social media compounds over months by reinforcing trust with buyers who also discover you on Google and WhatsApp.'
        ]
      }
    ],
    relatedServices: ['social-media-content-management', 'paid-advertising-management'],
    relatedSolutions: ['grow-sales'],
    directLinks: [
      {
        label: 'Social Media & Content Management',
        href: '/services/marketing-creator-campaigns/social-media-content-management',
        description: 'Recurring EN/TA content strategy, calendars, reels scripting and reporting.'
      },
      {
        label: 'Marketing & Creator Campaigns Division',
        href: '/services/marketing-creator-campaigns',
        description: 'Explore paid ads, SEO, social media and regional creator campaign services.'
      }
    ]
  },

  'whatsapp-business-automation-manufacturers': {
    id: 'whatsapp-business-automation-manufacturers',
    slug: 'whatsapp-business-automation-manufacturers',
    title: 'WhatsApp Business Automation for Manufacturers',
    category: 'Automation',
    readTime: '6 min read',
    metaTitle: 'WhatsApp Business Automation for Manufacturers (India) | UNIKORN360',
    metaDescription: 'How factories and B2B manufacturers use official Meta WhatsApp Cloud API for RFQ routing, catalog sharing, dispatch updates, and follow-ups safely.',
    publishedDate: 'January 2027',
    summary: 'Most B2B buyer enquiries across Ranipet, Ambur, Vaniyambadi, Coimbatore, and Hosur arrive on WhatsApp. Official Meta Cloud API automation prevents missed RFQs without risking number bans.',
    author: 'UNIKORN360 Systems & Automation Desk',
    keyTakeaways: [
      'Route incoming RFQs by product, quantity, and location instead of burying them on one personal phone',
      'Send approved PDF catalogs, spec sheets, and MOQ summaries automatically before a sales person joins',
      'Automate dispatch updates, LR/tracking messages, and invoice due reminders for repeat buyers',
      'Use only the official Meta WhatsApp Business Cloud API—avoid unofficial bulk tools that risk permanent bans'
    ],
    sections: [
      {
        heading: '1. Instant RFQ Capture & Team Routing',
        subheading: 'Stop losing buyer enquiries in personal chat threads',
        content: [
          'Factories and B2B distributors frequently lose high-value orders simply because a buyer message sat unread inside one owner\'s phone. Official WhatsApp Cloud API flows tag incoming enquiries by product category, quantity, and city, then alert the right sales contact in a shared inbox or CRM.'
        ]
      },
      {
        heading: '2. Product Catalog, Dispatch & Payment Reminders',
        subheading: 'Practical workflows that save staff hours daily',
        content: [
          'Approved utility templates let your team answer repetitive buyer requests consistently while freeing staff to focus on negotiation and fulfillment.'
        ],
        checklistItems: [
          'Automated PDF catalog, datasheet, and MOQ summary replies',
          'Order confirmation and dispatch notifications with LR/tracking details',
          'Polite due-date invoice reminders for repeat credit buyers',
          'Webhook syncing into CRM, spreadsheets, or internal dashboards'
        ]
      },
      {
        heading: '3. Why Official Meta Cloud API Safety Matters',
        subheading: 'Protect your primary business phone number',
        content: [
          'Unofficial WhatsApp scraping plugins and bulk sender apps violate Meta\'s terms of service and can permanently ban your main business number. Building on the official Meta WhatsApp Business Cloud API keeps communications compliant and auditable.'
        ]
      }
    ],
    relatedServices: ['whatsapp-business-automation', 'crm-sales-automation'],
    relatedSolutions: ['automate-your-business'],
    directLinks: [
      {
        label: 'WhatsApp Business Automation',
        href: '/services/ai-automation-business-systems/whatsapp-business-automation',
        description: 'Official Meta Cloud API setup for RFQ routing, dispatch updates and multi-agent inbox.'
      },
      {
        label: 'AI Automation & Business Systems Division',
        href: '/services/ai-automation-business-systems',
        description: 'Explore workflow automation, CRM pipelines and document processing systems.'
      }
    ]
  },

  'website-development-costs-tamil-nadu': {
    id: 'website-development-costs-tamil-nadu',
    slug: 'website-development-costs-tamil-nadu',
    title: 'Website Development Costs for Tamil Nadu Businesses',
    category: 'Industrial',
    readTime: '6 min read',
    metaTitle: 'Website Development Costs for Tamil Nadu Businesses | UNIKORN360',
    metaDescription: 'Compare real website development costs in Tamil Nadu: basic business sites, B2B manufacturer catalogs, ecommerce, maintenance retainers, and hidden extras.',
    publishedDate: 'January 2027',
    summary: 'A business website quote depends on purpose, page architecture, enquiry workflows, and ongoing maintenance—not merely "how many pages". Here is how to budget transparently.',
    author: 'UNIKORN360 Engineering & Delivery Desk',
    keyTakeaways: [
      'UNIKORN360\'s published BASIC360 starting package is ₹14,999 one-time development + ₹1,999/month management (+ applicable GST)',
      'B2B manufacturing catalogs and custom web apps are scoped by datasheets, RFQ workflows, EN/TA support, and integrations',
      'Always clarify domain renewals, hosting upgrades, third-party API fees, photography, and ongoing security maintenance upfront',
      'Choose clean mobile-first enquiry journeys over cheap static templates that never convert visitors'
    ],
    sections: [
      {
        heading: '1. Starter & Corporate Presence (BASIC360)',
        subheading: 'Clear published pricing for growing small businesses',
        content: [
          'For small businesses and local service providers needing a clean, mobile-friendly, enquiry-ready website with ongoing care, UNIKORN360\'s published BASIC360 package starts at ₹14,999 one-time development plus ₹1,999/month management (+ applicable GST).'
        ]
      },
      {
        heading: '2. B2B Industrial Catalogs & Custom Web Applications',
        subheading: 'What increases development scope',
        content: [
          'Manufacturers, exporters, and SaaS teams require deeper architecture—such as technical specification libraries, bilingual English/Tamil pages, structured RFQ forms, CRM webhooks, or role-based portals. Compare scoped tiers across BUILD360 (BASIC360 through ELITE360) before commissioning custom work.'
        ],
        checklistItems: [
          'Mobile-first layout and fast loading on regional 4G/5G networks',
          'Clear enquiry, RFQ, and WhatsApp follow-up workflows',
          'Technical SEO essentials: clean URLs, canonicals, and sitemap indexing',
          'Documented ownership of domain, content, and post-launch maintenance'
        ]
      },
      {
        heading: '3. Hidden Extras to Clarify Before You Pay',
        subheading: 'Avoid unexpected post-launch invoices',
        content: [
          'Confirm separately who pays for annual domain renewals, cloud hosting upgrades, paid WhatsApp/email API usage, professional photography, and ongoing security patches or backups.'
        ]
      }
    ],
    relatedServices: ['website-application-maintenance'],
    relatedSolutions: ['grow-sales'],
    directLinks: [
      {
        label: 'BUILD360 Website & Software Packages',
        href: '/build360',
        description: 'Compare BASIC360 (₹14,999 + ₹1,999/mo) through ELITE360 packages.'
      },
      {
        label: 'Website & Application Maintenance',
        href: '/services/security-maintenance/website-application-maintenance',
        description: 'Ongoing security patching, verified backups, uptime monitoring and support.'
      }
    ]
  },

  'tamil-influencer-marketing-campaign-guide': {
    id: 'tamil-influencer-marketing-campaign-guide',
    slug: 'tamil-influencer-marketing-campaign-guide',
    title: 'Tamil Influencer Marketing Campaign Guide for Businesses',
    category: 'Automation',
    readTime: '6 min read',
    metaTitle: 'Tamil Influencer Marketing Campaign Guide for Brands | UNIKORN360',
    metaDescription: 'How brands plan effective Tamil & Tanglish influencer campaigns: creator vetting, regional targeting, campaign briefs, usage rights, and paid-partnership disclosures.',
    publishedDate: 'January 2027',
    summary: 'Follower count alone does not drive sales in Tamil Nadu. Regional buyer trust depends on language nuance, genuine local audience fit, clear briefs, and transparent disclosures.',
    author: 'UNIKORN360 Creator Campaigns Desk',
    keyTakeaways: [
      'Nano and micro creators in Chennai, Coimbatore, Madurai, or Vellore often outperform generic entertainment pages for local offers',
      'Separate campaign management fees from creator payouts so costs remain itemized and transparent',
      'Lock UGC paid-ad usage rights (e.g., 3–6 months) and paid-partnership disclosure labels in writing upfront',
      'Measure unique promo codes, dedicated enquiry links, and real buyer enquiries—not just vanity likes'
    ],
    sections: [
      {
        heading: '1. Choose the Right Regional Creator Tier',
        subheading: 'Conversational Tamil and Tanglish beat generic scripts',
        content: [
          'Audiences across Tamil Nadu respond strongly to authentic local creators whose natural speaking style matches your product category. Vetting audience location, comment quality, and previous brand fit matters far more than raw follower totals.'
        ]
      },
      {
        heading: '2. Budget Transparency, Usage Rights & Disclosures',
        subheading: 'Four essentials to confirm before filming',
        content: [
          'Protect both your brand and creator relationships by agreeing on commercial terms clearly before any shoot begins.'
        ],
        checklistItems: [
          'Itemized pass-through creator payouts separated from management fees',
          'Written UGC licensing rights if boosting reels in Meta or Google ads',
          'Mandatory paid-partnership / sponsorship disclosure labels',
          'Clear deliverable checklist (format, duration, revision rounds, posting window)'
        ]
      },
      {
        heading: '3. Measure Commercial Outcomes, Not Just Likes',
        subheading: 'Connect creator reach to real enquiries',
        content: [
          'Assign distinct enquiry links, WhatsApp keywords, or promo codes per creator so you can evaluate genuine buyer enquiries and repeat orders rather than relying on view counts alone.'
        ]
      }
    ],
    relatedServices: ['influencer-campaign-management', 'social-media-content-management'],
    relatedSolutions: ['grow-sales'],
    directLinks: [
      {
        label: 'INFLUENCE360 — Brand Creator Campaigns',
        href: '/influence360',
        description: 'Plan vetted Tamil Nadu influencer & UGC campaigns with transparent management.'
      },
      {
        label: 'Join as a Creator (CREATOR360)',
        href: '/creators',
        description: 'Looking to join as a creator instead of hiring one? Apply on CREATOR360.'
      }
    ]
  }
};
