-- Aarohan Counselling & Guidance Center — Cloudflare D1 Schema
-- Run via: npx wrangler d1 execute aarohan-db --file=schema.sql

CREATE TABLE IF NOT EXISTS counselors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  experience TEXT DEFAULT '',
  specializations TEXT NOT NULL DEFAULT '[]',
  bio TEXT NOT NULL DEFAULT '',
  session_modes TEXT NOT NULL DEFAULT '["In-Person (Palghar West)","Online Video Session"]',
  languages TEXT DEFAULT 'English, Hindi, Marathi',
  phone TEXT DEFAULT '',
  availability_status TEXT NOT NULL DEFAULT 'Available' CHECK (availability_status IN ('Available', 'Busy', 'On Leave')),
  is_active INTEGER NOT NULL DEFAULT 1,
  avatar_color TEXT DEFAULT '#062357',
  avatar_url TEXT DEFAULT '',
  display_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  seeking_for TEXT NOT NULL DEFAULT 'Student',
  student_age_or_grade TEXT DEFAULT '',
  service_requested TEXT NOT NULL,
  focus_pillar TEXT DEFAULT '',
  counselor_id INTEGER,
  counselor_name TEXT NOT NULL DEFAULT 'Prahlad Rawal',
  session_mode TEXT NOT NULL DEFAULT 'In-Person (Palghar West)',
  preferred_date TEXT DEFAULT '',
  preferred_slot TEXT DEFAULT 'Flexible',
  message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Scheduled', 'Completed', 'Cancelled')),
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_counselor ON leads(counselor_id);
CREATE INDEX IF NOT EXISTS idx_counselors_active ON counselors(is_active, display_order);

-- Initial Counsellor Seed: Prahlad Rawal (Customer can add more from aarohan-admin)
INSERT OR IGNORE INTO counselors (
  id,
  slug,
  name,
  role,
  experience,
  specializations,
  bio,
  session_modes,
  languages,
  phone,
  availability_status,
  is_active,
  avatar_color,
  display_order
) VALUES (
  1,
  'prahlad-rawal',
  'Prahlad Rawal',
  'Lead Counsellor & Direction Mentor',
  'Aarohan Counselling Center, Palghar West',
  '["Child Counselling","Student Counselling","Career Counselling","Parents Counselling","Support in Overseas Education","Group Counselling in Schools & Institutes"]',
  'Dedicated to helping children, students, and parents turn everyday distraction, academic uncertainty, and exam anxiety into calm clarity and purposeful daily action.',
  '["In-Person (Palghar West)","Online Video Session","School & Institute Workshop"]',
  'English, Hindi, Marathi',
  '+91 93254 31992',
  'Available',
  1,
  '#062357',
  1
);
