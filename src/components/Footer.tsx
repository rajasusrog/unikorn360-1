import React from 'react';
import { Phone, Mail, MapPin, MessageSquare, CheckCircle2, ArrowUpRight, Linkedin, Instagram, Facebook, Youtube, Github, Globe } from 'lucide-react';
import { BUSINESS_INFO } from '../data/servicesData';
import { houses, lifecycleGroups, lifecyclePath } from '../data/ecosystem';
import { OFFICIAL_BRAND_IDENTITY } from '../data/brandIdentityData';
import { openConsentPreferences } from '../lib/consent';

interface FooterProps {
  onNavigate?: (path: string) => void;
  onOpenReviewModal: (prefill?: string) => void;
  onScrollToSection: (sectionId: string) => void;
  onSelectCategory?: (category: string) => void;
}

const columns = [
  { heading: 'Business services', links: [
    ['36 Business Houses', '/ecosystem/services'],
    ['180 Service Packages', '/ecosystem/services'],
    ['Industry Solutions', '/ecosystem/industries'],
    ['Meta Plans', '/ecosystem/plans'],
    ['Solution Builder', '/ecosystem/builder'],
    ['Existing Service Directory', '/services'],
  ] },
  { heading: 'Solutions & guides', links: [
    ['Start a Business', '/solutions/start-a-business'],
    ['Run & Stay Compliant', '/solutions/run-and-stay-compliant'],
    ['Business Funding & DPRs', '/solutions/get-business-funding'],
    ['Digitise Your Business', '/solutions/digitise-your-business'],
    ['Automate Operations', '/solutions/automate-your-business'],
    ['Expand Your Business', '/solutions/expand-your-business'],
    ['Resources & Guides', '/resources'],
  ] },
  { heading: 'Software products', links: [
    ['360 SaaS Products', '/ecosystem/software'],
    ['InvoicePro360', '/ecosystem/product/invoicepro360'],
    ['Deeds360', '/ecosystem/product/deed360'],
    ['Property360', '/ecosystem/product/property360'],
    ['Advocate360', '/ecosystem/product/advocate360'],
    ['Existing Products', '/products'],
  ] },
  { heading: 'Company', links: [
    ['About UNIKORN360', '/about'],
    ['Official Brand Identity', '/brand/official-identity'],
    ['Creators Network', '/creators'],
    ['Contact', '/contact'],
    ['FAQ', '/faq'],
  ] },
];



// The following profile URLs are published on the existing UNIKORN360 website.
const socialProfiles = [
  { name:'LinkedIn', url:'https://www.linkedin.com/company/unikorn360/', icon:Linkedin },
  { name:'Instagram', url:'https://www.instagram.com/unikorn360official/', icon:Instagram },
  { name:'Facebook', url:'https://www.facebook.com/Unikorn360/', icon:Facebook },
  { name:'YouTube', url:'https://www.youtube.com/@Unikorn360', icon:Youtube },
  { name:'X', url:'https://x.com/Unikorn360', icon:null },
  { name:'Pinterest', url:'https://in.pinterest.com/unikorn360official/', icon:null },
  { name:'Threads', url:'https://www.threads.com/@unikorn360official', icon:null },
  { name:'GitHub', url:'https://github.com/unikorn360official', icon:Github },
  { name:'DEV Community', url:'https://dev.to/unikorn360', icon:null },
  { name:'Reddit', url:'https://www.reddit.com/user/unikorn360/', icon:null },
  { name:'Quora', url:'https://unikorn360.quora.com/', icon:null }
];

const legalLinks = [
  ['Official Brand Identity','/brand/official-identity'],
  ['Privacy Policy','/privacy-policy'],
  ['Terms of Service','/terms'],
  ['Legal & AI Disclaimer','/disclaimer'],
  ['Cookie Policy','/cookie-policy'],
  ['Refund Policy','/refund-policy'],
  ['Security & Disclosure','/security'],
];

export const Footer: React.FC<FooterProps> = ({
  onNavigate = path => { if (typeof window !== 'undefined') window.location.pathname = path; },
  onOpenReviewModal
}) => {
  const link = (label: string, path: string, className = '') => (
    <a key={path + label} href={path} className={className}
      onClick={event => {
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          onNavigate(path);
        }
      }}>{label}</a>
  );
  return (
    <footer className="bg-[#EFECE5] text-[#263449] border-t border-[#E4DFD5] py-12 pb-24 lg:pb-12 relative">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1.65fr_1fr_1fr_1fr_.85fr] gap-x-8 gap-y-9 pb-10">
          <div className="sm:col-span-2 xl:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <img src={OFFICIAL_BRAND_IDENTITY.officialLogo.squareWebp} alt={OFFICIAL_BRAND_IDENTITY.officialLogo.fullAlt} width={80} height={80} loading="lazy" decoding="async" className="w-20 h-20 object-contain bg-white border border-[#E4DFD5] rounded-lg"/>
              <div><p className="text-lg leading-tight font-bold text-[#0B1426]">UNIKORN360</p><p className="text-[10px] font-semibold tracking-[.16em] text-[#526176]">BUSINESS INTELLIGENCE</p></div>
            </div>
            <p className="text-sm leading-relaxed text-[#526176] mb-5">AI-powered business services, connected software and enterprise solutions across 36 business domains.</p>
            <address className="not-italic space-y-3 text-xs leading-relaxed">
              <div className="flex items-start gap-2"><MapPin size={16} className="shrink-0 mt-0.5 text-[#987337]"/><span><strong>Registered office</strong><br/>{BUSINESS_INFO.address.full}</span></div>
              <div className="flex items-center gap-2"><Phone size={16} className="shrink-0 text-[#987337]"/><a className="font-semibold hover:underline" href={'tel:'+BUSINESS_INFO.phoneRaw}>{BUSINESS_INFO.phone}</a><a className="hover:underline" href={'https://wa.me/'+BUSINESS_INFO.whatsappRaw} target="_blank" rel="noopener noreferrer">WhatsApp</a></div>
              <div className="flex items-center gap-2"><Mail size={16} className="shrink-0 text-[#987337]"/><a className="break-all hover:underline" href={'mailto:'+BUSINESS_INFO.email}>{BUSINESS_INFO.email}</a></div>
              <div className="flex items-center gap-2"><CheckCircle2 size={16} className="shrink-0 text-[#987337]"/><span>GSTIN: <strong>{BUSINESS_INFO.gstin}</strong></span></div>
            </address>
            <button type="button" onClick={()=>onOpenReviewModal('Footer CTA Discussion')} className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#0B1426] px-4 py-3 text-xs text-white font-semibold hover:bg-[#27374e]"><MessageSquare size={15}/> Discuss your project</button>
          </div>
          {columns.map(column=><div key={column.heading}>
            <h2 className="text-xs font-bold tracking-wider uppercase text-[#0B1426] mb-4">{column.heading}</h2>
            <ul className="space-y-3 text-sm leading-snug text-[#526176]">{column.links.map(([label,path])=><li key={label}>{link(label,path,'hover:text-[#0B1426] hover:underline')}</li>)}</ul>
          </div>)}
        </div>
        <nav aria-label="UNIKORN360 branded platforms" className="border-y border-[#DCD6CB] py-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5"><h2 className="text-xs uppercase tracking-wider font-bold text-[#0B1426]">12 lifecycle groups · 36 business houses</h2>{link('Explore all groups','/ecosystem/services','text-xs font-semibold hover:underline')}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-5">
            {lifecycleGroups.map(group=><div key={group.slug} className="space-y-2">
              <h3 className="text-xs font-bold text-[#0B1426]">{link(group.title,lifecyclePath(group),'hover:underline')}</h3>
              <div className="flex flex-wrap gap-x-3 gap-y-1">{houses.filter(h=>h.group===group.title).map(h=><span key={h.id} title={h.title}>{link(h.brand,'/ecosystem/house/'+h.id,'text-xs font-semibold text-[#526176] hover:text-[#0B1426] hover:underline')}</span>)}</div>
            </div>)}
          </div>
        </nav>
        <nav aria-label="Official UNIKORN360 social and community profiles" className="border-b border-[#DCD6CB] py-5 flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-wider font-bold mr-3 text-[#0B1426]">Follow us</span>
          {socialProfiles.map(({name,url,icon:Icon})=><a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={'UNIKORN360 on '+name} className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD6CB] bg-white/60 px-3 py-2 text-xs font-semibold text-[#263449] hover:bg-[#0B1426] hover:text-white">{Icon?<Icon size={15}/>:<ArrowUpRight size={13}/>} {name}</a>)}
        </nav>
        <nav aria-label="Legal and governance links" className="border-b border-[#DCD6CB] py-5 flex flex-wrap gap-x-5 gap-y-3 text-xs text-[#526176]">
          {legalLinks.map(([label,path])=>link(label,path,'hover:underline hover:text-[#0B1426]'))}
          <button type="button" onClick={openConsentPreferences} data-testid="footer-cookie-preferences-btn" className="underline hover:text-[#0B1426]">Cookie Preferences</button>
        </nav>
        <div className="pt-5 flex flex-col lg:flex-row justify-between gap-3 text-xs leading-relaxed text-[#526176]">
          <p>© {new Date().getFullYear()} {BUSINESS_INFO.brand}. Sole Proprietorship · Proprietor: {BUSINESS_INFO.founder}. Vaniyambadi, Tamil Nadu.</p>
          <p>Written Scope &amp; Quotations · GSTIN: {BUSINESS_INFO.gstin}</p>
        </div>
      </div>
    </footer>
  );
};
