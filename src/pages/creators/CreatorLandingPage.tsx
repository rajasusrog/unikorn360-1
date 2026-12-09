import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Lock,
  CheckCircle2,
  MapPin,
  FileCheck2,
  Briefcase
} from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';
import {
  CONTENT_CATEGORIES,
  REGIONAL_DIALECTS,
  TN_DISTRICTS
} from '../../services/creatorService';
import {
  CREATOR_BUSINESS_CAMPAIGNS_PATH,
  CREATOR_BUSINESS_UGC_PATH,
  CREATOR_ELIGIBILITY_LEVELS,
  CREATOR_EVALUATION_FACTORS,
  CREATOR_LANDING_FAQS,
  CREATOR_NETWORK_SEO,
  CREATOR_SUPPORTED_PLATFORMS,
  CREATOR_WIZARD_STEPS_PREVIEW,
  buildCreatorNetworkSchema
} from '../../data/creatorNetworkSeoData';
import { trackCreatorFunnelEvent } from '../../lib/creatorAnalytics';
import { BUSINESS_INFO } from '../../data/servicesData';

interface CreatorLandingPageProps {
  onNavigate: (path: string) => void;
  onOpenReviewModal?: (prefill?: string) => void;
}

const SELECTION_STAGES = [
  {
    index: '01',
    title: 'Application Received',
    detail: 'Your profile, links, and any uploaded video samples are logged in our private review queue with a reference code.'
  },
  {
    index: '02',
    title: 'Human Evaluation',
    detail: 'An authorized UNIKORN360 evaluator reviews authenticity, audio-video clarity, delivery, and category fit within 3–5 business days.'
  },
  {
    index: '03',
    title: 'Private Roster Inclusion',
    detail: 'Approved profiles are catalogued privately by niche, L1–L6 tier, language, and district—never published on a public directory.'
  },
  {
    index: '04',
    title: 'Campaign Assignment',
    detail: 'When a brand brief matches your strengths, deliverables, usage rights, timelines, and fees are agreed separately before filming.'
  }
];

const COMPENSATION_PRINCIPLES = [
  {
    title: 'Campaign-Specific Commercial Terms',
    detail: 'Rates vary by campaign brief, creative complexity, shoot location, turnaround time, and required deliverables.'
  },
  {
    title: 'Deliverables Determine Scope',
    detail: 'Pure UGC assets, published Instagram Reels or YouTube integrations, photography sets, and on-location shoots are priced according to actual production effort.'
  },
  {
    title: 'Follower Count Does Not Guarantee Payment',
    detail: 'Audience size is only one input. Production quality, niche relevance, engagement depth, and client budget govern final terms.'
  },
  {
    title: 'No Guaranteed Assignments',
    detail: 'Submitting an application or joining the private roster does not guarantee paid work; assignments depend on active client briefs.'
  },
  {
    title: 'Written Terms Agreed Separately',
    detail: 'Every confirmed assignment has its fee, deliverable checklist, and NEFT/UPI payout schedule documented before production starts.'
  },
  {
    title: 'Clear Usage Rights & Revisions',
    detail: 'Paid-ad whitelisting, commercial licensing windows, raw-file ownership, and included revision rounds are explicitly documented per campaign.'
  }
];

const FEATURED_DISTRICTS_SAMPLE = TN_DISTRICTS.filter((d) => d !== 'Other State / UT').slice(0, 12);

export const CreatorLandingPage: React.FC<CreatorLandingPageProps> = ({
  onNavigate
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const creatorSchema = useMemo(() => buildCreatorNetworkSchema(), []);

  useEffect(() => {
    trackCreatorFunnelEvent('creator_landing_view');
  }, []);

  const handleApplyClick = (ctaLocation: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    trackCreatorFunnelEvent('creator_apply_click', { ctaLocation });
    onNavigate('/creators/apply');
  };

  const handleExploreHowItWorks = () => {
    const el = document.getElementById('how-it-works-creators');
    if (el) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <main className="bg-[#06162D] text-white min-h-screen">
      <SEOHead
        title={CREATOR_NETWORK_SEO.title}
        description={CREATOR_NETWORK_SEO.description}
        canonicalUrl={CREATOR_NETWORK_SEO.canonicalUrl}
        ogImage={CREATOR_NETWORK_SEO.ogImage}
        schema={creatorSchema}
      />

      {/* Quiet Sub-Header Breadcrumb & Status Access */}
      <nav
        aria-label="Breadcrumb"
        className="border-b border-slate-800/90 bg-[#06162D]/95 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <ol className="flex items-center gap-2 text-slate-300">
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="hover:text-[#F3C94F] transition-colors focus-visible:outline-2 focus-visible:outline-[#F3C94F] rounded py-0.5"
              >
                Home
              </a>
            </li>
            <li aria-hidden="true" className="text-slate-600">/</li>
            <li aria-current="page" className="text-[#43C8E8] font-medium">
              Creator Network
            </li>
          </ol>

          <div className="flex items-center gap-4 text-xs text-slate-300">
            <span>Registration: ₹0 Free</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <a
              href="/creators/status"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/creators/status');
              }}
              className="text-slate-200 hover:text-[#F3C94F] font-semibold underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#F3C94F] rounded py-0.5"
            >
              Track Application Status
            </a>
          </div>
        </div>
      </nav>

      {/* SECTION 1 — SEARCH-OPTIMISED HERO */}
      <section
        aria-labelledby="creators-hero-heading"
        className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-24 border-b border-slate-800"
      >
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-[640px] h-[360px] bg-gradient-to-bl from-[#43C8E8]/10 via-[#F3C94F]/5 to-transparent blur-3xl pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold text-[#43C8E8] tracking-wide mb-3">
                UNIKORN360 Business Intelligence · Private Tamil Nadu &amp; Regional Creator Roster
              </p>

              <h1
                id="creators-hero-heading"
                className="text-3xl sm:text-5xl font-bold font-serif text-white tracking-tight leading-[1.12] text-balance max-w-3xl"
              >
                Join the UNIKORN360 Creator Network for Vetted Regional &amp; UGC Brand Collaborations
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Register your creator profile with UNIKORN360 to be considered for authentic UGC video production, regional social campaigns, and product review briefs across Tamil Nadu and beyond. Registration is 100% free and reviewed by real human evaluators—never an automated public marketplace.
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3.5">
                <a
                  href="/creators/apply"
                  id="hero-apply-btn"
                  onClick={handleApplyClick('hero')}
                  className="min-h-[48px] px-7 py-3.5 bg-[#F3C94F] hover:bg-[#e0b83f] text-[#06162D] font-bold text-sm rounded-xl transition-colors motion-reduce:transition-none inline-flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3C94F]"
                >
                  <span>Apply to Join the Creator Network</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleExploreHowItWorks}
                  className="min-h-[48px] px-6 py-3.5 bg-[#081B37] hover:bg-slate-800 text-slate-100 border border-slate-700 font-semibold text-sm rounded-xl transition-colors motion-reduce:transition-none inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#43C8E8]"
                >
                  <span>Explore How It Works</span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
                <span>Zero registration fee</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Emerging UGC to L6 creators welcome</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>3–5 business day human review</span>
              </div>

              <p className="mt-4 text-xs text-slate-400 max-w-2xl leading-relaxed">
                Transparency notice: Submitting an application enters your profile into our private evaluation queue. Registration is free and does not guarantee brand assignments or fixed income; every collaboration is scoped and agreed separately based on active client briefs.
              </p>
            </div>

            {/* Right Column: At-a-Glance Registration Summary */}
            <aside
              aria-label="Registration overview"
              className="lg:col-span-4 p-6 rounded-2xl bg-[#081B37] border border-slate-800 space-y-5"
            >
              <div>
                <p className="text-xs font-semibold text-[#F3C94F] mb-1">
                  Before You Apply
                </p>
                <h2 className="text-lg font-bold font-serif text-white">
                  What Happens After Registration
                </h2>
              </div>

              <dl className="space-y-4 text-xs border-t border-slate-800 pt-4">
                <div>
                  <dt className="font-semibold text-white">1. Cost to Join</dt>
                  <dd className="text-slate-300 mt-0.5 leading-relaxed">
                    ₹0 — UNIKORN360 never charges creators registration, evaluation, or listing fees.
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-white">2. What You Need Ready</dt>
                  <dd className="text-slate-300 mt-0.5 leading-relaxed">
                    Your contact details, primary social link, and at least 2 portfolio examples (public video URLs and/or MP4/MOV clips up to 30 MB).
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-white">3. Review &amp; Tracking</dt>
                  <dd className="text-slate-300 mt-0.5 leading-relaxed">
                    You receive a private reference code (<span className="font-mono text-[#43C8E8]">U360-CR-XXXXXX</span>) to check your review stage anytime.
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-slate-800">
                <a
                  href="/creators/status"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/creators/status');
                  }}
                  className="text-xs font-semibold text-[#43C8E8] hover:text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Already applied? Check your application status</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SECTION 2 — CREATOR ELIGIBILITY (L1–L6 SCALE) */}
      <section
        aria-labelledby="creator-eligibility-heading"
        className="py-16 lg:py-20 bg-[#081B37] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-semibold text-[#F3C94F] mb-2">
              Creator Eligibility · L1 to L6 Classification
            </p>
            <h2
              id="creator-eligibility-heading"
              className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
            >
              Built for Emerging UGC Talent, Niche Reviewers, and Established Regional Voices
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Follower count alone does not decide suitability. Product reviewers, subject-matter educators, and emerging creators with crisp smartphone portfolios are evaluated alongside nano, micro, and statewide influencers using the same six-level classification scale inside our application form.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CREATOR_ELIGIBILITY_LEVELS.map((tier) => (
              <article
                key={tier.code}
                className="p-6 rounded-2xl bg-[#06162D] border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-3">
                    <span className="font-mono font-bold text-[#F3C94F] tabular-nums">
                      {tier.badge}
                    </span>
                    <span className="text-[#43C8E8] font-medium">
                      {tier.audienceBand}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">
                    {tier.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {tier.description}
                  </p>
                </div>
                <p className="mt-5 pt-4 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
                  {tier.focus}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3 — SUPPORTED PLATFORMS */}
      <section
        aria-labelledby="supported-platforms-heading"
        className="py-16 lg:py-20 bg-[#06162D] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-xs font-semibold text-[#43C8E8] mb-2">
              Supported Platforms
            </p>
            <h2
              id="supported-platforms-heading"
              className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
            >
              Platforms Our Application System Captures &amp; Evaluates
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Apply using your primary publishing channel and optionally link secondary accounts. Every platform listed below maps directly to verified fields in our registration workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {CREATOR_SUPPORTED_PLATFORMS.map((platform) => (
              <article
                key={platform.id}
                className="p-5 rounded-xl bg-[#081B37] border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-white mb-2">
                    {platform.name}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {platform.formats}
                  </p>
                </div>
                <p className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 leading-relaxed">
                  Captured: {platform.capturedFields}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4 — CREATOR NICHES (18 VERIFIED CATEGORIES) */}
      <section
        aria-labelledby="creator-niches-heading"
        className="py-16 lg:py-20 bg-[#081B37] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-xs font-semibold text-[#F3C94F] mb-2">
              Content Niches · {CONTENT_CATEGORIES.length} Verified Categories
            </p>
            <h2
              id="creator-niches-heading"
              className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
            >
              Categories Available in Creator Registration
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Select up to three primary niches during registration (or specify a custom specialty under Other) so our team can accurately match your content style with relevant product and service briefs.
            </p>
          </div>

          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {CONTENT_CATEGORIES.map((category, idx) => (
              <li
                key={category}
                className="p-4 rounded-xl bg-[#06162D] border border-slate-800 text-left"
              >
                <span className="text-[11px] font-mono text-slate-500 tabular-nums block mb-1">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-xs font-semibold text-slate-100 leading-snug block">
                  {category}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION 5 — TAMIL NADU & REGIONAL OPPORTUNITIES */}
      <section
        aria-labelledby="regional-opportunities-heading"
        className="py-16 lg:py-20 bg-[#06162D] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold text-[#43C8E8] mb-2">
                Tamil Nadu &amp; Regional Reach
              </p>
              <h2
                id="regional-opportunities-heading"
                className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
              >
                Why Regional Language, Local Context, and Dialect Fluency Matter
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Regional businesses and consumer brands often struggle to connect with tier-2 and tier-3 audiences using generic metro scripts. Creators who speak naturally in local Tamil dialects, understand their town&apos;s shopping habits, and earn genuine comments in their niche bring practical value to localized campaigns.
              </p>
              <ul className="mt-6 space-y-3 text-xs sm:text-sm text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#43C8E8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>All 38 Tamil Nadu districts plus Other State / UT options are supported in registration.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#43C8E8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Creators can record bilingual capability (Tamil, English, and regional languages) plus travel availability.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#43C8E8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Campaign demand depends on live brand briefs—we do not falsely promise active campaigns in every district at all times.</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#081B37] border border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F3C94F] mb-3">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>District Coverage (38 TN Districts + UT/States)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Includes {FEATURED_DISTRICTS_SAMPLE.join(', ')}, Madurai, Salem, Thanjavur, Tiruchirappalli, Tirunelveli, Tirupathur, Vellore, and all remaining Tamil Nadu districts.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#081B37] border border-slate-800">
                <p className="text-xs font-semibold text-[#43C8E8] mb-3">
                  Recognized Tamil Dialects in Form
                </p>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {REGIONAL_DIALECTS.map((dialect) => (
                    <li key={dialect}>{dialect}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6 — HOW SELECTION WORKS */}
      <section
        id="how-it-works-creators"
        aria-labelledby="selection-works-heading"
        className="py-16 lg:py-20 bg-[#081B37] border-b border-slate-800 scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-semibold text-[#F3C94F] mb-2">
              Human Review &amp; Evaluation Rubric
            </p>
            <h2
              id="selection-works-heading"
              className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
            >
              How UNIKORN360 Evaluates Applications &amp; Matches Campaigns
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Every profile is reviewed by our creator relations desk using a structured evaluation framework rather than follower-count sorting alone. Application receipt, human evaluation, private roster approval, and campaign assignment are four distinct steps.
            </p>
          </div>

          {/* 4 Distinct Operational Stages */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
            {SELECTION_STAGES.map((stage) => (
              <div
                key={stage.index}
                className="p-6 rounded-2xl bg-[#06162D] border border-slate-800"
              >
                <span className="text-2xl font-bold font-mono text-[#43C8E8] tabular-nums block mb-2">
                  {stage.index}
                </span>
                <h3 className="text-base font-bold text-white mb-2">
                  {stage.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {stage.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Genuine Review Factors */}
          <div className="p-6 sm:p-8 rounded-2xl bg-[#06162D] border border-slate-800">
            <h3 className="text-lg font-bold font-serif text-white mb-5">
              What Evaluators Review in Your Portfolio
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {CREATOR_EVALUATION_FACTORS.map((factor) => (
                <div key={factor.title} className="space-y-1">
                  <h4 className="text-sm font-semibold text-[#F3C94F]">
                    {factor.title}
                  </h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {factor.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7 — SCOPE-BASED COMPENSATION TRANSPARENCY */}
      <section
        aria-labelledby="compensation-transparency-heading"
        className="py-16 lg:py-20 bg-[#06162D] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-semibold text-[#43C8E8] mb-2">
              Compensation Transparency
            </p>
            <h2
              id="compensation-transparency-heading"
              className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
            >
              How Commercial Terms &amp; Creator Compensation Work
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Rather than publishing misleading fixed rupee brackets that do not fit every brief, UNIKORN360 negotiates and documents clear scope-based commercial terms for each confirmed brand collaboration. During registration, you may optionally share your indicative rate expectations so we only approach you with aligned briefs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {COMPENSATION_PRINCIPLES.map((item) => (
              <article
                key={item.title}
                className="p-6 rounded-2xl bg-[#081B37] border border-slate-800"
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <FileCheck2 className="w-4 h-4 text-[#F3C94F] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8 — 6-STEP APPLICATION PROCESS PREVIEW */}
      <section
        aria-labelledby="application-process-heading"
        className="py-16 lg:py-20 bg-[#081B37] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold text-[#F3C94F] mb-2">
                6-Step Application Preview
              </p>
              <h2
                id="application-process-heading"
                className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
              >
                Exactly What the Registration Form Asks—No Surprise Upload Walls
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
                Every mandatory and optional step is disclosed upfront before you start. You can complete registration using public portfolio links alone if you prefer not to upload large video files.
              </p>
            </div>

            <a
              href="/creators/apply"
              onClick={handleApplyClick('process_section')}
              className="min-h-[44px] px-6 py-3 bg-[#F3C94F] hover:bg-[#e0b83f] text-[#06162D] font-bold text-xs rounded-xl transition-colors inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
            >
              <span>Apply to Join the Creator Network</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CREATOR_WIZARD_STEPS_PREVIEW.map((step) => (
              <li
                key={step.step}
                className="p-6 rounded-2xl bg-[#06162D] border border-slate-800"
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-3">
                  <span className="font-mono font-bold text-[#43C8E8] tabular-nums">
                    Step 0{step.step}
                  </span>
                  <span className="text-slate-400">
                    {step.requirement}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {step.summary}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SECTION 9 — PRIVACY, DATA GOVERNANCE & SEPARATE BUSINESS HANDOFF */}
      <section
        aria-labelledby="privacy-trust-heading"
        className="py-16 lg:py-20 bg-[#06162D] border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Creator Data Privacy & Governance */}
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-[#081B37] border border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#43C8E8] mb-2">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Privacy &amp; Data Protection</span>
              </div>
              <h2
                id="privacy-trust-heading"
                className="text-2xl font-bold font-serif text-white mb-4"
              >
                Private Dossiers. Zero Public Exposure.
              </h2>
              <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p>
                  Your WhatsApp number, email address, rate preferences, and uploaded media files are stored strictly inside access-controlled private infrastructure and are never indexed by search engines or displayed on an open influencer marketplace.
                </p>
                <p>
                  Only your approved portfolio overview, channel metrics, and sample links are shared with prospective brand clients for relevant campaign shortlists with your explicit consent. Under India&apos;s DPDP Act 2023 framework, you can request updates or deletion of your application data anytime via <a href={`mailto:${BUSINESS_INFO.email}`} className="text-[#43C8E8] hover:underline">{BUSINESS_INFO.email}</a>.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-800 flex flex-wrap items-center gap-4 text-xs">
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/privacy-policy');
                  }}
                  className="text-slate-200 hover:text-[#F3C94F] font-semibold underline underline-offset-4 transition-colors"
                >
                  Official Privacy Policy (DPDP Act 2023)
                </a>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/terms');
                  }}
                  className="text-slate-200 hover:text-[#F3C94F] font-semibold underline underline-offset-4 transition-colors"
                >
                  Terms of Service
                </a>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <a
                  href="/security"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/security');
                  }}
                  className="text-slate-200 hover:text-[#F3C94F] font-semibold underline underline-offset-4 transition-colors"
                >
                  Security Architecture
                </a>
              </div>
            </div>

            {/* Distinct Business Client Handoff (Separates B2B Intent from Creator Registration) */}
            <aside
              aria-label="For Brands and Businesses"
              className="lg:col-span-5 p-6 sm:p-8 rounded-2xl bg-[#081B37] border border-slate-800 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F3C94F] mb-2">
                  <Briefcase className="w-4 h-4" aria-hidden="true" />
                  <span>For Brands &amp; Businesses</span>
                </div>
                <h2 className="text-xl font-bold font-serif text-white mb-3">
                  Looking to Hire Regional Creators for Your Brand?
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  This page is dedicated to individual creators applying to join the roster. If you represent a business seeking managed influencer campaigns, 10-point creator vetting, or UGC ad production, visit our dedicated B2B service pages instead.
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-800 space-y-2.5 text-xs">
                <a
                  href={CREATOR_BUSINESS_CAMPAIGNS_PATH}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(CREATOR_BUSINESS_CAMPAIGNS_PATH);
                  }}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#06162D] hover:bg-slate-900 border border-slate-800 text-slate-100 font-semibold transition-colors"
                >
                  <span>Influencer Campaign Management (For Brands)</span>
                  <ArrowRight className="w-4 h-4 text-[#F3C94F] shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={CREATOR_BUSINESS_UGC_PATH}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(CREATOR_BUSINESS_UGC_PATH);
                  }}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#06162D] hover:bg-slate-900 border border-slate-800 text-slate-100 font-semibold transition-colors"
                >
                  <span>UGC Content Production Services (For Brands)</span>
                  <ArrowRight className="w-4 h-4 text-[#43C8E8] shrink-0" aria-hidden="true" />
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SECTION 10 — OPERATIONAL FAQS */}
      <section
        aria-labelledby="creator-faq-heading"
        className="py-16 lg:py-20 bg-[#081B37] border-b border-slate-800"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-xs font-semibold text-[#F3C94F] mb-2">
              Frequently Asked Questions
            </p>
            <h2
              id="creator-faq-heading"
              className="text-2xl sm:text-3xl font-bold font-serif text-white tracking-tight"
            >
              Answers About Eligibility, Portfolio Uploads, Selection, and Privacy
            </h2>
          </div>

          <div className="space-y-3">
            {CREATOR_LANDING_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              const panelId = `creator-faq-panel-${idx}`;
              const buttonId = `creator-faq-button-${idx}`;
              return (
                <div
                  key={faq.question}
                  className="rounded-xl bg-[#06162D] border border-slate-800 overflow-hidden"
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      onClick={() => setOpenFaqIndex((prev) => (prev === idx ? null : idx))}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#43C8E8]"
                    >
                      <span className="text-sm sm:text-base font-semibold text-white">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#F3C94F] shrink-0 transition-transform motion-reduce:transition-none ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="px-5 pb-5 pt-3 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/80"
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CONVERSION FOOTER BAND */}
      <section className="py-16 lg:py-20 bg-[#06162D]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#43C8E8] mb-3">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>100% Free Registration · Human Evaluation · Private Roster</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-bold font-serif text-white text-balance">
            Ready to Submit Your Creator Profile?
          </h2>

          <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
            Have your primary channel URL and two video samples ready. Registration takes roughly 5 minutes and generates a private reference code to track your review status.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href="/creators/apply"
              onClick={handleApplyClick('footer_cta')}
              className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 bg-[#F3C94F] hover:bg-[#e0b83f] text-[#06162D] font-bold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3C94F]"
            >
              <span>Apply to Join the Creator Network</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <a
              href="/creators/status"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/creators/status');
              }}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3.5 bg-[#081B37] hover:bg-slate-800 text-slate-100 border border-slate-700 font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center whitespace-nowrap"
            >
              Track Application Status
            </a>
          </div>
        </div>
      </section>
    </main>
  );
};
