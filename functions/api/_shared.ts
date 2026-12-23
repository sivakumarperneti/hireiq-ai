export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
  exec(query: string): Promise<unknown>;
}

export interface Env {
  DB?: D1Database;
}

export interface EventContext<E = Env> {
  request: Request;
  env: E;
}

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Workspace-Key',
  'Cache-Control': 'no-store',
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

export function optionsResponse(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

/**
 * Derives an irreversible SHA-256 workspace_id from the user's private sync key.
 * The raw passphrase is never stored in D1.
 */
export async function deriveWorkspaceId(rawKey: string): Promise<string> {
  const normalized = rawKey.trim();
  const data = new TextEncoder().encode(`hireiq-ai:ws:v1:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getWorkspaceKeyFromRequest(request: Request): string | null {
  const key = request.headers.get('X-Workspace-Key')?.trim() || '';
  if (key.length < 6 || key.length > 200) return null;
  return key;
}

let schemaInitialized = false;

export async function ensureSchema(db: D1Database): Promise<void> {
  if (schemaInitialized) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS hireiq_jobs (
        workspace_id TEXT NOT NULL,
        id TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0,
        payload_json TEXT NOT NULL,
        PRIMARY KEY (workspace_id, id)
      )
    `),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_hireiq_jobs_ws ON hireiq_jobs (workspace_id, deleted, updated_at)`),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS hireiq_candidates (
        workspace_id TEXT NOT NULL,
        job_id TEXT NOT NULL,
        id TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        total_score INTEGER NOT NULL DEFAULT 0,
        stage TEXT NOT NULL DEFAULT 'new',
        updated_at TEXT NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0,
        payload_json TEXT NOT NULL,
        PRIMARY KEY (workspace_id, id)
      )
    `),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_hireiq_candidates_ws_job ON hireiq_candidates (workspace_id, job_id, deleted)`),
  ]);
  schemaInitialized = true;
}

export function d1NotBoundResponse(): Response {
  return jsonResponse(
    {
      ok: false,
      code: 'D1_NOT_BOUND',
      message: 'Cloudflare D1 database binding "DB" is not attached to this Pages project yet. Add it in Cloudflare Dashboard → Workers & Pages → hireiq-ai → Settings → Bindings → D1 database (Variable name: DB) and redeploy.',
    },
    503
  );
}
