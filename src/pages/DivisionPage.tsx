import React, { useState, useEffect } from 'react';
import { 
  Code2, 
  ShieldCheck, 
  TrendingUp, 
  Sparkles, 
  Workflow, 
  BarChart3, 
  LifeBuoy, 
  GraduationCap, 
  ArrowRight, 
  CheckCircle2, 
  HelpCircle,
  Briefcase,
  Layers,
  ArrowLeft
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { servicesDb, isRemoteSupabaseConfigured } from '../lib/supabase';
import { getSeedDivisionsWithCounts, getSeedDivisionBySlug } from '../data/seedData';
import { ServiceDivision, ServiceCatalogItem } from '../types/database';
import { BUSINESS_INFO } from '../data/servicesData';
import { getDivisionBanner } from '../data/mediaAssets';

interface DivisionPageProps {
  divisionSlug: string;
  onNavigate: (path: string) => void;
  onOpenReviewModal: (prefill?: string) => void;
  onOpenQuoteModal: (serviceTitle: string) => void;
}

const DIVISION_ICONS: Record<string, React.ElementType> = {
  'websites-software': Code2,
  'security-maintenance': ShieldCheck,
  'marketing-creator-campaigns': Sparkles,
  'ai-automation-business-systems': Workflow,
  'research-business-strategy': BarChart3,
  'business-setup-documentation': LifeBuoy
};

export const DivisionPage: React.FC<DivisionPageProps> = ({
  divisionSlug,
  onNavigate,
  onOpenReviewModal,
  onOpenQuoteModal
}) => {
  const initialSeed = getSeedDivisionBySlug(divisionSlug);
  const [division, setDivision] = useState<ServiceDivision | null>(() => initialSeed?.division ?? null);
  const [services, setServices] = useState<ServiceCatalogItem[]>(() => initialSeed?.services ?? []);
  const [allDivisions, setAllDivisions] = useState<ServiceDivision[]>(() => getSeedDivisionsWithCounts());
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(() => !initialSeed);

  useEffect(() => {
    async function fetchDivisionData() {
      const seedResult = getSeedDivisionBySlug(divisionSlug);
      setAllDivisions(getSeedDivisionsWithCounts());
      if (!isRemoteSupabaseConfigured) {
        if (!seedResult) {
          setNotFound(true);
          setDivision(null);
          setServices([]);
        } else {
          setNotFound(false);
          setDivision(seedResult.division);
          setServices(seedResult.services);
        }
        setLoading(false);
        return;
      }
      try {
        const divs = await servicesDb.getDivisions();
        setAllDivisions(divs);

        const result = await servicesDb.getDivisionBySlug(divisionSlug);
        if (!result) {
          setNotFound(true);
          setDivision(null);
          setServices([]);
        } else {
          setNotFound(false);
          setDivision(result.division);
          setServices(result.services);
        }
      } catch (err) {
        console.warn('Could not fetch division from Supabase, using seed fallback:', err);
        if (!seedResult) {
          setNotFound(true);
          setDivision(null);
          setServices([]);
        } else {
          setNotFound(false);
          setDivision(seedResult.division);
          setServices(seedResult.services);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchDivisionData();
  }, [divisionSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F6F7] flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-[#214E78] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xs uppercase tracking-wider text-[#505B66] font-semibold">Loading Division...</p>
        </div>
      </div>
    );
  }

  // Handle Missing or Unknown Division (Strict 404 behavior - never fallback to first record)
  if (notFound || !division) {
    return (
      <main className="min-h-screen bg-[#F5F6F7] flex items-center justify-center px-4 py-16">
        <SEOHead
          title="Division Not Found | UNIKORN360"
          description="The requested service division does not exist on UNIKORN360 Business Intelligence."
          canonicalUrl={`https://www.unikorn360.com/services/${divisionSlug}`}
          robots="noindex, nofollow"
        />
        <div className="bg-white border border-[#D8DEE5] rounded-xl p-8 max-w-md w-full text-center shadow-sm">
          <HelpCircle className="w-12 h-12 text-[#A57C35] mx-auto mb-4" />
          <h1 className="text-xl font-bold font-serif text-[#30363D]">Division Not Found</h1>
          <p className="text-xs text-[#505B66] mt-2 leading-relaxed">
            The service division <code className="bg-[#F5F6F7] px-1.5 py-0.5 rounded text-[#214E78]">/services/{divisionSlug}</code> does not exist or has not been published yet.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/services');
              }}
              className="w-full py-2.5 bg-[#214E78] hover:bg-[#173858] text-white text-xs font-semibold uppercase tracking-wider rounded transition-colors cursor-pointer block"
            >
              Browse All 6 Divisions
            </a>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="w-full py-2 bg-[#F5F6F7] hover:bg-[#E9EDF0] text-[#30363D] text-xs font-semibold rounded border border-[#D8DEE5] transition-colors cursor-pointer block"
            >
              Return to Homepage
            </a>
          </div>
        </div>
      </main>
    );
  }

  const IconComponent = DIVISION_ICONS[division.slug] || Briefcase;
  const publishedCount = services.length;

  return (
    <main className="bg-[#F5F6F7] min-h-screen">
      <SEOHead
        title={division.seo_title || `${division.name} Services | Unikorn360`}
        description={division.seo_description || division.short_description}
        canonicalUrl={`https://www.unikorn360.com/services/${division.slug}`}
      />

      {/* Division Hero Header */}
      <section className="bg-white border-b border-[#D8DEE5] pt-10 pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: 'Services', path: '/services' },
              { label: division.name }
            ]}
            onNavigate={onNavigate}
          />

          {division.slug === 'websites-software' && (
            <a href="/build360" onClick={(e) => { e.preventDefault(); onNavigate('/build360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore BUILD360's five website &amp; software packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {division.slug === 'security-maintenance' && (
            <a href="/secure360" onClick={(e) => { e.preventDefault(); onNavigate('/secure360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore SECURE360's five security &amp; maintenance packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {division.slug === 'marketing-creator-campaigns' && (
            <a href="/grow360" onClick={(e) => { e.preventDefault(); onNavigate('/grow360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore GROW360's five digital marketing &amp; growth packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {division.slug === 'ai-automation-business-systems' && (
            <a href="/automate360" onClick={(e) => { e.preventDefault(); onNavigate('/automate360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore AUTOMATE360's five AI &amp; business automation packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {division.slug === 'marketing-creator-campaigns' && (
            <a href="/influence360" onClick={(e) => { e.preventDefault(); onNavigate('/influence360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore INFLUENCE360's five creator marketing packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {division.slug === 'business-setup-documentation' && (
            <a href="/setup360" onClick={(e) => { e.preventDefault(); onNavigate('/setup360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore SETUP360's five business establishment packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {division.slug === 'research-business-strategy' && (
            <a href="/research360" onClick={(e) => { e.preventDefault(); onNavigate('/research360'); }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#153955] px-4 py-3 text-sm font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">
              Explore RESEARCH360's five research &amp; strategy packages <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}

          {/* Division Conceptual Banner (Beneath breadcrumbs, natural 16:9 / 3:1 ratio, max-w 1200px) */}
          {(() => {
            const banner = getDivisionBanner(division.slug);
            if (!banner) return null;
            return (
              <div className="mt-6 max-w-[1200px] mx-auto bg-[#FFFEFB] border border-[#D8DEE5] rounded-xl overflow-hidden shadow-sm">
                <img
                  src={banner.src}
                  alt={banner.alt}
                  width={banner.width}
                  height={banner.height}
                  loading="eager"
                  className="w-full h-auto object-contain max-h-[360px] sm:max-h-[460px] mx-auto"
                />
              </div>
            );
          })()}

          <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#214E78]/5 border border-[#214E78]/20 rounded text-[#214E78] text-xs font-semibold uppercase tracking-wider mb-4">
                <IconComponent className="w-4 h-4 text-[#214E78]" />
                <span>Division: {division.name}</span>
                <span className="text-[#D8DEE5]">|</span>
                <span className="text-[#A57C35] font-bold">{publishedCount} {publishedCount === 1 ? 'Service' : 'Services'} Published</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif text-[#30363D] tracking-tight leading-tight">
                {division.name}
              </h1>

              <p className="mt-4 text-base sm:text-lg text-[#505B66] leading-relaxed">
                {division.full_description || division.short_description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-[#505B66]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#214E78]" />
                  <span>Itemized Scope of Work</span>
                </span>
                <span className="text-[#D8DEE5]">|</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#214E78]" />
                  <span>No Lock-In Hidden Fees</span>
                </span>
                <span className="text-[#D8DEE5]">|</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#214E78]" />
                  <span>Remote &amp; In-Person Engagements</span>
                </span>
              </div>
            </div>

            {/* Quick Enquiry Card */}
            <div className="bg-[#F5F6F7] border border-[#D8DEE5] rounded-xl p-6 lg:w-80 shrink-0">
              <span className="text-[10px] font-bold text-[#A57C35] uppercase tracking-[0.2em] block mb-1">
                Advisory Desk
              </span>
              <h3 className="text-sm font-bold text-[#30363D]">
                Consult on {division.name} Requirements
              </h3>
              <p className="text-xs text-[#505B66] mt-1.5 leading-relaxed">
                Direct discussion with founder S. Rajkumar to structure scope and deliverables.
              </p>
              <button
                onClick={() => onOpenReviewModal(`Division Discussion: ${division.name}`)}
                className="mt-4 w-full py-2.5 bg-[#214E78] hover:bg-[#173858] text-white text-xs font-bold uppercase tracking-wider rounded shadow transition-all cursor-pointer"
              >
                Discuss {division.name}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Accessible Division Switcher Bar */}
      <section className="bg-white border-b border-[#D8DEE5] py-2 overflow-x-auto scrollbar-none sticky top-20 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider font-bold text-[#505B66] whitespace-nowrap mr-2 flex items-center gap-1">
            <Layers className="w-3 h-3 text-[#A57C35]" />
            <span>Switch Division:</span>
          </span>
          {allDivisions.map((d) => (
            <a
              key={d.id}
              href={`/services/${d.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/services/${d.slug}`);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded whitespace-nowrap transition-colors cursor-pointer ${
                d.slug === division.slug
                  ? 'bg-[#214E78] text-white'
                  : 'text-[#505B66] hover:text-[#30363D] hover:bg-[#F5F6F7]'
              }`}
            >
              {d.name}
            </a>
          ))}
        </div>
      </section>

      {/* Services Grid Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-[10px] font-bold text-[#A57C35] uppercase tracking-[0.2em]">
              Published Delivery Capabilities
            </span>
            <h2 className="text-2xl font-bold font-serif text-[#30363D] mt-1">
              Available Services in {division.name}
            </h2>
          </div>
          <p className="text-xs text-[#505B66]">
            Showing {publishedCount} published {publishedCount === 1 ? 'service' : 'services'}
          </p>
        </div>

        {services.length === 0 ? (
          <div className="bg-white border border-[#D8DEE5] rounded-xl p-12 text-center max-w-lg mx-auto">
            <HelpCircle className="w-12 h-12 text-[#505B66] mx-auto mb-3 opacity-40" />
            <h3 className="text-base font-bold text-[#30363D]">No Services Published Yet</h3>
            <p className="text-xs text-[#505B66] mt-2">
              Services under {division.name} are currently undergoing internal scoping and verification. Check back shortly or discuss custom requirements directly.
            </p>
            <button
              onClick={() => onOpenReviewModal(`Custom Scope Enquiry: ${division.name}`)}
              className="mt-5 px-5 py-2.5 bg-[#214E78] text-white text-xs font-bold uppercase tracking-wider rounded"
            >
              Request Custom Scope
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => {
              const approvedPackage = service.packages?.find(p => p.approval_status === 'approved');

              return (
                <div
                  key={service.id}
                  className="bg-white border border-[#D8DEE5] rounded-xl p-6 hover:border-[#214E78] hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Price Header / Type */}
                    <div className="flex items-center justify-between mb-3 text-[11px]">
                      <span className="text-[#A57C35] font-bold uppercase tracking-wider">
                        {approvedPackage ? (
                          approvedPackage.price_type === 'starting-from' && approvedPackage.price
                            ? `Starting from ₹${approvedPackage.price.toLocaleString('en-IN')}`
                            : approvedPackage.price_type === 'starting-from'
                            ? 'Approved Starting Pricing'
                            : 'Pre-Scoped Package'
                        ) : (
                          'Scope-Based Quotation'
                        )}
                      </span>
                      <span className="text-[10px] bg-[#F5F6F7] text-[#505B66] px-2 py-0.5 rounded border border-[#D8DEE5]">
                        Verified
                      </span>
                    </div>

                    {/* Service Name */}
                    <h3 className="text-lg font-serif font-bold text-[#30363D] group-hover:text-[#214E78] transition-colors">
                      <a
                        href={`/services/${division.slug}/${service.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/services/${division.slug}/${service.slug}`);
                        }}
                        className="text-left cursor-pointer hover:underline"
                      >
                        {service.service_name}
                      </a>
                    </h3>

                    {/* Description */}
                    <p className="mt-2.5 text-xs text-[#505B66] line-clamp-3 leading-relaxed">
                      {service.short_description}
                    </p>

                    {/* Deliverables snippet */}
                    {service.deliverables && service.deliverables.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[#D8DEE5]/60">
                        <p className="text-[10px] font-bold text-[#30363D] uppercase tracking-wider mb-2">
                          Primary Deliverables:
                        </p>
                        <ul className="space-y-1.5">
                          {service.deliverables.slice(0, 3).map((item, idx) => (
                            <li key={idx} className="text-xs text-[#505B66] flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#214E78] shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Actions footer */}
                  <div className="pt-4 mt-6 border-t border-[#D8DEE5] flex items-center justify-between gap-3">
                    <a
                      href={`/services/${division.slug}/${service.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/services/${division.slug}/${service.slug}`);
                      }}
                      className="text-xs font-bold text-[#214E78] hover:text-[#173858] flex items-center gap-1 cursor-pointer"
                    >
                      <span>Explore Scope</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>

                    <button
                      onClick={() => onOpenQuoteModal(service.service_name)}
                      className="px-3.5 py-1.5 bg-[#214E78] hover:bg-[#173858] text-white rounded text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Enquire
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {division.slug === 'marketing-creator-campaigns' && (
          <div className="mt-10 p-6 bg-white border border-[#D8DEE5] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <span className="text-[10px] font-bold text-[#A57C35] uppercase tracking-[0.2em] block">
                For Individual Content Creators
              </span>
              <h3 className="text-base font-bold font-serif text-[#30363D] mt-1">
                Looking to Register as a Tamil Content Creator or UGC Producer?
              </h3>
              <p className="text-xs text-[#505B66] mt-1 leading-relaxed">
                This division page is for businesses commissioning marketing and creator campaigns. Independent creators seeking brand briefs can apply directly through our free Creator Network portal.
              </p>
            </div>
            <a
              href="/creators"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/creators');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#214E78] hover:bg-[#173858] text-white text-xs font-semibold uppercase tracking-wider rounded transition-colors whitespace-nowrap shrink-0"
            >
              <span>Join Creator Network</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Back to All Services Navigation */}
        <div className="mt-16 pt-8 border-t border-[#D8DEE5] flex items-center justify-between">
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/services');
            }}
            className="flex items-center gap-2 text-xs font-semibold text-[#505B66] hover:text-[#214E78] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All 6 Divisions</span>
          </a>

          <button
            onClick={() => onOpenReviewModal(`General ${division.name} Consultation`)}
            className="text-xs font-bold text-[#214E78] hover:underline cursor-pointer"
          >
            Schedule Assessment Meeting →
          </button>
        </div>
      </section>
    </main>
  );
};
