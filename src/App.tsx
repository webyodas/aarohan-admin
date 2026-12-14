import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BellOff,
  Calendar,
  CalendarClock,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AdminLogin } from './components/AdminLogin';
import { CounselorsManager } from './components/CounselorsManager';
import { KpiCards } from './components/KpiCards';
import { LeadsManager } from './components/LeadsManager';
import { ClientsManager, type ClientProfile } from './components/ClientsManager';
import { ApplicationsManager, type CounselorApplication } from './components/ApplicationsManager';
import { adminApi, getPublicSiteUrl } from './services/api';
import type { Counselor, Lead } from './types';

type TabKey = 'leads' | 'counselors' | 'overview' | 'clients' | 'applications';

const AUTH_SESSION_KEY = 'aarohan_admin_authed_v1';

export function App() {
  const [authed, setAuthed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const getTabFromLocation = (): TabKey => {
    const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    if (path === '/leads' || path === '/appointments') return 'leads';
    if (path === '/clients' || path.startsWith('/clients/')) return 'clients';
    if (path === '/counselors') return 'counselors';
    if (path === '/applications') return 'applications';
    if (path === '/overview') return 'overview';
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param === 'counselors') return 'counselors';
    if (param === 'leads') return 'leads';
    if (param === 'clients') return 'clients';
    return 'overview';
  };

  const [activeTab, setActiveTab] = useState<TabKey>(getTabFromLocation);

  const navigateTab = useCallback((tab: TabKey) => {
    setActiveTab(tab);
    const targetPath = `/${tab}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setActiveTab(getTabFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [counselors, setCounselors] = useState<Counselor[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [applications, setApplications] = useState<CounselorApplication[]>([]);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [calendarEmail, setCalendarEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [openAddModalCounter, setOpenAddModalCounter] = useState(0);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setPushEnabled(Boolean(sub)))
      .catch(() => {});
  }, []);

  const togglePushNotifications = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    setPushBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await fetch('/api/push-subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setPushEnabled(false);
      } else {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') return;
        const keyRes = await fetch('/api/push-subscribe');
        const keyData = (await keyRes.json()) as { publicKey?: string };
        if (!keyData.publicKey) return;
        const padding = '='.repeat((4 - (keyData.publicKey.length % 4)) % 4);
        const base64 = (keyData.publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
        const raw = atob(base64);
        const applicationServerKey = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) applicationServerKey[i] = raw.charCodeAt(i);
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
        await fetch('/api/push-subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sub.toJSON()),
        });
        setPushEnabled(true);
      }
    } finally {
      setPushBusy(false);
    }
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cList, lList, uRes, aRes, calRes] = await Promise.all([
        adminApi.getCounselors(),
        adminApi.getLeads(),
        fetch('/api/users').then((r) => (r.ok ? r.json() : { users: [] })).catch(() => ({ users: [] })),
        fetch('/api/applications').then((r) => (r.ok ? r.json() : { applications: [] })).catch(() => ({ applications: [] })),
        fetch('/api/calendar/status').then((r) => (r.ok ? r.json() : { connected: false })).catch(() => ({ connected: false })),
      ]);
      setCounselors(cList);
      setLeads(lList);
      setClients((uRes as { users?: ClientProfile[] }).users || []);
      setApplications((aRes as { applications?: CounselorApplication[] }).applications || []);
      setCalendarConnected(Boolean((calRes as { connected?: boolean }).connected));
      setCalendarEmail((calRes as { email?: string }).email || '');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authed) {
      void loadAll();
    }
  }, [authed, loadAll]);

  const handleLogin = () => {
    localStorage.setItem(AUTH_SESSION_KEY, 'true');
    setAuthed(true);
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_SESSION_KEY);
    setAuthed(false);
  };

  const triggerQuickAddCounselor = () => {
    navigateTab('counselors');
    setOpenAddModalCounter((n) => n + 1);
  };

  if (!authed) {
    return <AdminLogin onSuccess={handleLogin} />;
  }

  const navItems: { id: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'leads', label: 'Appointments & Leads', icon: CalendarClock },
    { id: 'clients', label: 'Clients', icon: Users },
    { id: 'counselors', label: 'Counsellors', icon: Users },
    { id: 'applications', label: 'Applications', icon: UserCheck },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F6FAFF] text-[#062357] lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#062357]/10 bg-white p-5 lg:flex">
        <div>
          <div className="flex items-center gap-3 px-1">
            <img
              src="/assets/aarohan-emblem.png"
              alt="Aarohan emblem"
              width={36}
              height={29}
              className="h-8 w-auto object-contain"
            />
            <span className="h-6 w-px bg-[#062357]/15" aria-hidden="true" />
            <div>
              <img
                src="/assets/aarohan-wordmark-dark.png"
                alt="Aarohan"
                width={116}
                height={17}
                className="h-3.5 w-auto object-contain object-left"
              />
              <p className="mt-0.5 text-[11px] font-medium text-[#526A92]">Admin Desk</p>
            </div>
          </div>

          <nav className="mt-8 space-y-1.5" aria-label="Admin sections">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`admin-btn flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold ${
                    active
                      ? 'bg-[#EAF3FF] text-[#062357] ring-1 ring-[#1669D9]/25'
                      : 'text-[#526A92] hover:bg-[#F6FAFF] hover:text-[#062357]'
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 ${active ? 'text-[#1669D9]' : 'text-[#526A92]'}`}
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

        </div>

        <div className="space-y-2.5 border-t border-[#062357]/10 pt-4">
          <a
            href={getPublicSiteUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl border border-[#062357]/12 bg-[#F6FAFF] px-3.5 py-2.5 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45"
          >
            <span>Open Public Site</span>
            <ArrowUpRight className="h-4 w-4 text-[#1669D9]" strokeWidth={2} aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#526A92] hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#062357]/10 bg-white/92 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aarohan-emblem.png"
                alt="Aarohan emblem"
                width={32}
                height={26}
                className="h-7 w-auto lg:hidden"
              />
              <div>
                <h1 className="font-display text-lg font-bold text-[#062357] sm:text-xl">
                  {activeTab === 'overview'
                    ? 'Center Overview'
                    : activeTab === 'leads'
                      ? 'Appointments & Leads'
                      : 'Counsellors'}
                </h1>
                <p className="text-xs text-[#526A92]">Aarohan Admin, Palghar West</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {calendarConnected ? (
                <span
                  title={`Synced to ${calendarEmail || 'Google Calendar'}`}
                  className="hidden items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 sm:inline-flex"
                >
                  <Calendar className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Calendar Synced</span>
                </span>
              ) : (
                <a
                  href="/api/calendar/connect"
                  className="admin-btn inline-flex items-center gap-1.5 rounded-xl border border-[#062357]/14 bg-[#F6FAFF] px-3 py-2 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#1669D9]" aria-hidden="true" />
                  <span className="hidden sm:inline">Connect Calendar</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => void togglePushNotifications()}
                disabled={pushBusy}
                title={pushEnabled ? 'Disable background alerts' : 'Enable background alerts'}
                className={`admin-btn inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  pushEnabled
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-[#062357]/14 bg-[#F6FAFF] text-[#062357] hover:border-[#1669D9]/45'
                }`}
              >
                {pushEnabled ? (
                  <Bell className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <BellOff className="h-3.5 w-3.5 text-[#526A92]" strokeWidth={2} aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{pushEnabled ? 'Alerts On' : 'Enable Alerts'}</span>
              </button>

              <button
                type="button"
                onClick={() => void loadAll()}
                className="admin-btn inline-flex items-center gap-1.5 rounded-xl border border-[#062357]/14 bg-[#F6FAFF] px-3 py-2 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#1669D9]' : ''}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={triggerQuickAddCounselor}
                className="admin-btn inline-flex items-center gap-1.5 rounded-xl bg-[#062357] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0B357E]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#FF941A]" strokeWidth={2.2} aria-hidden="true" />
                <span>Add Counsellor</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-1.5 lg:hidden">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold ${
                    active
                      ? 'bg-[#062357] text-white'
                      : 'border border-[#062357]/10 bg-[#F6FAFF] text-[#2B436E]'
                  }`}
                >
                  {item.label === 'Appointments & Leads' ? 'Bookings' : item.label}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === 'overview' ? (
            <>
              <KpiCards leads={leads} counselors={counselors} />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#062357]">
                    Recent Appointment Inquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTab('leads')}
                    className="text-xs font-semibold text-[#1669D9] hover:underline"
                  >
                    View all
                  </button>
                </div>

                {leads.length === 0 ? (
                  <p className="mt-4 text-sm text-[#526A92]">
                    No bookings received yet. New inquiries submitted on aarohanme.pages.dev will appear here automatically.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {leads.slice(0, 5).map((lead) => (
                      <div
                        key={lead.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#062357]/8 bg-[#F6FAFF] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#062357]">{lead.name}</p>
                          <p className="truncate text-[#526A92]">
                            {lead.service_requested} — {lead.counselor_name}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#062357]/12 bg-white px-2.5 py-0.5 font-semibold text-[#062357]">
                          {lead.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#062357]">
                    Active Counsellors
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateTab('counselors')}
                    className="text-xs font-semibold text-[#1669D9] hover:underline"
                  >
                    Manage team
                  </button>
                </div>

                <div className="mt-4 space-y-2.5">
                  {counselors.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#062357]/8 bg-[#F6FAFF] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#062357]">{c.name}</p>
                        <p className="truncate text-[#526A92]">{c.role}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                        {c.availability_status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
            </>
          ) : activeTab === 'leads' ? (
            <LeadsManager leads={leads} counselors={counselors} onRefresh={loadAll} />
          ) : activeTab === 'clients' ? (
            <ClientsManager clients={clients} leads={leads} onRefresh={loadAll} />
          ) : activeTab === 'applications' ? (
            <ApplicationsManager applications={applications} onRefresh={loadAll} />
          ) : (
            <CounselorsManager
              counselors={counselors}
              onRefresh={loadAll}
              openModalTrigger={openAddModalCounter}
            />
          )}
        </main>

        <footer className="flex items-center justify-between gap-3 border-t border-[#062357]/10 bg-white px-4 py-4 text-xs text-[#526A92] sm:px-6 lg:px-8">
          <span>Aarohan Counselling &amp; Guidance Center, Palghar West</span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold text-[#526A92] hover:bg-rose-50 hover:text-rose-700 lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </footer>
      </div>
    </div>
  );
}

export default App;
