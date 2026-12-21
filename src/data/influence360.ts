import type { CommercialDivision } from './commercialDivision';

export const INFLUENCE360: CommercialDivision = {
  code: 'INFLUENCE360',
  slug: 'influence360',
  directorySlug: 'marketing-creator-campaigns',
  directoryLabel: 'Marketing & Creator Campaigns',
  headline: 'Connect with creators. Build trust. Influence growth.',
  heroDescription: 'Five creator marketing packages, from finding creators who reach your audience to coordinating multi-region campaigns and long-term partnerships.',
  tamilDescription: 'உங்கள் வாடிக்கையாளர்களுக்கு ஏற்ற படைப்பாளர்களைத் தேர்ந்தெடுத்து, பிரச்சாரங்களைத் திட்டமிட்டு, அவற்றின் முடிவுகளை அளவிடுங்கள்.',
  tiles: ['Creator discovery & audience fit', 'Campaign execution & measurement'],
  packagesHeading: 'Five creator marketing packages',
  serviceHeading: 'What kind of creator campaign are you planning?',
  initialFeeLabel: 'campaign fee',
  managementLabel: 'Optional ongoing creator management',
  optionalMonthlySupport: true,
  priceNote: 'Proposed preview pricing. Creator compensation, travel, product samples, advertising expenditure and GST are extra. Optional ongoing creator management is quoted separately.',
  plans: [
    {
      id: 'basic', name: 'INFLUENCE360 BASIC', title: "Creator discovery",
      regular: '₹7,499', setup: '₹4,999', monthly: '₹1,999',
      audience: "Small businesses exploring influencer marketing",
      outcome: "Identify relevant creators and shape an initial campaign concept.",
      inclusions: ["Brand and audience assessment", "Creator discovery and research", "Shortlist of up to 10 creators", "Creator audience assessment", "Campaign concept development", "Initial outreach coordination"],
      management: "Shortlist and outreach follow-up within agreed scope."
    },
    {
      id: 'standard', name: 'INFLUENCE360 STANDARD', title: "Local creator campaigns",
      regular: '₹19,999', setup: '₹14,999', monthly: '₹4,999',
      audience: "Local shops, restaurants and regional service businesses",
      outcome: "Coordinate a local campaign with a small group of creators.",
      inclusions: ["Everything in BASIC", "Shortlist of up to 25 creators", "Coordination with up to 3 creators", "Local influencer campaign planning", "Content brief preparation", "Deliverable tracking", "Campaign performance report"],
      management: "Creator coordination, deliverable tracking and reporting for agreed campaigns."
    },
    {
      id: 'premium', name: 'INFLUENCE360 PREMIUM', title: "Multi-creator brand campaigns",
      regular: '₹39,999', setup: '₹29,999', monthly: '₹9,999',
      audience: "Established brands and e-commerce businesses",
      outcome: "Run a multi-platform creator campaign with conversion tracking.",
      inclusions: ["Everything in STANDARD", "Shortlist of up to 50 creators", "Coordination with up to 10 creators", "Multi-platform campaign strategy", "Content review coordination", "Campaign tracking links", "Engagement and conversion analysis", "Creator relationship management"],
      management: "Creator relationship coordination and multi-platform performance review."
    },
    {
      id: 'ultra', name: 'INFLUENCE360 ULTRA', title: "Regional influence & brand growth",
      regular: '₹99,999', setup: '₹74,999', monthly: '₹24,999',
      audience: "Regional brands expanding across Tamil Nadu or multiple states",
      outcome: "Coordinate regional multilingual campaigns and plan longer-term partnerships.",
      inclusions: ["Everything in PREMIUM", "Shortlist of up to 100 creators", "Coordination with up to 25 creators", "Regional multilingual campaigns", "Brand ambassador programme planning", "Creator content licensing coordination", "Paid amplification strategy", "Advanced campaign analytics"],
      management: "Regional creator coordination, licensing follow-up and campaign analysis."
    },
    {
      id: 'elite', name: 'INFLUENCE360 ELITE', title: "Enterprise creator ecosystem",
      regular: '₹1,99,999+', setup: '₹1,49,999+', monthly: '₹49,999+',
      audience: "Enterprises requiring long-term creator partnerships",
      outcome: "Build an ongoing creator programme across regions, partnerships and reporting.",
      inclusions: ["Everything in ULTRA", "Custom creator network development", "Multi-region campaign management", "Long-term brand ambassador programmes", "Creator partnership strategy", "Influencer CRM integration", "Centralized campaign dashboard", "Brand reputation monitoring", "Dedicated campaign coordination"],
      management: "Dedicated coordination for the agreed creator network, partnerships and reporting."
    }
  ],
  capabilities: [
    { label: 'Creator discovery', detail: 'Shortlist creators by audience, language, geography and content fit.', level: 0 },
    { label: 'Local campaign coordination', detail: 'Prepare briefs, coordinate agreed creator deliverables and report campaign performance.', level: 1 },
    { label: 'Multi-platform campaigns', detail: 'Coordinate content review and use tracking links to assess engagement and conversions.', level: 2 },
    { label: 'Regional partnerships', detail: 'Scope multilingual campaigns, ambassador programmes, content rights and amplification.', level: 3 },
    { label: 'Enterprise creator programmes', detail: 'Plan multi-region creator partnerships, CRM integration and campaign governance.', level: 4 }
  ],
  comparison: [
    { label: "Brand assessment", from: 0 },
    { label: "Creator discovery", from: 0 },
    { label: "Creator shortlist", from: 0, values: ["Up to 10", "Up to 25", "Up to 50", "Up to 100", "Custom"] },
    { label: "Audience assessment", from: 0 },
    { label: "Campaign concept", from: 0 },
    { label: "Outreach coordination", from: 0 },
    { label: "Active creator coordination", from: 1, values: ["—", "Up to 3", "Up to 10", "Up to 25", "Custom"] },
    { label: "Content briefs", from: 1 },
    { label: "Deliverable tracking", from: 1 },
    { label: "Performance reporting", from: 1 },
    { label: "Multi-platform campaigns", from: 2 },
    { label: "Conversion tracking", from: 2 },
    { label: "Creator relationship management", from: 2 },
    { label: "Regional campaigns", from: 3 },
    { label: "Brand ambassador programmes", from: 3 },
    { label: "Content licensing coordination", from: 3 },
    { label: "Paid amplification strategy", from: 3 },
    { label: "Custom creator network", from: 4 },
    { label: "Influencer CRM integration", from: 4 },
    { label: "Reputation monitoring", from: 4 }
  ],
  supplementarySections: [
    {
      title: "INFLUENCE360 creator ecosystem",
      description: "A proposed service connecting businesses planning campaigns with creators open to commercial collaboration.",
      items: [
        { title: "For businesses", detail: "Define your audience, objectives, budget and creator requirements." },
        { title: "For creators", detail: "Review proposed collaboration briefs and agree deliverables, fees and usage rights before committing." }
      ]
    },
    {
      title: "Creator classifications",
      description: "Follower ranges are working categories. Audience relevance, authenticity and engagement quality guide selection.",
      items: [
        { title: "Nano Creators", value: "1,000–10,000 followers", detail: "Local communities and niche audiences." },
        { title: "Micro Creators", value: "10,000–100,000 followers", detail: "Targeted audiences and specialist content." },
        { title: "Mid-Tier Creators", value: "100,000–500,000 followers", detail: "Established regional and industry reach." },
        { title: "Macro Creators", value: "500,000–1 million followers", detail: "Large-scale brand awareness." },
        { title: "Mega Creators", value: "1 million+ followers", detail: "Mass-market and national campaigns." }
      ]
    },
    {
      title: "Influencer marketing services",
      description: "Select the campaign services that fit your objectives.",
      items: [
        { title: "Creator Discovery", detail: "Identify relevant creators by niche, language, geography and audience." },
        { title: "Creator Intelligence", detail: "Evaluate audience quality, engagement and content performance." },
        { title: "Campaign Strategy", detail: "Develop campaign objectives, positioning and creator selection." },
        { title: "Creator Outreach", detail: "Coordinate communication, proposals and commercial negotiations." },
        { title: "Content Collaboration", detail: "Coordinate reels, posts, stories, reviews and promotional content." },
        { title: "Brand Ambassadors", detail: "Establish long-term creator and brand partnerships." },
        { title: "UGC Marketing", detail: "Coordinate user-generated content for brand promotion." },
        { title: "Affiliate Marketing", detail: "Develop referral codes, tracking links and performance partnerships." },
        { title: "Paid Amplification", detail: "Extend creator content reach through authorized paid campaigns." },
        { title: "Influencer Analytics", detail: "Measure reach, engagement, conversions and campaign economics." }
      ]
    },
    {
      title: "Campaign performance indicators",
      description: "Agree which metrics to track and how to attribute results before launch.",
      items: [
        { title: "Reach", detail: "Unique audience exposure." },
        { title: "Engagement", detail: "Likes, comments, shares and saves." },
        { title: "Traffic", detail: "Tracked clicks and website visits." },
        { title: "Conversions", detail: "Enquiries, registrations and purchases." },
        { title: "Cost Efficiency", detail: "CPM, CPE, CPL and CAC." },
        { title: "Brand Impact", detail: "Awareness, sentiment and attributable outcomes." }
      ]
    }
  ],
  examples: [
    ['Small business exploring creators', 'Find local creators with relevant audiences before commissioning a campaign.', 'basic'],
    ['E-commerce brand launching a product', 'Coordinate creators across platforms and track visits and enquiries with campaign links.', 'premium'],
    ['Regional brand expanding across markets', 'Plan multilingual creator campaigns with agreed rights and performance metrics.', 'ultra']
  ],
  steps: [
    ["DISCOVER360", "Identify suitable creators."],
    ["VERIFY360", "Assess authenticity, audience and brand suitability."],
    ["MATCH360", "Match creators with business objectives."],
    ["NEGOTIATE360", "Coordinate fees, contracts and content rights."],
    ["CREATE360", "Coordinate content creation and approval."],
    ["PUBLISH360", "Coordinate approved campaign publication."],
    ["MEASURE360", "Track campaign performance and outcomes."],
    ["OPTIMIZE360", "Improve future campaigns using performance evidence."]
  ],
  safeguards: 'Creator availability and participation depend on individual agreement. Shortlist and coordination counts are scope limits. Agree compensation, usage rights, content approvals and applicable sponsorship disclosures before publication. Campaigns exclude purchased followers, artificial engagement and deceptive endorsements. Virality, sales, follower growth and campaign revenue are not guaranteed.',
  relatedText: 'For wider digital marketing or paid media management, explore GROW360. Any additional work is scoped in writing.',
  relatedHref: '/grow360',
  relatedLabel: 'Explore GROW360.',
  briefHeading: 'Scope your creator campaign',
  briefDescription: 'Choose a package and share the goal, target audience and markets for your creator campaign.',
  projectLabel: 'Campaign requirement',
  projectOptions: ['Creator discovery and shortlist', 'Local creator campaign', 'Multi-platform product campaign', 'Regional multilingual campaign', 'Long-term creator partnership', 'Help identify the right package'],
  timingOptions: ['Discuss timeline', 'Within 30 days', 'Within 90 days', 'Planning for later'],
  faqs: [
    ['Are creator fees included?', 'Creator compensation, travel, samples, advertising and GST are separate. The written quotation specifies the campaign service fee and any optional ongoing management.'],
    ['Do shortlist limits guarantee creator participation?', 'Shortlist and coordination limits define the proposed scope. Creators decide whether to accept a collaboration and agree the terms individually.'],
    ['Can we use creator content in ads?', 'Advertising and reuse require agreed licensing and any applicable creator or platform permissions. Content rights and fees are scoped before publication.'],
    ['How do you measure campaign performance?', 'The campaign plan defines metrics such as reach, engagement, tracked visits and attributable conversions. Reporting depends on the selected package and available data.'],
    ['Can I request ongoing creator management?', 'Yes. Ongoing management is optional and scoped separately according to the campaign, creators and reporting requirements.']
  ]
};
