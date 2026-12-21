import React, { useState } from 'react';
import { SYNTHETIC_CLIENT_FIXTURES, resolvePublicWidgetConfigFromStore } from '../lib/workspacePortalStore';

interface MultiTenantWidgetProps {
  widgetKey: string;
  simulatedOrigin: string;
}

export const MultiTenantWidget: React.FC<MultiTenantWidgetProps> = ({ widgetKey, simulatedOrigin }) => {
  const resolved = resolvePublicWidgetConfigFromStore(SYNTHETIC_CLIENT_FIXTURES.workspaces, widgetKey, simulatedOrigin);
  const [messages, setMessages] = useState<Array<{ role: 'bot' | 'user'; text: string }>>([]);
  const [input, setInput] = useState('');

  if (resolved.ok === false) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-xs text-red-200">
        Widget blocked ({resolved.code}) for origin <code>{simulatedOrigin}</code>.
      </div>
    );
  }

  const { branding, catalogue } = resolved.config;
  const displayMessages =
    messages.length > 0 ? messages : [{ role: 'bot' as const, text: branding.welcomeMessage }];

  return (
    <div className="rounded-xl border border-slate-700 bg-[#0B172A] overflow-hidden shadow-lg">
      <div className="p-4 text-white" style={{ backgroundColor: branding.brandColor }}>
        <p className="text-sm font-bold">{branding.businessName}</p>
        <p className="text-xs opacity-80">{branding.assistantName} · {branding.industry}</p>
      </div>
      <div className="p-4 space-y-3 text-xs">
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {displayMessages.map((m, idx) => (
            <div key={idx} className={`rounded p-2 ${m.role === 'user' ? 'bg-slate-800 ml-6' : 'bg-slate-900 mr-6'}`}>
              {m.text}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {catalogue.map((item) => (
            <button
              key={item.id}
              onClick={() =>
                setMessages((prev) => [
                  ...(prev.length ? prev : [{ role: 'bot', text: branding.welcomeMessage }]),
                  { role: 'user', text: `Enquire: ${item.name}` },
                  { role: 'bot', text: `${item.name} — ${item.description}. Contact ${branding.humanSupportContact} for confirmation.` }
                ])
              }
              className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px]"
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            className="flex-1 rounded bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs"
          />
          <button
            onClick={() => {
              if (!input.trim()) return;
              const q = input.trim();
              setMessages((prev) => [
                ...(prev.length ? prev : [{ role: 'bot', text: branding.welcomeMessage }]),
                { role: 'user', text: q },
                { role: 'bot', text: `Thanks! Our ${branding.businessName} team (${branding.humanSupportContact}) will follow up.` }
              ]);
              setInput('');
            }}
            className="px-3 py-1.5 rounded text-slate-950 font-bold text-xs"
            style={{ backgroundColor: branding.accentColor }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};
