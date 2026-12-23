import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyBooleanConfig, createEmptyJob } from '../data/emptyState';
import { DEFAULT_AI_CONFIG } from '../services/aiService';
import {
  CloudSyncStatus,
  checkCloudHealth,
  mergeJobLists,
  pullFromCloud,
  pushAndMergeWithCloud,
} from '../services/cloudSync';
import {
  AIProviderConfig,
  AgentMessage,
  BooleanConfig,
  Candidate,
  DEFAULT_RUBRIC_WEIGHTS,
  JDAnalysis,
  JobRequisition,
  NavTab,
  PipelineStage,
  RubricWeights,
} from '../types/hiring';
import { buildDefaultBooleanFromJD, screenResumeLocally } from '../utils/localAI';

const STORAGE_KEY_JOBS = 'hireiq_jobs_v3';
const STORAGE_KEY_ACTIVE = 'hireiq_active_job_v3';
const STORAGE_KEY_AI = 'hireiq_ai_config_v1';
const STORAGE_KEY_THEME = 'hireiq_theme_v1';
const STORAGE_KEY_SYNC_KEY = 'hireiq_sync_key_v1';
const STORAGE_KEY_AUTO_SYNC = 'hireiq_auto_sync_v1';
const STORAGE_KEY_TOMBSTONES = 'hireiq_tombstones_v1';

interface Tombstones {
  jobIds: string[];
  candidateIds: string[];
}

interface HiringContextValue {
  jobs: JobRequisition[];
  activeJob: JobRequisition;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  setActiveJobId: (id: string) => void;
  createJob: (title: string, department: string, rawJD?: string) => string;
  deleteJob: (id: string) => void;
  updateActiveJobJD: (rawJD: string) => void;
  applyJDAnalysis: (analysis: JDAnalysis) => void;
  updateBooleanConfig: (patch: Partial<BooleanConfig>) => void;
  syncBooleanFromJD: () => void;
  updateRubricWeights: (weights: RubricWeights) => void;
  rescoreAllCandidates: () => void;
  addCandidate: (candidate: Candidate) => void;
  addCandidates: (candidates: Candidate[]) => void;
  updateCandidateStage: (candidateId: string, stage: PipelineStage) => void;
  updateCandidateNotes: (candidateId: string, notes: string) => void;
  deleteCandidate: (candidateId: string) => void;
  addAgentMessage: (msg: AgentMessage) => void;
  clearAgentMessages: () => void;
  clearWorkspace: () => void;
  importWorkspaceJSON: (rawJson: string) => void;
  // Cloud Sync (Cloudflare D1)
  syncKey: string;
  autoSync: boolean;
  syncStatus: CloudSyncStatus;
  syncMessage: string;
  lastSyncedAt: string | null;
  cloudBound: boolean | null;
  setAutoSync: (enabled: boolean) => void;
  connectAndSync: (key: string) => Promise<boolean>;
  syncNow: (overrideKey?: string) => Promise<boolean>;
  pullNow: (overrideKey?: string) => Promise<boolean>;
  disconnectCloudSync: () => void;
  refreshCloudHealth: () => Promise<void>;
  // Settings & UI
  aiConfig: AIProviderConfig;
  setAIConfig: (next: AIProviderConfig) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  toast: { id: number; message: string; type: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const HiringContext = createContext<HiringContextValue | null>(null);

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function HiringProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<JobRequisition[]>(() => {
    try {
      localStorage.removeItem('hireiq_jobs_v1');
      localStorage.removeItem('hireiq_jobs_v2');
      localStorage.removeItem('hireiq_active_job_v1');
    } catch {
      // ignore
    }
    const saved = loadJSON<JobRequisition[]>(STORAGE_KEY_JOBS, []);
    return saved.length > 0 ? saved : [createEmptyJob()];
  });

  const [tombstones, setTombstones] = useState<Tombstones>(() =>
    loadJSON<Tombstones>(STORAGE_KEY_TOMBSTONES, { jobIds: [], candidateIds: [] })
  );

  const [activeJobId, setActiveJobId] = useState<string>(() => localStorage.getItem(STORAGE_KEY_ACTIVE) || '');
  const [activeTab, setActiveTab] = useState<NavTab>('jd-analyzer');
  const [aiConfig, setAIConfigState] = useState<AIProviderConfig>(() => ({
    ...DEFAULT_AI_CONFIG,
    ...loadJSON<Partial<AIProviderConfig>>(STORAGE_KEY_AI, {}),
  }));

  const [syncKey, setSyncKeyState] = useState<string>(() => localStorage.getItem(STORAGE_KEY_SYNC_KEY) || '');
  const [autoSync, setAutoSyncState] = useState<boolean>(() => localStorage.getItem(STORAGE_KEY_AUTO_SYNC) !== 'false');
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(() => (localStorage.getItem(STORAGE_KEY_SYNC_KEY) ? 'checking' : 'local'));
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudBound, setCloudBound] = useState<boolean | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem(STORAGE_KEY_THEME) === 'dark');
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Refs to read latest state inside debounced sync callbacks
  const jobsRef = useRef(jobs);
  const tombstonesRef = useRef(tombstones);
  const skipNextAutoPushRef = useRef(false);
  const autoPushTimerRef = useRef<number | null>(null);
  const hasMutatedRef = useRef(false);

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    tombstonesRef.current = tombstones;
  }, [tombstones]);

  const activeJob = useMemo(() => {
    return jobs.find((j) => j.id === activeJobId) || jobs[0];
  }, [jobs, activeJobId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(jobs));
    } catch {
      // ignore quota errors
    }
  }, [jobs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TOMBSTONES, JSON.stringify(tombstones));
    } catch {
      // ignore
    }
  }, [tombstones]);

  useEffect(() => {
    if (activeJob?.id) localStorage.setItem(STORAGE_KEY_ACTIVE, activeJob.id);
  }, [activeJob?.id]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_AI, JSON.stringify(aiConfig));
  }, [aiConfig]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_AUTO_SYNC, autoSync ? 'true' : 'false');
  }, [autoSync]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  }, []);

  const refreshCloudHealth = useCallback(async () => {
    const health = await checkCloudHealth();
    setCloudBound(health.bound);
    if (!health.bound) {
      setSyncStatus((curr) => (curr === 'synced' ? curr : syncKey ? 'needs-setup' : 'local'));
      setSyncMessage(health.message || 'Cloudflare D1 binding "DB" is not connected yet.');
    } else if (!syncKey) {
      setSyncStatus('local');
      setSyncMessage('Cloudflare D1 is ready! Enter a Workspace Sync Key to sync across laptops.');
    }
  }, [syncKey]);

  const syncNow = useCallback(
    async (overrideKey?: string): Promise<boolean> => {
      const key = (overrideKey ?? syncKey).trim();
      if (key.length < 6) {
        setSyncStatus('error');
        setSyncMessage('Workspace Sync Key must be at least 6 characters.');
        return false;
      }

      setSyncStatus('syncing');
      setSyncMessage('Syncing with Cloudflare D1...');

      try {
        const res = await pushAndMergeWithCloud({
          syncKey: key,
          jobs: jobsRef.current,
          deletedJobIds: tombstonesRef.current.jobIds,
          deletedCandidateIds: tombstonesRef.current.candidateIds,
        });

        if (!res.ok) {
          if (res.code === 'D1_NOT_BOUND' || res.code === 'NO_FUNCTIONS') {
            setCloudBound(false);
            setSyncStatus('needs-setup');
          } else {
            setSyncStatus('error');
          }
          setSyncMessage(res.message || 'Cloud sync failed.');
          return false;
        }

        setCloudBound(true);
        const delJobs = new Set([...tombstonesRef.current.jobIds, ...(res.deletedJobIds || [])]);
        const delCands = new Set([...tombstonesRef.current.candidateIds, ...(res.deletedCandidateIds || [])]);

        if (Array.isArray(res.jobs)) {
          const merged = mergeJobLists(jobsRef.current, res.jobs, delJobs, delCands);
          skipNextAutoPushRef.current = true;
          setJobs(merged.length > 0 ? merged : [createEmptyJob()]);
          setTombstones({ jobIds: Array.from(delJobs), candidateIds: Array.from(delCands) });
        }

        setLastSyncedAt(res.serverTime || new Date().toISOString());
        setSyncStatus('synced');
        setSyncMessage(`Synced with Cloudflare D1 (${res.workspacePrefix || 'workspace'})`);
        return true;
      } catch (err) {
        setSyncStatus('error');
        setSyncMessage(err instanceof Error ? err.message : 'Network error during sync.');
        return false;
      }
    },
    [syncKey]
  );

  const pullNow = useCallback(
    async (overrideKey?: string): Promise<boolean> => {
      const key = (overrideKey ?? syncKey).trim();
      if (key.length < 6) {
        setSyncStatus('error');
        setSyncMessage('Workspace Sync Key must be at least 6 characters.');
        return false;
      }

      setSyncStatus('syncing');
      setSyncMessage('Checking Cloudflare D1 for updates...');

      try {
        const res = await pullFromCloud(key);
        if (!res.ok) {
          if (res.code === 'D1_NOT_BOUND' || res.code === 'NO_FUNCTIONS') {
            setCloudBound(false);
            setSyncStatus('needs-setup');
          } else {
            setSyncStatus('error');
          }
          setSyncMessage(res.message || 'Could not pull cloud data.');
          return false;
        }

        setCloudBound(true);
        const delJobs = new Set([...tombstonesRef.current.jobIds, ...(res.deletedJobIds || [])]);
        const delCands = new Set([...tombstonesRef.current.candidateIds, ...(res.deletedCandidateIds || [])]);
        const merged = mergeJobLists(jobsRef.current, res.jobs || [], delJobs, delCands);

        skipNextAutoPushRef.current = true;
        setJobs(merged.length > 0 ? merged : [createEmptyJob()]);
        setTombstones({ jobIds: Array.from(delJobs), candidateIds: Array.from(delCands) });
        setLastSyncedAt(res.serverTime || new Date().toISOString());
        setSyncStatus('synced');
        setSyncMessage(`Up to date from Cloudflare D1 (${res.workspacePrefix || 'workspace'})`);
        return true;
      } catch (err) {
        setSyncStatus('error');
        setSyncMessage(err instanceof Error ? err.message : 'Network error pulling from D1.');
        return false;
      }
    },
    [syncKey]
  );

  // Initial health check & auto-pull when app opens
  useEffect(() => {
    refreshCloudHealth();
    if (syncKey.trim().length >= 6) {
      void pullNow(syncKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-push to Cloudflare D1 whenever jobs or tombstones mutate
  useEffect(() => {
    if (!hasMutatedRef.current) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }
    if (!autoSync || syncKey.trim().length < 6) return;

    if (autoPushTimerRef.current) window.clearTimeout(autoPushTimerRef.current);
    autoPushTimerRef.current = window.setTimeout(() => {
      void syncNow();
    }, 1500);

    return () => {
      if (autoPushTimerRef.current) window.clearTimeout(autoPushTimerRef.current);
    };
  }, [jobs, tombstones, autoSync, syncKey, syncNow]);

  const connectAndSync = async (rawKey: string): Promise<boolean> => {
    const clean = rawKey.trim();
    if (clean.length < 6) {
      setSyncStatus('error');
      setSyncMessage('Enter a Workspace Sync Key with at least 6 characters.');
      return false;
    }
    setSyncKeyState(clean);
    localStorage.setItem(STORAGE_KEY_SYNC_KEY, clean);
    const ok = await syncNow(clean);
    if (ok) showToast('Cloudflare D1 sync connected & updated!');
    return ok;
  };

  const disconnectCloudSync = () => {
    setSyncKeyState('');
    localStorage.removeItem(STORAGE_KEY_SYNC_KEY);
    setSyncStatus('local');
    setLastSyncedAt(null);
    setSyncMessage('Disconnected from cloud sync. Data stays locally on this browser.');
    showToast('Cloud sync disconnected', 'info');
  };

  const markMutated = () => {
    hasMutatedRef.current = true;
  };

  const patchActiveJob = (updater: (job: JobRequisition) => JobRequisition) => {
    markMutated();
    const now = new Date().toISOString();
    setJobs((prev) => prev.map((j) => (j.id === activeJob.id ? { ...updater(j), updatedAt: now } : j)));
  };

  const createJob = (title: string, department: string, rawJD = '') => {
    markMutated();
    const fresh = createEmptyJob(title.trim() || 'New Requisition', department.trim() || 'General', rawJD);
    fresh.updatedAt = new Date().toISOString();
    fresh.booleanConfig = createEmptyBooleanConfig();
    fresh.rubricWeights = { ...DEFAULT_RUBRIC_WEIGHTS };
    setJobs((prev) => [fresh, ...prev]);
    setActiveJobId(fresh.id);
    setActiveTab('jd-analyzer');
    showToast(`Created "${fresh.title}"`);
    return fresh.id;
  };

  const deleteJob = (id: string) => {
    markMutated();
    setTombstones((prev) => ({
      ...prev,
      jobIds: Array.from(new Set([...prev.jobIds, id])),
    }));
    if (jobs.length <= 1) {
      const fresh = createEmptyJob();
      fresh.updatedAt = new Date().toISOString();
      setJobs([fresh]);
      setActiveJobId(fresh.id);
      setActiveTab('jd-analyzer');
      showToast('Requisition deleted', 'info');
      return;
    }
    const next = jobs.filter((j) => j.id !== id);
    setJobs(next);
    if (activeJob.id === id) setActiveJobId(next[0].id);
    showToast('Requisition deleted', 'info');
  };

  const updateActiveJobJD = (rawJD: string) => {
    patchActiveJob((j) => ({ ...j, rawJD }));
  };

  const applyJDAnalysis = (analysis: JDAnalysis) => {
    patchActiveJob((j) => ({
      ...j,
      title: analysis.title || j.title,
      department: analysis.department || j.department,
      jdAnalysis: analysis,
      booleanConfig: buildDefaultBooleanFromJD(analysis),
    }));
  };

  const updateBooleanConfig = (patch: Partial<BooleanConfig>) => {
    patchActiveJob((j) => ({
      ...j,
      booleanConfig: { ...j.booleanConfig, ...patch },
    }));
  };

  const syncBooleanFromJD = () => {
    patchActiveJob((j) => ({
      ...j,
      booleanConfig: buildDefaultBooleanFromJD(j.jdAnalysis),
    }));
    showToast('Boolean filters synced from JD analysis');
  };

  const updateRubricWeights = (weights: RubricWeights) => {
    patchActiveJob((j) => ({ ...j, rubricWeights: weights }));
  };

  const rescoreAllCandidates = () => {
    if (!activeJob.jdAnalysis || activeJob.candidates.length === 0) return;
    const now = new Date().toISOString();
    patchActiveJob((j) => ({
      ...j,
      candidates: j.candidates.map((c) => {
        const rescored = screenResumeLocally({
          jobId: j.id,
          rawResumeText: c.rawResumeText,
          jdAnalysis: j.jdAnalysis!,
          weights: j.rubricWeights,
          fileName: c.sourceFileName,
        });
        return {
          ...rescored,
          id: c.id,
          stage: c.stage,
          recruiterNotes: c.recruiterNotes,
          tags: c.tags,
          updatedAt: now,
        };
      }),
    }));
    showToast('Re-scored all candidates with updated 100-pt rubric!');
  };

  const addCandidate = (candidate: Candidate) => {
    const stamped = { ...candidate, updatedAt: new Date().toISOString() };
    patchActiveJob((j) => ({ ...j, candidates: [stamped, ...j.candidates] }));
  };

  const addCandidates = (candidates: Candidate[]) => {
    const now = new Date().toISOString();
    const stamped = candidates.map((c) => ({ ...c, updatedAt: now }));
    patchActiveJob((j) => ({ ...j, candidates: [...stamped, ...j.candidates] }));
  };

  const updateCandidateStage = (candidateId: string, stage: PipelineStage) => {
    const now = new Date().toISOString();
    patchActiveJob((j) => ({
      ...j,
      candidates: j.candidates.map((c) => (c.id === candidateId ? { ...c, stage, updatedAt: now } : c)),
    }));
  };

  const updateCandidateNotes = (candidateId: string, notes: string) => {
    const now = new Date().toISOString();
    patchActiveJob((j) => ({
      ...j,
      candidates: j.candidates.map((c) => (c.id === candidateId ? { ...c, recruiterNotes: notes, updatedAt: now } : c)),
    }));
  };

  const deleteCandidate = (candidateId: string) => {
    markMutated();
    setTombstones((prev) => ({
      ...prev,
      candidateIds: Array.from(new Set([...prev.candidateIds, candidateId])),
    }));
    patchActiveJob((j) => ({
      ...j,
      candidates: j.candidates.filter((c) => c.id !== candidateId),
    }));
    showToast('Candidate removed', 'info');
  };

  const addAgentMessage = (msg: AgentMessage) => {
    patchActiveJob((j) => ({ ...j, agentMessages: [...j.agentMessages, msg] }));
  };

  const clearAgentMessages = () => {
    patchActiveJob((j) => ({
      ...j,
      agentMessages: [
        {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          createdAt: new Date().toISOString(),
          content: `Conversation cleared. I still have live context for **${j.title}** and **${j.candidates.length} candidate(s)**.`,
        },
      ],
    }));
  };

  const clearWorkspace = () => {
    markMutated();
    const oldJobIds = jobsRef.current.map((j) => j.id);
    setTombstones((prev) => ({
      ...prev,
      jobIds: Array.from(new Set([...prev.jobIds, ...oldJobIds])),
    }));
    const fresh = createEmptyJob();
    fresh.updatedAt = new Date().toISOString();
    setJobs([fresh]);
    setActiveJobId(fresh.id);
    setActiveTab('jd-analyzer');
    showToast('Workspace cleared', 'info');
  };

  const importWorkspaceJSON = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as JobRequisition | JobRequisition[];
      const incoming = Array.isArray(parsed) ? parsed : [parsed];
      const valid = incoming.filter((j) => j && typeof j.id === 'string' && Array.isArray(j.candidates));
      if (valid.length === 0) {
        showToast('Invalid HireIQ JSON backup file.', 'error');
        return;
      }
      markMutated();
      const merged = mergeJobLists(jobsRef.current, valid, new Set(), new Set());
      setJobs(merged);
      setActiveJobId(valid[0].id);
      showToast(`Imported & merged ${valid.length} requisition(s)!`);
    } catch {
      showToast('Could not read JSON file.', 'error');
    }
  };

  return (
    <HiringContext.Provider
      value={{
        jobs,
        activeJob,
        activeTab,
        setActiveTab,
        setActiveJobId,
        createJob,
        deleteJob,
        updateActiveJobJD,
        applyJDAnalysis,
        updateBooleanConfig,
        syncBooleanFromJD,
        updateRubricWeights,
        rescoreAllCandidates,
        addCandidate,
        addCandidates,
        updateCandidateStage,
        updateCandidateNotes,
        deleteCandidate,
        addAgentMessage,
        clearAgentMessages,
        clearWorkspace,
        importWorkspaceJSON,
        syncKey,
        autoSync,
        syncStatus,
        syncMessage,
        lastSyncedAt,
        cloudBound,
        setAutoSync: setAutoSyncState,
        connectAndSync,
        syncNow,
        pullNow,
        disconnectCloudSync,
        refreshCloudHealth,
        aiConfig,
        setAIConfig: setAIConfigState,
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        toast,
        showToast,
      }}
    >
      {children}
    </HiringContext.Provider>
  );
}

export function useHiring() {
  const ctx = useContext(HiringContext);
  if (!ctx) throw new Error('useHiring must be used inside HiringProvider');
  return ctx;
}
