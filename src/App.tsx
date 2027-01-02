/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Ecosystem,{ EcosystemHeader } from './pages/Ecosystem';
import {isEcosystemPath, ecosystemTitle, services as ecosystemServices} from './data/ecosystem';
import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ServiceFinderWizard } from './components/ServiceFinderWizard';
import { EngagementModels } from './components/EngagementModels';
import { ControlCenterDashboard } from './components/ControlCenterDashboard';
import { ServicesCatalog } from './components/ServicesCatalog';
import { BusinessProblemsSection } from './components/BusinessProblemsSection';
import { ExampleSolutionsSection } from './components/ExampleSolutionsSection';
import { HowWeWork } from './components/HowWeWork';
import { SelectedResourcesSection } from './components/SelectedResourcesSection';
import { ProjectEnquirySection } from './components/ProjectEnquirySection';
import { GovernmentSchemesSection } from './components/GovernmentSchemesSection';
import { AISystemsWorkflow } from './components/AISystemsWorkflow';
import { ProjectConsultingTimeline } from './components/ProjectConsultingTimeline';
import { WhoWeHelp } from './components/WhoWeHelp';
import { WhyUnikorn360 } from './components/WhyUnikorn360';
import { Footer } from './components/Footer';
import { BusinessReviewModal } from './components/BusinessReviewModal';
import { QuoteModal } from './components/QuoteModal';
import { DialogErrorBoundary } from './components/DialogErrorBoundary';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { MobileBottomBar } from './components/MobileBottomBar';
import { ReceptionistWidget } from './components/ReceptionistWidget';
import { ConsentBanner } from './components/ConsentBanner';
import { captureAttributionVisit } from './lib/attribution';
import { trackSpaPageView } from './lib/quoteAnalytics';
import { ServiceItem } from './types';
import { SERVICES_LIST } from './data/servicesData';
import { SOLUTIONS_DATA } from './data/solutionsData';
import { RESOURCE_GUIDES } from './data/resourcesData';
import { servicesDb } from './lib/supabase';
import { parseRouteLocation, ParsedRouteLocation } from './lib/router';

import { resolveCanonicalRedirect, HOMEPAGE_SEO_TITLE, HOMEPAGE_SEO_DESCRIPTION, HOMEPAGE_JSONLD_SCHEMA } from './lib/seo';
import { NotFoundPage } from './pages/NotFoundPage';

// Dynamic Services Architecture Reusable Pages
import { ServicesDirectoryPage } from './pages/ServicesDirectoryPage';
import { DivisionPage } from './pages/DivisionPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { MarketingPage } from './pages/marketing/MarketingPage';
import { IndustryPage } from './pages/IndustryPage';
import { ProfessionPage } from './pages/ProfessionPage';
import { LifePage } from './pages/LifePage';
import { BuildPage } from './pages/BuildPage';
import { SecurePage } from './pages/SecurePage';
import { GrowPage } from './pages/GrowPage';
import { InfluencePage } from './pages/InfluencePage';
import { SetupPage } from './pages/SetupPage';
import { ResearchPage } from './pages/ResearchPage';
import { AutomatePage } from './pages/AutomatePage';
import { CreatorLandingPage } from './pages/creators/CreatorLandingPage';
import { OurProductsSection } from './components/OurProductsSection';

// Client-split authenticated & utility portals (excluded from public homepage entry bundle; SSR renders clean noindex shell)
const LazyCreatorApplyPage = lazy(() =>
  import('./pages/creators/CreatorApplyPage').then((m) => ({ default: m.CreatorApplyPage }))
);
const LazyCreatorSuccessPage = lazy(() =>
  import('./pages/creators/CreatorSuccessPage').then((m) => ({ default: m.CreatorSuccessPage }))
);
const LazyQuoteSuccessPage = lazy(() =>
  import('./pages/QuoteSuccessPage').then((m) => ({ default: m.QuoteSuccessPage }))
);
const LazyCreatorStatusPage = lazy(() =>
  import('./pages/creators/CreatorStatusPage').then((m) => ({ default: m.CreatorStatusPage }))
);
const LazyAdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const LazyAdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const LazySearchIntelligencePage = lazy(() =>
  import('./pages/admin/SearchIntelligencePage').then((m) => ({ default: m.SearchIntelligencePage }))
);

const RouteLoadingShell: React.FC<{ label: string; dark?: boolean }> = ({ label, dark = false }) => (
  <main
    id={dark ? 'main-content' : undefined}
    tabIndex={dark ? -1 : undefined}
    className={`min-h-[65vh] flex items-center justify-center px-6 py-16 ${
      dark ? 'bg-[#061021] text-slate-200 min-h-screen' : 'bg-[#F5F6F7] text-[#30363D]'
    }`}
  >
    <div className="text-center space-y-2">
      <p className="text-sm font-semibold tracking-wide">{label}</p>
      <p className={`text-xs ${dark ? 'text-slate-400' : 'text-[#505B66]'}`}>
        Loading workspace…
      </p>
    </div>
  </main>
);
import { SEOHead } from './components/SEOHead';

// Other Dedicated SEO Pages
import { SolutionPage } from './components/SolutionPage';
import { GuidePage } from './components/GuidePage';
import { SolutionsHubPage } from './components/SolutionsHubPage';
import { ResourcesHubPage } from './components/ResourcesHubPage';
import { AboutPage } from './components/AboutPage';
import { ContactPage } from './components/ContactPage';
import { BrandOfficialIdentityPage } from './pages/BrandOfficialIdentityPage';
import { FaqHubPage } from './pages/FaqHubPage';
import { PrivacyPolicyPage } from './pages/legal/PrivacyPolicyPage';
import { TermsOfServicePage } from './pages/legal/TermsOfServicePage';
import { DisclaimerPage } from './pages/legal/DisclaimerPage';
import { CookiePolicyPage } from './pages/legal/CookiePolicyPage';
import { RefundPolicyPage } from './pages/legal/RefundPolicyPage';
import { SecurityPolicyPage } from './pages/legal/SecurityPolicyPage';

export interface AppProps {
  initialPath?: string;
  initialSearch?: string;
}

export default function App({ initialPath, initialSearch }: AppProps = {}) {
  // Store route pathname and search parameters separately (supports SSR + hydration)
  const [routeLocation, setRouteLocation] = useState<ParsedRouteLocation>(() => {
    if (typeof initialPath === 'string') {
      const parsedInitial = parseRouteLocation(`${initialPath}${initialSearch || ''}`);
      const canonical = resolveCanonicalRedirect(parsedInitial.fullUrl);
      return canonical ? parseRouteLocation(canonical) : parsedInitial;
    }
    if (typeof window !== 'undefined') {
      const rawUrl = `${window.location.pathname || '/'}${window.location.search || ''}`;
      const canonical = resolveCanonicalRedirect(rawUrl);
      return parseRouteLocation(canonical || rawUrl);
    }
    return { pathname: '/', search: '', fullUrl: '/' };
  });

  const currentPath = routeLocation.pathname;
  const currentSearch = routeLocation.search;
  const [ecosystemSelected,setEcosystemSelected] = useState<string[]>([]);
  useEffect(()=>{
    try {
      const saved = JSON.parse(localStorage.getItem('unikorn-plan-v3') || '[]');
      if (Array.isArray(saved)) setEcosystemSelected(saved.filter(id=>ecosystemServices.some(s=>s.id===id)));
    } catch {}
  },[]);

  // Modal states
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewModalInitialNeed, setReviewModalInitialNeed] = useState('');
  
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [selectedQuoteService, setSelectedQuoteService] = useState<ServiceItem | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDetailService, setSelectedDetailService] = useState<ServiceItem | null>(null);

  const [selectedCategoryKey, setSelectedCategoryKey] = useState('bi-dashboards');

  // Normalize any legacy or trailing-slash URL in browser history on initial load & popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const rawUrl = `${window.location.pathname || '/'}${window.location.search || ''}`;
    const canonical = resolveCanonicalRedirect(rawUrl);
    if (canonical && canonical !== rawUrl) {
      window.history.replaceState({}, '', canonical);
      setRouteLocation(parseRouteLocation(canonical));
    }

    const handlePopState = () => {
      const nextRaw = `${window.location.pathname || '/'}${window.location.search || ''}`;
      const nextCanonical = resolveCanonicalRedirect(nextRaw);
      if (nextCanonical && nextCanonical !== nextRaw) {
        window.history.replaceState({}, '', nextCanonical);
        setRouteLocation(parseRouteLocation(nextCanonical));
      } else {
        setRouteLocation(parseRouteLocation(nextRaw));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Capture privacy-safe attribution (in-memory only pre-consent) & consent-gated SPA page views
  useEffect(() => {
    if (typeof window === 'undefined') return;
    captureAttributionVisit(window.location.search || '', currentPath, document.referrer || '');
    trackSpaPageView(currentPath);
  }, [currentPath]);

  // Client-side router navigation (normalizes legacy slugs & preserves query strings)
  const navigate = (path: string) => {
    const canonicalTarget = resolveCanonicalRedirect(path) || path;
    const nextLocation = parseRouteLocation(canonicalTarget);
    const currentWindowUrl =
      typeof window !== 'undefined'
        ? `${window.location.pathname || '/'}${window.location.search || ''}`
        : routeLocation.fullUrl;

    if (
      nextLocation.fullUrl !== currentWindowUrl ||
      nextLocation.pathname !== routeLocation.pathname ||
      nextLocation.search !== routeLocation.search
    ) {
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', nextLocation.fullUrl);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      setRouteLocation(nextLocation);
    }
  };

  // Smooth scroll helper for homepage sections
  const handleScrollToSection = (sectionId: string) => {
    if (currentPath !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  // Trigger Review Modal with optional prefill context
  const handleOpenReviewModal = (prefill?: string) => {
    setReviewModalInitialNeed(prefill || 'General Systems & Project Enquiry');
    setReviewModalOpen(true);
  };

  // Trigger Quote Modal for a service object or title
  const handleOpenQuoteModal = (serviceOrTitle: ServiceItem | string) => {
    if (typeof serviceOrTitle === 'string') {
      const matched = SERVICES_LIST.find(s => s.title.toLowerCase() === serviceOrTitle.toLowerCase() || s.id === serviceOrTitle);
      if (matched) {
        setSelectedQuoteService(matched);
      } else {
        // Construct fallback service object
        setSelectedQuoteService({
          id: 'custom-scope',
          title: serviceOrTitle,
          subtitle: 'Professional Service Engagement',
          category: 'bi-dashboards',
          typicalTimeline: '3 to 7 working days',
          deliverables: ['Written Scope of Work', 'Itemized Commercial Proposal'],
          targetAudience: ['Business Promoters & Founders'],
          scopeList: ['Requirement Scrutiny', 'Implementation Roadmap'],
          description: `Custom scope discussion for ${serviceOrTitle}.`
        });
      }
    } else {
      setSelectedQuoteService(serviceOrTitle);
    }
    setQuoteModalOpen(true);
  };

  // Trigger Service Detail Quick Modal
  const handleOpenDetailModal = (service: ServiceItem) => {
    setSelectedDetailService(service);
    setDetailModalOpen(true);
  };

  // Resolve solution for /solutions/:slug
  const resolvedSolution = useMemo(() => {
    if (!currentPath.startsWith('/solutions/')) return null;
    const slug = currentPath.replace('/solutions/', '').replace(/\/$/, '');
    return SOLUTIONS_DATA[slug] || null;
  }, [currentPath]);

  // Resolve guide for /resources/:slug
  const resolvedGuide = useMemo(() => {
    if (!currentPath.startsWith('/resources/')) return null;
    const slug = currentPath.replace('/resources/', '').replace(/\/$/, '');
    return RESOURCE_GUIDES[slug] || null;
  }, [currentPath]);

  // Handle routing
  const renderCurrentView = () => {
    // 1. Homepage
    if (currentPath === '/' || currentPath === '') {
      return (
        <main id="main-content" tabIndex={-1}>
          <SEOHead
            title={HOMEPAGE_SEO_TITLE}
            description={HOMEPAGE_SEO_DESCRIPTION}
            canonicalUrl="https://www.unikorn360.com/"
            schema={HOMEPAGE_JSONLD_SCHEMA}
          />

          {/* Hero & clear value proposition */}
          <Hero
            onOpenReviewModal={() => handleOpenReviewModal('New Project Enquiry')}
            onScrollToSection={handleScrollToSection}
            onNavigate={navigate}
          />

          {/* Service Finder Wizard */}
          <ServiceFinderWizard
            onOpenReviewModal={handleOpenReviewModal}
            onOpenQuoteModal={handleOpenQuoteModal}
            onSelectService={handleOpenDetailModal}
          />

          {/* Six service categories */}
          <ServicesCatalog
            onNavigate={navigate}
            selectedCategoryKey={selectedCategoryKey}
            onOpenQuoteModal={handleOpenQuoteModal}
            onSelectServiceModal={handleOpenDetailModal}
          />

          {/* Our Products (4 Standalone Software Products — distinct from Agency Services & Creator Network) */}
          <OurProductsSection
            onNavigate={navigate}
            onOpenReviewModal={handleOpenReviewModal}
          />

          {/* Business problems we help solve */}
          <BusinessProblemsSection
            onOpenReviewModal={handleOpenReviewModal}
          />

          {/* Example custom solutions */}
          <ExampleSolutionsSection
            onOpenReviewModal={(title) => handleOpenReviewModal(`Discussion: ${title}`)}
          />

          {/* Illustrative Dashboard Prototype */}
          <ControlCenterDashboard
            onOpenReviewModal={() => handleOpenReviewModal('Business Intelligence Dashboard Implementation')}
          />

          {/* How we work */}
          <HowWeWork
            onOpenReviewModal={() => handleOpenReviewModal('Project Discovery Call')}
          />

          {/* Broadened Engagement Models (VERIFY, PROTECT, GUARDIAN) */}
          <EngagementModels
            onOpenReviewModal={handleOpenReviewModal}
            onScrollToSection={handleScrollToSection}
          />

          {/* Selected resources */}
          <SelectedResourcesSection
            onNavigate={navigate}
          />

          {/* Regional Sectors Served */}
          <WhoWeHelp
            onOpenReviewModal={handleOpenReviewModal}
          />

          {/* Government Schemes & Subsidies */}
          <GovernmentSchemesSection
            onOpenReviewModal={handleOpenReviewModal}
          />

          {/* AI & Systems Workflow */}
          <AISystemsWorkflow
            onOpenReviewModal={handleOpenReviewModal}
          />

          {/* Project Consulting Timeline */}
          <ProjectConsultingTimeline
            onOpenReviewModal={handleOpenReviewModal}
          />

          {/* Why Unikorn360 */}
          <WhyUnikorn360
            onOpenReviewModal={() => handleOpenReviewModal('Strategic Business Systems Consultation')}
          />

          {/* Project enquiry */}
          <ProjectEnquirySection onNavigate={navigate} />
        </main>
      );
    }

    // Global Legacy URL Redirect Resolver (e.g. /build, /services/build, legacy service paths)
    const cleanPath = currentPath.toLowerCase().replace(/\/$/, '') || '/';
    const globalLegacyTarget = servicesDb.resolveLegacyUrl(cleanPath);
    if (globalLegacyTarget && globalLegacyTarget !== cleanPath) {
      const destRemainder = globalLegacyTarget.replace(/^\/services\//, '');
      const destParts = destRemainder.split('/');
      if (destParts.length === 2) {
        return (
          <ServiceDetailPage
            divisionSlug={destParts[0]}
            serviceSlug={destParts[1]}
            onNavigate={navigate}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        );
      }
      if (destParts.length === 1) {
        return (
          <DivisionPage
            divisionSlug={destParts[0]}
            onNavigate={navigate}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        );
      }
    }

    // 2. Services Main Directory: /services
    if (currentPath === '/services') {
      return (
        <ServicesDirectoryPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
          onOpenQuoteModal={handleOpenQuoteModal}
        />
      );
    }

    // 3. Dynamic Services Architecture Routes: /services/*
    if (currentPath.startsWith('/services/')) {
      const remainder = currentPath.replace(/^\/services\//, '').replace(/\/$/, '');
      const parts = remainder.split('/');

      // Check legacy single-slug redirects or full service path redirects
      const directCheck = servicesDb.resolveLegacyUrl(currentPath) || servicesDb.resolveLegacyUrl(remainder) || (parts.length === 1 ? servicesDb.resolveLegacyUrl(parts[0]) : null);
      if (directCheck) {
        const destRemainder = directCheck.replace(/^\/services\//, '');
        const destParts = destRemainder.split('/');
        if (destParts.length === 2) {
          return (
            <ServiceDetailPage
              divisionSlug={destParts[0]}
              serviceSlug={destParts[1]}
              onNavigate={navigate}
              onOpenReviewModal={handleOpenReviewModal}
              onOpenQuoteModal={handleOpenQuoteModal}
            />
          );
        }
        if (destParts.length === 1) {
          return (
            <DivisionPage
              divisionSlug={destParts[0]}
              onNavigate={navigate}
              onOpenReviewModal={handleOpenReviewModal}
              onOpenQuoteModal={handleOpenQuoteModal}
            />
          );
        }
      }

      // Case A: /services/:division (Division Page)
      if (parts.length === 1) {
        return (
          <DivisionPage
            divisionSlug={parts[0]}
            onNavigate={navigate}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        );
      }

      // Case B: /services/:division/:serviceSlug (Child Service Page)
      if (parts.length === 2) {
        return (
          <ServiceDetailPage
            divisionSlug={parts[0]}
            serviceSlug={parts[1]}
            onNavigate={navigate}
            onOpenReviewModal={handleOpenReviewModal}
            onOpenQuoteModal={handleOpenQuoteModal}
          />
        );
      }
    }

    // 4. Products Directory (/products) & Individual Product Introduction Pages (/products/:slug)
    if (cleanPath === '/products') {
      return (
        <ProductsPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    if (cleanPath.startsWith('/products/')) {
      const productSlug = cleanPath.replace(/^\/products\//, '').replace(/\/$/, '');
      return (
        <ProductDetailPage
          productSlug={productSlug}
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    if (currentPath === '/influence360') {
      return <InfluencePage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/setup360') {
      return <SetupPage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/research360') {
      return <ResearchPage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/automate360') {
      return <AutomatePage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/grow360') {
      return <GrowPage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/secure360') {
      return <SecurePage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/build360') {
      return <BuildPage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/life360') {
      return <LifePage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/profession360') {
      return <ProfessionPage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/industry360') {
      return <IndustryPage onReview={handleOpenReviewModal} />;
    }

    if (currentPath === '/marketing') {
      return <MarketingPage onNavigate={navigate} onReview={handleOpenReviewModal} />;
    }

    // 5. Creator Network Routes
    // 5a. Application Wizard: /creators/apply
    if (currentPath === '/creators/apply') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Creator Application" />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Creator Application" />}>
          <LazyCreatorApplyPage onNavigate={navigate} />
        </Suspense>
      );
    }

    // 5b. Application Confirmation: /creators/success
    if (currentPath === '/creators/success') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Creator Application Confirmation" />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Creator Application Confirmation" />}>
          <LazyCreatorSuccessPage onNavigate={navigate} search={currentSearch} />
        </Suspense>
      );
    }

    // 5b-ii. Quotation & Enquiry Confirmation: /quote-success
    if (currentPath === '/quote-success') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Quotation Confirmation" />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Quotation Confirmation" />}>
          <LazyQuoteSuccessPage onNavigate={navigate} />
        </Suspense>
      );
    }

    // 5c. Privacy-Safe Application Status Tracker: /creators/status
    if (currentPath === '/creators/status') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Creator Application Tracker" dark />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Creator Application Tracker" dark />}>
          <LazyCreatorStatusPage onNavigate={navigate} search={currentSearch} />
        </Suspense>
      );
    }

    // 5d. Creator Recruitment Landing Page: /creators & /creator-network
    if (currentPath === '/creators' || currentPath === '/creator-network') {
      return (
        <CreatorLandingPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    // 6. Admin Portal Routes
    // 6a. Admin Login: /admin/login
    if (currentPath === '/admin/login') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Admin Sign-In" />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Admin Sign-In" />}>
          <LazyAdminLoginPage onNavigate={navigate} />
        </Suspense>
      );
    }

    // 6b. Admin Control Center: /admin
    if (currentPath === '/admin') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Admin Control Desk" />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Admin Control Desk" />}>
          <LazyAdminPage onNavigate={navigate} />
        </Suspense>
      );
    }

    // 6c. Search & Brand Intelligence Command Centre: /admin/search-intelligence
    if (currentPath === '/admin/search-intelligence') {
      if (typeof window === 'undefined') {
        return <RouteLoadingShell label="UNIKORN360 Search & Brand Intelligence" dark />;
      }
      return (
        <Suspense fallback={<RouteLoadingShell label="UNIKORN360 Search & Brand Intelligence" dark />}>
          <LazySearchIntelligencePage onNavigate={navigate} />
        </Suspense>
      );
    }

    // 7. Solutions Hub (/solutions)
    if (currentPath === '/solutions') {
      return (
        <SolutionsHubPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    // 8. Individual Solution Page (/solutions/:slug)
    if (currentPath.startsWith('/solutions/') && resolvedSolution) {
      return (
        <SolutionPage
          solution={resolvedSolution}
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
          onOpenQuoteModal={handleOpenQuoteModal}
        />
      );
    }

    // 9. Resources Hub (/resources)
    if (currentPath === '/resources') {
      return (
        <ResourcesHubPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    // 10. Individual Resource Guide (/resources/:slug)
    if (currentPath.startsWith('/resources/') && resolvedGuide) {
      return (
        <GuidePage
          guide={resolvedGuide}
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
          onOpenQuoteModal={handleOpenQuoteModal}
        />
      );
    }

    // 11. About Us (/about)
    if (currentPath === '/about') {
      return (
        <AboutPage
          onNavigate={navigate}
          onOpenReviewModal={() => handleOpenReviewModal('About UNIKORN360 Position Review')}
        />
      );
    }

    // 11b. Official Brand Identity Hub (/brand/official-identity)
    if (currentPath === '/brand/official-identity') {
      return (
        <BrandOfficialIdentityPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    // 12. Contact Us (/contact)
    if (currentPath === '/contact') {
      return (
        <ContactPage
          onNavigate={navigate}
        />
      );
    }

    // 13. Enterprise FAQ & Governance / Legal Trust Center Pages
    if (currentPath === '/faq') {
      return (
        <FaqHubPage
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
        />
      );
    }

    if (currentPath === '/privacy-policy') {
      return <PrivacyPolicyPage onNavigate={navigate} />;
    }

    if (currentPath === '/terms') {
      return <TermsOfServicePage onNavigate={navigate} />;
    }

    if (currentPath === '/disclaimer') {
      return <DisclaimerPage onNavigate={navigate} />;
    }

    if (currentPath === '/cookie-policy') {
      return <CookiePolicyPage onNavigate={navigate} />;
    }

    if (currentPath === '/refund-policy') {
      return <RefundPolicyPage onNavigate={navigate} />;
    }

    if (currentPath === '/security') {
      return <SecurityPolicyPage onNavigate={navigate} />;
    }

    // Return branded HTTP 404 NotFoundPage for unrecognized paths & invalid sub-slugs
    return (
      <NotFoundPage
        onNavigate={navigate}
        requestedPath={currentPath}
      />
    );
  };

  const isStandaloneAdminConsole = currentPath === '/admin/search-intelligence';
  const isNewEcosystem = isEcosystemPath(currentPath);

  return (
    <div className="min-h-screen bg-[#F5F6F7] text-[#505B66] selection:bg-[#214E78] selection:text-white font-sans antialiased">
      {/* Keyboard Skip Navigation Link */}
      {!isStandaloneAdminConsole && !isNewEcosystem && (
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#0B1426] focus:text-white focus:text-xs focus:font-bold focus:rounded-md focus:shadow-lg"
        >
          Skip to main content
        </a>
      )}

      {/* Shared public navigation */}
      {!isStandaloneAdminConsole && (
        <EcosystemHeader path={currentPath} onNavigate={navigate}
          onEnquire={handleOpenReviewModal} selected={ecosystemSelected}/>
      )}
      {/* Main View Router */}
      {isNewEcosystem ? <><SEOHead title={ecosystemTitle(currentPath)+' | UNIKORN360'} description="Explore 36 business houses, 180 service packages and 360 software concepts." canonicalPath={currentPath}/><Ecosystem path={currentPath} onNavigate={navigate} onEnquire={handleOpenReviewModal} selected={ecosystemSelected} setSelected={setEcosystemSelected}/></> : currentPath === '' || isStandaloneAdminConsole ? (
        renderCurrentView()
      ) : (
        <div id="main-content" tabIndex={-1}>
          {renderCurrentView()}
        </div>
      )}

      {/* Global Footer */}
      {!isStandaloneAdminConsole && !isNewEcosystem && (
        <Footer
          onNavigate={navigate}
          onOpenReviewModal={handleOpenReviewModal}
          onScrollToSection={handleScrollToSection}
          onSelectCategory={(cat) => {
            setSelectedCategoryKey(cat);
            handleScrollToSection('services');
          }}
        />
      )}

      {/* Persistent Mobile Bottom Action Bar */}
      {!isStandaloneAdminConsole && !isNewEcosystem && (
        <MobileBottomBar
          onOpenReviewModal={() => handleOpenReviewModal('Mobile Quick Inquiry')}
          onScrollToFinder={() => handleScrollToSection('service-finder')}
        />
      )}

      {/* UNIKORN360 AI Website Receptionist Floating Chat Widget */}
      <ReceptionistWidget
        currentPath={currentPath}
        onNavigate={navigate}
      />

      {/* Minimal Opt-In Consent & Cookie Preferences Banner */}
      {!isStandaloneAdminConsole && <ConsentBanner />}

      {/* Modals */}
      <DialogErrorBoundary
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        onNavigate={navigate}
        label="the project discussion dialog"
      >
        <BusinessReviewModal
          isOpen={reviewModalOpen}
          initialNeed={reviewModalInitialNeed}
          onClose={() => setReviewModalOpen(false)}
          onNavigate={navigate}
        />
      </DialogErrorBoundary>

      <DialogErrorBoundary
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        onNavigate={navigate}
        label="the quotation dialog"
      >
        <QuoteModal
          isOpen={quoteModalOpen}
          service={selectedQuoteService}
          onClose={() => setQuoteModalOpen(false)}
          onNavigate={navigate}
        />
      </DialogErrorBoundary>

      <DialogErrorBoundary
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        onNavigate={navigate}
        label="the service specification dialog"
      >
        <ServiceDetailModal
          isOpen={detailModalOpen}
          service={selectedDetailService}
          onClose={() => setDetailModalOpen(false)}
          onOpenQuoteModal={handleOpenQuoteModal}
        />
      </DialogErrorBoundary>
    </div>
  );
}
