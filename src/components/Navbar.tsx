import React, { useState, useRef, useEffect } from 'react';
import { 
  Shield, 
  ChevronDown, 
  Phone, 
  MessageSquare, 
  Menu, 
  X, 
  ArrowRight, 
  CheckCircle2,
  BookOpen,
  Layers,
  Sparkles,
  Briefcase,
  Code2,
  ShieldCheck,
  TrendingUp,
  Workflow,
  BarChart3,
  LifeBuoy,
  GraduationCap
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/servicesData';
import { OFFICIAL_BRAND_IDENTITY } from '../data/brandIdentityData';
import { SOLUTIONS_DATA } from '../data/solutionsData';
import { UNIKORN_FOUR_PRODUCTS } from '../data/productsData';
import { ServiceDivision } from '../types/database';
import { servicesDb, isRemoteSupabaseConfigured } from '../lib/supabase';
import { getSeedDivisionsWithCounts } from '../data/seedData';

interface NavbarProps {
  currentPath?: string;
  onNavigate: (path: string) => void;
  onOpenReviewModal: (prefill?: string) => void;
  onScrollToSection: (sectionId: string) => void;
  onSelectCategory?: (category: string) => void;
}

type ActiveDropdown = 'services' | 'products' | 'solutions' | null;

const DIVISION_ICONS: Record<string, React.ElementType> = {
  'websites-software': Code2,
  'security-maintenance': ShieldCheck,
  'marketing-creator-campaigns': Sparkles,
  'ai-automation-business-systems': Workflow,
  'research-business-strategy': BarChart3,
  'business-setup-documentation': LifeBuoy
};

export const Navbar: React.FC<NavbarProps> = ({ 
  currentPath = '/',
  onNavigate,
  onOpenReviewModal, 
  onScrollToSection,
  onSelectCategory 
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<ActiveDropdown>(null);
  const [divisions, setDivisions] = useState<ServiceDivision[]>(() => getSeedDivisionsWithCounts());
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const enterDropdown = (menu: ActiveDropdown, e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    cancelClose();
    setActiveDropdown(menu);
  };
  const leaveDropdown = (menu: ActiveDropdown, e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    cancelClose();
    const region = e.currentTarget;
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      if (!region.contains(document.activeElement)) {
        setActiveDropdown(prev => prev === menu ? null : prev);
      }
    }, 250);
  };

  // Fetch published divisions and counts from Supabase (with seed fallback when unconfigured)
  useEffect(() => {
    async function loadDivCounts() {
      if (!isRemoteSupabaseConfigured) {
        return;
      }
      try {
        const liveDivs = await servicesDb.getDivisions();
        setDivisions(liveDivs);
      } catch (e) {
        console.warn('Could not load published divisions from Supabase, using seed fallback:', e);
        setDivisions(getSeedDivisionsWithCounts());
      }
    }
    loadDivCounts();
  }, []);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleOutsideClick = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        cancelClose();
        setActiveDropdown(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const trigger = navRef.current?.querySelector<HTMLButtonElement>('[data-dropdown]:focus-within button[aria-expanded="true"]');
        trigger?.focus();
        cancelClose();
        setActiveDropdown(null);
        if (!trigger) { navRef.current?.querySelector<HTMLButtonElement>('#mobile-navigation-toggle')?.focus(); setMobileMenuOpen(false); }
      }
    };

    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      cancelClose();
    };
  }, []);

  const handleNav = (path: string, sectionId?: string) => {
    setMobileMenuOpen(false);
    cancelClose();
    setActiveDropdown(null);

    if (sectionId) {
      if (currentPath === '/') {
        onScrollToSection(sectionId);
      } else {
        onNavigate('/');
        setTimeout(() => {
          onScrollToSection(sectionId);
        }, 150);
      }
    } else {
      onNavigate(path);
    }
  };

  const toggleDropdown = (menu: 'services' | 'products' | 'solutions') => {
    cancelClose();
    setActiveDropdown((prev) => (prev === menu ? null : menu));
  };

  const closeDropdowns = () => {
    cancelClose();
    setActiveDropdown(null);
  };

  return (
    <header ref={navRef} className="sticky top-0 z-50 w-full border-b border-[#D8DEE5] bg-white/95 backdrop-blur-md">
      {/* Top micro-bar */}
      <div className="hidden lg:block border-b border-[#D8DEE5] bg-[#F5F6F7]">
        <div className="max-w-[1600px] mx-auto px-6 2xl:px-8 py-2 flex items-center justify-between text-[11px] text-[#505B66]">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-[#A57C35] uppercase tracking-[0.15em] font-semibold text-[10px]">
              <span className="h-[2px] w-3 bg-[#A57C35]"></span>
              Business &amp; Technology Partner
            </span>
            <span className="text-[#D8DEE5]">|</span>
            <span className="tracking-wide">Remote Consultations Available</span>
            <span className="text-[#D8DEE5]">|</span>
            <span className="font-mono text-[10px] text-[#505B66]">GSTIN: {BUSINESS_INFO.gstin}</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-[#505B66] tracking-wide">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#214E78]" />
              First Assessment Meeting at No Cost
            </span>
            <span className="text-[#D8DEE5]">|</span>
            <a 
              href={`tel:${BUSINESS_INFO.phoneRaw}`} 
              className="flex items-center gap-1.5 text-[#214E78] hover:text-[#173858] transition-colors uppercase tracking-[0.1em] text-[10px] font-bold"
            >
              <Phone className="w-3 h-3 text-[#214E78]" />
              Advisory Desk: {BUSINESS_INFO.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Main Bar */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 xl:gap-3">
        {/* Brand Logo */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="flex items-center gap-2 sm:gap-3 min-w-0 sm:shrink-0 group text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#214E78] rounded p-1"
          id="nav-brand-logo"
          aria-label={`${OFFICIAL_BRAND_IDENTITY.primaryBrandName} Home`}
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white border border-[#D8DEE5] rounded-xl flex items-center justify-center p-0.5 group-hover:border-[#A57C35] transition-all relative overflow-hidden shadow-sm shrink-0">
            <img 
              src={OFFICIAL_BRAND_IDENTITY.officialLogo.markWebp} 
              alt={OFFICIAL_BRAND_IDENTITY.officialLogo.alt} 
              width={128}
              height={97}
              decoding="async"
              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
            />
          </div>
          <div className="min-w-0 sm:overflow-visible">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-base sm:text-xl font-bold tracking-[0.06em] sm:tracking-[0.1em] text-[#30363D] uppercase font-serif truncate sm:overflow-visible sm:text-clip sm:whitespace-nowrap">
                UNIKORN<span className="text-[#A57C35] font-semibold">360</span>
              </span>
              <span className="hidden sm:inline-block text-[9px] font-bold uppercase px-1.5 py-0.5 bg-[#E9EDF0] text-[#214E78] border border-[#D8DEE5] tracking-[0.2em] rounded shrink-0">
                BI
              </span>
            </div>
            <p className="text-[9px] sm:text-[10px] text-[#505B66] uppercase tracking-[0.05em] sm:tracking-[0.08em] font-medium mt-0.5 truncate sm:overflow-visible sm:text-clip sm:whitespace-nowrap">
              {OFFICIAL_BRAND_IDENTITY.businessDescriptor}
            </p>
          </div>
        </a>

        {/* Desktop Navigation: Home | Services | Products | Solutions | How We Work | Creator Network | Resources | About | Contact */}
        <nav className="hidden 2xl:flex items-center gap-0.5" aria-label="Main Navigation">
          <a
            href="/"
            aria-current={currentPath === '/' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}

            className={`px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
              currentPath === '/' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
            }`}
          >
            Home
          </a>

          {/* Services: Real Link to /services + Accessible Dropdown Toggle */}
          <div 
            data-dropdown className="relative flex items-center shrink-0"
            onPointerEnter={(e) => enterDropdown('services', e)}
            onPointerLeave={(e) => leaveDropdown('services', e)}
            onFocus={cancelClose}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeDropdowns(); }}
          >
            {/* Real Link to /services */}
            <a
              href="/services"
              aria-current={currentPath.startsWith('/services') ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/services');
              }}
              className={`pl-1.5 pr-0.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap transition-colors font-semibold cursor-pointer rounded-l focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
                currentPath.startsWith('/services') ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
              }`}
            >
              Services
            </a>

            {/* Separate accessible toggle button for division menu */}
            <button
              type="button"
              onClick={() => toggleDropdown('services')}
              aria-expanded={activeDropdown === 'services'}
              aria-controls="desktop-services-dropdown"
              aria-label="Toggle Services Division Menu"
              className={`p-1 mr-0.5 text-xs transition-colors rounded-r cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
                activeDropdown === 'services' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
              }`}
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'services' ? 'rotate-180 text-[#214E78]' : 'text-[#505B66]'}`} />
            </button>

            {/* 6 Divisions Dropdown Menu */}
            {activeDropdown === 'services' && (
              <div 
                id="desktop-services-dropdown" className="absolute top-full left-0 pt-1 w-96 z-50 pointer-events-auto">
              <div className="max-h-[70vh] overflow-y-auto bg-white border border-[#D8DEE5] rounded-xl shadow-xl p-2.5"
              >
                <div className="px-3 py-2 border-b border-[#D8DEE5] mb-2 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#A57C35] uppercase tracking-[0.2em] block">
                      Service Architecture
                    </span>
                    <span className="text-xs font-bold text-[#30363D]">
                      6 Specialized Divisions
                    </span>
                  </div>
                  <a
                    href="/services"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/services');
                    }}
                    className="text-[10px] text-[#214E78] hover:underline uppercase tracking-wider font-bold"
                  >
                    Directory →
                  </a>
                </div>

                <div className="grid grid-cols-1 gap-1">
                  {divisions.map((div) => {
                    const IconComp = DIVISION_ICONS[div.slug] || Briefcase;
                    const count = div.published_service_count || 0;

                    return (
                      <a
                        key={div.id}
                        href={`/services/${div.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          handleNav(`/services/${div.slug}`);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F6F7] transition-colors flex items-center justify-between group cursor-pointer border border-transparent hover:border-[#D8DEE5]"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded bg-[#F5F6F7] group-hover:bg-[#214E78] text-[#214E78] group-hover:text-white flex items-center justify-center transition-colors">
                            <IconComp className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-[#30363D] group-hover:text-[#214E78] transition-colors">
                              {div.name}
                            </p>
                            <p className="text-[10px] text-[#505B66] line-clamp-1">
                              {div.short_description}
                            </p>
                          </div>
                        </div>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#F5F6F7] text-[#505B66] border border-[#D8DEE5]">
                          {count}
                        </span>
                      </a>
                    );
                  })}
                  <a href="/build360" aria-current={currentPath === '/build360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/build360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Code2 className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">BUILD360</span><span className="block text-[10px] text-[#505B66]">Five website &amp; software packages</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/secure360" aria-current={currentPath === '/secure360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/secure360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">SECURE360</span><span className="block text-[10px] text-[#505B66]">Security &amp; maintenance packages</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/grow360" aria-current={currentPath === '/grow360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/grow360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <TrendingUp className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">GROW360</span><span className="block text-[10px] text-[#505B66]">Digital marketing &amp; business growth packages</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/automate360" aria-current={currentPath === '/automate360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/automate360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Workflow className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">AUTOMATE360</span><span className="block text-[10px] text-[#505B66]">AI &amp; business automation packages</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/influence360" aria-current={currentPath === '/influence360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/influence360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Briefcase className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">INFLUENCE360</span><span className="block text-[10px] text-[#505B66]">Creator &amp; influencer marketing</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/setup360" aria-current={currentPath === '/setup360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/setup360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Briefcase className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">SETUP360</span><span className="block text-[10px] text-[#505B66]">Business establishment &amp; launch</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/research360" aria-current={currentPath === '/research360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/research360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <TrendingUp className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">RESEARCH360</span><span className="block text-[10px] text-[#505B66]">Market research &amp; business strategy</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/life360" aria-current={currentPath === '/life360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/life360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Briefcase className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">LIFE360</span><span className="block text-[10px] text-[#505B66]">Personal administration &amp; document support</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/profession360" aria-current={currentPath === '/profession360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/profession360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Briefcase className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">PROFESSION360</span><span className="block text-[10px] text-[#505B66]">Profession-specific digital practice solutions</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                  <a href="/industry360" aria-current={currentPath === '/industry360' ? 'page' : undefined}
                    onClick={(e) => { e.preventDefault(); handleNav('/industry360'); }}
                    className="mt-1 border-t border-[#D8DEE5] rounded-lg px-3 py-3 flex items-center gap-2.5 text-[#214E78] hover:bg-[#F5F6F7] focus:outline-none focus:ring-2 focus:ring-[#214E78]">
                    <Briefcase className="w-4 h-4 shrink-0 text-[#A57C35]" aria-hidden="true" />
                    <span><span className="block text-xs font-semibold">INDUSTRY360</span><span className="block text-[10px] text-[#505B66]">Industrial business systems &amp; modernization</span></span>
                    <ArrowRight className="w-3.5 h-3.5 ml-auto shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>
              </div>
            )}
          </div>

          {/* Products: Real Link to /products + Accessible Dropdown Toggle */}
          <div
            data-dropdown className="relative flex items-center shrink-0"
            onPointerEnter={(e) => enterDropdown('products', e)}
            onPointerLeave={(e) => leaveDropdown('products', e)}
            onFocus={cancelClose}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeDropdowns(); }}
          >
            <a
              href="/products"
              aria-current={currentPath.startsWith('/products') ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/products');
              }}
              className={`pl-1.5 pr-0.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap transition-colors font-semibold cursor-pointer rounded-l focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
                currentPath.startsWith('/products') ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
              }`}
            >
              Products
            </a>

            <button
              type="button"
              onClick={() => toggleDropdown('products')}
              aria-expanded={activeDropdown === 'products'}
              aria-controls="desktop-products-dropdown"
              aria-label="Toggle Products Menu"
              className={`p-1 mr-0.5 text-xs transition-colors rounded-r cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
                activeDropdown === 'products' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
              }`}
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  activeDropdown === 'products' ? 'rotate-180 text-[#214E78]' : 'text-[#505B66]'
                }`}
              />
            </button>

            {activeDropdown === 'products' && (
              <div
                id="desktop-products-dropdown" className="absolute top-full left-0 pt-1 w-80 z-50 pointer-events-auto">
              <div className="max-h-[70vh] overflow-y-auto bg-white border border-[#D8DEE5] rounded-xl shadow-xl p-2.5"
              >
                <div className="px-3 py-2 border-b border-[#D8DEE5] mb-1.5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#A57C35] uppercase tracking-[0.2em] block">
                      UNIKORN360 Suite
                    </span>
                    <span className="text-xs font-bold text-[#30363D]">
                      Software Products
                    </span>
                  </div>
                  <a
                    href="/products"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/products');
                    }}
                    className="text-[10px] text-[#214E78] hover:underline uppercase tracking-wider font-bold"
                  >
                    All Products →
                  </a>
                </div>

                <div className="grid grid-cols-1 gap-1">
                  <a
                    href="/products"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/products');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F6F7] transition-colors flex items-center justify-between group cursor-pointer border border-transparent hover:border-[#D8DEE5]"
                  >
                    <span className="text-xs font-bold text-[#214E78]">
                      All Products
                    </span>
                    <span className="text-[10px] text-[#505B66]">
                      /products
                    </span>
                  </a>

                  {UNIKORN_FOUR_PRODUCTS.map((prod) => (
                    <a
                      key={prod.slug}
                      href={prod.path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(prod.path);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F5F6F7] transition-colors flex items-center justify-between group cursor-pointer border border-transparent hover:border-[#D8DEE5]"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#30363D] group-hover:text-[#214E78] transition-colors">
                          {prod.name}
                        </p>
                        <p className="text-[10px] text-[#505B66] line-clamp-1">
                          {prod.categoryLabel}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#505B66] group-hover:text-[#214E78] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
              </div>
            )}
          </div>

          {/* Solutions: Real Link to /solutions + Accessible Dropdown Toggle */}
          <div 
            data-dropdown className="relative flex items-center shrink-0"
            onPointerEnter={(e) => enterDropdown('solutions', e)}
            onPointerLeave={(e) => leaveDropdown('solutions', e)}
            onFocus={cancelClose}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeDropdowns(); }}
          >
            <a
              href="/solutions"
              aria-current={currentPath.startsWith('/solutions') ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/solutions');
              }}
              className={`pl-1.5 pr-0.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap transition-colors font-semibold cursor-pointer rounded-l focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
                currentPath.startsWith('/solutions') ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
              }`}
            >
              Solutions
            </a>

            <button
              type="button"
              onClick={() => toggleDropdown('solutions')}
              aria-expanded={activeDropdown === 'solutions'}
              aria-controls="desktop-solutions-dropdown"
              aria-label="Toggle Solutions Menu"
              className={`p-1 mr-0.5 text-xs transition-colors rounded-r cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
                activeDropdown === 'solutions' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
              }`}
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'solutions' ? 'rotate-180 text-[#214E78]' : 'text-[#505B66]'}`} />
            </button>

            {activeDropdown === 'solutions' && (
              <div 
                id="desktop-solutions-dropdown" className="absolute top-full left-0 pt-1 w-84 z-50 pointer-events-auto">
              <div className="max-h-[70vh] overflow-y-auto bg-white border border-[#D8DEE5] rounded-xl shadow-xl p-2.5"
              >
                <div className="px-2.5 py-1.5 border-b border-[#D8DEE5] mb-1 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#A57C35] uppercase tracking-[0.2em]">
                    Integrated Pathways
                  </span>
                  <a
                    href="/solutions"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/solutions');
                    }}
                    className="text-[10px] text-[#214E78] hover:underline uppercase tracking-wider font-semibold"
                  >
                    Overview →
                  </a>
                </div>

                {Object.values(SOLUTIONS_DATA).map((sol) => (
                  <a
                    key={sol.slug}
                    href={`/solutions/${sol.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(`/solutions/${sol.slug}`);
                    }}
                    className="w-full text-left p-2 rounded-lg hover:bg-[#F5F6F7] transition-colors group border border-transparent hover:border-[#D8DEE5] cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-semibold text-[#30363D] group-hover:text-[#214E78] transition-colors block">
                        {sol.shortTitle}
                      </span>
                      <span className="text-[10px] text-[#505B66] line-clamp-1">
                        {sol.subtitle}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
              </div>
            )}
          </div>

          {/* How We Work */}
          <a
            href="/#how-we-work"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/', 'how-we-work');
            }}

            className="px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold text-[#505B66] hover:text-[#214E78] cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78]"
          >
            How We Work
          </a>

          {/* Creator Network Link */}
          <a
            href="/marketing"
            aria-current={currentPath === '/marketing' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/marketing');
            }}

            className={`px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78] flex items-center gap-1 ${
              currentPath === '/marketing' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
            }`}
          >Marketing360</a>
            <a
            href="/creators"
            aria-current={currentPath.startsWith('/creators') || currentPath === '/creator-network' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/creators');
            }}

            className={`px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78] flex items-center gap-1 ${
              currentPath.startsWith('/creators') || currentPath === '/creator-network' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
            }`}
          >
            <Sparkles className="hidden 2xl:inline-block w-3 h-3 text-[#A57C35] shrink-0" />
            <span>Creators</span>
          </a>

          {/* Resources */}
          <a
            href="/resources"
            aria-current={currentPath.startsWith('/resources') ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/resources');
            }}

            className={`flex items-center gap-1 px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
              currentPath.startsWith('/resources') ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
            }`}
          >
            <BookOpen className="hidden 2xl:inline-block w-3.5 h-3.5 text-[#214E78] shrink-0" />
            <span>Resources</span>
          </a>

          {/* About */}
          <a
            href="/about"
            aria-current={currentPath === '/about' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/about');
            }}

            className={`px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
              currentPath === '/about' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
            }`}
          >
            About
          </a>

          {/* Contact */}
          <a
            href="/contact"
            aria-current={currentPath === '/contact' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNav('/contact');
            }}

            className={`px-1.5 py-2 text-[11px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors font-semibold cursor-pointer rounded focus:outline-none focus:ring-2 focus:ring-[#214E78] ${
              currentPath === '/contact' ? 'text-[#214E78]' : 'text-[#505B66] hover:text-[#214E78]'
            }`}
          >
            Contact
          </a>
        </nav>

        {/* Primary Action Button: "Discuss Your Project" */}
        <div className="hidden 2xl:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenReviewModal('General Project Discussion')}
            id="nav-cta-project"
            className="px-3.5 py-2.5 bg-[#214E78] hover:bg-[#173858] text-white text-[11px] uppercase tracking-[0.08em] font-bold rounded shadow transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#214E78] focus:ring-offset-2"
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Discuss Your Project</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Mobile / Tablet menu trigger */}
        <div className="flex 2xl:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenReviewModal('Mobile Quick Inquiry')}
            className="px-2.5 py-2 text-[10px] uppercase tracking-[0.06em] font-bold bg-[#214E78] text-white rounded shadow whitespace-nowrap cursor-pointer"
          >
            <span className="sm:hidden">Enquire</span>
            <span className="hidden sm:inline">Discuss Project</span>
          </button>

          <button
            type="button"
            onClick={() => { closeDropdowns(); setMobileMenuOpen(!mobileMenuOpen); }} id="mobile-navigation-toggle" aria-controls="mobile-navigation"
            className="p-2 text-[#505B66] hover:text-[#30363D] border border-[#D8DEE5] rounded bg-[#F5F6F7] cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div id="mobile-navigation" className="2xl:hidden border-b border-[#D8DEE5] bg-white px-4 py-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-lg">
          <div className="grid gap-1.5 text-xs font-medium">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#30363D]"
            >
              Home
            </a>
            <div data-dropdown>
<div className="flex items-center"><div className="flex-1"><a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/services');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#214E78] font-bold flex items-center justify-between"
            >
              <span>Services (6 Divisions)</span>
              <span className="text-[10px] bg-[#E9EDF0] px-1.5 py-0.5 rounded">All Directory</span>
            </a></div>
<button type="button" aria-label="Toggle Services Menu" aria-expanded={activeDropdown === 'services'} aria-controls="mobile-services-dropdown" onClick={() => toggleDropdown('services')} className="p-2 rounded text-[#214E78] focus:outline-none focus:ring-2 focus:ring-[#214E78]"><ChevronDown className="w-4 h-4" /></button></div>
<div id="mobile-services-dropdown" hidden={activeDropdown !== 'services'}>

            <a href="/build360" aria-current={currentPath === '/build360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/build360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              BUILD360 — Website &amp; software packages
            </a>
            <a href="/secure360" aria-current={currentPath === '/secure360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/secure360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              SECURE360 — Security &amp; maintenance packages
            </a>
            <a href="/grow360" aria-current={currentPath === '/grow360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/grow360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              GROW360 — Digital marketing &amp; growth packages
            </a>
            <a href="/automate360" aria-current={currentPath === '/automate360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/automate360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              AUTOMATE360 — AI &amp; business automation packages
            </a>
            <a href="/influence360" aria-current={currentPath === '/influence360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/influence360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              INFLUENCE360 — Creator &amp; influencer marketing
            </a>
            <a href="/setup360" aria-current={currentPath === '/setup360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/setup360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              SETUP360 — Business establishment &amp; launch
            </a>
            <a href="/research360" aria-current={currentPath === '/research360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/research360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              RESEARCH360 — Market research &amp; business strategy
            </a>
            <a href="/life360" aria-current={currentPath === '/life360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/life360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              LIFE360 — Personal administration
            </a>
            <a href="/profession360" aria-current={currentPath === '/profession360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/profession360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              PROFESSION360 — Digital practice solutions
            </a>
            <a href="/industry360" aria-current={currentPath === '/industry360' ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); handleNav('/industry360'); }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold">
              INDUSTRY360 — Industrial business systems
            </a>
            {/* Division Sublinks in Mobile */}
            <div className="pl-4 pr-2 py-1 grid grid-cols-2 gap-1 border-l-2 border-[#214E78]/20 my-1">
              {divisions.map((d) => (
                <a
                  key={d.id}
                  href={`/services/${d.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(`/services/${d.slug}`);
                  }}
                  className="text-left py-1 text-[11px] text-[#505B66] hover:text-[#214E78]"
                >
                  • {d.name}
                </a>
              ))}
            </div>

            </div></div>
<div data-dropdown>
<div className="flex items-center"><div className="flex-1"><a
              href="/products"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/products');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#214E78] font-bold flex items-center justify-between"
            >
              <span>Products</span>
              <span className="text-[10px] text-[#505B66]">All Products</span>
            </a></div>
<button type="button" aria-label="Toggle Products Menu" aria-expanded={activeDropdown === 'products'} aria-controls="mobile-products-dropdown" onClick={() => toggleDropdown('products')} className="p-2 rounded text-[#214E78] focus:outline-none focus:ring-2 focus:ring-[#214E78]"><ChevronDown className="w-4 h-4" /></button></div>
<div id="mobile-products-dropdown" hidden={activeDropdown !== 'products'}>

            {/* Product Sublinks in Mobile */}
            <div className="pl-4 pr-2 py-1 grid grid-cols-2 gap-1 my-1">
              <a
                href="/products"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/products');
                }}
                className="text-left py-1 text-[11px] font-semibold text-[#214E78] hover:underline"
              >
                • All Products
              </a>
              {UNIKORN_FOUR_PRODUCTS.map((prod) => (
                <a
                  key={prod.slug}
                  href={prod.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(prod.path);
                  }}
                  className="text-left py-1 text-[11px] text-[#505B66] hover:text-[#214E78]"
                >
                  • {prod.name}
                </a>
              ))}
            </div>
            </div></div>
<div data-dropdown>
<div className="flex items-center"><div className="flex-1"><a
              href="/solutions"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/solutions');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#30363D]"
            >
              Business Solutions
            </a></div>
<button type="button" aria-label="Toggle Solutions Menu" aria-expanded={activeDropdown === 'solutions'} aria-controls="mobile-solutions-dropdown" onClick={() => toggleDropdown('solutions')} className="p-2 rounded text-[#214E78] focus:outline-none focus:ring-2 focus:ring-[#214E78]"><ChevronDown className="w-4 h-4" /></button></div>
<div id="mobile-solutions-dropdown" hidden={activeDropdown !== 'solutions'}><div className="pl-4 pr-2 py-1 grid grid-cols-2 gap-1 my-1">
 {Object.values(SOLUTIONS_DATA).map(sol => (
 <a key={sol.slug} href={`/solutions/${sol.slug}`} onClick={e => { e.preventDefault(); handleNav(`/solutions/${sol.slug}`); }} className="py-1 text-[11px] text-[#505B66] hover:text-[#214E78]">{sol.shortTitle}</a>
 ))}
</div></div></div>
<a
              href="/#how-we-work"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/', 'how-we-work');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#30363D]"
            >
              How We Work
            </a>
            <a
              href="/marketing"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/marketing');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold"
            >Marketing360</a>
            <a
              href="/creators"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/creators');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#A57C35] font-semibold"
            >
              Creator Network (Join as Creator)
            </a>
            <a
              href="/resources"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/resources');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#505B66]"
            >
              Resources &amp; Practical Guides
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/about');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#30363D]"
            >
              About {OFFICIAL_BRAND_IDENTITY.primaryBrandName}
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/contact');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#30363D]"
            >
              Contact Advisory Desk
            </a>
            <a
              href="/faq"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/faq');
              }}
              className="text-left py-2 px-3 rounded hover:bg-[#F5F6F7] text-[#30363D]"
            >
              Frequently Asked Questions
            </a>
          </div>

          <div className="pt-4 border-t border-[#D8DEE5] space-y-2 text-xs">
            <a
              href={`tel:${BUSINESS_INFO.phoneRaw}`}
              className="flex items-center gap-2 text-[#214E78] font-bold py-1"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call: {BUSINESS_INFO.phone}</span>
            </a>
            <p className="text-[11px] text-[#505B66]">
              Registered Office: VK Complex, Vaniyambadi, Tamil Nadu
            </p>
          </div>
        </div>
      )}
    </header>
  );
};
