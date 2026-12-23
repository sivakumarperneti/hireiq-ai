import { EventContext, ensureSchema, jsonResponse, optionsResponse } from './_shared';

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse();
}

export async function onRequestGet(context: EventContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) {
    return jsonResponse({
      ok: false,
      bound: false,
      code: 'D1_NOT_BOUND',
      message: 'D1 binding "DB" is not configured on this Pages project yet.',
    });
  }

  try {
    await ensureSchema(db);
    await db.prepare('SELECT 1 AS ok').first();
    return jsonResponse({
      ok: true,
      bound: true,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        bound: true,
        code: 'D1_ERROR',
        message: err instanceof Error ? err.message : 'Database health check failed.',
      },
      500
    );
  }
}
