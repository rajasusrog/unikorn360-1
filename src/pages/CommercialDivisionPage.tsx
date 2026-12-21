import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Code2, Globe, LayoutDashboard, ShoppingCart, Workflow, ShieldCheck, Layers } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { resolvePublicRouteMeta } from '../lib/seo';
import { getDivisionBanner } from '../data/mediaAssets';
import type { CommercialDivision, CommercialPlan } from '../data/commercialDivision';

const defaultIcons = [Globe, Layers, ShoppingCart, Workflow, Code2, LayoutDashboard];

export function CommercialDivisionPage({ division, onReview, icons = defaultIcons }: {
  division: CommercialDivision;
  onReview: (brief: string) => void;
  icons?: readonly React.ElementType[];
}) {
  const { code, slug, plans, capabilities, comparison, steps, faqs, examples } = division;
  const quoteOnly = division.pricingMode === 'quotation';
  const quoteLabel = 'By quotation';
  const initialFeeLabel = division.initialFeeLabel ?? 'setup';
  const monthlyLabel = division.optionalMonthlySupport ? 'Optional monthly support' : 'Monthly management';
  const route = '/' + slug;
  const meta = resolvePublicRouteMeta(route);
  const banner = getDivisionBanner(division.directorySlug);
  const firstPlan = plans[0];
  const TileOne = icons[0] || Globe;
  const TileTwo = icons[icons.length - 1] || Code2;
  const carousel = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(firstPlan.id);
  const [project, setProject] = useState(division.projectOptions[0]);
  const [timing, setTiming] = useState(division.timingOptions[0]);
  useEffect(() => {
    const readPackageHash = () => {
      const id = window.location.hash.slice(1);
      if (plans.some(item => item.id === id)) setSelected(id);
    };
    readPackageHash();
    window.addEventListener('hashchange', readPackageHash);
    return () => window.removeEventListener('hashchange', readPackageHash);
  }, [plans]);
  const plan = plans.find(item => item.id === selected) || plans[0];
  const request = (item?: CommercialPlan) => onReview([
    code, item ? item.name : 'Help me choose a package',
    ...(item && !quoteOnly ? [`Introductory ${initialFeeLabel}: ${item.setup}`, monthlyLabel + ': ' + item.monthly] : []),
    division.projectLabel + ': ' + project, 'Timeline: ' + timing, 'Please provide a written scoped quotation'
  ].join(' · '));
  const move = (direction: number) => {
    const container = carousel.current;
    if (!container) return;
    const first = container.querySelector('article');
    container.scrollBy({ left: direction * ((first?.getBoundingClientRect().width || 300) + 16), behavior: 'smooth' });
  };
  return (
    <main id="main-content" tabIndex={-1} className="bg-[#FAF9F6] text-[#183957] pt-8 sm:pt-12 pb-24">
      <SEOHead title={meta.title} description={meta.description} canonicalPath={route} schema={meta.schema || undefined} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#526176] mb-5">
          <a href="/" className="hover:underline">Home</a><ChevronRight size={12} aria-hidden="true" />
          <a href="/services" className="hover:underline">Services</a><ChevronRight size={12} aria-hidden="true" />
          <span aria-current="page" className="font-semibold">{code}</span>
        </nav>
        <section className="rounded-3xl overflow-hidden bg-[#0B2037] text-white border border-[#193D58]">
          <div className="grid lg:grid-cols-[1fr_1fr]">
            <div className="p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
              <p className="text-sm uppercase tracking-[.16em] text-[#EBC88B] font-semibold">UNIKORN360 / {code}</p>
              <h1 className="mt-5 text-4xl sm:text-5xl xl:text-6xl leading-[1.06] font-semibold tracking-tight">{division.headline}</h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed">{division.heroDescription}</p>
              <p lang="ta" className="mt-3 text-sm leading-relaxed text-[#EBC88B]">{division.tamilDescription}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={'#' + slug + '-packages'} className="inline-flex items-center gap-2 rounded-full bg-[#EBC88B] px-5 py-3 text-[#0B2037] font-bold hover:bg-[#F3DCA8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Explore packages <ArrowRight size={17} aria-hidden="true" /></a>
                <button type="button" onClick={() => request()} className="rounded-full border border-[#EBC88B] px-5 py-3 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Discuss my requirements</button>
              </div>
              <p className="mt-5 text-sm text-slate-300">{quoteOnly ? 'Pricing by written quotation' : <>Introductory {initialFeeLabel} from <strong className="text-white">{firstPlan.setup}</strong> · {division.optionalMonthlySupport ? 'Optional support' : 'Management'} from {firstPlan.monthly}/month</>}</p>
            </div>
            <div className="bg-[#132D47] p-4 sm:p-7 lg:p-9 flex flex-col justify-center gap-4">
              {banner && <img src={banner.src} width={banner.width} height={banner.height} alt={banner.alt} className="w-full h-auto rounded-xl border border-white/15" />}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-white/15 p-3.5"><TileOne size={20} className="text-[#EBC88B] mb-2" aria-hidden="true" /><p className="font-semibold">{division.tiles[0]}</p></div>
                <div className="rounded-xl border border-white/15 p-3.5"><TileTwo size={20} className="text-[#EBC88B] mb-2" aria-hidden="true" /><p className="font-semibold">{division.tiles[1]}</p></div>
              </div>
            </div>
          </div>
        </section>

        <section id={slug + '-packages'} className="scroll-mt-28 mt-14 sm:mt-20">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-3xl">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">{division.packagesHeading}</h2>
              <p className="mt-3 text-[#526176] leading-relaxed">Choose a package to match your business needs. {quoteOnly ? 'Each package is priced to the agreed research scope.' : division.optionalMonthlySupport ? 'One-time pricing and optional monthly support are shown separately.' : 'Introductory one-time setup and recurring monthly management are shown separately.'}</p>
            </div>
            <div className="flex gap-2 xl:hidden">
              <button onClick={() => move(-1)} type="button" aria-label="Previous package" className="rounded-full border border-[#D8DEE5] bg-white p-3 hover:border-[#A57C35] focus-visible:outline-2 focus-visible:outline-[#214E78]"><ArrowLeft size={19} aria-hidden="true" /></button>
              <button onClick={() => move(1)} type="button" aria-label="Next package" className="rounded-full border border-[#D8DEE5] bg-white p-3 hover:border-[#A57C35] focus-visible:outline-2 focus-visible:outline-[#214E78]"><ArrowRight size={19} aria-hidden="true" /></button>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Jump to a package">
            {plans.map(item => <a href={'#' + item.id} key={item.id} onClick={() => setSelected(item.id)} className="text-xs font-semibold rounded-full border border-[#D8DEE5] bg-white px-3 py-2 hover:border-[#A57C35] focus-visible:outline-2 focus-visible:outline-[#214E78]">{item.name}</a>)}
            <a href={'#' + slug + '-comparison'} className="text-xs font-semibold rounded-full px-3 py-2 text-[#214E78] underline underline-offset-2">Compare plans</a>
          </div>
          <div ref={carousel} aria-label={code + " package carousel"} className="mt-5 grid grid-flow-col auto-cols-[min(83vw,290px)] sm:auto-cols-[290px] xl:grid-flow-row xl:grid-cols-5 xl:auto-cols-auto gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 items-stretch">
            {plans.map(item => <article key={item.id} id={item.id} className="min-w-0 scroll-mt-28 snap-start rounded-2xl border border-[#D8DEE5] overflow-hidden bg-white flex flex-col shadow-sm">
              <div className="bg-[#102B46] px-4 py-5 text-white">
                <p className="text-xs text-[#EBC88B] font-semibold">{item.title}</p>
                <h3 className="mt-2 text-lg font-bold tracking-tight leading-snug">{item.name}</h3>
                {quoteOnly ? (
                  <p className="mt-5 text-xl font-bold text-[#EBC88B]">{quoteLabel}</p>
                ) : <>
                  {item.regular && <p className="mt-4 text-xs text-slate-300">Regular {initialFeeLabel}: <span className="line-through">{item.regular}</span></p>}
                  <p className={item.regular ? "mt-2 text-[11px] uppercase tracking-wider text-slate-300" : "mt-5 text-[11px] uppercase tracking-wider text-slate-300"}>Introductory {initialFeeLabel}</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight text-[#EBC88B] whitespace-nowrap">{item.setup}</p>
                  <p className="mt-2 text-sm">+ {item.monthly}/month</p>
                  <p className="text-xs text-slate-300 mt-1">{division.managementLabel}</p>
                </>}
              </div>
              <div className="p-4 flex flex-col flex-1">
                <p className="text-sm font-medium leading-relaxed">{item.outcome}</p>
                <p className="mt-3 text-xs text-[#526176] leading-relaxed"><strong>Ideal for:</strong> {item.audience}</p>
                <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#384F62]">
                  {item.inclusions.map(feature => <li key={feature} className="flex gap-2"><Check size={15} className="shrink-0 text-[#79551E] mt-0.5" aria-hidden="true" /><span>{feature}</span></li>)}
                </ul>
                <div className="mt-4 pt-3 border-t border-[#E4DFD5] text-xs leading-relaxed text-[#526176]"><strong>{quoteOnly || division.optionalMonthlySupport ? division.managementLabel : 'Monthly support'}:</strong> {item.management}</div>
                <div className="mt-auto pt-5">
                  <button type="button" onClick={() => { setSelected(item.id); request(item); }} className="w-full rounded-lg bg-[#153955] text-white font-semibold text-xs px-3 py-3 hover:bg-[#214E78] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214E78]">Request quotation</button>
                  <a href={'#' + slug + '-brief'} onClick={() => setSelected(item.id)} className="block text-center mt-2.5 text-xs font-semibold text-[#214E78] hover:underline">Discuss this package</a>
                </div>
              </div>
            </article>)}
          </div>
          <p className="mt-3 text-xs text-[#526176] leading-relaxed">{division.priceNote}</p>
        </section>

        <section id={slug + '-comparison'} className="scroll-mt-28 mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">Compare the five packages</h2>
          <p className="mt-3 text-[#526176]">Progressive capabilities, scoped to the requirements of your project.</p>
          <div className="relative overflow-x-auto mt-6 rounded-2xl border border-[#D8DEE5] bg-white">
            <table className="w-full min-w-[720px] text-sm text-left">
              <thead className="bg-[#153955] text-white"><tr><th scope="col" className="p-4">Capability</th>{plans.map(item => <th scope="col" key={item.id} className="p-3 text-center text-xs">{item.name}</th>)}</tr></thead>
              <tbody>{comparison.map((row, index) => <tr key={row.label} className={index % 2 === 0 ? 'bg-white' : 'bg-[#F5F6F7]'}><th scope="row" className="p-4 font-medium">{row.label}</th>{plans.map((item, i) => <td key={item.id} className="p-3 text-center" aria-label={row.values?.[i] === "—" ? "Not included by default" : row.values?.[i] ?? (i >= row.from ? "Within proposed scope" : "Not included by default")}>{row.values?.[i] !== undefined ? <span className="font-semibold tabular-nums">{row.values[i]}</span> : i >= row.from ? <Check size={18} className="mx-auto text-[#79551E]" aria-hidden="true" /> : <span aria-hidden="true">—</span>}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[#526176]">A check indicates a proposed capability at that level, not unlimited implementation. Confirm the specific deliverables and quantities in your quotation.</p>
        </section>

        {division.supplementarySections?.map(section => (
          <section key={section.title} className="mt-14 sm:mt-20">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">{section.title}</h2>
            <p className="mt-3 max-w-4xl text-[#526176] leading-relaxed">{section.description}</p>
            <div className={'mt-6 grid sm:grid-cols-2 gap-4 ' + (section.items.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
              {section.items.map(item => <article key={item.title} className="rounded-2xl bg-white border border-[#D8DEE5] p-5 min-w-0">
                <h3 className="font-semibold text-[#183957]">{item.title}</h3>
                {item.value && <p className="mt-3 font-bold text-[#79551E] text-base leading-snug">{item.value}</p>}
                <p className="mt-3 text-sm text-[#526176] leading-relaxed">{item.detail}</p>
              </article>)}
            </div>
          </section>
        ))}

        <section className="mt-14 sm:mt-20">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">{division.serviceHeading}</h2>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {capabilities.map((cap, i) => {
              const Icon = icons[i] || defaultIcons[i % defaultIcons.length];
              return <article key={cap.label} className="rounded-2xl p-5 bg-white border border-[#D8DEE5]">
                <Icon className="text-[#A57C35]" size={25} aria-hidden="true" /><h3 className="mt-3 font-semibold text-lg">{cap.label}</h3>
                <p className="mt-2 text-sm text-[#526176] leading-relaxed">{cap.detail}</p>
                <a href={'#' + plans[cap.level].id} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#214E78] hover:underline">Explore {plans[cap.level].name} <ArrowRight size={14} aria-hidden="true" /></a>
              </article>;
            })}
          </div>
          <a href={'/services/' + division.directorySlug} className="inline-flex items-center gap-2 mt-5 font-semibold text-[#214E78] hover:underline text-sm">Explore the detailed {division.directoryLabel} service directory <ArrowRight size={16} aria-hidden="true" /></a>
          <div className="mt-5 grid sm:grid-cols-3 gap-4">
            {examples.map(([title, detail, id]) => <div key={title} className="bg-[#F1ECE2] rounded-xl p-5"><p className="text-xs font-semibold text-[#79551E]">Example project</p><h3 className="mt-2 font-semibold">{title}</h3><p className="mt-2 text-sm text-[#526176] leading-relaxed">{detail}</p><a href={'#' + id} className="inline-block mt-3 text-xs font-semibold underline text-[#214E78]">Explore suggested package</a></div>)}
          </div>
        </section>

        <section className="mt-14 sm:mt-20 rounded-3xl bg-[#153955] text-white p-6 sm:p-9">
          <h2 className="text-2xl sm:text-3xl font-semibold">How we work</h2>
          <ol className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map(([title, detail], i) => <li key={title} className="border border-white/20 rounded-xl p-4"><p className="text-[#EBC88B] text-sm font-semibold">Step {i + 1}</p><h3 className="mt-2 font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-200">{detail}</p></li>)}
          </ol>
          <div className="mt-6 flex gap-3 border-t border-white/20 pt-5 text-sm text-slate-200"><ShieldCheck className="shrink-0 text-[#EBC88B]" size={23} aria-hidden="true" /><p>{division.safeguards}</p></div>
          <p className="mt-4 text-sm text-slate-200">{division.relatedText} <a href={division.relatedHref} className="text-[#EBC88B] underline underline-offset-2">{division.relatedLabel}</a></p>
        </section>

        <section id={slug + '-brief'} className="scroll-mt-28 mt-14 sm:mt-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 lg:gap-10 rounded-3xl border border-[#E4DFD5] bg-white p-6 sm:p-9">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">{division.briefHeading}</h2>
            <p className="mt-3 text-[#526176] leading-relaxed">{division.briefDescription} You can review the enquiry before sending.</p>
            <div className="mt-6 bg-[#F1ECE2] rounded-xl p-5">
              <p className="text-xs text-[#79551E] font-semibold">Selected package</p>
              <p className="mt-1 text-xl font-bold">{plan.name}</p>
              <p className="mt-2 text-sm">{quoteOnly ? quoteLabel : <>{plan.setup} {initialFeeLabel} · {division.optionalMonthlySupport && 'optional support '}{plan.monthly}/month</>}</p>
              <p className="mt-2 text-xs text-[#526176]">{plan.outcome}</p>
            </div>
          </div>
          <div className="grid gap-4">
            <label className="grid min-w-0 gap-2 font-semibold text-sm">Package<select value={selected} onChange={e => setSelected(e.target.value)} className="w-full min-w-0 rounded-lg border border-[#D8DEE5] bg-white p-3 font-normal">{plans.map(item => <option key={item.id} value={item.id}>{item.name} — {quoteOnly ? quoteLabel : item.setup}</option>)}</select></label>
            <label className="grid min-w-0 gap-2 font-semibold text-sm">{division.projectLabel}<select value={project} onChange={e => setProject(e.target.value)} className="w-full min-w-0 rounded-lg border border-[#D8DEE5] bg-white p-3 font-normal">{division.projectOptions.map(item => <option key={item}>{item}</option>)}</select></label>
            <label className="grid min-w-0 gap-2 font-semibold text-sm">Preferred timeline<select value={timing} onChange={e => setTiming(e.target.value)} className="w-full min-w-0 rounded-lg border border-[#D8DEE5] bg-white p-3 font-normal">{division.timingOptions.map(item => <option key={item}>{item}</option>)}</select></label>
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
