import {
  D1Database,
  EventContext,
  d1NotBoundResponse,
  deriveWorkspaceId,
  ensureSchema,
  getWorkspaceKeyFromRequest,
  jsonResponse,
  optionsResponse,
} from './_shared';

interface StoredJobRow {
  id: string;
  updated_at: string;
  deleted: number;
  payload_json: string;
}

interface StoredCandidateRow {
  id: string;
  job_id: string;
  updated_at: string;
  deleted: number;
  payload_json: string;
}

interface IncomingJob {
  id: string;
  title?: string;
  updatedAt?: string;
  createdAt?: string;
  candidates?: IncomingCandidate[];
  [key: string]: unknown;
}

interface IncomingCandidate {
  id: string;
  jobId?: string;
  name?: string;
  totalScore?: number;
  stage?: string;
  updatedAt?: string;
  screenedAt?: string;
  [key: string]: unknown;
}

async function readWorkspaceState(db: D1Database, workspaceId: string) {
  const [jobRes, candRes] = await Promise.all([
    db
      .prepare('SELECT id, updated_at, deleted, payload_json FROM hireiq_jobs WHERE workspace_id = ?')
      .bind(workspaceId)
      .all<StoredJobRow>(),
    db
      .prepare('SELECT id, job_id, updated_at, deleted, payload_json FROM hireiq_candidates WHERE workspace_id = ?')
      .bind(workspaceId)
      .all<StoredCandidateRow>(),
  ]);

  const deletedJobIds: string[] = [];
  const deletedCandidateIds: string[] = [];
  const candidatesByJob = new Map<string, IncomingCandidate[]>();

  for (const row of candRes.results || []) {
    if (row.deleted) {
      deletedCandidateIds.push(row.id);
      continue;
    }
    try {
      const parsed = JSON.parse(row.payload_json) as IncomingCandidate;
      parsed.updatedAt = parsed.updatedAt || row.updated_at;
      const list = candidatesByJob.get(row.job_id) || [];
      list.push(parsed);
      candidatesByJob.set(row.job_id, list);
    } catch {
      // skip corrupt row
    }
  }

  const jobs: IncomingJob[] = [];
  for (const row of jobRes.results || []) {
    if (row.deleted) {
      deletedJobIds.push(row.id);
      continue;
    }
    try {
      const parsed = JSON.parse(row.payload_json) as IncomingJob;
      parsed.updatedAt = parsed.updatedAt || row.updated_at;
      parsed.candidates = (candidatesByJob.get(row.id) || []).sort(
        (a, b) => Number(b.totalScore || 0) - Number(a.totalScore || 0)
      );
      jobs.push(parsed);
    } catch {
      // skip corrupt row
    }
  }

  jobs.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));

  return {
    jobs,
    deletedJobIds,
    deletedCandidateIds,
  };
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse();
}

export async function onRequestGet(context: EventContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) return d1NotBoundResponse();

  const rawKey = getWorkspaceKeyFromRequest(context.request);
  if (!rawKey) {
    return jsonResponse({ ok: false, code: 'INVALID_KEY', message: 'Provide a Workspace Sync Key of at least 6 characters.' }, 400);
  }

  try {
    await ensureSchema(db);
    const workspaceId = await deriveWorkspaceId(rawKey);
    const state = await readWorkspaceState(db, workspaceId);
    return jsonResponse({
      ok: true,
      workspacePrefix: workspaceId.slice(0, 8),
      serverTime: new Date().toISOString(),
      ...state,
    });
  } catch (err) {
    return jsonResponse({ ok: false, code: 'D1_READ_ERROR', message: err instanceof Error ? err.message : 'Failed to load cloud data.' }, 500);
  }
}

export async function onRequestPost(context: EventContext): Promise<Response> {
  const db = context.env.DB;
  if (!db) return d1NotBoundResponse();

  const rawKey = getWorkspaceKeyFromRequest(context.request);
  if (!rawKey) {
    return jsonResponse({ ok: false, code: 'INVALID_KEY', message: 'Provide a Workspace Sync Key of at least 6 characters.' }, 400);
  }

  try {
    const body = (await context.request.json()) as {
      jobs?: IncomingJob[];
      deletedJobIds?: string[];
      deletedCandidateIds?: string[];
    };

    const incomingJobs = Array.isArray(body.jobs) ? body.jobs.slice(0, 100) : [];
    const deletedJobIds = Array.isArray(body.deletedJobIds) ? body.deletedJobIds.slice(0, 500) : [];
    const deletedCandidateIds = Array.isArray(body.deletedCandidateIds) ? body.deletedCandidateIds.slice(0, 1000) : [];

    await ensureSchema(db);
    const workspaceId = await deriveWorkspaceId(rawKey);
    const now = new Date().toISOString();

    const statements = [];

    // Apply job tombstones
    for (const delId of deletedJobIds) {
      if (typeof delId !== 'string' || !delId) continue;
      statements.push(
        db
          .prepare(
            `INSERT INTO hireiq_jobs (workspace_id, id, title, updated_at, deleted, payload_json)
             VALUES (?, ?, '', ?, 1, '{}')
             ON CONFLICT(workspace_id, id) DO UPDATE SET deleted = 1, updated_at = excluded.updated_at`
          )
          .bind(workspaceId, delId, now)
      );
      statements.push(
        db
          .prepare(`UPDATE hireiq_candidates SET deleted = 1, updated_at = ? WHERE workspace_id = ? AND job_id = ?`)
          .bind(now, workspaceId, delId)
      );
    }

    // Apply candidate tombstones
    for (const delCandId of deletedCandidateIds) {
      if (typeof delCandId !== 'string' || !delCandId) continue;
      statements.push(
        db
          .prepare(
            `INSERT INTO hireiq_candidates (workspace_id, job_id, id, name, total_score, stage, updated_at, deleted, payload_json)
             VALUES (?, '', ?, '', 0, 'new', ?, 1, '{}')
             ON CONFLICT(workspace_id, id) DO UPDATE SET deleted = 1, updated_at = excluded.updated_at`
          )
          .bind(workspaceId, delCandId, now)
      );
    }

    // Upsert jobs & individual candidate records (only overwrite when incoming timestamp is newer or equal)
    const deletedJobSet = new Set(deletedJobIds);
    const deletedCandSet = new Set(deletedCandidateIds);

    for (const job of incomingJobs) {
      if (!job?.id || deletedJobSet.has(job.id)) continue;
      const { candidates = [], ...jobWithoutCandidates } = job;
      const jobUpdatedAt = typeof job.updatedAt === 'string' && job.updatedAt ? job.updatedAt : job.createdAt || now;
      const jobPayload = JSON.stringify({ ...jobWithoutCandidates, updatedAt: jobUpdatedAt });

      statements.push(
        db
          .prepare(
            `INSERT INTO hireiq_jobs (workspace_id, id, title, updated_at, deleted, payload_json)
             VALUES (?, ?, ?, ?, 0, ?)
             ON CONFLICT(workspace_id, id) DO UPDATE SET
               title = excluded.title,
               updated_at = excluded.updated_at,
               deleted = 0,
               payload_json = excluded.payload_json
             WHERE excluded.updated_at >= hireiq_jobs.updated_at AND hireiq_jobs.deleted = 0`
          )
          .bind(workspaceId, job.id, String(job.title || 'Untitled'), jobUpdatedAt, jobPayload)
      );

      for (const cand of Array.isArray(candidates) ? candidates.slice(0, 500) : []) {
        if (!cand?.id || deletedCandSet.has(cand.id)) continue;
        const candUpdatedAt = typeof cand.updatedAt === 'string' && cand.updatedAt ? cand.updatedAt : cand.screenedAt || now;
        const candPayload = JSON.stringify({ ...cand, jobId: job.id, updatedAt: candUpdatedAt });

        statements.push(
          db
            .prepare(
              `INSERT INTO hireiq_candidates (workspace_id, job_id, id, name, total_score, stage, updated_at, deleted, payload_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
               ON CONFLICT(workspace_id, id) DO UPDATE SET
                 job_id = excluded.job_id,
                 name = excluded.name,
                 total_score = excluded.total_score,
                 stage = excluded.stage,
                 updated_at = excluded.updated_at,
                 deleted = 0,
                 payload_json = excluded.payload_json
               WHERE excluded.updated_at >= hireiq_candidates.updated_at AND hireiq_candidates.deleted = 0`
            )
            .bind(
              workspaceId,
              job.id,
              cand.id,
              String(cand.name || 'Candidate'),
              Number(cand.totalScore || 0),
              String(cand.stage || 'new'),
              candUpdatedAt,
              candPayload
            )
        );
      }
    }

    // D1 batch executes atomically in chunks
    const CHUNK_SIZE = 40;
    for (let i = 0; i < statements.length; i += CHUNK_SIZE) {
      await db.batch(statements.slice(i, i + CHUNK_SIZE));
    }

    const merged = await readWorkspaceState(db, workspaceId);
    return jsonResponse({
      ok: true,
      workspacePrefix: workspaceId.slice(0, 8),
      serverTime: now,
      ...merged,
    });
  } catch (err) {
    return jsonResponse({ ok: false, code: 'D1_WRITE_ERROR', message: err instanceof Error ? err.message : 'Failed to sync cloud data.' }, 500);
  }
}
