import { Candidate, JobRequisition } from '../types/hiring';

export type CloudSyncStatus = 'local' | 'checking' | 'syncing' | 'synced' | 'needs-setup' | 'error';

export interface CloudHealthResult {
  ok: boolean;
  bound: boolean;
  code?: string;
  message?: string;
  serverTime?: string;
}

export interface CloudSyncPayload {
  ok: boolean;
  workspacePrefix?: string;
  serverTime?: string;
  jobs?: JobRequisition[];
  deletedJobIds?: string[];
  deletedCandidateIds?: string[];
  code?: string;
  message?: string;
}

export function generateSecureSyncKey(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const raw = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `HIQ-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export async function checkCloudHealth(): Promise<CloudHealthResult> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        bound: false,
        code: 'NO_FUNCTIONS',
        message: 'Cloud sync API is available on Cloudflare Pages (hireiq-ai.pages.dev), not static mirrors like GitHub Pages.',
      };
    }
    return (await res.json()) as CloudHealthResult;
  } catch (err) {
    return {
      ok: false,
      bound: false,
      code: 'NETWORK_ERROR',
      message: err instanceof Error ? err.message : 'Unable to reach /api/health.',
    };
  }
}

export async function pullFromCloud(syncKey: string): Promise<CloudSyncPayload> {
  const res = await fetch('/api/sync', {
    method: 'GET',
    headers: { 'X-Workspace-Key': syncKey.trim() },
    cache: 'no-store',
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      code: 'NO_FUNCTIONS',
      message: 'Cloud sync requires Cloudflare Pages Functions (/api/sync). Open hireiq-ai.pages.dev to sync.',
    };
  }
  return (await res.json()) as CloudSyncPayload;
}

export async function pushAndMergeWithCloud(params: {
  syncKey: string;
  jobs: JobRequisition[];
  deletedJobIds: string[];
  deletedCandidateIds: string[];
}): Promise<CloudSyncPayload> {
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Workspace-Key': params.syncKey.trim(),
    },
    body: JSON.stringify({
      jobs: params.jobs,
      deletedJobIds: params.deletedJobIds,
      deletedCandidateIds: params.deletedCandidateIds,
    }),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      code: 'NO_FUNCTIONS',
      message: 'Cloud sync requires Cloudflare Pages Functions (/api/sync). Open hireiq-ai.pages.dev to sync.',
    };
  }
  return (await res.json()) as CloudSyncPayload;
}

/**
 * Conflict-free merger between local jobs & cloud jobs honoring timestamps and tombstones.
 */
export function mergeJobLists(
  localJobs: JobRequisition[],
  remoteJobs: JobRequisition[],
  deletedJobIds: Set<string>,
  deletedCandidateIds: Set<string>
): JobRequisition[] {
  const byId = new Map<string, JobRequisition>();

  const tsOf = (val?: { updatedAt?: string; createdAt?: string; screenedAt?: string }) =>
    val?.updatedAt || val?.createdAt || val?.screenedAt || '';

  const mergeCandidates = (a: Candidate[], b: Candidate[]): Candidate[] => {
    const map = new Map<string, Candidate>();
    for (const c of [...a, ...b]) {
      if (deletedCandidateIds.has(c.id)) continue;
      const existing = map.get(c.id);
      if (!existing || tsOf(c) >= tsOf(existing)) {
        map.set(c.id, c);
      }
    }
    return Array.from(map.values()).sort((x, y) => y.totalScore - x.totalScore);
  };

  for (const j of [...localJobs, ...remoteJobs]) {
    if (deletedJobIds.has(j.id)) continue;
    const existing = byId.get(j.id);
    if (!existing) {
      byId.set(j.id, {
        ...j,
        candidates: (j.candidates || []).filter((c) => !deletedCandidateIds.has(c.id)),
      });
    } else {
      const winner = tsOf(j) >= tsOf(existing) ? j : existing;
      byId.set(j.id, {
        ...winner,
        candidates: mergeCandidates(existing.candidates || [], j.candidates || []),
        agentMessages:
          (j.agentMessages?.length || 0) >= (existing.agentMessages?.length || 0)
            ? j.agentMessages
            : existing.agentMessages,
      });
    }
  }

  return Array.from(byId.values()).sort((a, b) => tsOf(b).localeCompare(tsOf(a)));
}
