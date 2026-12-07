interface Env {
  DB: D1Database;
}

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function parseJsonArray(val: unknown, fallback: string[] = []): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(String) : fallback;
    } catch {
      return val.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return fallback;
}

function formatCounselor(row: Record<string, unknown>) {
  return {
    ...row,
    id: Number(row.id),
    specializations: parseJsonArray(row.specializations),
    session_modes: parseJsonArray(row.session_modes, ['In-Person (Palghar West)', 'Online Video Session']),
    is_active: Boolean(row.is_active),
    display_order: Number(row.display_order || 0),
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '') || `counselor-${Date.now()}`;
}

export const onRequestOptions: PagesFunction = async () =>
  new Response(null, { status: 204, headers: CORS_HEADERS });

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    if (!env.DB) {
      return new Response(JSON.stringify({ success: false, error: "D1 binding 'DB' not configured" }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const url = new URL(request.url);
    const activeOnly = url.searchParams.get('activeOnly') === 'true';

    const query = activeOnly
      ? 'SELECT * FROM counselors WHERE is_active = 1 ORDER BY display_order ASC, id ASC'
      : 'SELECT * FROM counselors ORDER BY is_active DESC, display_order ASC, id ASC';

    const { results } = await env.DB.prepare(query).all();
    const counselors = (results || []).map((r) => formatCounselor(r as Record<string, unknown>));

    return new Response(JSON.stringify({ success: true, counselors }), { headers: CORS_HEADERS });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load counselors';
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  try {
    if (!env.DB) {
      return new Response(JSON.stringify({ success: false, error: "D1 binding 'DB' not configured" }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name || '').trim();
    const role = String(body.role || '').trim();

    if (!name || !role) {
      return new Response(
        JSON.stringify({ success: false, error: 'Counsellor name and role are required' }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const baseSlug = slugify(name);
    const existing = await env.DB.prepare('SELECT id FROM counselors WHERE slug = ?').bind(baseSlug).first();
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const specializations = JSON.stringify(parseJsonArray(body.specializations));
    const sessionModes = JSON.stringify(
      parseJsonArray(body.session_modes, ['In-Person (Palghar West)', 'Online Video Session'])
    );

    const maxOrderRow = (await env.DB.prepare('SELECT MAX(display_order) as maxOrder FROM counselors').first()) as {
      maxOrder?: number;
    } | null;
    const nextOrder = Number(maxOrderRow?.maxOrder || 0) + 1;

    const res = await env.DB.prepare(
      `INSERT INTO counselors (
        slug, name, role, experience, specializations, bio, session_modes,
        languages, phone, availability_status, is_active, avatar_color, avatar_url, display_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        slug,
        name,
        role,
        String(body.experience || '').trim(),
        specializations,
        String(body.bio || '').trim(),
        sessionModes,
        String(body.languages || 'English, Hindi, Marathi').trim(),
        String(body.phone || '').trim(),
        String(body.availability_status || 'Available'),
        body.is_active === false ? 0 : 1,
        String(body.avatar_color || '#1669D9'),
        String(body.avatar_url || '').trim(),
        nextOrder
      )
      .run();

    const created = await env.DB.prepare('SELECT * FROM counselors WHERE id = ?')
      .bind(res.meta.last_row_id)
      .first();

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Counsellor added successfully',
        counselor: created ? formatCounselor(created as Record<string, unknown>) : null,
      }),
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create counselor';
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
};

export const onRequestPatch: PagesFunction<Env> = async ({ env, request }) => {
  try {
    if (!env.DB) {
      return new Response(JSON.stringify({ success: false, error: "D1 binding 'DB' not configured" }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const id = Number(body.id);
    if (!id) {
      return new Response(JSON.stringify({ success: false, error: 'Counsellor id is required' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    const sets: string[] = [];
    const params: unknown[] = [];

    const stringFields = [
      'name',
      'role',
      'experience',
      'bio',
      'languages',
      'phone',
      'availability_status',
      'avatar_color',
      'avatar_url',
    ];
    for (const field of stringFields) {
      if (body[field] !== undefined) {
        sets.push(`${field} = ?`);
        params.push(String(body[field]).trim());
      }
    }

    if (body.specializations !== undefined) {
      sets.push('specializations = ?');
      params.push(JSON.stringify(parseJsonArray(body.specializations)));
    }
    if (body.session_modes !== undefined) {
      sets.push('session_modes = ?');
      params.push(JSON.stringify(parseJsonArray(body.session_modes)));
    }
    if (body.is_active !== undefined) {
      sets.push('is_active = ?');
      params.push(body.is_active ? 1 : 0);
    }
    if (body.display_order !== undefined) {
      sets.push('display_order = ?');
      params.push(Number(body.display_order));
    }

    if (sets.length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'No fields to update' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    sets.push("updated_at = datetime('now')");
    params.push(id);

    await env.DB.prepare(`UPDATE counselors SET ${sets.join(', ')} WHERE id = ?`).bind(...params).run();
    const updated = await env.DB.prepare('SELECT * FROM counselors WHERE id = ?').bind(id).first();

    return new Response(
      JSON.stringify({
        success: true,
        counselor: updated ? formatCounselor(updated as Record<string, unknown>) : null,
      }),
      { headers: CORS_HEADERS }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update counselor';
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, request }) => {
  try {
    if (!env.DB) {
      return new Response(JSON.stringify({ success: false, error: "D1 binding 'DB' not configured" }), {
        status: 500,
        headers: CORS_HEADERS,
      });
    }

    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id'));
    if (!id) {
      return new Response(JSON.stringify({ success: false, error: 'Counsellor id is required' }), {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    const countRow = (await env.DB.prepare('SELECT COUNT(*) as cnt FROM counselors WHERE is_active = 1').first()) as {
      cnt?: number;
    } | null;
    const target = (await env.DB.prepare('SELECT is_active FROM counselors WHERE id = ?').bind(id).first()) as {
      is_active?: number;
    } | null;

    if (target?.is_active === 1 && Number(countRow?.cnt || 0) <= 1) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'At least one active counsellor must remain available for bookings.',
        }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    await env.DB.prepare('DELETE FROM counselors WHERE id = ?').bind(id).run();
    return new Response(JSON.stringify({ success: true, message: 'Counsellor removed' }), {
      headers: CORS_HEADERS,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete counselor';
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: CORS_HEADERS,
    });
  }
};
