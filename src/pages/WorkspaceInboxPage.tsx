import React, { useState } from 'react';
import { ClientConversation, SYNTHETIC_CLIENT_FIXTURES } from '../lib/workspacePortalStore';

interface WorkspaceInboxPageProps {
  onNavigate?: (path: string) => void;
}

export const WorkspaceInboxPage: React.FC<WorkspaceInboxPageProps> = ({ onNavigate }) => {
  const workspaces = SYNTHETIC_CLIENT_FIXTURES.workspaces;
  const [activeWsId, setActiveWsId] = useState(workspaces[1].workspaceId);
  const [conversations, setConversations] = useState<ClientConversation[]>(SYNTHETIC_CLIENT_FIXTURES.conversations);
  const [search, setSearch] = useState('');
  const [replyText, setReplyText] = useState('');
  const [noteText, setNoteText] = useState('');

  const wsConversations = conversations.filter(
    (c) =>
      c.workspaceId === activeWsId &&
      (!search.trim() || c.customerName.toLowerCase().includes(search.toLowerCase()) || c.messages.some((m) => m.text.toLowerCase().includes(search.toLowerCase())))
  );
  const [selectedConvId, setSelectedConvId] = useState<string>(wsConversations[0]?.id || '');
  const selected = wsConversations.find((c) => c.id === selectedConvId) || wsConversations[0] || null;

  const updateSelected = (fn: (c: ClientConversation) => ClientConversation) => {
    if (!selected) return;
    setConversations((prev) => prev.map((c) => (c.id === selected.id ? fn(c) : c)));
  };

  return (
    <main className="min-h-screen bg-[#061021] text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">Inbox360 Employee Workspace</p>
            <h1 className="text-xl font-bold">Workspace Inbox</h1>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Inbox Workspace Selector"
              value={activeWsId}
              onChange={(e) => setActiveWsId(e.target.value)}
              className="rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs"
            >
              {workspaces.map((w) => (
                <option key={w.workspaceId} value={w.workspaceId}>
                  {w.branding.businessName}
                </option>
              ))}
            </select>
            {onNavigate && (
              <button onClick={() => onNavigate('/workspace/settings')} className="px-3 py-1.5 rounded bg-slate-800 text-xs font-semibold">
                Settings
              </button>
            )}
          </div>
        </header>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-800 bg-[#0B172A] p-3 space-y-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              className="w-full rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs"
            />
            {wsConversations.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedConvId(c.id)}
                className={`w-full text-left rounded-lg border p-3 text-xs ${selected?.id === c.id ? 'border-amber-500 bg-slate-900' : 'border-slate-800 bg-slate-950/60'}`}
              >
                <div className="flex justify-between font-semibold">
                  <span>{c.customerName}</span>
                  <span className="uppercase text-[10px] text-amber-400">{c.channel}</span>
                </div>
                <p className="text-slate-400 mt-1">{c.qualificationStatus} · {c.pipelineStatus}</p>
              </button>
            ))}
          </div>

          <div className="md:col-span-2 rounded-xl border border-slate-800 bg-[#0B172A] p-4 space-y-4">
            {!selected ? (
              <p className="text-sm text-slate-400">No conversations in this workspace.</p>
            ) : (
              <>
                <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <p className="font-bold">{selected.customerName} <span className="text-xs text-slate-400">({selected.customerHandle})</span></p>
                    <p className="text-xs text-slate-400">Lead: {selected.qualificationStatus} · Stage: {selected.pipelineStatus}</p>
                  </div>
                  <button
                    onClick={() => updateSelected((c) => ({ ...c, humanTakeoverActive: !c.humanTakeoverActive }))}
                    className={`px-3 py-1.5 rounded text-xs font-bold ${selected.humanTakeoverActive ? 'bg-emerald-700 text-white' : 'bg-amber-500 text-slate-950'}`}
                  >
                    {selected.humanTakeoverActive ? 'Resume Automated Replies' : 'Take Over Conversation'}
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selected.messages.map((m) => (
                    <div key={m.id} className={`rounded p-2.5 text-xs ${m.sender === 'customer' ? 'bg-slate-800' : 'bg-slate-900 border border-slate-700'}`}>
                      <span className="font-semibold uppercase text-[10px] text-amber-400">{m.sender}</span> · {m.at}
                      <p className="mt-1 text-slate-100">{m.text}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Send synthetic agent reply..."
                    className="flex-1 rounded bg-slate-900 border border-slate-700 px-3 py-2 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!replyText.trim()) return;
                      updateSelected((c) => ({
                        ...c,
                        messages: [...c.messages, { id: `m-${Date.now()}`, sender: 'agent', text: replyText.trim(), at: 'Just now' }]
                      }));
                      setReplyText('');
                    }}
                    className="px-4 py-2 rounded bg-amber-500 text-slate-950 text-xs font-bold"
                  >
                    Reply
                  </button>
                </div>

                <div className="flex gap-2 border-t border-slate-800 pt-3">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add internal note..."
                    className="flex-1 rounded bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!noteText.trim()) return;
                      updateSelected((c) => ({ ...c, internalNotes: [...c.internalNotes, noteText.trim()] }));
                      setNoteText('');
                    }}
                    className="px-3 py-1.5 rounded bg-slate-800 text-xs"
                  >
                    Add Note ({selected.internalNotes.length})
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
