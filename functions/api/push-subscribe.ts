interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Env {
  DB: D1Database;
  VAPID_PUBLIC_KEY?: string;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

export const onRequestOptions = async () => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const onRequestGet = async (context: { env: Env }) => {
  return new Response(
    JSON.stringify({
      success: true,
      publicKey: context.env.VAPID_PUBLIC_KEY || '',
    }),
    { status: 200, headers: CORS_HEADERS }
  );
};

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  try {
    const body = (await context.request.json()) as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };
    const endpoint = String(body.endpoint || '').trim();
    const p256dh = String(body.keys?.p256dh || '').trim();
    const auth = String(body.keys?.auth || '').trim();

    if (!endpoint || !p256dh || !auth) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid push subscription.' }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    await context.env.DB.prepare(
      `INSERT INTO push_subscriptions (endpoint, p256dh, auth)
       VALUES (?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`
    )
      .bind(endpoint, p256dh, auth)
      .run();

    return new Response(JSON.stringify({ success: true }), { status: 201, headers: CORS_HEADERS });
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save subscription',
      }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  try {
    const body = (await context.request.json()) as { endpoint?: string };
    const endpoint = String(body.endpoint || '').trim();
    if (endpoint) {
      await context.env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?')
        .bind(endpoint)
        .run();
    }
    return new Response(JSON.stringify({ success: true }), { status: 200, headers: CORS_HEADERS });
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove subscription',
      }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};
