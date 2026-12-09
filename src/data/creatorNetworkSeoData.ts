import { OFFICIAL_BRAND_IDENTITY } from './brandIdentityData';
import { BUSINESS_INFO } from './servicesData';

export interface CreatorFaqItem {
  question: string;
  answer: string;
}

export interface CreatorPlatformInfo {
  id: 'Instagram' | 'YouTube' | 'Facebook' | 'LinkedIn' | 'Other';
  name: string;
  formats: string;
  capturedFields: string;
}

export interface CreatorEligibilityLevel {
  code: 'l1_community' | 'l2_nano' | 'l3_micro' | 'l4_regional' | 'l5_mid_tier' | 'l6_established';
  badge: string;
  title: string;
  audienceBand: string;
  description: string;
  focus: string;
}

export interface CreatorWizardStepPreview {
  step: number;
  title: string;
  requirement: 'Required' | 'Required (with optional uploads)' | 'Optional preferences';
  summary: string;
}

const CANONICAL_ORIGIN = OFFICIAL_BRAND_IDENTITY.canonicalOrigin;
export const CREATOR_NETWORK_CANONICAL_URL = `${CANONICAL_ORIGIN}/creators`;
export const CREATOR_BUSINESS_CAMPAIGNS_PATH =
  '/services/marketing-creator-campaigns/influencer-campaign-management';
export const CREATOR_BUSINESS_UGC_PATH =
  '/services/marketing-creator-campaigns/ugc-content-production';
export const CREATOR_BUSINESS_DIVISION_PATH = '/services/marketing-creator-campaigns';

export const CREATOR_NETWORK_SEO = {
  title: 'Join UNIKORN360 Creator Network | Tamil UGC & Regional Creators',
  description:
    'Free registration for Tamil Nadu UGC creators, nano, micro, and regional influencers. Apply to the private UNIKORN360 Creator Network for vetted brand collaborations.',
  canonicalUrl: CREATOR_NETWORK_CANONICAL_URL,
  ogImage: OFFICIAL_BRAND_IDENTITY.officialLogo.bannerUrl
} as const;

export const CREATOR_ELIGIBILITY_LEVELS: readonly CreatorEligibilityLevel[] = [
  {
    code: 'l1_community',
    badge: 'L1',
    title: 'Community & UGC Creators',
    audienceBand: 'Zero minimum followers required',
    description:
      'Emerging creators, product demonstrators, and confident Tamil speakers who produce authentic brand videos, unboxings, or voice-overs for a brand’s own social channels.',
    focus: 'Camera presence, lighting, clean audio, and natural delivery matter more than follower count.'
  },
  {
    code: 'l2_nano',
    badge: 'L2',
    title: 'Nano Creators',
    audienceBand: '1K – 20K followers / subscribers',
    description:
      'Focused neighborhood, college, or niche communities with active comments and high local trust across specific towns and product categories.',
    focus: 'Strong fit for hyperlocal retail, food, education, and practical product reviews.'
  },
  {
    code: 'l3_micro',
    badge: 'L3',
    title: 'Micro Creators',
    audienceBand: '20K – 100K followers / subscribers',
    description:
      'Consistent regional publishers with dependable video views, recognizable niche expertise, and repeatable storytelling across Instagram Reels or YouTube.',
    focus: 'Well suited for structured product campaigns, store walkthroughs, and multi-video briefs.'
  },
  {
    code: 'l4_regional',
    badge: 'L4',
    title: 'Regional Voice Creators',
    audienceBand: '100K – 250K followers / subscribers',
    description:
      'Established district and dialect voices whose audiences span multiple Tamil Nadu cities with deep cultural resonance and reliable organic reach.',
    focus: 'Effective for regional launches, bilingual campaigns, and multi-district awareness.'
  },
  {
    code: 'l5_mid_tier',
    badge: 'L5',
    title: 'Mid-Tier Creators',
    audienceBand: '250K – 500K followers / subscribers',
    description:
      'High-production-value creators and category specialists with documented audience demographics, strong retention, and prior commercial collaboration experience.',
    focus: 'Matched to broader consumer campaigns and dedicated video series.'
  },
  {
    code: 'l6_established',
    badge: 'L6',
    title: 'Established & Macro Creators',
    audienceBand: '500K+ followers / subscribers',
    description:
      'Statewide digital personalities and production teams capable of flagship product introductions, multi-deliverable campaigns, and on-location brand features.',
    focus: 'Scoped individually with formal usage rights, production timelines, and campaign contracts.'
  }
];

export const CREATOR_SUPPORTED_PLATFORMS: readonly CreatorPlatformInfo[] = [
  {
    id: 'Instagram',
    name: 'Instagram',
    formats: 'Reels, Stories, Carousels, and Product Demonstrations',
    capturedFields: 'Profile URL, follower count, average last-10 views, and optional insights screenshots'
  },
  {
    id: 'YouTube',
    name: 'YouTube',
    formats: 'YouTube Shorts, Dedicated Reviews, Walkthroughs, and Integrations',
    capturedFields: 'Channel URL, subscriber count, publishing frequency, and sample video links'
  },
  {
    id: 'Facebook',
    name: 'Facebook',
    formats: 'Regional Video Reels, Community Pages, and Local Audience Groups',
    capturedFields: 'Page or profile URL, audience geography, and sample video proofs'
  },
  {
    id: 'LinkedIn',
    name: 'LinkedIn',
    formats: 'B2B Explainers, MSME Insights, Career, and Technology Commentary',
    capturedFields: 'Profile URL, industry niche selection, and professional portfolio links'
  },
  {
    id: 'Other',
    name: 'Other Supported Platforms',
    formats: 'ShareChat, Moj, Josh, Podcasts, Blogs, or Custom Portfolio Hubs',
    capturedFields: 'Primary profile URL plus at least two public video links or uploaded MP4/MOV samples'
  }
];

export const CREATOR_EVALUATION_FACTORS: ReadonlyArray<{
  title: string;
  detail: string;
}> = [
  {
    title: 'Profile Authenticity',
    detail: 'Verification of real channel ownership, organic comment quality, and genuine audience activity.'
  },
  {
    title: 'Portfolio & Production Quality',
    detail: 'Clarity of audio, lighting, framing, editing pace, and smartphone or camera stability across sample videos.'
  },
  {
    title: 'Audience Relevance & Geography',
    detail: 'Alignment between your viewers’ locations, age groups, and language preferences with brand target markets.'
  },
  {
    title: 'Engagement & View Consistency',
    detail: 'Realistic view-to-follower ratios and audience interaction rather than vanity follower totals alone.'
  },
  {
    title: 'Communication & Delivery',
    detail: 'Natural Tamil or bilingual presentation, clear product explanation, and on-camera confidence.'
  },
  {
    title: 'Category & Campaign Fit',
    detail: 'Depth of relevance across our 18 content niches, dialect familiarity, and suitability for brand-safe messaging.'
  },
  {
    title: 'Commercial Professionalism',
    detail: 'Clear rate expectations, travel availability clarity, and adherence to written briefs and deadlines.'
  }
];

export const CREATOR_WIZARD_STEPS_PREVIEW: readonly CreatorWizardStepPreview[] = [
  {
    step: 1,
    title: 'Creator Identity & Contact',
    requirement: 'Required',
    summary: 'Full name, WhatsApp number, email address, state, district, town, preferred contact language, and 18+ confirmation.'
  },
  {
    step: 2,
    title: 'Platforms & Reach Metrics',
    requirement: 'Required',
    summary: 'Primary platform (Instagram, YouTube, Facebook, LinkedIn, or Other), profile URL, approximate follower/subscriber counts, average views, and posting frequency.'
  },
  {
    step: 3,
    title: 'Niches, Languages & L1–L6 Level',
    requirement: 'Required',
    summary: 'Select from 18 content categories, primary and additional languages, Tamil regional dialects, self-identified L1–L6 tier, and optional audience demographics.'
  },
  {
    step: 4,
    title: 'Portfolio Proof & Optional Uploads',
    requirement: 'Required (with optional uploads)',
    summary: 'Provide at least 2 portfolio examples (public video URLs and/or MP4/MOV uploads up to 30 MB each). Audience insights screenshots (up to 5 MB each) and a PDF media kit (up to 10 MB) are completely optional.'
  },
  {
    step: 5,
    title: 'Collaboration Types, Rates & Gear',
    requirement: 'Optional preferences',
    summary: 'Indicate preferred collaboration formats, indicative rate expectations per deliverable, travel willingness, production equipment, and optional notes.'
  },
  {
    step: 6,
    title: 'Review, Consent & Security Check',
    requirement: 'Required',
    summary: 'Confirm accuracy and privacy declarations, complete Cloudflare Turnstile verification, and receive your private application reference number.'
  }
];

export const CREATOR_LANDING_FAQS: readonly CreatorFaqItem[] = [
  {
    question: 'Is there any fee to register with the UNIKORN360 Creator Network?',
    answer:
      'No. Registration, profile evaluation, and inclusion in the UNIKORN360 Creator Network are 100% free. UNIKORN360 never charges creators sign-up fees, evaluation charges, or membership subscriptions.'
  },
  {
    question: 'Do I need a large follower count to apply?',
    answer:
      'No. Follower count alone does not decide eligibility. L1 Community & UGC creators with zero or modest followers can qualify based on clear communication, clean audio-video quality, and reliable product presentation.'
  },
  {
    question: 'Which social platforms are currently supported by the application system?',
    answer:
      'The application currently captures and evaluates profiles on Instagram, YouTube, Facebook, LinkedIn, and other supported regional or portfolio platforms through direct profile links and sample video proofs.'
  },
  {
    question: 'What portfolio materials are mandatory versus optional during registration?',
    answer:
      'You only need at least two portfolio examples—which can be public video links, uploaded MP4/MOV video samples (up to 30 MB each), or a mix of both. Audience analytics screenshots (JPG, PNG, or PDF up to 5 MB) and a PDF media kit (up to 10 MB) are optional.'
  },
  {
    question: 'How is creator compensation determined for brand collaborations?',
    answer:
      'Compensation is agreed separately for each campaign based on deliverable format (UGC video, published reel/short, or on-location shoot), production complexity, commercial usage rights, and revision scope. Follower count does not guarantee a fixed rate, and registration does not guarantee paid assignments.'
  },
  {
    question: 'Does registering guarantee paid brand assignments?',
    answer:
      'No. Submitting an application places your profile into our human evaluation queue. Even after approval into the private creator roster, assignments depend entirely on active brand client briefs matching your category, language, location, and creative fit.'
  },
  {
    question: 'How does the selection and campaign matching process work?',
    answer:
      'Applications move through four clear stages: Application Received, Under Human Evaluation (typically 3–5 business days reviewing authenticity, audio-video quality, engagement, and niche fit), Shortlisted for Brand Pitches, and Approved Network Creator. Campaign briefs and commercial terms are confirmed separately before any shoot begins.'
  },
  {
    question: 'Which districts and languages are welcome?',
    answer:
      'Creators from all 38 districts of Tamil Nadu as well as Tamil and bilingual creators residing in other Indian states or union territories can apply. Natural regional Tamil dialects (including Kongu, Madurai, Nellai, Delta, Chennai, North Arcot, and Nanjil) are valued for localized briefs.'
  },
  {
    question: 'How are my personal contact details and uploaded files protected?',
    answer:
      'Your phone number, email address, rate expectations, and uploaded files are stored privately and never published in a public marketplace directory. Uploaded samples reside in private access-controlled storage, and only relevant portfolio details are shared with prospective brand clients with your consent. You may request updates or deletion anytime under our Privacy Policy.'
  },
  {
    question: 'How can I check my application status or get technical help with uploads?',
    answer:
      `After submitting, save your U360-CR reference code and check progress anytime on the private Track Application Status page using your reference code and registered email or WhatsApp number. For technical upload issues or data requests, email ${BUSINESS_INFO.email}.`
  }
];

export function buildCreatorNetworkSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${CREATOR_NETWORK_CANONICAL_URL}#webpage`,
        url: CREATOR_NETWORK_CANONICAL_URL,
        name: CREATOR_NETWORK_SEO.title,
        description: CREATOR_NETWORK_SEO.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.website },
        about: { '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization },
        publisher: { '@id': OFFICIAL_BRAND_IDENTITY.schemaIds.organization }
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${CREATOR_NETWORK_CANONICAL_URL}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${CANONICAL_ORIGIN}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Creator Network',
            item: CREATOR_NETWORK_CANONICAL_URL
          }
        ]
      },
      {
        '@type': 'FAQPage',
        '@id': `${CREATOR_NETWORK_CANONICAL_URL}#faq`,
        mainEntity: CREATOR_LANDING_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer
          }
        }))
      }
    ]
  };
}
