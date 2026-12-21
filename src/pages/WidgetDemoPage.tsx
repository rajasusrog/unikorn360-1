import React from 'react';
import { MultiTenantWidget } from '../components/MultiTenantWidget';

export const WidgetDemoPage: React.FC<{ onNavigate?: (path: string) => void }> = ({ onNavigate }) => (
  <main className="min-h-screen bg-[#061021] text-slate-100 p-4 md:p-8">
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="flex justify-between items-center border-b border-slate-800 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">Inbox360 Multi-Tenant Embed Demo</p>
          <h1 className="text-2xl font-bold">Synthetic Client A & Client B Widgets</h1>
        </div>
        {onNavigate && (
          <button onClick={() => onNavigate('/workspace/settings')} className="px-3 py-1.5 rounded bg-slate-800 text-xs font-semibold">
            Workspace Settings
          </button>
        )}
      </header>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <p className="text-xs text-slate-400">Client A — <code>https://alphadental.example</code> (<code>wk_alpha_dental</code>)</p>
          <MultiTenantWidget widgetKey="wk_alpha_dental" simulatedOrigin="https://alphadental.example" />
        </div>
        <div className="space-y-2">
          <p className="text-xs text-slate-400">Client B — <code>https://betalegal.example</code> (<code>wk_beta_legal</code>)</p>
          <MultiTenantWidget widgetKey="wk_beta_legal" simulatedOrigin="https://betalegal.example" />
        </div>
      </div>
    </div>
  </main>
);
