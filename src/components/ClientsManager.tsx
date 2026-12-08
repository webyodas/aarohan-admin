import { useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, FileText, Mail, Phone, Save, UserCheck } from 'lucide-react';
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
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  const clientLeads = selectedClient
    ? leads.filter(
        (l) =>
          (selectedClient.email && l.email.toLowerCase() === selectedClient.email.toLowerCase()) ||
          (selectedClient.phone && l.phone === selectedClient.phone)
      )
    : [];

  const handleSaveSummary = async (lead: Lead) => {
    const summaryText = drafts[lead.id] ?? lead.session_summary ?? '';
    setSavingId(lead.id);
    setSavedId(null);
    try {
      await adminApi.updateLead(lead.id, { session_summary: summaryText });
      await onRefresh();
      setSavedId(lead.id);
      setTimeout(() => setSavedId(null), 2500);
    } finally {
      setSavingId(null);
    }
  };

  if (selectedClient) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setSelectedClient(null)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#062357]/14 bg-white px-4 py-2 text-xs font-semibold text-[#062357] shadow-xs hover:border-[#1669D9]/45 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Clients</span>
        </button>

        <div className="rounded-2xl border border-[#062357]/10 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {selectedClient.picture ? (
                <img
                  src={selectedClient.picture}
                  alt={selectedClient.name}
                  className="h-14 w-14 rounded-full border border-[#062357]/15 object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#062357] text-base font-bold text-white">
                  {selectedClient.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div>
                <h2 className="font-display text-xl font-bold text-[#062357]">
                  {selectedClient.name}
                </h2>
                <p className="text-xs text-[#526A92]">
                  {selectedClient.seeking_for || 'Visitor'}
                  {selectedClient.student_age_or_grade
                    ? ` · ${selectedClient.student_age_or_grade}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-[#2B436E]">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F6FAFF] px-3 py-2 font-semibold">
                <Mail className="h-3.5 w-3.5 text-[#1669D9]" aria-hidden="true" />
                {selectedClient.email}
              </span>
              {selectedClient.phone && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F6FAFF] px-3 py-2 font-semibold">
                  <Phone className="h-3.5 w-3.5 text-[#FF8E16]" aria-hidden="true" />
                  {selectedClient.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#062357]/10 bg-white p-6 shadow-xs">
          <h3 className="font-display text-lg font-bold text-[#062357]">
            Sessions &amp; Counsellor Summaries ({clientLeads.length})
          </h3>

          {clientLeads.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#062357]/15 bg-[#F6FAFF] p-8 text-center">
              <Calendar className="mx-auto h-8 w-8 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-[#062357]">No bookings for this client yet</p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {clientLeads.map((lead) => {
                const value = drafts[lead.id] ?? lead.session_summary ?? '';
                return (
                  <div
                    key={lead.id}
                    className="rounded-2xl border border-[#062357]/10 bg-[#F6FAFF] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#1669D9]">{lead.reference_code}</span>
                        <h4 className="mt-0.5 text-sm font-bold text-[#062357]">
                          {lead.service_requested} · {lead.counselor_name}
                        </h4>
                        <p className="text-xs text-[#526A92]">
                          {lead.session_mode}
                          {lead.preferred_date
                            ? ` · ${lead.preferred_date.split('-').reverse().join('/')}`
                            : ''}{' '}
                          ({lead.preferred_slot})
                        </p>
                      </div>
                      <span className="rounded-full border border-[#062357]/12 bg-white px-2.5 py-0.5 text-xs font-bold text-[#062357]">
                        {lead.status}
                      </span>
                    </div>

                    <div className="mt-3">
                      <label
                        htmlFor={`summary-${lead.id}`}
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#062357]"
                      >
                        <FileText className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Session Summary (Visible to Client)</span>
                      </label>
                      <textarea
                        id={`summary-${lead.id}`}
                        rows={3}
                        value={value}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [lead.id]: e.target.value }))
                        }
                        placeholder="Write how the session went and key takeaways for the client…"
                        className="mt-1.5 w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-[#062357]"
                      />
                      <div className="mt-2 flex items-center justify-between gap-3">
                        {savedId === lead.id ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Saved &amp; synced
                          </span>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          disabled={savingId === lead.id}
                          onClick={() => void handleSaveSummary(lead)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#062357] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B357E] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5 text-[#FF941A]" aria-hidden="true" />
                          <span>{savingId === lead.id ? 'Saving…' : 'Save Summary'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs">
        <h2 className="font-display text-xl font-bold text-[#062357]">Client Profiles</h2>
        <p className="mt-1 text-sm text-[#2B436E]">
          Click any client to view their full profile, session history, and add session summaries.
        </p>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#062357]/18 bg-white px-6 py-12 text-center">
          <UserCheck className="mx-auto h-10 w-10 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-[#062357]">No signed-in clients yet</h3>
          <p className="mt-1 text-sm text-[#526A92]">
            When visitors sign in with Google on the booking page, their profile and appointment history appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {clients.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedClient(c)}
              className="rounded-2xl border border-[#062357]/10 bg-white p-5 text-left shadow-xs transition-colors hover:border-[#1669D9]/45"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {c.picture ? (
                    <img
                      src={c.picture}
                      alt={c.name}
                      className="h-11 w-11 rounded-full border border-[#062357]/15 object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#062357] text-sm font-bold text-white">
                      {c.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <h3 className="font-display text-base font-bold text-[#062357]">{c.name}</h3>
                    <p className="text-xs text-[#526A92]">
                      {c.seeking_for || 'Visitor'}
                      {c.student_age_or_grade ? ` · ${c.student_age_or_grade}` : ''}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#EAF3FF] px-2.5 py-1 text-xs font-bold text-[#1669D9]">
                  {c.total_appointments} {c.total_appointments === 1 ? 'booking' : 'bookings'}
                </span>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-[#062357]/8 pt-3 text-xs text-[#2B436E]">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#1669D9]" aria-hidden="true" />
                  <span>{c.email}</span>
                </div>
                {c.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#FF8E16]" aria-hidden="true" />
                    <span>{c.phone}</span>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
