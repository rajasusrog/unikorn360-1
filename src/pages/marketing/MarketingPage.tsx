import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';

import { divisions, plans, setup, extras, range } from './catalogue';

import { MarketingAssessment } from './MarketingAssessment';

const services = [
  ['Brand', 'Make my business easier to understand', 'Clarify your promise, proof and positioning. Start with a message guide your sales team can use.'],
  ['Content', 'Create social posts and videos', 'Turn recurring buyer questions into a monthly calendar, short video scripts and channel-specific posts.'],
  ['Growth', 'Get more customer enquiries', 'Connect local search, landing pages and paid campaigns to quotes and confirmed sales.'],
  ['Intelligence', 'Find out what’s working', 'Compare customer feedback, competitors and acquisition costs in a monthly decision report.'],
  ['AI & Automation', 'Follow up with enquiries faster', 'Map enquiry routing, reminders and draft replies. Keep prices and customer commitments under human review.']
];

export function MarketingPage({ onReview, onNavigate }: {
  onReview: (brief: string) => void;
  onNavigate: (path: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [language, setLanguage] = useState('Tamil and English');
  const [query, search] = useState('');
  const [topics, pick] = useState<string[]>([]);
  const [basket, update] = useState<string[]>([]);
  const [plan, choose] = useState('');
  const toggle = (list: string[], name: string) => list.includes(name) ? list.filter(x=>x!==name) : [...list,name];
  const monthly = plan ? plans.filter(x=>x[0]===plan) : extras.filter(x=>basket.includes(x[0]));
  const once = setup.filter(x=>basket.includes(x[0]));
  const brief = ['Marketing360', selected.join(', '), topics.map(t=>topics.length > 8 ? t.slice(0,3) : t).join(', '),
    ...[monthly, once].map((group,i)=>group.length ? (i?'Setup: ':'Monthly: ')+group.map(x=>x[0]).join(', ')+' ('+range(group)+')':''),
    !monthly.length && !once.length ? 'Help me choose a package' : '', language].filter(Boolean).join(' · ');
  const filter = query.trim().toLowerCase();
  const results = divisions.map(d=>({...d,items:d.items.filter(t=>(d.name+' '+t).toLowerCase().includes(filter))})).filter(d=>d.items.length);
  const cards = (offers: typeof plans) => <div className="grid sm:grid-cols-2 gap-3 mt-4">{offers.map(item=>{
    const [name,,,description] = item;
    const active = plan===name || basket.includes(name);
    return <button type="button" key={name} aria-pressed={active} onClick={()=>{
      if(plans.includes(item)){
        choose(active?'':name);
        update(basket.filter(x=>setup.some(y=>y[0]===x)));
      } else {
        if(offers===extras) choose('');
        update(toggle(basket,name));
      }
    }} className={'text-left border rounded-xl p-4 '+(active?'bg-[#153955] text-white':'bg-white hover:border-[#A57C35]')}>
      <span className="block font-semibold">{active?'✓ ':''}{name}</span>
      <span className="block text-sm my-2">{range([item])}</span>
      <span className="block text-sm opacity-90">{description}</span>
    </button>;
  })}</div>;
  return (
    <main className="bg-[#FAF9F6] text-[#183957] pt-28 pb-24">
      <SEOHead title="Marketing360 | UNIKORN360 Business Intelligence" canonicalPath="/marketing"
        description="Explore brand, content, growth, research and automation services. Build a marketing brief for your business in Tamil Nadu." />
      <div className="max-w-6xl mx-auto px-5 md:px-10">
        <section className="rounded-3xl bg-[#153955] text-white p-7 md:p-14">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#EBC88B]">UNIKORN360 / Marketing360</p>
          <h1 className="mt-6 text-4xl md:text-6xl font-semibold tracking-tight max-w-3xl">What would you like to improve?</h1>
          <p className="mt-5 text-lg max-w-2xl text-slate-200">Tell us what you need. We’ll suggest where to start and what it could cost.</p>
          <a href="#marketing-brief" onClick={e => { e.preventDefault(); document.getElementById('marketing-brief')?.focus(); }}
            className="mt-7 inline-flex gap-3 items-center bg-white text-[#153955] rounded-full px-6 py-3 font-semibold">Build my brief <ArrowRight size={17}/></a>
          <a href="/grow360" onClick={e => { e.preventDefault(); onNavigate('/grow360'); }}
            className="mt-3 sm:mt-7 sm:ml-3 inline-flex gap-2 items-center border border-[#EBC88B] text-[#EBC88B] rounded-full px-6 py-3 font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Compare GROW360 packages <ArrowRight size={17} aria-hidden="true" /></a>
        </section>
        <MarketingAssessment onReview={onReview} />
        <section id="marketing-brief" tabIndex={-1} className="scroll-mt-28 mt-14 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 className="text-3xl font-semibold">1. Choose what you need</h2>
            <p className="my-4">Pick one or more goals. You can request a recommendation without choosing a package.</p>
            <div className="space-y-3">
              {services.map(([name, problem, detail]) => {
                const active = selected.includes(name);
                return <button type="button" key={name} aria-pressed={active}
                  onClick={() => setSelected(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])}
                  className={'w-full text-left rounded-2xl border p-5 ' + (active ? 'border-[#214E78] bg-blue-50' : 'border-[#E4DFD5] bg-white hover:border-[#A57C35]')}>
                  <span className="flex justify-between font-bold text-sm text-[#79551E]">{name}{active && <Check size={18}/>}</span>
                  <span className="block text-lg font-semibold my-1">{problem}</span>
                  <span className="block text-sm leading-6 text-slate-600">{detail}</span>
                </button>;
              })}
            </div>
            <details className="mt-6 border rounded-xl bg-white p-5">
              <summary className="font-semibold cursor-pointer">Browse all capabilities (optional)</summary>
              <p className="text-sm my-3">Flag topics for discussion. These do not change the price. Specialist work is subject to availability.</p>
              <input type="search" aria-label="Search capabilities" className="border rounded-lg w-full p-3" placeholder="Search SEO, creators, CRM…" value={query} onChange={e=>search(e.target.value)}/>
              {!results.length && <p role="status">No matches. Try a broader topic.</p>}
              {results.map(d=><div key={d.name} className="mt-5">
                <h3 className="font-semibold">{d.name}</h3>
                {d.items.map(t=><label key={t} className="flex items-center gap-3 text-sm py-2">
                  <input type="checkbox" checked={topics.includes(t)} onChange={()=>pick(toggle(topics,t))}/>{t}
                </label>)}
              </div>)}
            </details>
            <details className="mt-8 rounded-xl border p-5 bg-white"><summary className="font-semibold cursor-pointer">2. See packages and prices (optional)</summary>
            <p className="text-sm leading-6 mt-3">Choose one monthly plan or individual monthly services. Switching replaces the previous monthly selection. Setup packs can be added separately.</p>
            <p className="text-sm leading-6 mt-2">Indicative fees in INR, before applicable taxes. A + means the upper estimate may increase. Final scope, overlap and availability are reviewed before quoting.</p>
            <h3 className="font-bold mt-6">Monthly plans</h3>
            {cards(plans.slice(0,3))}
            <details className="mt-4"><summary className="cursor-pointer font-semibold">Six advanced plans · subject to assessment</summary>{cards(plans.slice(3))}</details>
            <h3 className="font-bold mt-8">Individual monthly services</h3>
            {cards(extras)}
            <h3 className="font-bold mt-8">One-time setup packs</h3>
            {cards(setup)}
            <a className="block mt-6 underline" href="#brief-summary" onClick={e=>{e.preventDefault();document.getElementById('brief-summary')?.focus();}}>Review my selections ↓</a>
            </details>
          </div>
          <aside id="brief-summary" tabIndex={-1} className="scroll-mt-28 self-start bg-white border border-[#E4DFD5] p-6 rounded-2xl lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
            <h2 className="text-2xl font-semibold">3. Request a quote</h2>
            <dl className="mt-5 space-y-3">
              <div><dt>Monthly estimate</dt><dd className="font-bold text-lg">{range(monthly)}</dd></div>
              <div><dt>One-time setup</dt><dd className="font-bold text-lg">{range(once)}</dd></div>
            </dl>
            <button type="button" className="underline mt-4 text-sm" onClick={()=>{choose('');update([]);pick([]);setSelected([]);search('');setLanguage('Tamil and English');}}>Reset brief</button>
            <label className="block mt-4">Content language
              <select className="block w-full border rounded-lg p-3 mt-2" value={language} onChange={e => setLanguage(e.target.value)}>
                <option>Tamil and English</option><option>Tamil</option><option>English</option><option>Other</option>
              </select>
            </label>
            <p aria-live="polite" className="my-5 text-sm leading-6 bg-[#FAF9F6] p-4 rounded-lg">{brief}</p>
            <button type="button" className="w-full py-3 bg-[#214E78] text-white font-semibold rounded-lg" onClick={() => onReview(brief)}>Request a marketing recommendation</button>
            <p className="mt-3 text-xs leading-5">Add your business details in the next step. Media spend, shoots and creator fees are scoped separately.</p>
            <a className="block mt-5 underline" href="/creators" onClick={e => { e.preventDefault(); onNavigate('/creators'); }}>Are you a creator? Join Creator360</a>
          </aside>
        </section>
      </div>
    </main>
  );
}
