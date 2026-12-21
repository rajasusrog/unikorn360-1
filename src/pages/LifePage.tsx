import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronRight, ClipboardList, FileCheck2, FolderOpen, Landmark, Search, ShieldCheck, UserRound } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { resolvePublicRouteMeta } from '../lib/seo';
import { LIFE360_DOMAINS, LIFE360_GROUPS, LIFE360_TASKS } from '../data/life360';

const engagementModes = [
  { title: 'Single request', description: 'One document, certificate, application or administrative question.', outcome: 'A focused checklist and proposed next steps.' },
  { title: 'Multi-document case', description: 'A property record issue, estate paperwork, tax organization or several connected requests.', outcome: 'An organized record index, action plan and progress tracker.' },
  { title: 'Ongoing administration', description: 'Recurring personal or household paperwork, renewals and administrative reminders.', outcome: 'A scoped recurring support arrangement and calendar.' }
];

const quickDomains = [
  { domain: 'Personal administration', icon: UserRound, detail: 'Personal records, family and digital organization' },
  { domain: 'Property & land', icon: FolderOpen, detail: 'Land records, registration and discrepancies' },
  { domain: 'Legal & documentation', icon: FileCheck2, detail: 'Document and advocate coordination' },
  { domain: 'Taxation & finance', icon: ClipboardList, detail: 'Tax, banking and insurance paperwork' },
  { domain: 'Government & civic services', icon: Landmark, detail: 'Official applications, benefits and public services' }
];

const regions = ['Not selected / discuss location', 'Tamil Nadu', 'Other Indian state or territory', 'Outside India / discuss feasibility'];
const stages = ['Need to understand the process', 'Have records and need organization', 'Application or document work in progress', 'Discrepancy or unresolved issue', 'Help me assess my needs'];

export function LifePage({ onReview }: { onReview: (brief: string) => void }) {
  const meta = resolvePublicRouteMeta('/life360');
  const [domain, setDomain] = useState('All service areas');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [region, setRegion] = useState(regions[0]);
  const [stage, setStage] = useState(stages[stages.length - 1]);
  const [mode, setMode] = useState(engagementModes[0].title);
  const [language, setLanguage] = useState('Tamil or English');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIFE360_GROUPS.filter(group =>
      (domain === 'All service areas' || group.domain === domain) &&
      (!q || [group.title, group.description, group.solution, group.domain, ...group.tasks].some(item => item.toLowerCase().includes(q)))
    );
  }, [domain, query]);
  const selected = LIFE360_TASKS.filter(task => selectedIds.includes(task.id));
  const selectedGroups = LIFE360_GROUPS.filter(group => selected.some(task => task.groupId === group.id));
  const toggle = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);

  const jump = (id: string) => {
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const chooseDomain = (value: string) => {
    setDomain(value); setQuery(''); jump('life-services');
  };
  const request = () => {
    const needs = selected.length === 0 ? 'Help me identify the right service' :
      selected.length <= 10 ? selected.map(task => task.label).join('; ') :
      selectedGroups.map(group => group.title + ' (' + selected.filter(task => task.groupId === group.id).length + ' requests)').join('; ') + ' — discuss detailed selections during consultation';
    onReview(['LIFE360', mode, 'Jurisdiction: ' + region, 'Current situation: ' + stage, 'Preferred language: ' + language, 'Needs: ' + needs, 'Request a written scoped quotation'].join(' · '));
  };

  return (
    <main className="bg-[#FAF9F6] text-[#183957] pt-8 sm:pt-12 pb-24">
      <SEOHead title={meta.title} description={meta.description} canonicalPath="/life360" schema={meta.schema || undefined} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#526176] mb-5">
          <a href="/" className="hover:underline">Home</a><ChevronRight size={12} aria-hidden="true" />
          <a href="/services" className="hover:underline">Services</a><ChevronRight size={12} aria-hidden="true" />
          <span aria-current="page" className="font-semibold">LIFE360</span>
        </nav>

        <section className="rounded-3xl bg-white border border-[#E4DFD5] overflow-hidden">
          <div className="grid lg:grid-cols-[1.15fr_1fr]">
            <div className="p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-[.19em] text-[#79551E]">UNIKORN360 / LIFE360</p>
              <h1 className="mt-5 text-4xl sm:text-5xl xl:text-[3.65rem] leading-[1.08] tracking-tight font-semibold">Your life.<br />Your records.<br />Your decisions.</h1>
              <p className="mt-5 text-lg leading-relaxed text-[#526176]">Personal administration shouldn't take away your independence. Get practical help organizing documents, understanding official processes and coordinating the right professional support for life's administrative responsibilities.</p>
              <p lang="ta" className="mt-4 text-sm font-medium text-[#79551E] leading-relaxed">உங்கள் தனிப்பட்ட ஆவணங்கள், சொத்து பதிவுகள் மற்றும் அரசு சேவைகள் தொடர்பான தேவைகளுக்கு முறையான நிர்வாக உதவி.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#life-services" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#153955] px-5 py-3 font-semibold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Find the help you need <ArrowRight size={17} aria-hidden="true" /></a>
                <a href="#life-brief" className="inline-flex items-center justify-center rounded-full border border-[#214E78] px-5 py-3 font-semibold text-[#214E78] hover:bg-[#EDF4F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Prepare my enquiry</a>
              </div>
              <p className="mt-5 text-xs text-[#526176] leading-relaxed">Tamil and English consultations · Based in Vaniyambadi · Jurisdiction-specific scope</p>
            </div>
            <div className="bg-[#153955] text-white p-6 sm:p-9 lg:p-10 flex flex-col justify-center">
              <p className="text-xs text-[#EBC88B] font-semibold uppercase tracking-[.18em] mb-3">What can we help you with?</p>
              <div className="space-y-2.5">
                {quickDomains.map(({ domain: value, icon: Icon, detail }) => <button type="button" key={value} onClick={() => chooseDomain(value)}
                  aria-label={'Explore ' + value}
                  className="w-full text-left flex items-start gap-3 rounded-xl border border-white/15 bg-[#0B2942]/60 p-4 hover:bg-white/10 hover:border-[#EBC88B] focus-visible:outline-2 focus-visible:outline-[#EBC88B]">
                  <Icon size={22} className="text-[#EBC88B] mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1"><p className="font-semibold text-sm">{value}</p><p className="text-xs text-slate-300 mt-1 leading-relaxed">{detail}</p></div>
                  <ArrowRight size={16} className="text-[#EBC88B] shrink-0 mt-0.5" aria-hidden="true" />
                </button>)}
              </div>
              <div className="mt-5 pt-4 border-t border-white/15 text-xs leading-relaxed text-slate-200 flex gap-2.5">
                <ShieldCheck size={20} className="text-[#EBC88B] shrink-0" aria-hidden="true" />
                <p>We support lawful procedures and authorized professional coordination. You stay in control of your official accounts, information and decisions.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="life-services" tabIndex={-1} className="scroll-mt-28 focus:outline-none mt-14 sm:mt-20">
          <div className="max-w-3xl">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">One place to organize personal administrative needs</h2>
            <p className="mt-3 text-[#526176] leading-relaxed">Explore {LIFE360_GROUPS.length} service areas and {LIFE360_TASKS.length} examples of practical administrative support. Select the requests relevant to you; the selected items will help prepare your consultation brief.</p>
          </div>
          <div className="mt-6 grid sm:grid-cols-[1fr_300px] gap-3">
            <div className="relative">
              <label htmlFor="life-search" className="sr-only">Search personal services</label>
              <Search size={18} className="absolute left-3.5 top-3.5 text-[#526176] pointer-events-none" aria-hidden="true" />
              <input id="life-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search, e.g. patta, tax, passport, pension" className="w-full bg-white rounded-xl border border-[#D8DEE5] py-3 pl-11 pr-4 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]" />
            </div>
            <div><label htmlFor="life-domain" className="sr-only">Filter service domain</label>
              <select id="life-domain" value={domain} onChange={e => setDomain(e.target.value)} className="w-full bg-white rounded-xl border border-[#D8DEE5] p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">
                <option>All service areas</option>{LIFE360_DOMAINS.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 items-center justify-between mt-4 mb-4">
            <p aria-live="polite" className="text-sm text-[#526176]">{visible.length} service {visible.length === 1 ? 'area' : 'areas'} shown · {selected.length} selected {selected.length === 1 ? 'request' : 'requests'}</p>
            <a href="#life-brief" className="inline-flex items-center gap-2 text-sm text-[#214E78] font-semibold hover:underline">Review selected requests <ArrowRight size={15} aria-hidden="true" /></a>
          </div>
          {visible.length ? <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {visible.map(group => {
              const count = selected.filter(task => task.groupId === group.id).length;
              return <article key={group.id} className={'bg-white rounded-2xl border p-5 sm:p-6 flex flex-col ' + (count ? 'border-[#214E78] ring-1 ring-[#214E78]' : 'border-[#E4DFD5]')}>
                <div className="flex flex-wrap gap-2 justify-between items-start">
                  <p className="text-xs tracking-wide font-semibold text-[#79551E]">{group.domain}</p>
                  {count ? <span className="inline-flex items-center gap-1 text-xs text-[#214E78] font-semibold"><Check size={13} aria-hidden="true" />{count} selected</span> : null}
                </div>
                <h3 className="mt-2 text-xl font-semibold leading-snug">{group.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#526176]">{group.description}</p>
                <div className="mt-4 space-y-2.5">
                  {LIFE360_TASKS.filter(task => task.groupId === group.id).map(task =>
                    <label key={task.id} className={'flex cursor-pointer gap-2.5 items-start rounded-lg border px-3 py-2.5 text-sm leading-relaxed transition-colors ' + (selectedIds.includes(task.id) ? 'bg-[#EDF4F9] border-[#214E78] text-[#183957]' : 'bg-[#FAF9F6] border-[#E4DFD5] hover:border-[#A57C35] text-[#526176]')}>
                      <input type="checkbox" checked={selectedIds.includes(task.id)} onChange={() => toggle(task.id)} className="w-4 h-4 shrink-0 accent-[#214E78] mt-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]" />
                      <span>{task.label}</span>
                    </label>
                  )}
                </div>
                <div className="mt-5 pt-4 border-t border-[#E4DFD5]">
                  <p className="text-xs font-semibold text-[#79551E]">Typical deliverable</p><p className="text-sm font-medium mt-1">{group.deliverable}</p>
                  <p className="mt-3 text-xs text-[#526176]">Relevant ecosystem: {group.solution}</p>
                </div>
                <details className="mt-3 pt-3 border-t border-[#E4DFD5]">
                  <summary className="cursor-pointer text-xs font-semibold text-[#214E78]">Service boundaries</summary><p className="mt-2 text-xs leading-relaxed text-[#526176]">{group.boundary}</p>
                </details>
              </article>;
            })}
          </div> : <div className="p-6 rounded-xl border border-[#E4DFD5] bg-white"><p>No service areas match your filters.</p><button type="button" onClick={() => { setDomain('All service areas'); setQuery(''); }} className="mt-3 text-sm font-semibold text-[#214E78] underline">Clear filters</button></div>}
          <p className="mt-4 text-xs text-[#526176] leading-relaxed">Examples are subject to actual service feasibility, record availability, jurisdiction, authorization, professional requirements and agreed scope. Named products are ecosystem capabilities or concepts, not a claim that every tool is already available as standalone software.</p>
        </section>

        <section id="life-how" className="scroll-mt-28 mt-14 sm:mt-20 rounded-2xl border border-[#E4DFD5] bg-white p-6 sm:p-9">
          <h2 className="text-3xl font-semibold tracking-tight">A structured approach, not informal dependency</h2>
          <p className="text-[#526176] leading-relaxed mt-3 max-w-3xl">We make the administrative work clearer and easier to coordinate. Your submissions, decisions and official accounts remain under your control.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
            {[
              ['Understand the requirement', 'Explain the administrative goal without sharing sensitive documents in the initial enquiry.'],
              ['Map the lawful process', 'Identify relevant records, official channels, authorized professionals and dependencies.'],
              ['Organize the work', 'Prepare an agreed checklist, record index, appointment plan or progress tracker.'],
              ['Review and hand over', 'Review the status with you, clarify outstanding steps and rely on official channels for final decisions.']
            ].map(([title, detail], i) => <div key={title} className="border-t-2 border-[#A57C35] pt-4"><p className="text-sm font-medium text-[#79551E]">Step {i + 1}</p><h3 className="font-semibold text-lg leading-snug mt-2">{title}</h3><p className="text-sm leading-relaxed text-[#526176] mt-2">{detail}</p></div>)}
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <div className="bg-[#EDF4F9] p-5 rounded-xl">
              <h3 className="font-semibold flex gap-2 items-center"><Check size={18} aria-hidden="true" />What we help with</h3>
              <ul className="mt-3 text-sm text-[#526176] space-y-2 leading-relaxed">
                <li>Official-channel navigation and document requirements.</li><li>Organization, inventories, reminders and status tracking.</li><li>Preparation for discussion with authorized specialists.</li>
              </ul>
            </div>
            <div className="bg-[#FAF6EE] p-5 rounded-xl">
              <h3 className="font-semibold flex gap-2 items-center"><ShieldCheck size={18} aria-hidden="true" />What stays with you and qualified authorities</h3>
              <ul className="mt-3 text-sm text-[#526176] space-y-2 leading-relaxed">
                <li>Official login, identity verification, declarations, signatures and payments.</li><li>Legal, tax, clinical, valuation and financial advice or certifications from qualified professionals.</li><li>Government eligibility, approval, correction or issuance decisions.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Choose the type of support you need</h2>
          <p className="mt-3 text-[#526176] leading-relaxed max-w-3xl">No fixed fee is assumed. We discuss the requirement, confirm whether it is within scope, and provide a written quotation for the agreed administrative work.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {engagementModes.map(item => <button key={item.title} type="button" aria-pressed={mode === item.title} onClick={() => { setMode(item.title); jump('life-brief'); }}
              className={'text-left rounded-xl border p-6 bg-white flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78] ' + (mode === item.title ? 'border-[#214E78] ring-1 ring-[#214E78]' : 'border-[#E4DFD5] hover:border-[#A57C35]')}>
              <div className="flex items-center justify-between gap-2"><h3 className="text-xl font-semibold">{item.title}</h3>{mode === item.title ? <Check size={20} className="text-[#214E78]" aria-hidden="true" /> : <ArrowRight size={18} className="text-[#214E78]" aria-hidden="true" />}</div>
              <p className="mt-3 text-sm leading-relaxed text-[#526176] flex-1">{item.description}</p>
              <div className="mt-4 border-t border-[#E4DFD5] pt-4"><p className="text-xs font-semibold text-[#79551E]">Typical outcome</p><p className="mt-1 text-sm">{item.outcome}</p></div>
              <p className="mt-5 text-sm font-semibold text-[#214E78]">Request scoped quotation <span aria-hidden="true">→</span></p>
            </button>)}
          </div>
          <p className="mt-4 text-xs text-[#526176] leading-relaxed">Government charges must be paid through appropriate official channels. Independent professional costs, official fees, third-party services and travel are separate unless explicitly quoted. No payment is tied to securing an official outcome.</p>
        </section>

        <section id="life-brief" tabIndex={-1} className="scroll-mt-28 focus:outline-none mt-14 sm:mt-20 rounded-3xl bg-[#153955] p-6 sm:p-9 lg:p-10 text-white">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] items-start">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Prepare a personal consultation brief.</h2>
              <p className="mt-4 text-slate-200 leading-relaxed">Choose the broad requests you need help with. We will prepare your enquiry for the existing UNIKORN360 consultation form. You can check it before you choose to share it on WhatsApp.</p>
              <p lang="ta" className="mt-4 text-[#EBC88B] text-sm leading-relaxed">உங்கள் தேவையை மட்டும் தெரிவியுங்கள். ரகசிய ஆவணங்கள் அல்லது OTP போன்றவற்றை ஆரம்ப விசாரணையில் பகிர வேண்டாம்.</p>
              <div className="mt-6 p-4 rounded-xl border border-white/15 bg-[#0B2942]">
                <div className="flex gap-2 items-center"><ShieldCheck size={20} className="text-[#EBC88B] shrink-0" aria-hidden="true" /><h3 className="font-semibold">Protect your personal information</h3></div>
                <p className="mt-2 text-xs text-slate-200 leading-relaxed">Do not share ID numbers, case or property identifiers, tax records, bank details, passwords, OTPs or confidential family information in an initial enquiry. Document handover must be agreed separately with an authorized recipient and appropriate safeguards.</p>
              </div>
              <p className="mt-4 text-xs text-slate-300">LIFE360 is an independent business support service. It is not a government agency, law firm, tax practice, bank or official service centre.</p>
            </div>
            <div className="rounded-2xl bg-white text-[#183957] p-5 sm:p-7 space-y-4">
              <div><label htmlFor="life-region" className="block text-sm font-semibold mb-2">Relevant jurisdiction</label>
                <select id="life-region" value={region} onChange={e => setRegion(e.target.value)} className="w-full rounded-lg border border-[#D8DEE5] bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">{regions.map(item => <option key={item}>{item}</option>)}</select></div>
              <div><label htmlFor="life-stage" className="block text-sm font-semibold mb-2">Current situation</label>
                <select id="life-stage" value={stage} onChange={e => setStage(e.target.value)} className="w-full rounded-lg border border-[#D8DEE5] bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">{stages.map(item => <option key={item}>{item}</option>)}</select></div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div><label htmlFor="life-mode" className="block text-sm font-semibold mb-2">Support type</label><select id="life-mode" value={mode} onChange={e => setMode(e.target.value)} className="w-full rounded-lg border border-[#D8DEE5] bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">{engagementModes.map(item => <option key={item.title}>{item.title}</option>)}</select></div>
                <div><label htmlFor="life-language" className="block text-sm font-semibold mb-2">Preferred language</label><select id="life-language" value={language} onChange={e => setLanguage(e.target.value)} className="w-full rounded-lg border border-[#D8DEE5] bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">{['Tamil or English','Tamil','English'].map(item => <option key={item}>{item}</option>)}</select></div>
              </div>
              <div className="rounded-xl bg-[#F3F6F8] p-4">
                <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold">Selected requests ({selected.length})</p>{selected.length > 0 && <button type="button" onClick={() => setSelectedIds([])} className="text-xs font-semibold underline text-[#214E78] shrink-0">Clear all</button>}</div>
                {selected.length ? <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#526176]">
                  {selected.map(item => <li key={item.id} className="flex gap-2 justify-between items-start"><span>{item.label}</span><button type="button" onClick={() => toggle(item.id)} className="text-xs font-semibold underline text-[#214E78] shrink-0 mt-1" aria-label={'Remove ' + item.label}>Remove</button></li>)}
                </ul> : <p className="mt-2 text-sm text-[#526176]">No specific request selected. We can help you identify the right service.</p>}
                {selected.length > 10 && <p className="mt-3 text-xs text-[#526176]">For longer selections, your brief groups requests by service area; we will review specific items during consultation.</p>}
                <a href="#life-services" className="mt-3 inline-block text-xs font-semibold underline text-[#214E78]">Edit selected services</a>
              </div>
              <button type="button" onClick={request} className="inline-flex gap-2 items-center justify-center w-full rounded-xl bg-[#153955] px-4 py-3.5 text-white font-semibold hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Review my personal enquiry <ArrowRight size={18} aria-hidden="true" /></button>
              <p className="text-xs text-[#526176]">The form prepares a message for review. Nothing is sent until you choose to share it.</p>
            </div>
          </div>
        </section>

        <section className="mt-14 sm:mt-20 rounded-2xl border border-[#E4DFD5] bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="max-w-3xl"><p className="text-xs font-semibold tracking-wide text-[#79551E]">UNIKORN360 service ecosystem</p><h2 className="mt-2 text-2xl sm:text-3xl font-semibold">Your professional life deserves support too.</h2><p className="mt-3 text-[#526176] leading-relaxed">LIFE360 helps organize responsibilities beyond work. <strong>PROFESSION360</strong> focuses on professional practice: client coordination, digital identity, workflow and business systems.</p></div>
          <a href="/profession360" className="inline-flex items-center justify-center gap-2 rounded-full border border-[#214E78] text-[#214E78] font-semibold px-5 py-3 hover:bg-[#EDF4F9] shrink-0">Explore PROFESSION360 <ArrowRight size={17} aria-hidden="true" /></a>
        </section>

        <section className="mt-14 sm:mt-20 max-w-4xl">
          <h2 className="text-3xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-[#E4DFD5] border-y border-[#E4DFD5]">
            {[
              ['Can you obtain an official approval or certificate on my behalf?', 'We help identify official channels and organize the paperwork and follow-up. Applications, declarations, identity verification and decisions are controlled by the applicant and competent authority. We cannot guarantee approval or expedited processing.'],
              ['Can you verify my property title or solve a land dispute?', 'We can organize authorized records and flag documented discrepancies for review. Property title opinions, boundary determinations and legal disputes require qualified professionals and competent authorities.'],
              ['Do you provide advocate, CA or financial advisory services?', 'LIFE360 provides administrative organization and coordination, not regulated professional advice. We can help prepare the records and discuss a suitable handoff to qualified professionals when appropriate.'],
              ['Will my documents be safe?', 'The initial form requests only broad service needs and ordinary contact details. Before any sensitive document exchange, we agree the purpose, authorization, recipient and handling requirements. Do not send confidential documents or credentials in the first enquiry.'],
              ['How much does LIFE360 cost?', 'A written quotation follows an agreed scope. Government fees, independent qualified-professional charges and third-party costs are identified separately. We do not accept unofficial payments to influence decisions.'],
              ['Do I need to live in Vaniyambadi?', 'We are based in Vaniyambadi and can discuss remote consultations. Actual service coverage depends on the jurisdiction, official process, required professional involvement and the agreed scope.']
            ].map(([question, answer]) => <details key={question} className="py-4"><summary className="font-semibold cursor-pointer">{question}</summary><p className="mt-2 text-sm leading-relaxed text-[#526176]">{answer}</p></details>)}
          </div>
        </section>
      </div>
    </main>
  );
}
