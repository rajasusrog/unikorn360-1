import React, { useMemo, useState } from 'react';
import { ArrowRight, Briefcase, CalendarDays, Check, ChevronRight, FileCheck2, Search, ShieldCheck, Workflow } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { resolvePublicRouteMeta } from '../lib/seo';
import { PROFESSION360_PLANS, PROFESSION360_PROFILES, PROFESSION360_SECTORS, Profession360Profile } from '../data/profession360';

const featured = [
  { code: 'CA360', name: 'Accounting & compliance', focus: 'Clients, documents and deadlines' },
  { code: 'ADVOCATE360', name: 'Legal practice', focus: 'Matters, hearings and confidential records' },
  { code: 'HEALTH360', name: 'Healthcare practice', focus: 'Appointments, reception and administration' }
];

const modules = [
  { icon: Briefcase, title: 'Professional identity', detail: 'Permitted information website, profile, enquiry channel and professional email.' },
  { icon: CalendarDays, title: 'Client and appointment management', detail: 'Booking360, CRMPro360 and Reception360 concepts for scheduling, appointments and client administration.' },
  { icon: FileCheck2, title: 'Documents and business records', detail: 'Document360, Quote360 and InvoicePro360 concepts for requests, approvals, quotations and billing.' },
  { icon: Workflow, title: 'Connected workflows and insight', detail: 'Inbox360, Workflow360 and Insight360 concepts for administrative automation and management visibility.' },
  { icon: ShieldCheck, title: 'Security and privacy', detail: 'Scoped access, record handling, backup and privacy requirements appropriate to the practice.' }
];

const lifeDomains = [
  ['Land and property information', 'Property360'],
  ['Land record discrepancies', 'CASEsolver360'],
  ['Legal documentation', 'Deeds360'],
  ['Legal case coordination', 'Advocate360'],
  ['Personal documentation', 'Document360'],
  ['Tax and compliance coordination', 'CA360'],
  ['Government service navigation', 'SETUP360'],
  ['Personal administrative assistance', 'Reception360'],
  ['Digital security and privacy', 'SECURE360']
];

const currentNeeds = ['Starting or establishing a practice', 'Existing practice needs better organisation', 'Replacing manual or fragmented tools', 'Automation and integration', 'Multi-team or multi-location practice', 'Help me assess my needs'];

export function ProfessionPage({ onReview }: { onReview: (brief: string) => void }) {
  const meta = resolvePublicRouteMeta('/profession360');
  const [selectedCode, setSelectedCode] = useState('CA360');
  const [sector, setSector] = useState('All professions');
  const [query, setQuery] = useState('');
  const [situation, setSituation] = useState(currentNeeds[currentNeeds.length - 1]);
  const selected = PROFESSION360_PROFILES.find(item => item.code === selectedCode) || PROFESSION360_PROFILES[0];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROFESSION360_PROFILES.filter(item =>
      (sector === 'All professions' || item.sector === sector) &&
      (!q || [item.code, item.name, item.audience, item.outcome].some(value => value.toLowerCase().includes(q)))
    );
  }, [sector, query]);

  const choose = (profile: Profession360Profile, jump = true) => {
    setSelectedCode(profile.code);
    if (jump) {
      const target = document.getElementById('profession-packages');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const request = (level?: number) => {
    const plan = level === undefined ? undefined : PROFESSION360_PLANS[level];
    const price = plan ? plan.setup + ' setup + ' + plan.monthly + '/month (indicative starting fees)' : 'Request a scoped proposal';
    onReview(['PROFESSION360', selected.code + ' — ' + selected.name, situation,
      plan ? 'Package: ' + plan.name + ' · ' + price : price,
      plan ? 'Scope preview: ' + selected.levels[level!].join('; ') : 'Help me identify priorities'
    ].join(' · '));
  };

  return (
    <main className="bg-[#FAF9F6] text-[#183957] pt-8 sm:pt-12 pb-24">
      <SEOHead title={meta.title} description={meta.description} canonicalPath="/profession360" schema={meta.schema || undefined} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#526176] mb-5">
          <a href="/" className="hover:underline">Home</a><ChevronRight size={12} aria-hidden="true" />
          <a href="/services" className="hover:underline">Services</a><ChevronRight size={12} aria-hidden="true" />
          <span aria-current="page" className="font-semibold text-[#183957]">PROFESSION360</span>
        </nav>

        <section className="rounded-3xl overflow-hidden bg-[#153955] text-white">
          <div className="grid gap-8 lg:grid-cols-[1.23fr_1fr] p-6 sm:p-10 lg:p-12 items-center">
            <div>
              <p className="text-xs font-semibold tracking-[.19em] uppercase text-[#EBC88B]">UNIKORN360 / PROFESSION360</p>
              <h1 className="mt-5 text-4xl sm:text-5xl xl:text-[3.55rem] leading-[1.08] tracking-tight font-semibold">Your professionalism shouldn’t end when you leave your office.</h1>
              <p className="mt-5 text-lg text-slate-200 leading-relaxed max-w-2xl">Digital transformation tailored to your profession. Build a credible professional identity, organize client workflows and spend more time doing the work you are qualified to do.</p>
              <p lang="ta" className="text-sm mt-3 text-[#EBC88B] leading-relaxed">உங்கள் தொழில்முறை சேவையை எளிமையாக்கும் டிஜிட்டல் தீர்வுகள்.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#profession-selector" className="inline-flex px-5 py-3 rounded-full bg-[#EBC88B] text-[#153955] items-center gap-2 font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Find your profession <ArrowRight size={17} aria-hidden="true" /></a>
                <a href="#profession-packages" className="inline-flex px-5 py-3 rounded-full border border-white/40 items-center font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Explore starting packages</a>
              </div>
              <p className="mt-5 text-xs text-slate-300">Empowering professionals. Simplifying complexity. Preserving dignity.</p>
            </div>
            <div className="rounded-2xl bg-[#0B2942] border border-white/15 p-5 sm:p-7">
              <p className="text-sm font-semibold text-white">Start with your practice</p>
              <div className="mt-4 space-y-3">
                {featured.map(item => <button key={item.code} type="button" aria-label={'Explore ' + item.code} onClick={() => choose(PROFESSION360_PROFILES.find(p => p.code === item.code)!)}
                  className="w-full text-left flex items-center gap-3 border border-white/15 hover:border-[#EBC88B] hover:bg-white/10 rounded-xl p-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#EBC88B]">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs tracking-wider font-semibold text-[#EBC88B]">{item.code}</p><p className="mt-1 font-semibold">{item.name}</p><p className="mt-1 text-xs text-slate-300">{item.focus}</p>
                  </div><ArrowRight size={18} className="text-[#EBC88B] shrink-0" aria-hidden="true" />
                </button>)}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-5 mt-5 border-t border-white/15">
                <div><p className="text-2xl font-semibold text-[#EBC88B]">{PROFESSION360_PROFILES.length}</p><p className="mt-1 text-xs text-slate-300">Professional verticals</p></div>
                <div><p className="text-2xl font-semibold text-[#EBC88B]">{PROFESSION360_PLANS.length}</p><p className="mt-1 text-xs text-slate-300">Service levels per profession</p></div>
              </div>
            </div>
          </div>
        </section>

        <section id="profession-selector" className="scroll-mt-28 mt-14 sm:mt-20">
          <div className="max-w-3xl">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Choose your profession</h2>
            <p className="mt-3 leading-relaxed text-[#526176]">Each solution reflects the terminology, workflows and administrative needs of a professional practice. Select your field to see its five package levels.</p>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <label htmlFor="profession-search" className="sr-only">Search professions</label>
              <Search size={18} className="absolute left-3.5 top-3.5 text-[#526176] pointer-events-none" aria-hidden="true" />
              <input id="profession-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search professions, e.g. dentist or architecture" className="w-full border border-[#D8DEE5] bg-white rounded-xl pl-11 pr-4 py-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]" />
            </div>
            <div className="sm:w-80"><label htmlFor="profession-sector" className="sr-only">Filter professional sector</label>
              <select id="profession-sector" value={sector} onChange={e => setSector(e.target.value)} className="w-full bg-white border border-[#D8DEE5] rounded-xl px-4 py-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">
                <option>All professions</option>{PROFESSION360_SECTORS.map(item => <option key={item}>{item}</option>)}
              </select>
            </div>
          </div>
          <p aria-live="polite" className="text-sm text-[#526176] mt-3">{visible.length} {visible.length === 1 ? 'profession' : 'professions'} shown</p>
          {visible.length ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mt-4">
            {visible.map(item => {
              const active = selected.code === item.code;
              return <button key={item.code} type="button" aria-pressed={active} onClick={() => choose(item)} className={'rounded-xl border text-left p-5 flex flex-col items-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78] ' + (active ? 'border-[#214E78] ring-1 ring-[#214E78] bg-[#EDF4F9]' : 'border-[#E4DFD5] bg-white hover:border-[#A57C35]')}>
                <div className="w-full flex justify-between gap-2 items-center"><p className="text-xs font-semibold tracking-wide text-[#79551E]">{item.code}</p>{active ? <Check className="text-[#214E78] shrink-0" size={17} aria-hidden="true" /> : <ArrowRight className="text-[#214E78] shrink-0" size={15} aria-hidden="true" />}</div>
                <h3 className="text-lg font-semibold leading-snug mt-2">{item.name}</h3>
                <p className="text-sm mt-2 leading-relaxed text-[#526176] flex-1">{item.outcome}</p>
                <p className="text-xs font-semibold text-[#214E78] mt-4">{active ? 'Selected — view packages' : 'View five packages'}</p>
              </button>;
            })}
          </div> : <div className="mt-4 rounded-xl border bg-white p-6"><p>No professions match this filter.</p><button type="button" onClick={() => { setQuery(''); setSector('All professions'); }} className="text-sm font-semibold underline text-[#214E78] mt-3">Clear filters</button></div>}
        </section>

        <section id="profession-packages" tabIndex={-1} className="mt-14 sm:mt-20 scroll-mt-28 focus:outline-none">
          <div className="rounded-2xl border border-[#E4DFD5] bg-white p-5 sm:p-7 grid gap-4 md:grid-cols-[1.3fr_1fr] items-end">
            <div><p className="text-xs font-semibold tracking-wider text-[#79551E]">{selected.code} / DIGITAL PRACTICE</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-2">{selected.headline}</h2>
              <p className="mt-3 text-[#526176]">{selected.audience}</p>
            </div>
            <div className="space-y-3">
              <div><label htmlFor="profession-selected" className="text-xs font-semibold block mb-1.5">Change profession</label>
                <select id="profession-selected" value={selectedCode} onChange={e => setSelectedCode(e.target.value)} className="w-full bg-[#FAF9F6] border border-[#D8DEE5] rounded-lg p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">
                {PROFESSION360_PROFILES.map(item => <option key={item.code} value={item.code}>{item.name} — {item.code}</option>)}</select></div>
              <div><label htmlFor="profession-situation" className="text-xs font-semibold block mb-1.5">Your current practice needs</label>
                <select id="profession-situation" value={situation} onChange={e => setSituation(e.target.value)} className="w-full bg-[#FAF9F6] border border-[#D8DEE5] rounded-lg p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">
                  {currentNeeds.map(item => <option key={item}>{item}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="mt-5">
            <h3 className="text-2xl font-semibold">Five introductory package levels</h3>
            <p className="mt-2 text-sm text-[#526176] leading-relaxed">Indicative starting fees. Each level builds on the agreed scope of the previous level. The actual configuration, professional requirements, taxes, third-party charges and implementation effort will be confirmed in a written quotation.</p>
          </div>
          <div aria-live="polite" className="sr-only">{selected.code} package details updated.</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 mt-5">
            {PROFESSION360_PLANS.map((plan, i) => <article key={plan.name} className={'rounded-2xl border bg-white p-5 flex flex-col ' + (i === 0 ? 'border-[#A57C35]' : 'border-[#E4DFD5]')}>
              <p className="text-xs font-semibold tracking-wide text-[#79551E]">{selected.code} {plan.name}</p>
              <h4 className="text-lg font-semibold mt-2 leading-tight min-h-[2.75rem]">{plan.purpose}</h4>
              <div className="mt-4 border-b border-[#E4DFD5] pb-4">
                <p className="text-xs text-[#526176]">Starting setup fee</p>
                <p className="text-2xl font-semibold tracking-tight mt-1">{plan.setup}</p>
                <p className="mt-1 text-sm font-medium text-[#214E78]">+ {plan.monthly}/month</p>
              </div>
              <p className="mt-4 mb-3 text-xs font-semibold text-[#526176]">{i === 0 ? 'Proposed scope' : 'Previous level, plus'}</p>
              <ul className="space-y-2.5 flex-1 text-sm leading-relaxed text-[#526176]">
                {selected.levels[i].map(item => <li key={item} className="flex items-start gap-2"><Check size={15} className="shrink-0 mt-1 text-[#214E78]" aria-hidden="true" /><span>{item}</span></li>)}
              </ul>
              <button type="button" onClick={() => request(i)} aria-label={'Discuss ' + selected.code + ' ' + plan.name} className="mt-5 rounded-lg px-3 py-3 font-semibold text-sm bg-[#153955] text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Discuss {plan.name}</button>
            </article>)}
          </div>
          <p className="text-xs text-[#526176] leading-relaxed mt-4">Packages are service proposals, not representations of already deployed standalone software. Features, integrations, data handling, support coverage and delivery timelines depend on readiness and your agreed scope. Software licenses, provider charges, hardware and professional fees are excluded unless quoted.</p>
          {selected.boundary && <div className="mt-4 rounded-xl border border-[#E4DFD5] bg-[#FAF6EE] px-5 py-4 text-sm leading-relaxed"><p className="font-semibold mb-1">Professional responsibility</p><p className="text-[#526176]">{selected.boundary}</p></div>}
          <button type="button" onClick={() => request()} className="mt-5 inline-flex rounded-full border border-[#214E78] text-[#214E78] font-semibold px-5 py-3 items-center gap-2 hover:bg-[#214E78] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Help me choose a package <ArrowRight size={17} aria-hidden="true" /></button>
        </section>

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">A connected practice, not another disconnected app</h2>
          <p className="mt-3 max-w-3xl text-[#526176] leading-relaxed">We assess what you already use and propose only the modules that solve your problem. PROFESSION360 is the profession-specific experience layer for the UNIKORN360 service ecosystem.</p>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map(({ icon: Icon, title, detail }) => <article key={title} className="rounded-2xl border border-[#E4DFD5] p-5 bg-white">
              <Icon size={25} className="text-[#A57C35]" aria-hidden="true" /><h3 className="text-lg font-semibold mt-4">{title}</h3><p className="text-sm leading-relaxed text-[#526176] mt-2">{detail}</p>
            </article>)}
          </div>
          <p className="mt-4 text-xs text-[#526176] leading-relaxed">Existing software and proposed modules will be evaluated for fit, availability and safe implementation. We reuse suitable systems rather than assuming every practice needs a custom platform.</p>
        </section>

        <section className="mt-14 sm:mt-20 rounded-3xl bg-[#153955] p-6 sm:p-10 text-white">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] items-start">
            <div>
              <p className="text-xs uppercase tracking-[.18em] font-semibold text-[#EBC88B]">LIFE360 / Personal administration</p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">Professional dignity beyond the workplace.</h2>
              <p className="mt-4 leading-relaxed text-slate-200">Expertise in one field does not mean you should have to navigate every administrative system alone. LIFE360 helps you organize your personal administrative requirements, prepare records and understand lawful official channels, subject to an agreed scope.</p>
              <div className="mt-6 rounded-xl border border-white/15 p-4 bg-[#0B2942] space-y-3">
                <p><strong className="text-[#EBC88B]">PROFESSION360:</strong> Technology for serving your clients.</p>
                <p><strong className="text-[#EBC88B]">LIFE360:</strong> Personal administrative support for the person behind the professional.</p>
              </div>
              <p className="mt-4 text-xs text-slate-300 leading-relaxed">Not an offer to bypass official procedures, provide unofficial access, replace qualified advice or guarantee outcomes.</p>
              <a href="/life360" className="inline-flex mt-5 items-center gap-2 bg-[#EBC88B] text-[#153955] px-5 py-3 rounded-full font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Explore LIFE360 <ArrowRight size={17} aria-hidden="true" /></a>
            </div>
            <div className="rounded-2xl overflow-hidden bg-white text-[#183957]">
              <div className="p-4 sm:p-5 border-b border-[#E4DFD5]">
                <h3 className="font-semibold">Personal administrative needs</h3>
                <p className="text-xs text-[#526176] mt-1">Potential ecosystem capabilities, subject to readiness</p>
              </div>
              <dl className="divide-y divide-[#E4DFD5]">
                {lifeDomains.map(([domain, solution]) => <div key={domain} className="px-4 sm:px-5 py-3 flex items-start justify-between gap-3">
                  <dt className="text-sm text-[#526176]">{domain}</dt><dd className="text-sm font-semibold text-right break-words min-w-0">{solution}</dd>
                </div>)}
              </dl>
            </div>
          </div>
        </section>

        <section className="mt-14 sm:mt-20 max-w-4xl">
          <h2 className="text-3xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-[#E4DFD5] border-y border-[#E4DFD5]">
            {[
              ['Does every package require a new application?', 'No. We first evaluate your current tools and records, then recommend a suitable configuration or scoped build. The 20 verticals describe professional service experiences, not 20 separately available applications.'],
              ['Can every professional have a website or marketing campaign?', 'We scope professional information and communication only where permitted by applicable professional rules. The practice must review and approve its public content and workflows.'],
              ['Are the package prices final?', 'No. The figures are indicative introductory starting fees, with recurring monthly management charges shown separately. Your written quotation will specify scope, taxes, exclusions and delivery milestones.'],
              ['Can I share client, patient or case information in the enquiry?', 'Please do not share confidential client or patient details in an initial enquiry. We will establish authorization, access, data handling and secure transfer requirements before any sensitive records are processed.'],
              ['Can I use PROFESSION360 to access government records or official approvals?', 'We support business and personal administrative organization through lawful channels. We do not impersonate officials, circumvent access controls, provide unofficial payments or guarantee approvals.']
            ].map(([question, answer]) => <details className="py-4" key={question}><summary className="font-semibold cursor-pointer">{question}</summary><p className="mt-2 text-sm leading-relaxed text-[#526176]">{answer}</p></details>)}
          </div>
        </section>

        <section className="mt-14 sm:mt-20 bg-white border border-[#E4DFD5] rounded-2xl p-6 sm:p-9 flex flex-col md:flex-row gap-5 md:items-center md:justify-between">
          <div className="max-w-2xl"><h2 className="text-2xl sm:text-3xl font-semibold">Build a better professional practice.</h2><p className="mt-2 text-[#526176] leading-relaxed">Discuss your current systems, priorities and budget. Consultation in Tamil or English, with a written scope before work starts.</p>
            <p className="mt-2 text-xs text-[#526176]">Your enquiry is prepared for review before you choose to share it on WhatsApp. Do not include confidential records.</p></div>
          <div className="flex flex-col sm:flex-row md:flex-col gap-3">
            <button type="button" onClick={() => request()} className="inline-flex items-center gap-2 justify-center rounded-full bg-[#153955] text-white px-5 py-3 font-semibold hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Discuss my practice <ArrowRight size={17} aria-hidden="true" /></button>
            <a href="#profession-selector" className="text-sm text-center font-semibold underline text-[#214E78] px-4 py-2">Choose a different profession</a>
          </div>
        </section>
      </div>
    </main>
  );
}
