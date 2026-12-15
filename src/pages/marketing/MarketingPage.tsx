import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { SEOHead } from '../../components/SEOHead';

const services = [
  ['Brand', 'Customers struggle to explain what we do', 'Clarify your promise, proof and positioning. Start with a message guide your sales team can use.'],
  ['Content', 'We need a steady flow of useful posts', 'Turn recurring buyer questions into a monthly calendar, short video scripts and channel-specific posts.'],
  ['Growth', 'We need more qualified enquiries', 'Connect local search, landing pages and paid campaigns to quotes and confirmed sales.'],
  ['Intelligence', 'We cannot tell which channels work', 'Compare customer feedback, competitors and acquisition costs in a monthly decision report.'],
  ['AI & Automation', 'We lose leads during follow-up', 'Map enquiry routing, reminders and draft replies. Keep prices and customer commitments under human review.']
];

export function MarketingPage({ onReview, onNavigate }: {
  onReview: (brief: string) => void;
  onNavigate: (path: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [scope, setScope] = useState('One-time setup');
  const [language, setLanguage] = useState('Tamil and English');
  const brief = ['Marketing360', selected.join(', ') || 'Help me choose', scope, language].join(' · ');
  return (
    <div className="bg-[#FAF9F6] text-[#183957] pt-28 pb-24">
      <SEOHead title="Marketing360 | UNIKORN360 Business Intelligence" canonicalPath="/marketing"
        description="Explore brand, content, growth, research and automation services. Build a marketing brief for your business in Tamil Nadu." />
      <div className="max-w-6xl mx-auto px-5 md:px-10">
        <section className="rounded-3xl bg-[#153955] text-white p-7 md:p-14">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#EBC88B]">UNIKORN360 / Marketing360</p>
          <h1 className="mt-6 text-4xl md:text-6xl font-semibold tracking-tight max-w-3xl">Where are you losing customers?</h1>
          <p className="mt-5 text-lg max-w-2xl text-slate-200">From the first search to the final quote, choose the gaps you want to fix. Build a brief for a one-time project or ongoing marketing support.</p>
          <a href="#marketing-brief" onClick={e => { e.preventDefault(); document.getElementById('marketing-brief')?.focus(); }}
            className="mt-7 inline-flex gap-3 items-center bg-white text-[#153955] rounded-full px-6 py-3 font-semibold">Build my brief <ArrowRight size={17}/></a>
        </section>
        <section id="marketing-brief" tabIndex={-1} className="scroll-mt-28 mt-14 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 className="text-3xl font-semibold">What needs attention?</h2>
            <p className="my-4">Select all that apply. Tap again to remove a service.</p>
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
          </div>
          <aside className="self-start bg-white border border-[#E4DFD5] p-6 rounded-2xl lg:sticky lg:top-28">
            <h2 className="text-2xl font-semibold">Your marketing brief</h2>
            <label className="block mt-5">Support
              <select className="block w-full border rounded-lg p-3 mt-2" value={scope} onChange={e => setScope(e.target.value)}>
                <option>One-time setup</option><option>Monthly management</option><option>Audit first</option>
              </select>
            </label>
            <label className="block mt-4">Content language
              <select className="block w-full border rounded-lg p-3 mt-2" value={language} onChange={e => setLanguage(e.target.value)}>
                <option>Tamil and English</option><option>Tamil</option><option>English</option><option>Other</option>
              </select>
            </label>
            <p aria-live="polite" className="my-5 text-sm leading-6 bg-[#FAF9F6] p-4 rounded-lg">{brief}</p>
            <button type="button" className="w-full py-3 bg-[#214E78] text-white font-semibold rounded-lg" onClick={() => onReview(brief)}>Request a marketing review</button>
            <p className="mt-3 text-xs leading-5">Add your business details in the next step. Media spend, shoots and creator fees are scoped separately.</p>
            <a className="block mt-5 underline" href="/creators" onClick={e => { e.preventDefault(); onNavigate('/creators'); }}>Are you a creator? Join Creator360</a>
          </aside>
        </section>
      </div>
    </div>
  );
}
