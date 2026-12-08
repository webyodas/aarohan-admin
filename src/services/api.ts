import type { Counselor, Lead, LeadStatus } from '../types';

export const ADMIN_SERVICES = [
  'Child Counselling',
  'Student Counselling',
  'Career Counselling',
  'Parents Counselling',
  'Support in Overseas Education',
  'Group Counselling in Schools & Institutes',
];

export const ADMIN_SESSION_MODES = [
  'In-Person (Palghar West)',
  'Online Video Session',
  'School & Institute Workshop',
];

export function getPublicSiteUrl(counselorSlug?: string): string {
  const isLocal =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const base = isLocal ? 'http://localhost:5173' : 'https://aarohanme.pages.dev';
  return counselorSlug ? `${base}/?counselor=${encodeURIComponent(counselorSlug)}#book` : base;
}

export const adminApi = {
  async getCounselors(): Promise<Counselor[]> {
    const res = await fetch('/api/counselors', { cache: 'no-store' });
    const data = (await res.json()) as { success?: boolean; counselors?: Counselor[]; error?: string };
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch counsellors');
    }
    return data.counselors || [];
  },

  async createCounselor(
    payload: Omit<Counselor, 'id' | 'slug' | 'display_order' | 'created_at' | 'updated_at'>
  ): Promise<Counselor> {
    const res = await fetch('/api/counselors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { success?: boolean; counselor?: Counselor; error?: string };
    if (!res.ok || !data.success || !data.counselor) {
      throw new Error(data.error || 'Failed to add counsellor');
    }
    return data.counselor;
  },

  async updateCounselor(id: number, updates: Partial<Counselor>): Promise<Counselor> {
    const res = await fetch('/api/counselors', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates }),
    });
    const data = (await res.json()) as { success?: boolean; counselor?: Counselor; error?: string };
    if (!res.ok || !data.success || !data.counselor) {
      throw new Error(data.error || 'Failed to update counsellor');
    }
    return data.counselor;
  },

  async deleteCounselor(id: number): Promise<void> {
    const res = await fetch(`/api/counselors?id=${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
    const data = (await res.json()) as { success?: boolean; error?: string };
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to delete counsellor');
    }
  },

  async getLeads(filters?: {
    status?: string;
    counselorId?: string;
    search?: string;
  }): Promise<Lead[]> {
    const url = new URL('/api/leads', window.location.origin);
    if (filters?.status && filters.status !== 'All') {
      url.searchParams.set('status', filters.status);
    }
    if (filters?.counselorId && filters.counselorId !== 'All') {
      url.searchParams.set('counselorId', filters.counselorId);
    }
    if (filters?.search) {
      url.searchParams.set('search', filters.search);
    }
    const res = await fetch(url.toString(), { cache: 'no-store' });
    const data = (await res.json()) as { success?: boolean; leads?: Lead[]; error?: string };
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to fetch leads');
    }
    return data.leads || [];
  },

  async updateLead(
    id: number,
    updates: {
      status?: LeadStatus;
      notes?: string;
      session_summary?: string;
      counselor_id?: number | null;
      counselor_name?: string;
      preferred_date?: string;
      preferred_slot?: string;
      session_mode?: string;
    }
  ): Promise<Lead> {
    const res = await fetch('/api/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...updates }),
    });
    const data = (await res.json()) as { success?: boolean; lead?: Lead; error?: string };
    if (!res.ok || !data.success || !data.lead) {
      throw new Error(data.error || 'Failed to update lead');
    }
    return data.lead;
  },

  async deleteLead(id: number): Promise<void> {
    const res = await fetch(`/api/leads?id=${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
    const data = (await res.json()) as { success?: boolean; error?: string };
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to delete lead');
    }
  },
};
