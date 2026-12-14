import { useState } from 'react';
import { CheckCircle2, Mail, Phone, Trash2, UserCheck, XCircle } from 'lucide-react';

export interface CounselorApplication {
  id: number;
  name: string;
  role: string;
  experience: string;
  specializations: string[];
  bio: string;
  session_modes: string[];
  languages: string;
  phone: string;
  email: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  created_at: string;
}

interface ApplicationsManagerProps {
  applications: CounselorApplication[];
  onRefresh: () => Promise<void>;
}

export function ApplicationsManager({ applications, onRefresh }: ApplicationsManagerProps) {
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleDecision = async (id: number, status: 'Approved' | 'Rejected') => {
    setBusyId(id);
    try {
      await fetch('/api/applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setBusyId(id);
    try {
      await fetch(`/api/applications?id=${id}`, { method: 'DELETE' });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs">
        <h2 className="font-display text-xl font-bold text-[#062357]">Counsellor Applications</h2>
        <p className="mt-1 text-sm text-[#2B436E]">
          Review applicants from aarohanme.pages.dev/apply. Approving automatically adds them to your live Counsellors directory.
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#062357]/18 bg-white px-6 py-12 text-center">
          <UserCheck className="mx-auto h-10 w-10 text-[#526A92]" strokeWidth={1.5} aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-[#062357]">No counsellor applications yet</h3>
          <p className="mt-1 text-sm text-[#526A92]">
            When someone submits the Apply as Counsellor form, their application will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-display text-lg font-bold text-[#062357]">{app.name}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        app.status === 'Approved'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : app.status === 'Rejected'
                            ? 'border-rose-200 bg-rose-50 text-rose-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-medium text-[#1669D9]">{app.role}</p>
                  {app.experience && (
                    <p className="mt-0.5 text-xs text-[#526A92]">{app.experience}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => void handleDecision(app.id, 'Approved')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve &amp; Add to Team</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === app.id}
                        onClick={() => void handleDecision(app.id, 'Rejected')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Decline</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busyId === app.id}
                    onClick={() => void handleDelete(app.id)}
                    aria-label={`Delete application from ${app.name}`}
                    className="rounded-xl border border-[#062357]/12 bg-[#F6FAFF] p-2 text-[#526A92] hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {app.bio && (
                <p className="mt-3 text-xs leading-relaxed text-[#2B436E]">{app.bio}</p>
              )}

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#2B436E]">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-[#FF8E16]" aria-hidden="true" />
                  {app.phone}
                </span>
                {app.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#1669D9]" aria-hidden="true" />
                    {app.email}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
