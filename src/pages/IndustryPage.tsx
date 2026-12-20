import React, { useState } from 'react';
import {
  ArrowRight, BarChart3, Building2, Check, ClipboardCheck, Droplets,
  Factory, FileCheck2, Globe, HardHat, ShieldCheck, Workflow
} from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { resolvePublicRouteMeta } from '../lib/seo';

const capabilities = [
  { title: 'Compliance & documentation', icon: FileCheck2, description: 'Bring permits, consents, renewal dates, inspection records and correspondence into one organized register.', deliverable: 'Document index, renewal calendar and evidence checklist' },
  { title: 'Recovery & corrective action', icon: ClipboardCheck, description: 'Translate documented requirements into an action register, with owners, deadlines and supporting records for management review.', deliverable: 'Gap register, action plan and readiness tracker' },
  { title: 'Environmental data & utilities', icon: Droplets, description: 'Organize authorized laboratory reports, ETP/CETP records, water and energy logs into useful dashboards. Technical verification stays with qualified specialists.', deliverable: 'Data dashboard and exception log' },
  { title: 'Factory operations & productivity', icon: Factory, description: 'Track purchase orders, raw materials, batches, production, maintenance, workforce and dispatch in practical digital workflows.', deliverable: 'Process map and scoped operations system' },
  { title: 'Quality, buyers & market access', icon: Globe, description: 'Improve product catalogues, quotations, quality documentation, buyer follow-ups and B2B digital presence.', deliverable: 'Buyer enquiry workflow and traceable business records' },
  { title: 'Data security & management reporting', icon: ShieldCheck, description: 'Set up appropriate access controls, backups, approval workflows and reporting for the factory’s own business information.', deliverable: 'Access and backup plan, management dashboard' }
];

const packages = [
  { name: 'ASSESS360', price: '₹4,999', purpose: 'Understand where to start', items: ['Business and process discovery', 'Existing document and systems inventory', 'Prioritized improvement roadmap'] },
  { name: 'COMPLIANCE360', price: '₹9,999', purpose: 'Organize compliance administration', items: ['Structured document register', 'Renewal and task reminders', 'Evidence and follow-up checklist'] },
  { name: 'RECOVERY360', price: '₹24,999', purpose: 'Coordinate corrective-action work', items: ['Gap and responsibility tracker', 'Evidence and progress workspace', 'Management readiness summary'] },
  { name: 'MODERNIZE360', price: '₹49,999+', purpose: 'Digitize the factory’s workflows', items: ['Scoped production or inventory module', 'Business data and approval workflows', 'Management dashboard and training'] },
  { name: 'ENTERPRISE360', price: 'Custom quote', purpose: 'Integrate larger or multi-unit needs', items: ['Multi-site discovery and architecture', 'Integration roadmap and access roles', 'Phased implementation proposal'] }
];

const stages = ['Operating normally', 'Improvement or audit preparation', 'Temporarily paused / recovery planning', 'New unit or expansion', 'Not sure yet'];
const sectors = ['Not selected / discuss during consultation', 'Leather / tannery', 'Leather goods / footwear', 'Textiles / garments', 'Engineering / manufacturing', 'Other industrial business'];

const steps = [
  ['Discover', 'Understand the unit, existing systems and authorized records.'],
  ['Assess', 'Agree on gaps, priorities and specialist dependencies.'],
  ['Implement', 'Build only the documented workflows and tools in scope.'],
  ['Review', 'Track ownership, evidence and progress with management.']
];

type IndustryPageProps = { onReview: (brief: string) => void };

export function IndustryPage({ onReview }: IndustryPageProps) {
  const [sector, setSector] = useState(sectors[0]);
  const [stage, setStage] = useState(stages[stages.length - 1]);
  const [selected, setSelected] = useState<string[]>([]);
  const meta = resolvePublicRouteMeta('/industry360');

  const requestReview = (plan?: string) => {
    const topics = selected.length ? selected.join(', ') : 'Help me identify priorities';
    onReview(['INDUSTRY360', sector, stage, topics, plan ? 'Package: ' + plan : 'Request a scoped consultation'].join(' · '));
  };
  const toggle = (title: string) => setSelected(prev => prev.includes(title) ? prev.filter(item => item !== title) : [...prev, title]);

  return (
    <main className="bg-[#FAF9F6] text-[#183957] pt-28 pb-24">
      <SEOHead title={meta.title} description={meta.description} canonicalPath="/industry360"
        schema={meta.schema || undefined} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#526176] mb-5 flex flex-wrap items-center gap-2">
          <a className="hover:underline" href="/">Home</a><span aria-hidden="true">/</span>
          <a className="hover:underline" href="/services">Services</a><span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-[#183957]">INDUSTRY360</span>
        </nav>

        <section className="relative overflow-hidden rounded-3xl bg-[#153955] text-white p-6 sm:p-10 lg:p-14">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-[#214E78]/60 to-transparent pointer-events-none" />
          <div className="relative grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.20em] text-[#EBC88B]">UNIKORN360 / INDUSTRY360</p>
              <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08]">Stronger factories.<br />Better business systems.</h1>
              <p className="mt-5 text-base sm:text-lg max-w-2xl text-slate-200 leading-relaxed">
                Practical industrial technology, documentation support and modernization for leather, manufacturing and other industrial businesses.
              </p>
              <p lang="ta" className="mt-3 text-sm text-[#EBC88B] leading-relaxed">தொழிற்சாலை ஆவணங்கள், செயல்பாடுகள் மற்றும் டிஜிட்டல் மேம்பாட்டுக்கான தொழில்நுட்ப உதவி.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#industry-assessment" className="inline-flex items-center gap-2 justify-center rounded-full bg-[#EBC88B] px-5 py-3 text-[#153955] font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Build my assessment brief <ArrowRight size={17} aria-hidden="true" /></a>
                <a href="#industry-services" className="inline-flex items-center justify-center rounded-full border border-white/40 px-5 py-3 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Explore services</a>
              </div>
              <p className="mt-5 text-xs text-slate-300 leading-relaxed">Based in Vaniyambadi · Consultations in Tamil or English · Written, scoped proposals</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-[#0B2942] p-5 sm:p-7">
              <div className="flex items-center gap-3 pb-5 border-b border-white/15">
                <div className="rounded-xl bg-white/10 p-3 text-[#EBC88B]"><Building2 size={28} aria-hidden="true" /></div>
                <div><p className="font-semibold text-lg">Industrial assessment</p><p className="text-xs text-slate-300">What we help you organize</p></div>
              </div>
              <div className="space-y-4 mt-5">
                {[
                  { icon: FileCheck2, title: 'Documentation', detail: 'Records, renewals and evidence' },
                  { icon: ClipboardCheck, title: 'Corrective actions', detail: 'Responsibilities and progress' },
                  { icon: BarChart3, title: 'Operations', detail: 'Useful records and dashboards' },
                  { icon: Workflow, title: 'Modernization', detail: 'Digital processes and systems' }
                ].map(({ icon: TileIcon, title, detail }) => {
                  return <div key={title} className="flex items-start gap-3">
                    <TileIcon className="mt-0.5 shrink-0 text-[#EBC88B]" size={20} aria-hidden="true" />
                    <div><p className="font-semibold text-sm">{title}</p><p className="text-xs text-slate-300 mt-1">{detail}</p></div>
                  </div>;
                })}
              </div>
              <p className="mt-6 rounded-lg bg-white/5 px-4 py-3 text-xs text-slate-200 leading-relaxed">A technology and business support service, not a regulatory approval or certification service.</p>
            </div>
          </div>
        </section>

        <section id="industry-services" className="scroll-mt-28 mt-14 sm:mt-20">
          <div className="max-w-3xl">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">What we can help your factory do</h2>
            <p className="mt-3 text-[#526176] leading-relaxed">Choose the areas that need attention. Each engagement is scoped around your existing records, business requirements and budget.</p>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map(({ title, icon: Icon, description, deliverable }) => {
              const active = selected.includes(title);
              return <button type="button" key={title} aria-pressed={active} onClick={() => toggle(title)}
                className={'flex flex-col text-left h-full p-5 sm:p-6 rounded-2xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78] ' + (active ? 'bg-[#EDF4F9] border-[#214E78] ring-1 ring-[#214E78]' : 'bg-white border-[#E4DFD5] hover:border-[#A57C35]')}>
                <div className="flex items-center justify-between w-full mb-4">
                  <span className="rounded-lg p-2.5 bg-[#EDF1F4] text-[#214E78]"><Icon size={24} aria-hidden="true" /></span>
                  <span className={'grid place-items-center w-6 h-6 rounded border ' + (active ? 'bg-[#214E78] border-[#214E78] text-white' : 'border-[#B6C0C9] text-transparent')}><Check size={15} aria-hidden="true" /></span>
                </div>
                <h3 className="text-lg font-semibold leading-snug">{title}</h3>
                <p className="mt-2 text-sm text-[#526176] leading-relaxed flex-1">{description}</p>
                <div className="mt-5 pt-4 border-t border-[#E4DFD5] w-full">
                  <p className="text-xs font-semibold text-[#79551E]">Typical deliverable</p><p className="mt-1 text-sm font-medium">{deliverable}</p>
                </div>
              </button>;
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p aria-live="polite" className="text-[#526176]">{selected.length ? selected.length + ' service area(s) selected for your brief.' : 'Select one or more service areas to include in your enquiry.'}</p>
            <a href="#industry-assessment" className="inline-flex items-center gap-2 font-semibold text-[#214E78] hover:underline">Continue to assessment <ArrowRight size={15} aria-hidden="true" /></a>
          </div>
        </section>

        <section className="mt-14 sm:mt-20 rounded-2xl border border-[#E4DFD5] bg-white p-6 sm:p-9">
          <div className="flex items-start gap-3">
            <HardHat className="text-[#A57C35] shrink-0 mt-1" size={26} aria-hidden="true" />
            <div><h2 className="text-2xl sm:text-3xl font-semibold">Support for industrial recovery</h2>
              <p className="mt-2 leading-relaxed text-[#526176]">For a unit preparing to address documented compliance gaps or restore operations, we help management organize the records, responsibilities, technical dependencies and progress needed for a transparent review.</p></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-5 mt-6">
            <div className="rounded-xl bg-[#F3F6F8] p-5">
              <h3 className="font-semibold">Our role</h3><ul className="mt-3 space-y-2.5 text-sm text-[#526176]">
                {['Organize business-owned records and authorized data.', 'Track actions assigned by management and qualified specialists.', 'Prepare a clear evidence index and internal status report.'].map(item => <li key={item} className="flex gap-2"><Check size={16} className="shrink-0 mt-0.5 text-[#214E78]" aria-hidden="true" />{item}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-[#FAF6EE] p-5">
              <h3 className="font-semibold">Specialist & statutory responsibilities</h3><p className="mt-3 text-sm leading-relaxed text-[#526176]">Laboratory testing, environmental engineering, legal advice, statutory certification and official permissions must be handled by appropriately qualified professionals and authorities. We do not promise approvals, clearance, reopening or electricity reconnection.</p>
            </div>
          </div>
        </section>

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Choose a starting point</h2>
          <p className="mt-3 text-[#526176] leading-relaxed max-w-3xl">Indicative professional service fees for an initial, defined scope. We confirm deliverables, applicable taxes and costs in a written quotation before work starts.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map(plan => <article key={plan.name} className="rounded-2xl border border-[#E4DFD5] bg-white p-6 flex flex-col">
              <h3 className="font-bold text-xs tracking-wider text-[#79551E]">{plan.name}</h3>
              <p className="mt-2 text-xl font-semibold">{plan.purpose}</p>
              <p className="mt-4 text-2xl font-semibold">{plan.price !== 'Custom quote' && <span className="block text-xs font-normal text-[#526176] mb-1">Starting at</span>}{plan.price}</p>
              <ul className="space-y-2.5 mt-5 mb-6 flex-1 text-sm text-[#526176]">{plan.items.map(item => <li key={item} className="flex items-start gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[#214E78]" aria-hidden="true" />{item}</li>)}</ul>
              <button type="button" onClick={() => requestReview(plan.name)} className="rounded-lg border border-[#214E78] text-[#214E78] font-semibold px-4 py-3 text-sm hover:bg-[#214E78] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Discuss {plan.name}</button>
            </article>)}
          </div>
          <p className="mt-4 text-xs text-[#526176] leading-relaxed">Hardware, sensors, third-party software, laboratory fees, licensed specialist fees and government charges are excluded unless explicitly quoted. No service fee is linked to obtaining a regulatory outcome.</p>
        </section>

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl font-semibold tracking-tight">How we work</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
            {steps.map(([title, detail], i) => <div key={title} className="border-t-2 border-[#A57C35] pt-4"><h3 className="font-semibold text-lg">{i + 1}. {title}</h3><p className="mt-2 text-sm text-[#526176] leading-relaxed">{detail}</p></div>)}
          </div>
        </section>

        <section id="industry-assessment" className="scroll-mt-28 mt-14 sm:mt-20 rounded-3xl bg-[#153955] p-6 sm:p-10 text-white">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:items-start">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Let’s understand your business.</h2>
              <p className="mt-4 text-slate-200 leading-relaxed">Build a short enquiry brief, then review it in the existing UNIKORN360 consultation form before sharing it on WhatsApp.</p>
              <p lang="ta" className="mt-4 text-[#EBC88B] text-sm leading-relaxed">உங்கள் தொழிற்சாலையின் தேவைகளைப் பகிருங்கள். தமிழ் அல்லது ஆங்கிலத்தில் ஆலோசனை பெறலாம்.</p>
              <p className="mt-5 text-xs text-slate-300 leading-relaxed">Please do not share confidential documents, laboratory results or employee information in your initial enquiry. We can discuss an authorized, secure handover after agreeing on the scope.</p>
            </div>
            <div className="rounded-2xl bg-white text-[#183957] p-5 sm:p-7 space-y-5">
              <div><label htmlFor="industry-sector" className="block text-sm font-semibold mb-2">Business sector</label>
                <select id="industry-sector" value={sector} onChange={e => setSector(e.target.value)} className="w-full rounded-lg border border-[#C7D0D9] bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">
                  {sectors.map(item => <option key={item}>{item}</option>)}
                </select></div>
              <div><label htmlFor="industry-stage" className="block text-sm font-semibold mb-2">Current situation</label>
                <select id="industry-stage" value={stage} onChange={e => setStage(e.target.value)} className="w-full rounded-lg border border-[#C7D0D9] bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-[#214E78]">
                  {stages.map(item => <option key={item}>{item}</option>)}
                </select></div>
              <div className="rounded-lg bg-[#F3F6F8] p-4 text-sm">
                <p className="font-semibold">Selected service areas</p>
                {selected.length ? <ul className="mt-2 space-y-1 text-[#526176]">{selected.map(item => <li key={item} className="flex gap-2 justify-between items-start"><span>{item}</span><button type="button" onClick={() => toggle(item)} className="text-[#214E78] underline text-xs focus-visible:outline-2" aria-label={'Remove ' + item}>Remove</button></li>)}</ul> : <p className="mt-2 text-[#526176]">Not selected yet. We can help you identify priorities.</p>}
                <a href="#industry-services" className="inline-block text-xs font-semibold text-[#214E78] underline mt-3">Edit service areas</a>
              </div>
              <button type="button" onClick={() => requestReview()} className="w-full rounded-xl px-4 py-3.5 bg-[#153955] text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Review my consultation brief <ArrowRight size={18} aria-hidden="true" /></button>
              <p className="text-xs text-[#526176]">Nothing is sent until you choose to share your prepared enquiry.</p>
            </div>
          </div>
        </section>

        <section className="mt-14 sm:mt-20 max-w-4xl">
          <h2 className="text-3xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-[#E4DFD5] border-y border-[#E4DFD5]">
            {[
              ['Can you get our factory reopened?', 'No. Only the competent authorities can decide permissions and reopening. We can support records, action tracking and preparation for authorized review.'],
              ['Do we need to buy new software?', 'Not necessarily. We first assess existing spreadsheets, systems and records. We reuse suitable tools and propose new software only when it justifies the cost.'],
              ['Can you help a functioning factory, not only a paused unit?', 'Yes. We support day-to-day operations, quality records, workforce workflows, business reporting, buyer communication and modernization.'],
              ['Will our factory data remain private?', 'We work with authorized business representatives and agree the access, purpose and handling of information in the project scope. Please do not upload sensitive records in an initial enquiry.']
            ].map(([question, answer]) => <details key={question} className="py-4"><summary className="font-semibold cursor-pointer">{question}</summary><p className="mt-2 leading-relaxed text-sm text-[#526176]">{answer}</p></details>)}
          </div>
        </section>
      </div>
    </main>
  );
}
