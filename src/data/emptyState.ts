import { DEFAULT_RUBRIC_WEIGHTS, JobRequisition } from '../types/hiring';

export function createEmptyBooleanConfig() {
  return {
    titles: [] as string[],
    mustHave: [] as string[],
    optionalSkills: [] as string[],
    locations: [] as string[],
    exclude: [] as string[],
    education: [] as string[],
    strictness: 'balanced' as const,
    includeSynonyms: true,
    openToWorkBoost: false,
    immediateJoinerBoost: false,
    aiGeneratedStrings: {} as Record<string, string>,
  };
}

export function createEmptyJob(title = 'New Requisition', department = 'General', rawJD = ''): JobRequisition {
  return {
    id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title,
    department,
    status: 'active',
    createdAt: new Date().toISOString(),
    rawJD,
    jdAnalysis: null,
    booleanConfig: createEmptyBooleanConfig(),
    rubricWeights: { ...DEFAULT_RUBRIC_WEIGHTS },
    candidates: [],
    agentMessages: [
      {
        id: `msg_init_${Date.now()}`,
        role: 'assistant',
        createdAt: new Date().toISOString(),
        content: [
          `Welcome to **HireIQ AI**. Your workspace is completely clean and ready for your real hiring pipeline.`,
          '',
          `1. Start in **JD Analyzer** — paste or upload a Job Description to extract skills, **₹ CTC band**, notice period, and bias checks.`,
          `2. Jump to **Boolean Builder** — generate AI-tuned queries for **LinkedIn, Naukri, Indeed & Google X-Ray**.`,
          `3. Upload resumes in **Resume Screener** — get explainable **100-point scores** with verbatim evidence quotes.`,
        ].join('\n'),
      },
    ],
  };
}
