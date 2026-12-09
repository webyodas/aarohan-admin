interface Env {
  DB: D1Database;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

export const onRequestOptions: PagesFunction = async () =>
  new Response(null, { status: 204, headers: CORS_HEADERS });

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const res = await env.DB.prepare(
      `SELECT u.id, u.email, u.name, u.picture, u.phone, u.seeking_for, u.student_age_or_grade,
              u.created_at, u.last_login_at,
              COUNT(l.id) AS total_appointments
       FROM users u
       LEFT JOIN leads l ON l.user_id = u.id OR (l.email != '' AND l.email = u.email)
       GROUP BY u.id
       ORDER BY u.last_login_at DESC`
    ).all();

    return new Response(
      JSON.stringify({ success: true, users: res.results || [] }),
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to load client profiles',
      }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};
