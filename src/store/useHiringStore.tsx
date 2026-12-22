import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createSeededJob } from '../data/sampleData';
import { DEFAULT_AI_CONFIG } from '../services/aiService';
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

const STORAGE_KEY_JOBS = 'hireiq_jobs_v2';
const STORAGE_KEY_ACTIVE = 'hireiq_active_job_v1';
const STORAGE_KEY_AI = 'hireiq_ai_config_v1';
const STORAGE_KEY_THEME = 'hireiq_theme_v1';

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
  resetDemoData: () => void;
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
    const saved = loadJSON<JobRequisition[]>(STORAGE_KEY_JOBS, []);
    return saved.length > 0 ? saved : [createSeededJob()];
  });

  const [activeJobId, setActiveJobId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_ACTIVE);
    return saved || '';
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [aiConfig, setAIConfigState] = useState<AIProviderConfig>(() => ({
    ...DEFAULT_AI_CONFIG,
    ...loadJSON<Partial<AIProviderConfig>>(STORAGE_KEY_AI, {}),
  }));

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return false;
  });

  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const activeJob = useMemo(() => {
    return jobs.find((j) => j.id === activeJobId) || jobs[0];
  }, [jobs, activeJobId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_JOBS, JSON.stringify(jobs));
    } catch {
      // Ignore quota errors
    }
  }, [jobs]);

  useEffect(() => {
    if (activeJob?.id) {
      localStorage.setItem(STORAGE_KEY_ACTIVE, activeJob.id);
    }
  }, [activeJob?.id]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_AI, JSON.stringify(aiConfig));
  }, [aiConfig]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEY_THEME, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3200);
  };

  const patchActiveJob = (updater: (job: JobRequisition) => JobRequisition) => {
    setJobs((prev) => prev.map((j) => (j.id === activeJob.id ? updater(j) : j)));
  };

  const createJob = (title: string, department: string, rawJD = '') => {
    const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newJob: JobRequisition = {
      id,
      title: title.trim() || 'Untitled Role',
      department: department.trim() || 'Engineering',
      status: 'active',
      createdAt: new Date().toISOString(),
      rawJD,
      jdAnalysis: null,
      booleanConfig: buildDefaultBooleanFromJD(null),
      rubricWeights: { ...DEFAULT_RUBRIC_WEIGHTS },
      candidates: [],
      agentMessages: [
        {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          createdAt: new Date().toISOString(),
          content: `New requisition **${title.trim() || 'Untitled Role'}** created! Start by pasting a Job Description in **JD Analyzer** or uploading resumes to screen.`,
        },
      ],
    };
    setJobs((prev) => [newJob, ...prev]);
    setActiveJobId(id);
    setActiveTab('jd-analyzer');
    showToast(`Created "${newJob.title}"`);
    return id;
  };

  const deleteJob = (id: string) => {
    if (jobs.length <= 1) {
      showToast('At least one requisition is required.', 'error');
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
        };
      }),
    }));
    showToast('Re-scored all candidates with updated 100-pt rubric!');
  };

  const addCandidate = (candidate: Candidate) => {
    patchActiveJob((j) => ({ ...j, candidates: [candidate, ...j.candidates] }));
  };

  const addCandidates = (candidates: Candidate[]) => {
    patchActiveJob((j) => ({ ...j, candidates: [...candidates, ...j.candidates] }));
  };

  const updateCandidateStage = (candidateId: string, stage: PipelineStage) => {
    patchActiveJob((j) => ({
      ...j,
      candidates: j.candidates.map((c) => (c.id === candidateId ? { ...c, stage } : c)),
    }));
  };

  const updateCandidateNotes = (candidateId: string, notes: string) => {
    patchActiveJob((j) => ({
      ...j,
      candidates: j.candidates.map((c) => (c.id === candidateId ? { ...c, recruiterNotes: notes } : c)),
    }));
  };

  const deleteCandidate = (candidateId: string) => {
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
          content: `Conversation cleared. I still have full live context for **${j.title}** and **${j.candidates.length} candidate(s)** — what should we tackle next?`,
        },
      ],
    }));
  };

  const resetDemoData = () => {
    const seeded = createSeededJob();
    setJobs([seeded]);
    setActiveJobId(seeded.id);
    setActiveTab('dashboard');
    showToast('Workspace reset to fresh demo data', 'info');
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
        resetDemoData,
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
