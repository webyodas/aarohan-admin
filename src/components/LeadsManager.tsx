import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  List,
  MessageCircle,
  Phone,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import type { Counselor, Lead, LeadStatus } from '../types';

interface LeadsManagerProps {
  leads: Lead[];
  counselors: Counselor[];
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS: LeadStatus[] = ['New', 'Contacted', 'Scheduled', 'Completed', 'Cancelled'];

const STATUS_BADGE: Record<LeadStatus, string> = {
  New: 'border-amber-300 bg-amber-50 text-amber-800',
  Contacted: 'border-sky-300 bg-sky-50 text-sky-800',
  Scheduled: 'border-indigo-300 bg-indigo-50 text-indigo-800',
  Completed: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  Cancelled: 'border-rose-300 bg-rose-50 text-rose-800',
};

export function LeadsManager({ leads, counselors, onRefresh }: LeadsManagerProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [counselorFilter, setCounselorFilter] = useState<string>('All');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [summaryDraft, setSummaryDraft] = useState('');
  const [dateDraft, setDateDraft] = useState('');
  const [slotDraft, setSlotDraft] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);

  useEffect(() => {
    if (selectedLead) {
      setNotesDraft(selectedLead.notes || '');
      setSummaryDraft(selectedLead.session_summary || '');
      setDateDraft(selectedLead.preferred_date || '');
      setSlotDraft(selectedLead.preferred_slot || '');
    }
  }, [selectedLead]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
      if (counselorFilter !== 'All' && String(lead.counselor_id ?? 'any') !== counselorFilter) {
        return false;
      }
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.service_requested.toLowerCase().includes(q) ||
        lead.counselor_name.toLowerCase().includes(q) ||
        lead.reference_code.toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter, counselorFilter]);

  const handleStatusChange = async (lead: Lead, nextStatus: LeadStatus) => {
    await adminApi.updateLead(lead.id, { status: nextStatus });
    await onRefresh();
    if (selectedLead?.id === lead.id) {
      setSelectedLead({ ...lead, status: nextStatus });
    }
  };

  const handleAssignCounselor = async (lead: Lead, counselorIdRaw: string) => {
    const counselorId = counselorIdRaw ? Number(counselorIdRaw) : null;
    const match = counselors.find((c) => c.id === counselorId);
    const counselorName = match ? match.name : 'First Available Counsellor';
    await adminApi.updateLead(lead.id, {
      counselor_id: counselorId,
      counselor_name: counselorName,
    });
    await onRefresh();
    if (selectedLead?.id === lead.id) {
      setSelectedLead({ ...lead, counselor_id: counselorId, counselor_name: counselorName });
    }
  };

  const handleSaveDetails = async () => {
    if (!selectedLead) return;
    setSavingDetail(true);
    const updated = await adminApi.updateLead(selectedLead.id, {
      notes: notesDraft,
      session_summary: summaryDraft,
      preferred_date: dateDraft,
      preferred_slot: slotDraft,
    });
    setSavingDetail(false);
    setSelectedLead(updated);
    await onRefresh();
  };

  const handleDelete = async (id: number) => {
    await adminApi.deleteLead(id);
    if (selectedLead?.id === id) setSelectedLead(null);
    await onRefresh();
  };

  const buildWhatsAppLink = (lead: Lead) => {
    const cleanPhone = lead.phone.replace(/\D/g, '');
    const target = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const msg = [
      `Namaste ${lead.name},`,
      `This is Aarohan Counselling Center regarding your ${lead.service_requested} request (${lead.reference_code}) with ${lead.counselor_name}.`,
      lead.preferred_date
        ? `Preferred slot noted: ${lead.preferred_date} (${lead.preferred_slot}).`
        : 'Please let us know a convenient time to confirm your session.',
    ].join(' ');
    return `https://wa.me/${target}?text=${encodeURIComponent(msg)}`;
  };

  const exportCsv = () => {
    const headers = [
      'Reference',
      'Name',
      'Phone',
      'Email',
      'Seeking For',
      'Age/Grade',
      'Service',
      'Counsellor',
      'Mode',
      'Preferred Date',
      'Preferred Slot',
      'Status',
      'Created At',
    ];
    const escapeCell = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = filtered.map((l) =>
      [
        l.reference_code,
        l.name,
        l.phone,
        l.email,
        l.seeking_for,
        l.student_age_or_grade,
        l.service_requested,
        l.counselor_name,
        l.session_mode,
        l.preferred_date,
        l.preferred_slot,
        l.status,
        l.created_at,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aarohan-appointments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const leadsByDate = useMemo(() => {
    const map = new Map<string, Lead[]>();
    for (const lead of filtered) {
      const key = (lead.preferred_date || '').trim();
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(lead);
      map.set(key, list);
    }
    return map;
  }, [filtered]);

  const flexibleLeads = useMemo(
    () => filtered.filter((lead) => !(lead.preferred_date || '').trim()),
    [filtered]
  );

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; day: number } | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const m = String(month + 1).padStart(2, '0');
      const d = String(day).padStart(2, '0');
      cells.push({ dateStr: `${year}-${m}-${d}`, day });
    }
    return cells;
  }, [calendarMonth]);

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }, []);

  const selectedDayLeads = leadsByDate.get(selectedDate) || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#062357]/10 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526A92]"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, phone, reference, service…"
            aria-label="Search appointments and leads"
            className="w-full rounded-xl border border-[#062357]/14 bg-[#F6FAFF] py-2.5 pl-10 pr-4 text-sm text-[#062357] placeholder:text-[#526A92]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#062357]/14 bg-[#F6FAFF] px-3.5 py-2.5 text-xs font-semibold text-[#062357] sm:text-sm"
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by counsellor"
            value={counselorFilter}
            onChange={(e) => setCounselorFilter(e.target.value)}
            className="rounded-xl border border-[#062357]/14 bg-[#F6FAFF] px-3.5 py-2.5 text-xs font-semibold text-[#062357] sm:text-sm"
          >
            <option value="All">All Counsellors</option>
            {counselors.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border border-[#062357]/14 bg-[#F6FAFF] p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#062357] text-white shadow-xs'
                  : 'text-[#526A92] hover:text-[#062357]'
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-[#062357] text-white shadow-xs'
                  : 'text-[#526A92] hover:text-[#062357]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Calendar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="admin-btn inline-flex items-center gap-2 rounded-xl border border-[#062357]/14 bg-[#F6FAFF] px-3.5 py-2.5 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45 disabled:opacity-45 sm:text-sm"
          >
            <Download className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-2xl border border-[#062357]/10 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-[#062357] sm:text-lg">
                {calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Previous month"
                  className="rounded-lg border border-[#062357]/14 bg-[#F6FAFF] p-2 text-[#062357] hover:border-[#1669D9]/45"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDate(todayStr);
                  }}
                  className="rounded-lg border border-[#062357]/14 bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    )
                  }
                  aria-label="Next month"
                  className="rounded-lg border border-[#062357]/14 bg-[#F6FAFF] p-2 text-[#062357] hover:border-[#1669D9]/45"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#526A92]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="min-h-[68px] rounded-xl bg-[#F6FAFF]/40 sm:min-h-[84px]" />;
                }
                const dayLeads = leadsByDate.get(cell.dateStr) || [];
                const isSelected = selectedDate === cell.dateStr;
                const isToday = todayStr === cell.dateStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`flex min-h-[68px] flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-colors sm:min-h-[84px] sm:p-2 ${
                      isSelected
                        ? 'border-[#1669D9] bg-[#EAF3FF]/70 ring-1 ring-[#1669D9]/30'
                        : isToday
                          ? 'border-[#FF941A]/60 bg-[#FFF8EE]'
                          : 'border-[#062357]/10 bg-white hover:border-[#1669D9]/35 hover:bg-[#F6FAFF]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`text-xs font-bold ${
                          isToday ? 'text-[#B94E00]' : 'text-[#062357]'
                        }`}
                      >
                        {cell.day}
                      </span>
                      {dayLeads.length > 0 && (
                        <span className="rounded-full bg-[#062357] px-1.5 py-0.2 text-[10px] font-bold text-white">
                          {dayLeads.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 w-full space-y-1">
                      {dayLeads.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className="hidden truncate rounded-md bg-[#062357]/8 px-1.5 py-0.5 text-[10px] font-semibold text-[#062357] sm:block"
                        >
                          {item.name}
                        </div>
                      ))}
                      {dayLeads.length > 2 && (
                        <div className="hidden text-[10px] font-semibold text-[#1669D9] sm:block">
                          +{dayLeads.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <div className="rounded-2xl border border-[#062357]/10 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#062357]">
                  {new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </h3>
                <span className="rounded-full bg-[#EAF3FF] px-2.5 py-0.5 text-xs font-bold text-[#1669D9]">
                  {selectedDayLeads.length} {selectedDayLeads.length === 1 ? 'booking' : 'bookings'}
                </span>
              </div>

              {selectedDayLeads.length === 0 ? (
                <p className="mt-4 text-sm text-[#526A92]">
                  No appointments scheduled for this date.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {selectedDayLeads.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedLead(lead)}
                      className="w-full rounded-xl border border-[#062357]/10 bg-[#F6FAFF] p-3 text-left transition-colors hover:border-[#1669D9]/45"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-[#062357]">{lead.name}</span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[lead.status]}`}
                        >
                          {lead.status}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-[#2B436E]">
                        {lead.service_requested} · {lead.counselor_name}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-[#526A92]">
                        {lead.preferred_slot || 'Flexible slot'} · {lead.session_mode}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {flexibleLeads.length > 0 && (
              <div className="rounded-2xl border border-[#062357]/10 bg-white p-4 shadow-xs sm:p-5">
                <h4 className="font-display text-sm font-bold text-[#062357]">
                  Flexible / Unscheduled Date ({flexibleLeads.length})
                </h4>
                <div className="mt-3 space-y-2">
                  {flexibleLeads.slice(0, 5).map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedLead(lead)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#062357]/10 bg-[#F6FAFF] px-3 py-2 text-left text-xs hover:border-[#1669D9]/45"
                    >
                      <span className="truncate font-semibold text-[#062357]">{lead.name}</span>
                      <span className="shrink-0 text-[#526A92]">{lead.counselor_name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#062357]/18 bg-white px-6 py-12 text-center">
          <Calendar className="mx-auto h-10 w-10 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-[#062357]">No appointment requests yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#526A92]">
            {leads.length === 0
              ? 'When parents, students, or schools submit the appointment form on the public website, every inquiry appears here automatically.'
              : 'No leads match your current search or filter settings.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile / Tablet Cards */}
          <div className="grid grid-cols-1 gap-3 lg:hidden">
            {filtered.map((lead) => (
              <article
                key={lead.id}
                className="rounded-2xl border border-[#062357]/10 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#B94E00] tabular-nums">
                      {lead.reference_code}
                    </p>
                    <h3 className="mt-0.5 truncate text-base font-bold text-[#062357]">{lead.name}</h3>
                    <p className="text-xs text-[#526A92] tabular-nums">{lead.phone}</p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[lead.status]}`}
                  >
                    {lead.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-[#2B436E]">
                  <p>
                    <span className="text-[#526A92]">Service:</span> {lead.service_requested}
                  </p>
                  <p>
                    <span className="text-[#526A92]">Counsellor:</span> {lead.counselor_name}
                  </p>
                  <p>
                    <span className="text-[#526A92]">Session:</span> {lead.session_mode}
                    {lead.preferred_date ? `, ${lead.preferred_date}` : ''}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#062357]/10 pt-3">
                  <a
                    href={buildWhatsAppLink(lead)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedLead(lead)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#062357]/15 bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-[#062357]"
                  >
                    <span>Manage</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#062357]/10 bg-white shadow-xs lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#062357]/10 bg-[#EDF4FF] text-xs font-semibold text-[#2B436E]">
                    <th className="px-4 py-3.5">Ref &amp; Client</th>
                    <th className="px-4 py-3.5">Service &amp; Seeking For</th>
                    <th className="px-4 py-3.5">Counsellor</th>
                    <th className="px-4 py-3.5">Preferred Slot</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#062357]/8">
                  {filtered.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#F6FAFF]">
                      <td className="px-4 py-3.5 align-top">
                        <p className="text-xs font-bold text-[#B94E00] tabular-nums">
                          {lead.reference_code}
                        </p>
                        <p className="font-semibold text-[#062357]">{lead.name}</p>
                        <p className="text-xs text-[#526A92] tabular-nums">{lead.phone}</p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#062357]">{lead.service_requested}</p>
                        <p className="text-xs text-[#526A92]">
                          {lead.seeking_for}
                          {lead.student_age_or_grade ? `, ${lead.student_age_or_grade}` : ''}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <select
                          aria-label={`Assign counsellor for ${lead.name}`}
                          value={lead.counselor_id ? String(lead.counselor_id) : ''}
                          onChange={(e) => void handleAssignCounselor(lead, e.target.value)}
                          className="rounded-lg border border-[#062357]/15 bg-[#F6FAFF] px-2.5 py-1.5 text-xs font-semibold text-[#062357]"
                        >
                          <option value="">First Available</option>
                          {counselors.map((c) => (
                            <option key={c.id} value={String(c.id)}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-[#2B436E]">
                        <p>{lead.session_mode}</p>
                        <p className="mt-0.5 text-[#526A92] tabular-nums">
                          {lead.preferred_date || 'Date flexible'}, {lead.preferred_slot}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <select
                          aria-label={`Status for ${lead.name}`}
                          value={lead.status}
                          onChange={(e) =>
                            void handleStatusChange(lead, e.target.value as LeadStatus)
                          }
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE[lead.status]}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st} className="bg-white text-[#062357]">
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3.5 text-right align-top">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={buildWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${lead.name}`}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                          </a>
                          <a
                            href={`tel:${lead.phone}`}
                            aria-label={`Call ${lead.name}`}
                            className="rounded-lg border border-[#062357]/14 bg-[#F6FAFF] p-2 text-[#1669D9] hover:border-[#1669D9]/45"
                          >
                            <Phone className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setSelectedLead(lead)}
                            className="rounded-lg border border-[#062357]/14 bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-[#062357] hover:border-[#FF941A]/60"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Detail Slide-Over Drawer */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#062357]/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-drawer-title"
        >
          <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto overscroll-contain border-l border-[#062357]/12 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#062357]/10 pb-4">
              <div>
                <p className="text-xs font-bold text-[#B94E00] tabular-nums">
                  {selectedLead.reference_code}
                </p>
                <h3 id="lead-drawer-title" className="font-display mt-1 text-xl font-bold text-[#062357]">
                  {selectedLead.name}
                </h3>
                <p className="text-xs text-[#526A92]">{selectedLead.service_requested}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                aria-label="Close lead details"
                className="rounded-xl border border-[#062357]/14 p-2 text-[#526A92] hover:text-[#062357]"
              >
                <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex-1 space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#062357]/10 bg-[#F6FAFF] p-4 text-xs">
                <div>
                  <span className="text-[#526A92]">Phone</span>
                  <p className="mt-0.5 font-semibold text-[#062357] tabular-nums">{selectedLead.phone}</p>
                </div>
                <div>
                  <span className="text-[#526A92]">Seeking For</span>
                  <p className="mt-0.5 font-semibold text-[#062357]">
                    {selectedLead.seeking_for}
                    {selectedLead.student_age_or_grade
                      ? ` (${selectedLead.student_age_or_grade})`
                      : ''}
                  </p>
                </div>
                {selectedLead.email && (
                  <div className="col-span-2">
                    <span className="text-[#526A92]">Email</span>
                    <p className="mt-0.5 font-medium text-[#062357]">{selectedLead.email}</p>
                  </div>
                )}
                {selectedLead.focus_pillar && (
                  <div className="col-span-2">
                    <span className="text-[#526A92]">Starting Path</span>
                    <p className="mt-0.5 font-semibold text-[#B94E00]">
                      {selectedLead.focus_pillar}
                    </p>
                  </div>
                )}
                {selectedLead.message && (
                  <div className="col-span-2">
                    <span className="text-[#526A92]">Visitor Note</span>
                    <p className="mt-1 leading-relaxed text-[#2B436E]">{selectedLead.message}</p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#062357]">Status</label>
                  <select
                    value={selectedLead.status}
                    onChange={(e) =>
                      void handleStatusChange(selectedLead, e.target.value as LeadStatus)
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3 py-2.5 text-sm text-[#062357]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#062357]">
                    Assigned Counsellor
                  </label>
                  <select
                    value={selectedLead.counselor_id ? String(selectedLead.counselor_id) : ''}
                    onChange={(e) => void handleAssignCounselor(selectedLead, e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3 py-2.5 text-sm text-[#062357]"
                  >
                    <option value="">First Available</option>
                    {counselors.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#062357]">
                    Confirmed Date
                  </label>
                  <input
                    type="date"
                    value={dateDraft}
                    onChange={(e) => setDateDraft(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3 py-2.5 text-sm text-[#062357] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#062357]">Time Slot</label>
                  <input
                    type="text"
                    value={slotDraft}
                    onChange={(e) => setSlotDraft(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3 py-2.5 text-sm text-[#062357]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#062357]">
                  Counsellor Desk Notes
                </label>
                <textarea
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Call summary, follow-up reminder, confirmed room…"
                  className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                />
              </div>

              <div>
                <label htmlFor="lead-summary" className="block text-xs font-semibold text-[#062357]">
                  Session Summary (Visible to Client)
                </label>
                <textarea
                  id="lead-summary"
                  rows={3}
                  value={summaryDraft}
                  onChange={(e) => setSummaryDraft(e.target.value)}
                  placeholder="Write how the session went and key takeaways for the client…"
                  className="mt-1.5 w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-3.5 py-2.5 text-sm text-[#062357]"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSaveDetails()}
                  disabled={savingDetail}
                  className="admin-btn rounded-xl bg-[#062357] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0B357E]"
                >
                  {savingDetail ? 'Saving…' : 'Save Schedule & Notes'}
                </button>

                <a
                  href={buildWhatsAppLink(selectedLead)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="admin-btn inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Reply on WhatsApp</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#062357]/10 pt-4">
              <button
                type="button"
                onClick={() => void handleDelete(selectedLead.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                <span>Delete Inquiry</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-xl border border-[#062357]/15 px-4 py-2 text-xs font-semibold text-[#2B436E]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
