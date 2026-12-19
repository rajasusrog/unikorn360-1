import React, { useMemo, useState } from 'react';
import type { ReceptionistConversationRecord } from '../../types/receptionist';

export const SALES_PIPELINE_OPTIONS = [
  { value: 'new_enquiry', label: 'New enquiry' },
  { value: 'service_identified', label: 'Service identified' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'consultation_requested', label: 'Consultation requested' },
  { value: 'quotation_requested', label: 'Quotation requested' },
  { value: 'quotation_sent', label: 'Quotation sent' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'customer_support', label: 'Customer support' }
] as const;

interface Props {
  conversations: ReceptionistConversationRecord[];
}

/**
 * M12-E Founder Sales Intelligence Summary & Pipeline Filter Bar.
 * Displays real CRM-derived metrics only (never invents ad spend or attribution).
 */
export const AdminFounderSalesDashboard: React.FC<Props> = ({ conversations }) => {
  const [tempFilter, setTempFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  const assignees = useMemo(
    () =>
      Array.from(
        new Set(
          conversations
            .map((c) => c.assigned_employee)
            .filter((v): v is string => Boolean(v))
        )
      ),
    [conversations]
  );

  const metrics = useMemo(() => {
    const filtered = conversations.filter((c) => {
      if (sourceFilter !== 'all' && c.source_channel !== sourceFilter) return false;
      if (assigneeFilter !== 'all' && (c.assigned_employee || '') !== assigneeFilter) return false;
      if (statusFilter !== 'all' && c.conversation_status !== statusFilter) return false;
      if (tempFilter !== 'all') {
        const isHot = c.human_takeover_active || c.conversation_status === 'qualified';
        if (tempFilter === 'HOT' && !isHot) return false;
        if (tempFilter === 'WARM' && isHot) return false;
      }
      return true;
    });

    const qualified = filtered.filter((c) =>
      ['qualified', 'enquiry_submitted', 'closed'].includes(c.conversation_status)
    ).length;
    const handover = filtered.filter((c) => Boolean(c.human_takeover_active)).length;
    const whatsapp = filtered.filter((c) => c.source_channel === 'whatsapp').length;
    const website = filtered.filter((c) => c.source_channel === 'website').length;

    return {
      total: filtered.length,
      qualified,
      handover,
      whatsapp,
      website,
      qualificationRate:
        filtered.length > 0 ? Math.round((qualified / filtered.length) * 100) : 0
    };
  }, [conversations, tempFilter, sourceFilter, statusFilter, assigneeFilter]);

  return (
    <section className="bg-white border border-[#E4DFD5] rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#0B1426]">Founder Sales Intelligence (CRM)</h3>
          <p className="text-[11px] text-[#526176]">
            Derived strictly from persisted CRM records. Ad spend &amp; unverified attribution are never invented.
          </p>
        </div>
        <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded bg-[#F6F5F1] text-[#0B1426] border border-[#E4DFD5]">
          10-Stage Pipeline Ready
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div className="p-2.5 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5]">
          <div className="text-[11px] text-[#526176]">Total Enquiries</div>
          <div className="text-lg font-bold text-[#0B1426] tabular-nums">{metrics.total}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5]">
          <div className="text-[11px] text-[#526176]">Qualified</div>
          <div className="text-lg font-bold text-emerald-800 tabular-nums">{metrics.qualified}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5]">
          <div className="text-[11px] text-[#526176]">Qual. Rate</div>
          <div className="text-lg font-bold text-[#0B1426] tabular-nums">{metrics.qualificationRate}%</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#FDF8EA] border border-[#E8D59E]">
          <div className="text-[11px] text-[#6B4E08]">Human Takeover</div>
          <div className="text-lg font-bold text-[#6B4E08] tabular-nums">{metrics.handover}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5]">
          <div className="text-[11px] text-[#526176]">WhatsApp</div>
          <div className="text-lg font-bold text-[#0B1426] tabular-nums">{metrics.whatsapp}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#F6F5F1] border border-[#E4DFD5]">
          <div className="text-[11px] text-[#526176]">Website</div>
          <div className="text-lg font-bold text-[#0B1426] tabular-nums">{metrics.website}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg text-[#0B1426]"
          aria-label="Filter by source"
        >
          <option value="all">All Sources</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="website">Website</option>
        </select>
        <select
          value={tempFilter}
          onChange={(e) => setTempFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg text-[#0B1426]"
          aria-label="Filter by lead temperature"
        >
          <option value="all">All Temperatures</option>
          <option value="HOT">HOT / Takeover</option>
          <option value="WARM">WARM / Active</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg text-[#0B1426]"
          aria-label="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="qualified">Qualified</option>
          <option value="enquiry_submitted">Enquiry submitted</option>
          <option value="closed">Closed</option>
        </select>
        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="px-2.5 py-1.5 bg-[#F6F5F1] border border-[#E4DFD5] rounded-lg text-[#0B1426]"
          aria-label="Filter by assignment"
        >
          <option value="all">All Assignees</option>
          {assignees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
};
