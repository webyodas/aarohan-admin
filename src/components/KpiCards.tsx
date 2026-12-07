import { CalendarCheck2, Clock, Inbox, Users } from 'lucide-react';
import type { Counselor, Lead } from '../types';

interface KpiCardsProps {
  leads: Lead[];
  counselors: Counselor[];
}

export function KpiCards({ leads, counselors }: KpiCardsProps) {
  const newCount = leads.filter((l) => l.status === 'New').length;
  const scheduledCount = leads.filter((l) => l.status === 'Scheduled').length;
  const completedCount = leads.filter((l) => l.status === 'Completed').length;
  const activeCounselors = counselors.filter((c) => c.is_active).length;
  const availableNow = counselors.filter(
    (c) => c.is_active && c.availability_status === 'Available',
  ).length;

  return (
    <section
      aria-label="Center summary"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Primary Action Focus: Waiting Follow-up + Total Inquiries */}
      <div className="relative overflow-hidden rounded-2xl bg-[#062357] p-5 text-white shadow-sm lg:col-span-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FFD099]">
              <Clock className="h-3.5 w-3.5 text-[#FF941A]" strokeWidth={2.2} aria-hidden="true" />
              <span>Waiting Follow-up</span>
            </div>
            <p className="font-display mt-2 text-4xl font-bold tracking-tight tabular-nums">
              {newCount}
            </p>
            <p className="mt-1 text-xs text-white/75">
              {newCount > 0
                ? 'New leads awaiting a WhatsApp or phone call'
                : 'All incoming inquiries have been reviewed'}
            </p>
          </div>

          <div className="rounded-xl border border-white/12 bg-white/8 px-3.5 py-2.5 text-right">
            <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium text-white/75">
              <Inbox className="h-3.5 w-3.5 text-[#7CB7FF]" strokeWidth={2} aria-hidden="true" />
              <span>Total</span>
            </div>
            <p className="font-display mt-0.5 text-2xl font-bold tabular-nums">{leads.length}</p>
            <p className="text-[11px] text-white/65">{completedCount} completed</p>
          </div>
        </div>
      </div>

      {/* Unified Operations Ledger: Scheduled Sessions & Counsellor Roster */}
      <div className="grid grid-cols-1 divide-y divide-[#062357]/10 rounded-2xl border border-[#062357]/10 bg-white shadow-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:col-span-7">
        <div className="flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#2B436E]">Scheduled Sessions</span>
            </div>
            <CalendarCheck2
              className="h-4.5 w-4.5 text-emerald-600"
              strokeWidth={1.9}
              aria-hidden="true"
            />
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-3">
            <p className="font-display text-3xl font-bold tracking-tight text-[#062357] tabular-nums">
              {scheduledCount}
            </p>
            <span className="text-xs text-[#526A92]">Confirmed on calendar</span>
          </div>
        </div>

        <div className="flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1669D9]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#2B436E]">Counsellor Roster</span>
            </div>
            <Users className="h-4.5 w-4.5 text-[#1669D9]" strokeWidth={1.9} aria-hidden="true" />
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-1.5">
              <p className="font-display text-3xl font-bold tracking-tight text-[#062357] tabular-nums">
                {activeCounselors}
              </p>
              <span className="text-xs font-medium text-[#526A92]">/ {counselors.length} total</span>
            </div>
            <span className="rounded-full bg-[#EAF3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1669D9]">
              {availableNow} available
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
