import type { CommercialDivision } from './commercialDivision';

export const GROW360: CommercialDivision = {
  code: 'GROW360',
  slug: 'grow360',
  directorySlug: 'marketing-creator-campaigns',
  directoryLabel: 'Marketing & Creator Campaigns',
  headline: 'Increase visibility. Generate leads. Accelerate growth.',
  heroDescription: 'Five progressive digital marketing packages for businesses — from establishing a local online presence to operating an integrated, multi-channel marketing programme.',
  tamilDescription: 'உங்கள் வணிகத்தின் ஆன்லைன் தெரிவுநிலையை மேம்படுத்தி, வாடிக்கையாளர் விசாரணைகளை உருவாக்கி, வளர்ச்சியைத் திட்டமிட உதவுகிறோம்.',
  tiles: ['Search & social visibility', 'Campaigns & conversion insights'],
  packagesHeading: 'Five levels of business growth',
  serviceHeading: 'How can we help your business grow?',
  managementLabel: 'Marketing management',
  priceNote: 'Advertising expenditure, creator compensation, professional photography and video production, paid software subscriptions, API charges, GST and other applicable taxes are separate. Creative quantities are monthly proposed scope limits, replacing the preceding tier’s quantity rather than adding to it. Channels, campaign limits, content approvals, delivery and reporting are agreed in writing. No guaranteed sales, rankings, revenue or return on advertising expenditure.',
  plans: [
    {
      id: 'basic', name: 'GROW360 BASIC', title: 'Digital visibility',
      regular: '₹7,499', setup: '₹4,999', monthly: '₹4,999',
      audience: 'Small shops and newly established businesses',
      outcome: 'Establish a measurable online presence and improve digital visibility.',
      inclusions: ['Digital marketing assessment', 'Google Business Profile optimization', 'Basic SEO optimization', 'Social media profile optimization', 'Monthly performance report'],
      management: 'Organic visibility support, profile and basic SEO review, and monthly performance reporting.'
    },
    {
      id: 'standard', name: 'GROW360 STANDARD', title: 'Local business growth',
      regular: '₹14,999', setup: '₹9,999', monthly: '₹9,999',
      audience: 'Local businesses, clinics, restaurants and retailers',
      outcome: 'Strengthen local discoverability and maintain a consistent content presence.',
      inclusions: ['Everything in BASIC within agreed scope', 'Local SEO optimization', '8 social media creatives/month', 'Content calendar management', 'Competitor monitoring', 'Monthly growth review'],
      management: 'Local SEO, agreed content calendar and 8 monthly creatives, competitor monitoring and growth review.'
    },
    {
      id: 'premium', name: 'GROW360 PREMIUM', title: 'Lead generation',
      regular: '₹29,999', setup: '₹19,999', monthly: '₹19,999',
      audience: 'Businesses actively seeking qualified enquiries and leads',
      outcome: 'Connect marketing campaigns with measurable customer enquiries.',
      inclusions: ['Everything in STANDARD within agreed scope', 'Meta Ads campaign management', '16 social media creatives/month', 'WhatsApp lead generation', 'Conversion tracking', 'Campaign performance reporting'],
      management: 'Agreed Meta campaigns, 16 monthly creatives, lead tracking and performance reporting.'
    },
    {
      id: 'ultra', name: 'GROW360 ULTRA', title: 'Multi-channel growth',
      regular: '₹59,999', setup: '₹39,999', monthly: '₹39,999',
      audience: 'Established companies expanding across markets and marketing channels',
      outcome: 'Coordinate multiple acquisition channels and improve conversion journeys.',
      inclusions: ['Everything in PREMIUM within agreed scope', 'Google Ads campaign management', '24 social media creatives/month', 'Advanced SEO strategy', 'Remarketing campaigns', 'Landing page optimization', 'Weekly performance review'],
      management: 'Scoped Meta and Google campaigns, 24 monthly creatives, SEO, conversion review and weekly reporting.'
    },
    {
      id: 'elite', name: 'GROW360 ELITE', title: 'Outsourced marketing department',
      regular: '₹1,19,999', setup: '₹79,999', monthly: '₹79,999',
      audience: 'Enterprises requiring a coordinated outsourced marketing department',
      outcome: 'Operate an integrated, measurable marketing programme aligned with business objectives.',
      inclusions: ['Everything in ULTRA within agreed scope', 'Integrated marketing strategy', '40 social media creatives/month', 'Multi-channel campaign management', 'Marketing automation', 'Advanced conversion optimization', 'Executive growth dashboard', 'Dedicated account coordination'],
      management: 'Integrated campaign and content coordination, 40 monthly creatives, agreed automation and executive reporting.'
    }
  ],
  capabilities: [
    { label: 'SEO & Google Business Profile', detail: 'Improve search-friendly content, business information and local discovery with agreed SEO work.', level: 0 },
    { label: 'Social media & content management', detail: 'Plan content calendars and create branded social assets within the selected monthly creative allowance.', level: 1 },
    { label: 'Meta Ads & WhatsApp lead generation', detail: 'Coordinate approved campaigns and enquiry channels; advertising budgets remain separate.', level: 2 },
    { label: 'Google Ads & remarketing', detail: 'Manage agreed search and cross-channel campaigns, with audience consent and applicable provider rules.', level: 3 },
    { label: 'Landing pages & conversion optimization', detail: 'Review visitor journeys, campaign landing pages and conversion tracking; scope and changes are agreed.', level: 3 },
    { label: 'Marketing automation & business intelligence', detail: 'Connect approved workflows and management reporting with campaign insights and human supervision.', level: 4 }
  ],
  comparison: [
    { label: 'Marketing assessment', from: 0 },
    { label: 'Google Business Profile', from: 0 },
    { label: 'Basic SEO', from: 0 },
    { label: 'Social profile optimization', from: 0 },
    { label: 'Local SEO', from: 1 },
    { label: 'Monthly creatives', from: 1, values: ['—', '8', '16', '24', '40'] },
    { label: 'Content calendar', from: 1 },
    { label: 'Competitor monitoring', from: 1 },
    { label: 'Meta Ads management', from: 2 },
    { label: 'WhatsApp lead generation', from: 2 },
    { label: 'Conversion tracking', from: 2 },
    { label: 'Google Ads management', from: 3 },
    { label: 'Remarketing', from: 3 },
    { label: 'Advanced SEO strategy', from: 3 },
    { label: 'Landing page optimization', from: 3 },
    { label: 'Marketing automation', from: 4 },
    { label: 'Advanced conversion optimization', from: 4 },
    { label: 'Executive growth dashboard', from: 4 },
    { label: 'Dedicated account coordination', from: 4 }
  ],
  supplementarySections: [
    {
      title: 'Suggested advertising budgets',
      description: 'These indicative monthly advertising budgets are separate from UNIKORN360 setup and management charges. Actual spend is determined by industry, geography, competition, objectives and customer acquisition economics. No advertising spend is initiated without your approval.',
      items: [
        { title: 'BASIC', value: 'Organic marketing', detail: 'Paid advertising is not included by default.' },
        { title: 'STANDARD', value: 'Organic marketing', detail: 'Local visibility and content-led growth.' },
        { title: 'PREMIUM', value: '₹15,000–₹30,000/mo', detail: 'Indicative paid campaign budget.' },
        { title: 'ULTRA', value: '₹40,000–₹75,000/mo', detail: 'Indicative multi-channel budget.' },
        { title: 'ELITE', value: '₹1,00,000+/mo', detail: 'Indicative integrated campaign budget.' }
      ]
    },
    {
      title: 'Measure what matters',
      description: 'We agree on the measurement framework and available attribution data before launch. Outcome reporting depends on tracking coverage and verified customer data.',
      items: [
        { title: 'Visibility', detail: 'Reach, impressions and search visibility.' },
        { title: 'Engagement', detail: 'Clicks, click-through rate (CTR) and interactions.' },
        { title: 'Lead generation', detail: 'Enquiries, qualified leads and cost per lead (CPL).' },
        { title: 'Business growth', detail: 'Conversions, customer acquisition cost (CAC) and attributable return on ad spend (ROAS).' }
      ]
    }
  ],
  examples: [
    ['Local retail or service business', 'An improved Google Business Profile, local SEO and a planned social content calendar.', 'standard'],
    ['Lead-focused growing business', 'Meta campaign management, conversion tracking and a reviewed WhatsApp enquiry journey.', 'premium'],
    ['Multi-market company', 'Coordinated Meta and Google campaigns, advanced SEO and weekly performance reviews.', 'ultra']
  ],
  steps: [
    ['Assess', 'Review your business, audience, current presence, marketing assets and existing campaign performance.'],
    ['Plan', 'Agree on channels, objectives, monthly creative limits, tracking, budget and approval process.'],
    ['Execute', 'Prepare and review content and campaigns, launch approved activities and manage agreed channels.'],
    ['Measure & improve', 'Review agreed indicators, campaign data and enquiry quality; recommend adjustments with your approval.']
  ],
  safeguards: 'Advertising spend and third-party charges are separate from GROW360 fees. Access to ad accounts and marketing assets requires appropriate authorization. Campaign budgets, content approvals, audience and tracking requirements, creative quantities and reporting frequency are agreed before work. We do not guarantee leads, sales, search rankings, revenue or advertising returns.',
  relatedText: 'Need help selecting broader brand, content, research or automation services? Use the existing Marketing360 assessment and catalogue.',
  relatedHref: '/marketing',
  relatedLabel: 'Explore Marketing360.',
  briefHeading: "Let's plan your business growth.",
  briefDescription: 'Choose a marketing package and the primary growth goal. We will use these choices to prepare your enquiry; advertising budgets and account access will be agreed separately.',
  projectLabel: 'Marketing objective',
  projectOptions: ['Improve digital visibility', 'Strengthen local SEO and business listings', 'Social media and content management', 'Generate qualified leads', 'Meta Ads campaign management', 'Google Ads and multichannel campaigns', 'Marketing automation and conversion optimization', 'Help identify the right package'],
  timingOptions: ['Discuss timeline', 'As soon as feasible', 'Within 30 days', 'Within 90 days', 'Planning for later'],
  faqs: [
    ['Do the setup and monthly prices include advertising spend?', 'No. GROW360 fees cover the defined setup and management services. Meta, Google and other advertising expenditure is separate and must be approved by you.'],
    ['How many social media creatives are included?', 'STANDARD proposes 8, PREMIUM 16, ULTRA 24 and ELITE 40 creatives per month. BASIC does not include a defined monthly creative allowance. Quantities are tier-specific, not cumulative, and creative formats and revision limits are confirmed in writing.'],
    ['Can you guarantee leads, sales or search rankings?', 'No. Marketing results depend on many factors, such as customer demand, competition, pricing, budget, content, tracking and your sales process. We measure and improve agreed campaign activities, not guaranteed outcomes.'],
    ['Are ad account, creator and software costs included?', 'Advertising expenditure, influencer and creator compensation, professional photography or video production, software subscriptions, API charges and applicable taxes are separate unless explicitly included in a written quotation.'],
    ['Will you manage my advertising accounts?', 'Account access, campaign scope, budget limits, approval processes and ownership are agreed with you before launch. No campaign spending is initiated without your authorization.'],
    ['How do we measure campaign performance?', 'We agree on relevant visibility, engagement, lead generation and conversion metrics and report on available, attributable data. The review schedule and data sources are defined for each engagement.'],
    ['Can I start with organic marketing and upgrade later?', 'Yes. Start with the appropriate visibility or local growth tier and review paid campaigns or additional integrations when your needs and budget justify a scoped upgrade.']
  ]
};
