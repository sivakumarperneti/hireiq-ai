-- HireIQ AI — Cloudflare D1 Schema (Cross-Device Sync)
-- Note: Pages Functions also auto-initialize these tables on first request,
-- so running this manually is optional.

CREATE TABLE IF NOT EXISTS hireiq_jobs (
  workspace_id TEXT NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  payload_json TEXT NOT NULL,
  PRIMARY KEY (workspace_id, id)
);

CREATE INDEX IF NOT EXISTS idx_hireiq_jobs_ws
  ON hireiq_jobs (workspace_id, deleted, updated_at);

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
);

CREATE INDEX IF NOT EXISTS idx_hireiq_candidates_ws_job
  ON hireiq_candidates (workspace_id, job_id, deleted);
