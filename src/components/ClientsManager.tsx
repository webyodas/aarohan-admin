import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Save,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import type { Lead } from '../types';

export interface ClientProfile {
  id: number;
  email: string;
  name: string;
  picture: string;
  phone: string;
  seeking_for: string;
  student_age_or_grade: string;
  created_at: string;
  last_login_at: string;
  total_appointments: number;
}

interface ClientsManagerProps {
  clients: ClientProfile[];
  leads: Lead[];
  onRefresh: () => Promise<void>;
}

export function ClientsManager({ clients, leads, onRefresh }: ClientsManagerProps) {
  const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(null);
  const [selectedSession, setSelectedSession] = useState<Lead | null>(null);
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const syncFromUrl = () => {
      const m = window.location.pathname.match(/^\/clients\/(\d+)(?:\/sessions\/(\d+))?\/?$/i);
      if (!m) {
        setSelectedClient(null);
        setSelectedSession(null);
        return;
      }
      const cid = Number(m[1]);
      const sid = m[2] ? Number(m[2]) : null;
      const foundClient = clients.find((c) => c.id === cid) || null;
      setSelectedClient(foundClient);
      if (foundClient && sid) {
        const foundLead = leads.find((l) => l.id === sid) || null;
        setSelectedSession(foundLead);
        if (foundLead) {
          setSummaryDraft(foundLead.session_summary || '');
          setEditingSummary(false);
          setSavedNotice(false);
        }
      } else {
        setSelectedSession(null);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [clients, leads]);

  const openClientProfile = (client: ClientProfile) => {
    setSelectedClient(client);
    setSelectedSession(null);
    window.history.pushState({}, '', `/clients/${client.id}`);
  };

  const closeClientProfile = () => {
    setSelectedClient(null);
    setSelectedSession(null);
    window.history.pushState({}, '', '/clients');
  };

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.name, c.email, c.phone, c.seeking_for, c.student_age_or_grade]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [clients, search]);

  const exportClientsCsv = () => {
    const headers = [
      'Name',
      'Email',
      'Phone',
      'Counselling For',
      'Age / Grade',
      'Total Bookings',
      'Joined At',
      'Last Sign-In',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredClients.map((c) =>
      [
        c.name,
        c.email,
        c.phone,
        c.seeking_for,
        c.student_age_or_grade,
        c.total_appointments,
        c.created_at,
        c.last_login_at,
      ]
        .map(esc)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aarohan-clients-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clientLeads = selectedClient
    ? leads.filter(
        (l) =>
          (selectedClient.email && l.email.toLowerCase() === selectedClient.email.toLowerCase()) ||
          (selectedClient.phone && l.phone === selectedClient.phone)
      )
    : [];

  const openSessionDetail = (lead: Lead) => {
    setSelectedSession(lead);
    setSummaryDraft(lead.session_summary || '');
    setEditingSummary(false);
    setSavedNotice(false);
    if (selectedClient) {
      window.history.pushState({}, '', `/clients/${selectedClient.id}/sessions/${lead.id}`);
    }
  };

  const handleSaveSummary = async () => {
    if (!selectedSession) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      const updated = await adminApi.updateLead(selectedSession.id, {
        session_summary: summaryDraft,
      });
      setSelectedSession(updated);
      setEditingSummary(false);
      setSavedNotice(true);
      await onRefresh();
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  if (selectedClient) {
    const completedCount = clientLeads.filter((l) => l.status === 'Completed').length;
    const cleanPhone = (selectedClient.phone || '').replace(/\D/g, '');

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={closeClientProfile}
          className="inline-flex items-center gap-2 rounded-xl border border-[#062357]/14 bg-white px-4 py-2 text-xs font-semibold text-[#062357] shadow-xs hover:border-[#1669D9]/45 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Clients</span>
        </button>

        {/* Full Client Profile Card */}
        <section className="rounded-2xl border border-[#062357]/10 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-4">
              {selectedClient.picture ? (
                <img
                  src={selectedClient.picture}
                  alt={selectedClient.name}
                  className="h-16 w-16 rounded-full border border-[#062357]/15 object-cover"
                />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#062357] text-lg font-bold text-white">
                  {selectedClient.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div>
                <h2 className="font-display text-2xl font-bold text-[#062357]">
                  {selectedClient.name}
                </h2>
                <p className="mt-0.5 text-sm text-[#526A92]">
                  {selectedClient.seeking_for || 'Visitor'}
                  {selectedClient.student_age_or_grade
                    ? ` · ${selectedClient.student_age_or_grade}`
                    : ''}
                </p>
                <p className="mt-1 text-xs text-[#526A92]">
                  Joined {selectedClient.created_at?.slice(0, 10) || '—'} · Last sign-in{' '}
                  {selectedClient.last_login_at?.slice(0, 10) || '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <div className="rounded-xl border border-[#062357]/10 bg-[#F6FAFF] px-4 py-2 text-center">
                <p className="text-[11px] font-semibold text-[#526A92]">Total Sessions</p>
                <p className="font-display text-xl font-bold text-[#062357]">{clientLeads.length}</p>
              </div>
              <div className="rounded-xl border border-[#062357]/10 bg-[#F6FAFF] px-4 py-2 text-center">
                <p className="text-[11px] font-semibold text-[#526A92]">Completed</p>
                <p className="font-display text-xl font-bold text-emerald-700">{completedCount}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#062357]/8 pt-4 text-xs text-[#2B436E]">
            <a
              href={`mailto:${selectedClient.email}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F6FAFF] px-3 py-2 font-semibold hover:text-[#1669D9]"
            >
              <Mail className="h-3.5 w-3.5 text-[#1669D9]" aria-hidden="true" />
              <span>{selectedClient.email}</span>
            </a>
            {selectedClient.phone && (
              <>
                <a
                  href={`tel:${selectedClient.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F6FAFF] px-3 py-2 font-semibold hover:text-[#1669D9]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#FF8E16]" aria-hidden="true" />
                  <span>{selectedClient.phone}</span>
                </a>
                <a
                  href={`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </>
            )}
          </div>
        </section>

        {/* Sessions List + Optional Session Detail */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs lg:col-span-6">
            <h3 className="font-display text-base font-bold text-[#062357]">
              Session History ({clientLeads.length})
            </h3>
            <p className="mt-0.5 text-xs text-[#526A92]">
              Click any session to view full details and its summary.
            </p>

            {clientLeads.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[#062357]/15 bg-[#F6FAFF] p-8 text-center">
                <Calendar className="mx-auto h-8 w-8 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#062357]">No bookings yet</p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {clientLeads.map((lead) => {
                  const active = selectedSession?.id === lead.id;
                  return (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => openSessionDetail(lead)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-[#1669D9] bg-[#EAF3FF]/70 ring-1 ring-[#1669D9]/30'
                          : 'border-[#062357]/10 bg-[#F6FAFF] hover:border-[#1669D9]/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#1669D9]">{lead.reference_code}</span>
                          <span className="rounded-full border border-[#062357]/12 bg-white px-2 py-0.5 text-[10px] font-bold text-[#062357]">
                            {lead.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-bold text-[#062357]">
                          {lead.service_requested}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#526A92]">
                          {lead.counselor_name}
                          {lead.preferred_date
                            ? ` · ${lead.preferred_date.split('-').reverse().join('/')}`
                            : ''}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#526A92]" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs lg:col-span-6">
            {!selectedSession ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                <FileText className="h-8 w-8 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#062357]">Select a session</p>
                <p className="mt-1 text-xs text-[#526A92]">
                  Click any session on the left to inspect its details and summary.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-[#062357]/8 pb-3">
                  <div>
                    <span className="text-xs font-bold text-[#1669D9]">
                      {selectedSession.reference_code}
                    </span>
                    <h3 className="font-display mt-0.5 text-lg font-bold text-[#062357]">
                      {selectedSession.service_requested}
                    </h3>
                  </div>
                  <span className="rounded-full border border-[#062357]/12 bg-[#F6FAFF] px-3 py-1 text-xs font-bold text-[#062357]">
                    {selectedSession.status}
                  </span>
                </div>

                <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="rounded-xl bg-[#F6FAFF] p-3">
                    <dt className="font-semibold text-[#526A92]">Counsellor</dt>
                    <dd className="mt-0.5 font-bold text-[#062357]">{selectedSession.counselor_name}</dd>
                  </div>
                  <div className="rounded-xl bg-[#F6FAFF] p-3">
                    <dt className="font-semibold text-[#526A92]">Format</dt>
                    <dd className="mt-0.5 font-bold text-[#062357]">{selectedSession.session_mode}</dd>
                  </div>
                  <div className="rounded-xl bg-[#F6FAFF] p-3">
                    <dt className="flex items-center gap-1 font-semibold text-[#526A92]">
                      <Calendar className="h-3 w-3" aria-hidden="true" /> Date
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#062357]">
                      {selectedSession.preferred_date
                        ? selectedSession.preferred_date.split('-').reverse().join('/')
                        : 'Flexible'}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#F6FAFF] p-3">
                    <dt className="flex items-center gap-1 font-semibold text-[#526A92]">
                      <Clock className="h-3 w-3" aria-hidden="true" /> Slot
                    </dt>
                    <dd className="mt-0.5 font-bold text-[#062357]">{selectedSession.preferred_slot}</dd>
                  </div>
                </dl>

                {selectedSession.message && (
                  <div className="rounded-xl border border-[#062357]/10 bg-[#F6FAFF] p-3 text-xs">
                    <p className="font-semibold text-[#526A92]">Client&apos;s Note</p>
                    <p className="mt-1 text-[#062357]">{selectedSession.message}</p>
                  </div>
                )}

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Session Summary (Visible to Client)
                    </span>
                    {!editingSummary && (
                      <button
                        type="button"
                        onClick={() => setEditingSummary(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#062357]/15 bg-white px-2.5 py-1 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                        <span>{selectedSession.session_summary ? 'Edit' : 'Add Summary'}</span>
                      </button>
                    )}
                  </div>

                  {editingSummary ? (
                    <div className="mt-3 space-y-2.5">
                      <textarea
                        rows={4}
                        value={summaryDraft}
                        onChange={(e) => setSummaryDraft(e.target.value)}
                        placeholder="Write how the session went and key takeaways for the client…"
                        className="w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 text-sm text-[#062357]"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSummary(false);
                            setSummaryDraft(selectedSession.session_summary || '');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#062357]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#526A92]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleSaveSummary()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#062357] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0B357E] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5 text-[#FF941A]" aria-hidden="true" />
                          <span>{saving ? 'Saving…' : 'Save Summary'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed text-[#2B436E]">
                      {selectedSession.session_summary ? (
                        selectedSession.session_summary
                      ) : (
                        <span className="italic text-[#526A92]">No session summary added yet.</span>
                      )}
                    </p>
                  )}

                  {savedNotice && (
                    <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Saved &amp; synced
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#062357]/10 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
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
            placeholder="Search clients by name, email, phone…"
            aria-label="Search client profiles"
            className="w-full rounded-xl border border-[#062357]/14 bg-[#F6FAFF] py-2.5 pl-10 pr-4 text-sm text-[#062357] placeholder:text-[#526A92]"
          />
        </div>

        <button
          type="button"
          onClick={exportClientsCsv}
          disabled={filteredClients.length === 0}
          className="admin-btn inline-flex items-center justify-center gap-2 rounded-xl border border-[#062357]/14 bg-[#F6FAFF] px-3.5 py-2.5 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45 disabled:opacity-45 sm:text-sm"
        >
          <Download className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {filteredClients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#062357]/18 bg-white px-6 py-12 text-center">
          <UserCheck className="mx-auto h-10 w-10 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-[#062357]">No signed-in clients yet</h3>
          <p className="mt-1 text-sm text-[#526A92]">
            When visitors sign in with Google on the booking page, their profile and appointment history appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-[#062357]/10 bg-white shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#062357]/10 bg-[#F6FAFF] text-xs font-semibold text-[#526A92]">
                  <th className="px-4 py-3.5">Client</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Profile</th>
                  <th className="px-4 py-3.5">Bookings</th>
                  <th className="px-4 py-3.5">Last Sign-In</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#062357]/8">
                {filteredClients.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => openClientProfile(c)}
                    className="cursor-pointer transition-colors hover:bg-[#F6FAFF]/80"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {c.picture ? (
                          <img
                            src={c.picture}
                            alt={c.name}
                            className="h-9 w-9 rounded-full border border-[#062357]/15 object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#062357] text-xs font-bold text-white">
                            {c.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <span className="font-bold text-[#062357]">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#2B436E]">
                      <div>{c.email}</div>
                      {c.phone && <div className="mt-0.5 text-[#526A92]">{c.phone}</div>}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#2B436E]">
                      {c.seeking_for || 'Visitor'}
                      {c.student_age_or_grade ? ` · ${c.student_age_or_grade}` : ''}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-[#EAF3FF] px-2.5 py-0.5 text-xs font-bold text-[#1669D9]">
                        {c.total_appointments}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#526A92]">
                      {c.last_login_at?.slice(0, 10) || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs font-semibold text-[#1669D9]">
                      View Profile →
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5 md:hidden">
            {filteredClients.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openClientProfile(c)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#062357]/10 bg-white p-4 text-left shadow-xs"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {c.picture ? (
                    <img
                      src={c.picture}
                      alt={c.name}
                      className="h-10 w-10 shrink-0 rounded-full border border-[#062357]/15 object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#062357] text-xs font-bold text-white">
                      {c.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#062357]">{c.name}</p>
                    <p className="truncate text-xs text-[#526A92]">{c.email}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#EAF3FF] px-2.5 py-0.5 text-xs font-bold text-[#1669D9]">
                  {c.total_appointments}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
