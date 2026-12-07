import { CalendarCheck2, Clock, Inbox, Users } from 'lucide-react';
import type { Counselor, Lead } from '../types';

interface KpiCardsProps {
  leads: Lead[];
  counselors: Counselor[];
}

export function KpiCards({ leads, counselors }: KpiCardsProps) {
  const newCount = leads.filter((l) => l.status === 'New').length;
  const scheduledCount = leads.filter((l) => l.status === 'Scheduled').length;
  const activeCounselors = counselors.filter((c) => c.is_active).length;

  const cards = [
    {
      label: 'Total Inquiries',
      value: leads.length,
      sub: `${leads.filter((l) => l.status === 'Completed').length} sessions completed`,
      icon: Inbox,
      tone: 'text-[#1669D9] bg-[#EAF3FF] border-[#1669D9]/20',
    },
    {
      label: 'New Waiting Follow-up',
      value: newCount,
      sub: newCount > 0 ? 'Needs prompt WhatsApp or call reply' : 'All new leads reviewed',
      icon: Clock,
      tone: 'text-[#B94E00] bg-[#FFF3E4] border-[#FF941A]/30',
    },
    {
      label: 'Scheduled Sessions',
      value: scheduledCount,
      sub: 'Confirmed appointments on calendar',
      icon: CalendarCheck2,
      tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Active Counsellors',
      value: activeCounselors,
      sub: `${counselors.length} total in directory`,
      icon: Users,
      tone: 'text-[#062357] bg-[#EAF3FF] border-[#062357]/15',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#526A92]">{card.label}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${card.tone}`}>
                <Icon className="h-4.5 w-4.5" strokeWidth={1.9} aria-hidden="true" />
              </span>
            </div>
            <p className="font-display mt-3 text-3xl font-bold tracking-tight text-[#062357] tabular-nums">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[#526A92]">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
