interface Env {
  DB: D1Database;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const tokenRow = (await env.DB.prepare(
    "SELECT value FROM app_settings WHERE key = 'google_calendar_refresh_token'"
  ).first()) as { value?: string } | null;

  const emailRow = (await env.DB.prepare(
    "SELECT value FROM app_settings WHERE key = 'google_calendar_email'"
  ).first()) as { value?: string } | null;

  return new Response(
    JSON.stringify({
      success: true,
      connected: Boolean(tokenRow?.value),
      email: emailRow?.value || '',
    }),
    { status: 200, headers: JSON_HEADERS }
  );
};

export const onRequestDelete: PagesFunction<Env> = async ({ env }) => {
  await env.DB.prepare(
    "DELETE FROM app_settings WHERE key IN ('google_calendar_refresh_token', 'google_calendar_email')"
  ).run();
  return new Response(JSON.stringify({ success: true }), { status: 200, headers: JSON_HEADERS });
};
