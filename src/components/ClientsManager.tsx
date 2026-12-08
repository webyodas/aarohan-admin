import { Mail, Phone, UserCheck } from 'lucide-react';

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
}

export function ClientsManager({ clients }: ClientsManagerProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs">
        <h2 className="font-display text-xl font-bold text-[#062357]">Client Profiles</h2>
        <p className="mt-1 text-sm text-[#2B436E]">
          Visitors who signed in with Google on aarohanme.pages.dev and their saved contact details.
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
            <div
              key={c.id}
              className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs"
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
