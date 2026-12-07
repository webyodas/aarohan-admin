import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

interface LocalCounselor {
  id: number;
  slug: string;
  name: string;
  role: string;
  experience: string;
  specializations: string[];
  bio: string;
  session_modes: string[];
  languages: string;
  phone: string;
  availability_status: 'Available' | 'Busy' | 'On Leave';
  is_active: boolean;
  avatar_color: string;
  avatar_url: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface LocalLead {
  id: number;
  reference_code: string;
  name: string;
  phone: string;
  email: string;
  seeking_for: string;
  student_age_or_grade: string;
  service_requested: string;
  focus_pillar: string;
  counselor_id: number | null;
  counselor_name: string;
  session_mode: string;
  preferred_date: string;
  preferred_slot: string;
  message: string;
  status: 'New' | 'Contacted' | 'Scheduled' | 'Completed' | 'Cancelled';
  notes: string;
  created_at: string;
  updated_at: string;
}

interface LocalStore {
  counselors: LocalCounselor[];
  leads: LocalLead[];
  meta: {
    nextCounselorId: number;
    nextLeadId: number;
    nextRefNumber: number;
  };
}

const DEFAULT_SEED: LocalStore = {
  counselors: [
    {
      id: 1,
      slug: 'prahlad-rawal',
      name: 'Prahlad Rawal',
      role: 'Lead Counsellor & Direction Mentor',
      experience: 'Aarohan Counselling Center, Palghar West',
      specializations: [
        'Child Counselling',
        'Student Counselling',
        'Career Counselling',
        'Parents Counselling',
        'Support in Overseas Education',
        'Group Counselling in Schools & Institutes',
      ],
      bio: 'Dedicated to helping children, students, and parents turn everyday distraction, academic uncertainty, and exam anxiety into calm clarity and purposeful daily action.',
      session_modes: [
        'In-Person (Palghar West)',
        'Online Video Session',
        'School & Institute Workshop',
      ],
      languages: 'English, Hindi, Marathi',
      phone: '+91 93254 31992',
      availability_status: 'Available',
      is_active: true,
      avatar_color: '#062357',
      avatar_url: '',
      display_order: 1,
      created_at: '2026-12-07T10:00:00.000Z',
      updated_at: '2026-12-07T10:00:00.000Z',
    },
  ],
  leads: [],
  meta: {
    nextCounselorId: 2,
    nextLeadId: 1,
    nextRefNumber: 1001,
  },
};

function getDbPath(): string {
  return path.resolve(__dirname, '../.local-db/aarohan.json');
}

function readStore(): LocalStore {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(DEFAULT_SEED, null, 2), 'utf-8');
    return structuredClone(DEFAULT_SEED);
  }
  try {
    const raw = fs.readFileSync(dbPath, 'utf-8');
    return JSON.parse(raw) as LocalStore;
  } catch {
    return structuredClone(DEFAULT_SEED);
  }
}

function writeStore(store: LocalStore): void {
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(dbPath, JSON.stringify(store, null, 2), 'utf-8');
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(payload));
}

function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      try {
        resolve(data ? (JSON.parse(data) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') || `counselor-${Date.now()}`
  );
}

export function aarohanLocalApiPlugin(): Plugin {
  return {
    name: 'aarohan-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const url = new URL(req.url, 'http://localhost');
        const method = (req.method || 'GET').toUpperCase();

        if (method === 'OPTIONS') {
          res.statusCode = 204;
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
          res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
          return res.end();
        }

        try {
          if (url.pathname === '/api/counselors') {
            const store = readStore();

            if (method === 'GET') {
              const activeOnly = url.searchParams.get('activeOnly') === 'true';
              const list = activeOnly
                ? store.counselors.filter((c) => c.is_active)
                : store.counselors;
              const sorted = [...list].sort(
                (a, b) => Number(b.is_active) - Number(a.is_active) || a.display_order - b.display_order || a.id - b.id
              );
              return sendJson(res, 200, { success: true, counselors: sorted });
            }

            if (method === 'POST') {
              const body = await readBody(req);
              const name = String(body.name || '').trim();
              const role = String(body.role || '').trim();
              if (!name || !role) {
                return sendJson(res, 400, { success: false, error: 'Counsellor name and role are required' });
              }
              const baseSlug = slugify(name);
              const collision = store.counselors.some((c) => c.slug === baseSlug);
              const slug = collision ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
              const now = new Date().toISOString();
              const maxOrder = store.counselors.reduce((acc, c) => Math.max(acc, c.display_order), 0);

              const created: LocalCounselor = {
                id: store.meta.nextCounselorId++,
                slug,
                name,
                role,
                experience: String(body.experience || '').trim(),
                specializations: Array.isArray(body.specializations)
                  ? body.specializations.map(String)
                  : ['Student Counselling'],
                bio: String(body.bio || '').trim(),
                session_modes: Array.isArray(body.session_modes)
                  ? body.session_modes.map(String)
                  : ['In-Person (Palghar West)', 'Online Video Session'],
                languages: String(body.languages || 'English, Hindi, Marathi').trim(),
                phone: String(body.phone || '').trim(),
                availability_status: (body.availability_status as LocalCounselor['availability_status']) || 'Available',
                is_active: body.is_active === false ? false : true,
                avatar_color: String(body.avatar_color || '#1669D9'),
                avatar_url: String(body.avatar_url || '').trim(),
                display_order: maxOrder + 1,
                created_at: now,
                updated_at: now,
              };

              store.counselors.push(created);
              writeStore(store);
              return sendJson(res, 201, { success: true, message: 'Counsellor added successfully', counselor: created });
            }

            if (method === 'PATCH') {
              const body = await readBody(req);
              const id = Number(body.id);
              const idx = store.counselors.findIndex((c) => c.id === id);
              if (idx === -1) {
                return sendJson(res, 404, { success: false, error: 'Counsellor not found' });
              }
              const current = store.counselors[idx];
              const updated: LocalCounselor = {
                ...current,
                name: body.name !== undefined ? String(body.name).trim() : current.name,
                role: body.role !== undefined ? String(body.role).trim() : current.role,
                experience: body.experience !== undefined ? String(body.experience).trim() : current.experience,
                bio: body.bio !== undefined ? String(body.bio).trim() : current.bio,
                languages: body.languages !== undefined ? String(body.languages).trim() : current.languages,
                phone: body.phone !== undefined ? String(body.phone).trim() : current.phone,
                availability_status:
                  body.availability_status !== undefined
                    ? (body.availability_status as LocalCounselor['availability_status'])
                    : current.availability_status,
                is_active: body.is_active !== undefined ? Boolean(body.is_active) : current.is_active,
                avatar_color: body.avatar_color !== undefined ? String(body.avatar_color) : current.avatar_color,
                avatar_url: body.avatar_url !== undefined ? String(body.avatar_url).trim() : current.avatar_url,
                specializations: Array.isArray(body.specializations)
                  ? body.specializations.map(String)
                  : current.specializations,
                session_modes: Array.isArray(body.session_modes)
                  ? body.session_modes.map(String)
                  : current.session_modes,
                display_order:
                  body.display_order !== undefined ? Number(body.display_order) : current.display_order,
                updated_at: new Date().toISOString(),
              };

              store.counselors[idx] = updated;
              writeStore(store);
              return sendJson(res, 200, { success: true, counselor: updated });
            }

            if (method === 'DELETE') {
              const id = Number(url.searchParams.get('id'));
              const target = store.counselors.find((c) => c.id === id);
              if (!target) {
                return sendJson(res, 404, { success: false, error: 'Counsellor not found' });
              }
              const activeCount = store.counselors.filter((c) => c.is_active).length;
              if (target.is_active && activeCount <= 1) {
                return sendJson(res, 400, {
                  success: false,
                  error: 'At least one active counsellor must remain available for bookings.',
                });
              }
              store.counselors = store.counselors.filter((c) => c.id !== id);
              writeStore(store);
              return sendJson(res, 200, { success: true, message: 'Counsellor removed' });
            }
          }

          if (url.pathname === '/api/leads') {
            const store = readStore();

            if (method === 'GET') {
              const status = url.searchParams.get('status');
              const counselorId = url.searchParams.get('counselorId');
              const search = (url.searchParams.get('search') || '').trim().toLowerCase();

              let list = [...store.leads];
              if (status && status !== 'All') {
                list = list.filter((l) => l.status === status);
              }
              if (counselorId && counselorId !== 'All') {
                list = list.filter((l) => l.counselor_id === Number(counselorId));
              }
              if (search) {
                list = list.filter(
                  (l) =>
                    l.name.toLowerCase().includes(search) ||
                    l.phone.toLowerCase().includes(search) ||
                    l.email.toLowerCase().includes(search) ||
                    l.service_requested.toLowerCase().includes(search) ||
                    l.counselor_name.toLowerCase().includes(search) ||
                    l.reference_code.toLowerCase().includes(search)
                );
              }
              list.sort((a, b) => b.id - a.id);
              return sendJson(res, 200, { success: true, leads: list });
            }

            if (method === 'POST') {
              const body = await readBody(req);
              const name = String(body.name || '').trim();
              const phone = String(body.phone || '').trim();
              const serviceRequested = String(body.service_requested || '').trim();
              if (!name || !phone || !serviceRequested) {
                return sendJson(res, 400, {
                  success: false,
                  error: 'Name, phone number, and counselling service are required',
                });
              }

              const now = new Date().toISOString();
              const referenceCode = `AAR-${store.meta.nextRefNumber++}`;
              const created: LocalLead = {
                id: store.meta.nextLeadId++,
                reference_code: referenceCode,
                name,
                phone,
                email: String(body.email || '').trim(),
                seeking_for: String(body.seeking_for || 'Student').trim(),
                student_age_or_grade: String(body.student_age_or_grade || '').trim(),
                service_requested: serviceRequested,
                focus_pillar: String(body.focus_pillar || '').trim(),
                counselor_id: body.counselor_id ? Number(body.counselor_id) : null,
                counselor_name: String(body.counselor_name || 'Prahlad Rawal').trim(),
                session_mode: String(body.session_mode || 'In-Person (Palghar West)').trim(),
                preferred_date: String(body.preferred_date || '').trim(),
                preferred_slot: String(body.preferred_slot || 'Flexible').trim(),
                message: String(body.message || '').trim(),
                status: 'New',
                notes: '',
                created_at: now,
                updated_at: now,
              };

              store.leads.unshift(created);
              writeStore(store);
              return sendJson(res, 201, {
                success: true,
                message: 'Appointment request submitted successfully',
                lead: created,
              });
            }

            if (method === 'PATCH') {
              const body = await readBody(req);
              const id = Number(body.id);
              const idx = store.leads.findIndex((l) => l.id === id);
              if (idx === -1) {
                return sendJson(res, 404, { success: false, error: 'Lead not found' });
              }
              const current = store.leads[idx];
              const updated: LocalLead = {
                ...current,
                status:
                  body.status !== undefined
                    ? (body.status as LocalLead['status'])
                    : current.status,
                notes: body.notes !== undefined ? String(body.notes) : current.notes,
                counselor_id:
                  body.counselor_id !== undefined
                    ? body.counselor_id === null
                      ? null
                      : Number(body.counselor_id)
                    : current.counselor_id,
                counselor_name:
                  body.counselor_name !== undefined
                    ? String(body.counselor_name).trim()
                    : current.counselor_name,
                session_mode:
                  body.session_mode !== undefined
                    ? String(body.session_mode).trim()
                    : current.session_mode,
                preferred_date:
                  body.preferred_date !== undefined
                    ? String(body.preferred_date).trim()
                    : current.preferred_date,
                preferred_slot:
                  body.preferred_slot !== undefined
                    ? String(body.preferred_slot).trim()
                    : current.preferred_slot,
                updated_at: new Date().toISOString(),
              };

              store.leads[idx] = updated;
              writeStore(store);
              return sendJson(res, 200, { success: true, lead: updated });
            }

            if (method === 'DELETE') {
              const id = Number(url.searchParams.get('id'));
              store.leads = store.leads.filter((l) => l.id !== id);
              writeStore(store);
              return sendJson(res, 200, { success: true, message: 'Lead deleted' });
            }
          }

          return sendJson(res, 404, { success: false, error: 'Unknown API route' });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Local API error';
          return sendJson(res, 500, { success: false, error: message });
        }
      });
    },
  };
}
