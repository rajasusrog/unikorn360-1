import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Code2, Globe, LayoutDashboard, ShoppingCart, Workflow, ShieldCheck, Layers } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { resolvePublicRouteMeta } from '../lib/seo';
import { getDivisionBanner } from '../data/mediaAssets';
import { BUILD360_PLANS, BUILD360_CAPABILITIES, BUILD360_COMPARISON, Build360Plan } from '../data/build360';

const icons = [Globe, Layers, ShoppingCart, Workflow, Code2, LayoutDashboard];
const steps = [
  ['Understand', 'Discuss your business, current tools, priorities and desired outcomes.'],
  ['Define', 'Confirm the plan, deliverables, integrations, limits, timeline and costs in writing.'],
  ['Build', 'Design, implement and review the agreed website or application with you.'],
  ['Launch & support', 'Validate the deliverables, deploy, provide handover and begin agreed management.']
];
const examples = [
  ['Local service business', 'A professional website, service showcase and a direct enquiry channel.', 'basic'],
  ['Retail or distribution team', 'A product catalogue, ordering workflow and customer enquiry management.', 'premium'],
  ['Multi-team enterprise', 'A custom operations portal with role-based workflows and reporting.', 'ultra']
];
const faqs = [
  ['What does the setup price cover?', 'The listed setup price is the introductory starting price for the selected package. The agreed deliverables, limits, timeline, payment terms and acceptance criteria will be set out in the quotation.'],
  ['What is included in monthly management?', 'Recurring management covers the agreed maintenance and support scope for your plan. Content quantities, response times and monitoring frequency will be specified in the proposal.'],
  ['Are hosting, domains and software subscriptions included?', 'GST, domain registrations, hosting, paid themes, licences, payment gateway fees, WhatsApp or AI usage and other third-party costs are separate unless explicitly included in your written quote.'],
  ['Can we integrate existing software?', 'Yes, integrations will be assessed for technical feasibility, authorized access, provider terms and cost. The final scope may be adjusted to suit your existing systems.'],
  ['Can I upgrade my package later?', 'Yes. We will review what already exists and quote only the agreed additional scope and management changes.'],
  ['Does every product come with every package?', 'No. Product access, integration availability, usage limits and promotional periods are confirmed separately in writing. Only validated, applicable capabilities are included in your engagement.'],
  ['When will my website or platform be ready?', 'Delivery depends on scope, content readiness, approvals, integrations and testing. You will receive a proposed schedule before work starts.']
];

export function BuildPage({ onReview }: { onReview: (brief: string) => void }) {
  const meta = resolvePublicRouteMeta('/build360');
  const banner = getDivisionBanner('websites-software');
  const carousel = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState('basic');
  const [project, setProject] = useState('New website or digital presence');
  const [timing, setTiming] = useState('Discuss timeline');
  useEffect(() => {
    const readPackageHash = () => {
      const id = window.location.hash.slice(1);
      if (BUILD360_PLANS.some(item => item.id === id)) setSelected(id);
    };
    readPackageHash();
    window.addEventListener('hashchange', readPackageHash);
    return () => window.removeEventListener('hashchange', readPackageHash);
  }, []);
  const plan = BUILD360_PLANS.find(item => item.id === selected) || BUILD360_PLANS[0];
  const request = (item?: Build360Plan) => onReview([
    'BUILD360', item ? item.name : 'Help me choose a package',
    ...(item ? ['Introductory setup: ' + item.setup, 'Monthly management: ' + item.monthly] : []),
    'Project: ' + project, 'Timeline: ' + timing, 'Please provide a written scoped quotation'
  ].join(' · '));
  const move = (direction: number) => {
    const container = carousel.current;
    if (!container) return;
    const first = container.querySelector('article');
    container.scrollBy({ left: direction * ((first?.getBoundingClientRect().width || 300) + 16), behavior: 'smooth' });
  };
  return (
    <main id="main-content" tabIndex={-1} className="bg-[#FAF9F6] text-[#183957] pt-8 sm:pt-12 pb-24">
      <SEOHead title={meta.title} description={meta.description} canonicalPath="/build360" schema={meta.schema || undefined} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#526176] mb-5">
          <a href="/" className="hover:underline">Home</a><ChevronRight size={12} aria-hidden="true" />
          <a href="/services" className="hover:underline">Services</a><ChevronRight size={12} aria-hidden="true" />
          <span aria-current="page" className="font-semibold">BUILD360</span>
        </nav>
        <section className="rounded-3xl overflow-hidden bg-[#0B2037] text-white border border-[#193D58]">
          <div className="grid lg:grid-cols-[1fr_1fr]">
            <div className="p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
              <p className="text-sm uppercase tracking-[.16em] text-[#EBC88B] font-semibold">UNIKORN360 / BUILD360</p>
              <h1 className="mt-5 text-4xl sm:text-5xl xl:text-6xl leading-[1.06] font-semibold tracking-tight">Build your digital business.</h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed">From a professional website to a connected enterprise platform — choose the right level of design, software and digital infrastructure for your business.</p>
              <p lang="ta" className="mt-3 text-sm leading-relaxed text-[#EBC88B]">உங்கள் தொழிலுக்கான இணையதளம், மென்பொருள் மற்றும் டிஜிட்டல் கட்டமைப்பு — ஒரே இடத்தில்.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#build-packages" className="inline-flex items-center gap-2 rounded-full bg-[#EBC88B] px-5 py-3 text-[#0B2037] font-bold hover:bg-[#F3DCA8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Explore packages <ArrowRight size={17} aria-hidden="true" /></a>
                <button type="button" onClick={() => request()} className="rounded-full border border-[#EBC88B] px-5 py-3 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Discuss my project</button>
              </div>
              <p className="mt-5 text-sm text-slate-300">Introductory setup from <strong className="text-white">₹14,999</strong> · Management from ₹1,999/month</p>
            </div>
            <div className="bg-[#132D47] p-4 sm:p-7 lg:p-9 flex flex-col justify-center gap-4">
              {banner && <img src={banner.src} width={banner.width} height={banner.height} alt={banner.alt} className="w-full h-auto rounded-xl border border-white/15" />}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/15 p-3.5"><Globe size={20} className="text-[#EBC88B] mb-2" aria-hidden="true" /><p className="font-semibold">Websites & stores</p></div>
                <div className="rounded-xl border border-white/15 p-3.5"><Code2 size={20} className="text-[#EBC88B] mb-2" aria-hidden="true" /><p className="font-semibold">Applications & systems</p></div>
              </div>
            </div>
          </div>
        </section>

        <section id="build-packages" className="scroll-mt-28 mt-14 sm:mt-20">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-3xl">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Five ways to build your business</h2>
              <p className="mt-3 text-[#526176] leading-relaxed">Choose a package to match your business needs. Introductory one-time setup and recurring monthly management are shown separately.</p>
            </div>
            <div className="flex gap-2 xl:hidden">
              <button onClick={() => move(-1)} type="button" aria-label="Previous package" className="rounded-full border border-[#D8DEE5] bg-white p-3 hover:border-[#A57C35] focus-visible:outline-2 focus-visible:outline-[#214E78]"><ArrowLeft size={19} aria-hidden="true" /></button>
              <button onClick={() => move(1)} type="button" aria-label="Next package" className="rounded-full border border-[#D8DEE5] bg-white p-3 hover:border-[#A57C35] focus-visible:outline-2 focus-visible:outline-[#214E78]"><ArrowRight size={19} aria-hidden="true" /></button>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Jump to a package">
            {BUILD360_PLANS.map(item => <a href={'#' + item.id} key={item.id} onClick={() => setSelected(item.id)} className="text-xs font-semibold rounded-full border border-[#D8DEE5] bg-white px-3 py-2 hover:border-[#A57C35] focus-visible:outline-2 focus-visible:outline-[#214E78]">{item.name}</a>)}
            <a href="#build-comparison" className="text-xs font-semibold rounded-full px-3 py-2 text-[#214E78] underline underline-offset-2">Compare plans</a>
          </div>
          <div ref={carousel} aria-label="BUILD360 package carousel" className="mt-5 grid grid-flow-col auto-cols-[min(83vw,290px)] sm:auto-cols-[290px] xl:grid-flow-row xl:grid-cols-5 xl:auto-cols-auto gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 items-stretch">
            {BUILD360_PLANS.map(item => <article key={item.id} id={item.id} className="min-w-0 scroll-mt-28 snap-start rounded-2xl border border-[#D8DEE5] overflow-hidden bg-white flex flex-col shadow-sm">
              <div className="bg-[#102B46] px-4 py-5 text-white">
                <p className="text-xs text-[#EBC88B] font-semibold">{item.title}</p>
                <h3 className="mt-2 text-xl font-bold tracking-tight">{item.name}</h3>
                <p className="mt-5 text-[11px] uppercase tracking-wider text-slate-300">Introductory setup</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[#EBC88B] whitespace-nowrap">{item.setup}</p>
                <p className="mt-2 text-sm">+ {item.monthly}/month</p>
                <p className="text-xs text-slate-300 mt-1">Management</p>
              </div>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-sm font-medium leading-relaxed">{item.outcome}</p>
                <p className="mt-3 text-xs text-[#526176] leading-relaxed"><strong>Ideal for:</strong> {item.audience}</p>
                <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#384F62]">
                  {item.inclusions.map(feature => <li key={feature} className="flex gap-2"><Check size={15} className="shrink-0 text-[#79551E] mt-0.5" aria-hidden="true" /><span>{feature}</span></li>)}
                </ul>
                <div className="mt-4 pt-3 border-t border-[#E4DFD5] text-xs leading-relaxed text-[#526176]"><strong>Monthly support:</strong> {item.management}</div>
                <div className="mt-auto pt-5">
                  <button type="button" onClick={() => { setSelected(item.id); request(item); }} className="w-full rounded-lg bg-[#153955] text-white font-semibold text-xs px-3 py-3 hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Request quotation</button>
                  <a href="#build-brief" onClick={() => setSelected(item.id)} className="block text-center mt-2.5 text-xs font-semibold text-[#214E78] hover:underline">Discuss this package</a>
                </div>
              </div>
            </article>)}
          </div>
          <p className="mt-3 text-xs text-[#526176] leading-relaxed">Prices are introductory and subject to written scope. GST and third-party costs are separate unless explicitly included. Package quantities, support levels, software availability and implementation schedules are confirmed in your quotation.</p>
        </section>

        <section id="build-comparison" className="scroll-mt-28 mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Compare the five packages</h2>
          <p className="mt-3 text-[#526176]">Progressive capabilities, scoped to the requirements of your project.</p>
          <div className="relative overflow-x-auto mt-6 rounded-2xl border border-[#D8DEE5] bg-white">
            <table className="w-full min-w-[720px] text-sm text-left">
              <thead className="bg-[#153955] text-white"><tr><th scope="col" className="p-4">Capability</th>{BUILD360_PLANS.map(item => <th scope="col" key={item.id} className="p-3 text-center text-xs">{item.name}</th>)}</tr></thead>
              <tbody>{BUILD360_COMPARISON.map((row, index) => <tr key={row.label} className={index % 2 === 0 ? 'bg-white' : 'bg-[#F5F6F7]'}><th scope="row" className="p-4 font-medium">{row.label}</th>{BUILD360_PLANS.map((item, i) => <td key={item.id} className="p-3 text-center" aria-label={i >= row.from ? "Within proposed scope" : "Not included by default"}>{i >= row.from ? <Check size={18} className="mx-auto text-[#79551E]" aria-hidden="true" /> : <span aria-hidden="true">—</span>}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#526176]">A check indicates a proposed capability at that level, not unlimited implementation. Confirm the specific deliverables and quantities in your quotation.</p>
        </section>

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">What can we build?</h2>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BUILD360_CAPABILITIES.map((cap, i) => {
              const Icon = icons[i];
              return <article key={cap.label} className="rounded-2xl p-5 bg-white border border-[#D8DEE5]">
                <Icon className="text-[#A57C35]" size={25} aria-hidden="true" /><h3 className="mt-3 font-semibold text-lg">{cap.label}</h3>
                <p className="mt-2 text-sm text-[#526176] leading-relaxed">{cap.detail}</p>
                <a href={'#' + BUILD360_PLANS[cap.level].id} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#214E78] hover:underline">Explore {BUILD360_PLANS[cap.level].name} <ArrowRight size={14} aria-hidden="true" /></a>
              </article>;
            })}
          </div>
          <a href="/services/websites-software" className="inline-flex items-center gap-2 mt-5 font-semibold text-[#214E78] hover:underline text-sm">Explore the detailed Websites & Software service directory <ArrowRight size={16} aria-hidden="true" /></a>
          <div className="mt-5 grid sm:grid-cols-3 gap-4">
            {examples.map(([title, detail, id]) => <div key={title} className="bg-[#F1ECE2] rounded-xl p-5"><p className="text-xs font-semibold text-[#79551E]">Example project</p><h3 className="mt-2 font-semibold">{title}</h3><p className="mt-2 text-sm text-[#526176] leading-relaxed">{detail}</p><a href={'#' + id} className="inline-block mt-3 text-xs font-semibold underline text-[#214E78]">Explore suggested package</a></div>)}
          </div>
        </section>

        <section className="mt-14 sm:mt-20 rounded-3xl bg-[#153955] text-white p-6 sm:p-9">
          <h2 className="text-2xl sm:text-3xl font-semibold">How we work</h2>
          <ol className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map(([title, detail], i) => <li key={title} className="border border-white/20 rounded-xl p-4"><p className="text-[#EBC88B] text-sm font-semibold">Step {i + 1}</p><h3 className="mt-2 font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-200">{detail}</p></li>)}
          </ol>
          <div className="mt-6 flex gap-3 border-t border-white/20 pt-5 text-sm text-slate-200"><ShieldCheck className="shrink-0 text-[#EBC88B]" size={23} aria-hidden="true" /><p>We agree on deliverables, usage limits, ownership, data handling, third-party costs and support terms before starting. Security and testing are scoped to the system.</p></div>
          <p className="mt-4 text-sm text-slate-200">Explore our <a href="/products" className="text-[#EBC88B] underline underline-offset-2">software products</a> and <a href="/solutions" className="text-[#EBC88B] underline underline-offset-2">business solution examples</a> for possible integrations. Product readiness and availability are confirmed during scope assessment.</p>
        </section>

        <section id="build-brief" className="scroll-mt-28 mt-14 sm:mt-20 grid lg:grid-cols-[1fr_1.1fr] gap-6 lg:gap-10 rounded-3xl border border-[#E4DFD5] bg-white p-6 sm:p-9">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Let's discuss your project.</h2>
            <p className="mt-3 text-[#526176] leading-relaxed">Select the package and project type that best match your business. We will use these choices to prepare your enquiry; you can review it before sending.</p>
            <div className="mt-6 bg-[#F1ECE2] rounded-xl p-5">
              <p className="text-xs text-[#79551E] font-semibold">Selected package</p>
              <p className="mt-1 text-xl font-bold">{plan.name}</p>
              <p className="mt-2 text-sm">{plan.setup} setup · {plan.monthly}/month</p>
              <p className="mt-2 text-xs text-[#526176]">{plan.outcome}</p>
            </div>
          </div>
          <div className="grid gap-4">
            <label className="grid gap-2 font-semibold text-sm">Package<select value={selected} onChange={e => setSelected(e.target.value)} className="rounded-lg border border-[#D8DEE5] bg-white p-3 font-normal">{BUILD360_PLANS.map(item => <option key={item.id} value={item.id}>{item.name} — {item.setup}</option>)}</select></label>
            <label className="grid gap-2 font-semibold text-sm">Project type<select value={project} onChange={e => setProject(e.target.value)} className="rounded-lg border border-[#D8DEE5] bg-white p-3 font-normal">{['New website or digital presence', 'Redesign or upgrade an existing website', 'E-commerce or online ordering', 'Custom business software', 'Integration or automation', 'Enterprise platform or multi-team system', 'Help identify the right solution'].map(item => <option key={item}>{item}</option>)}</select></label>
            <label className="grid gap-2 font-semibold text-sm">Preferred timeline<select value={timing} onChange={e => setTiming(e.target.value)} className="rounded-lg border border-[#D8DEE5] bg-white p-3 font-normal">{['Discuss timeline', 'As soon as feasible', 'Within 30 days', 'Within 90 days', 'Planning for later'].map(item => <option key={item}>{item}</option>)}</select></label>
            <button type="button" onClick={() => request(plan)} className="rounded-lg bg-[#153955] px-5 py-3.5 font-bold text-white hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Request a scoped quotation <ArrowRight size={17} className="inline ml-1" aria-hidden="true" /></button>
          </div>
        </section>

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="mt-5 space-y-3">
            {faqs.map(([q, a]) => <details key={q} className="rounded-xl border border-[#D8DEE5] bg-white px-5 py-4"><summary className="cursor-pointer font-semibold text-sm">{q}</summary><p className="mt-3 text-sm leading-relaxed text-[#526176]">{a}</p></details>)}
          </div>
        </section>
      </div>
    </main>
  );
}
