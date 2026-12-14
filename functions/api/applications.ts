interface Env {
  DB: D1Database;
}

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export const onRequestOptions: PagesFunction = async () =>
  new Response(null, { status: 204, headers: CORS_HEADERS });

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const res = await env.DB.prepare(
    'SELECT * FROM counselor_applications ORDER BY created_at DESC, id DESC'
  ).all();

  const applications = (res.results || []).map((row) => ({
    ...row,
    specializations: JSON.parse(String(row.specializations || '[]')),
    session_modes: JSON.parse(String(row.session_modes || '[]')),
  }));

  return new Response(JSON.stringify({ success: true, applications }), {
    status: 200,
    headers: CORS_HEADERS,
  });
};

export const onRequestPatch: PagesFunction<Env> = async ({ env, request }) => {
  const body = (await request.json()) as { id?: number; status?: 'Approved' | 'Rejected' };
  const id = Number(body.id);
  const status = body.status;
  if (!id || (status !== 'Approved' && status !== 'Rejected')) {
    return new Response(JSON.stringify({ success: false, error: 'Invalid request' }), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }

  const appRow = (await env.DB.prepare('SELECT * FROM counselor_applications WHERE id = ?')
    .bind(id)
    .first()) as Record<string, unknown> | null;

  if (!appRow) {
    return new Response(JSON.stringify({ success: false, error: 'Application not found' }), {
      status: 404,
      headers: CORS_HEADERS,
    });
  }

  await env.DB.prepare('UPDATE counselor_applications SET status = ? WHERE id = ?')
    .bind(status, id)
    .run();

  if (status === 'Approved' && appRow.status !== 'Approved') {
    const name = String(appRow.name || '').trim();
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${baseSlug || 'counsellor'}-${Date.now().toString().slice(-4)}`;

    await env.DB.prepare(
      `INSERT INTO counselors (
        slug, name, role, experience, specializations, bio, session_modes, languages, phone,
        availability_status, is_active, avatar_color, display_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Available', 1, '#1669D9', 10)`
    )
      .bind(
        slug,
        name,
        String(appRow.role || 'Counsellor'),
        String(appRow.experience || ''),
        String(appRow.specializations || '[]'),
        String(appRow.bio || ''),
        String(appRow.session_modes || '[]'),
        String(appRow.languages || 'English, Hindi'),
        String(appRow.phone || '')
      )
      .run();
  }

  return new Response(JSON.stringify({ success: true }), { status: 200, headers: CORS_HEADERS });
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, request }) => {
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) {
    return new Response(JSON.stringify({ success: false, error: 'Missing id' }), {
      status: 400,
      headers: CORS_HEADERS,
    });
  }
  await env.DB.prepare('DELETE FROM counselor_applications WHERE id = ?').bind(id).run();
  return new Response(JSON.stringify({ success: true }), { status: 200, headers: CORS_HEADERS });
};
