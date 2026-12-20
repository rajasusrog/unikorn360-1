/** BUILD360 commercial catalogue. Prices are introductory; scope is finalized in a written quotation. */
export interface Build360Plan {
  id: string;
  name: string;
  title: string;
  setup: string;
  monthly: string;
  audience: string;
  outcome: string;
  inclusions: readonly string[];
  management: string;
}

export const BUILD360_PLANS: readonly Build360Plan[] = [
  {
    id: 'basic', name: 'BASIC360', title: 'Digital launch',
    setup: '₹14,999', monthly: '₹1,999',
    audience: 'Small businesses and independent service providers',
    outcome: 'Establish a credible business presence and an enquiry channel.',
    inclusions: ['Mobile-responsive business website', 'Business profile, services and contact pages', 'WhatsApp and enquiry contact options', 'Search-friendly page structure', 'Deployment, SSL and basic handover'],
    management: 'Routine website monitoring, updates and scoped content support.'
  },
  {
    id: 'standard', name: 'STANDARD360', title: 'Business presence',
    setup: '₹29,999', monthly: '₹5,999',
    audience: 'Growing businesses seeking a more complete digital identity',
    outcome: 'Strengthen your brand and make website enquiries easier to manage.',
    inclusions: ['BASIC360 foundations', 'Branded multi-page website', 'Service and product showcase', 'Structured enquiry capture', 'Content management and analytics setup'],
    management: 'Website maintenance, analytics review and scoped content changes.'
  },
  {
    id: 'premium', name: 'PREMIUM360', title: 'Connected business',
    setup: '₹59,999', monthly: '₹14,999',
    audience: 'Retailers, service businesses and growing SMEs',
    outcome: 'Connect your website with customer-facing business operations.',
    inclusions: ['STANDARD360 foundations', 'Scoped e-commerce or business workflow', 'Customer and lead-management integration', 'Payment or booking integration assessment', 'Operational dashboard and basic automation'],
    management: 'Website and agreed workflow maintenance, integration review and support.'
  },
  {
    id: 'ultra', name: 'ULTRA360', title: 'Advanced platform',
    setup: '₹1,49,999', monthly: '₹34,999',
    audience: 'Established businesses with multiple teams and workflows',
    outcome: 'Bring agreed business processes into a connected digital platform.',
    inclusions: ['PREMIUM360 foundations', 'Custom web application or customer portal', 'Role-based access and staff workflows', 'Scoped API and system integrations', 'Management dashboard and automation'],
    management: 'Application maintenance, integration monitoring and operational support within scope.'
  },
  {
    id: 'elite', name: 'ELITE360', title: 'Enterprise ecosystem',
    setup: '₹3,99,999', monthly: '₹79,999',
    audience: 'Enterprises requiring phased digital transformation',
    outcome: 'Design and implement a tailored, governed business technology ecosystem.',
    inclusions: ['ULTRA360 foundations', 'Custom architecture and phased implementation', 'Multi-department workflows and integrations', 'Advanced reporting and access governance', 'Documented deployment, handover and roadmap'],
    management: 'Agreed platform maintenance, technical coordination and prioritized support.'
  }
];

export const BUILD360_CAPABILITIES = [
  { label: 'Business websites', detail: 'Responsive, search-friendly websites, service pages and enquiry experiences.', href: '/services/websites-software/website-development', level: 0 },
  { label: 'Branded content & digital identity', detail: 'Organized content, service showcases, brand consistency and analytics.', level: 1 },
  { label: 'E-commerce & ordering', detail: 'Product catalogues, ordering, payment integrations and administration, subject to scope.', href: '/services/websites-software/ecommerce-development', level: 2 },
  { label: 'CRM & business workflows', detail: 'Customer enquiries, sales tracking, quotations, bookings and approved automation.', level: 2 },
  { label: 'Custom applications & portals', detail: 'Purpose-built web software, customer portals, role-based staff tools and dashboards.', href: '/services/websites-software/custom-web-applications', level: 3 },
  { label: 'Enterprise architecture & integration', detail: 'Phased system integration, deployment, management reporting and governance.', href: '/services/websites-software/api-system-integration', level: 4 }
] as const;

export const BUILD360_COMPARISON = [
  { label: 'Responsive business website', from: 0 },
  { label: 'Contact & enquiry channels', from: 0 },
  { label: 'Branding, content management & analytics', from: 1 },
  { label: 'E-commerce or scoped business workflow', from: 2 },
  { label: 'CRM / booking / payment integration assessment', from: 2 },
  { label: 'Custom application or customer portal', from: 3 },
  { label: 'Role-based access & scoped API integrations', from: 3 },
  { label: 'Enterprise architecture & multi-department workflows', from: 4 },
  { label: 'Governance, roadmap & advanced reporting', from: 4 }
] as const;
