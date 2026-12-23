export type NavTab =
  | 'dashboard'
  | 'jd-analyzer'
  | 'boolean-builder'
  | 'resume-screener'
  | 'candidates'
  | 'agent';

export type AIProviderId =
  | 'pollinations'
  | 'groq'
  | 'openrouter'
  | 'gemini'
  | 'cerebras'
  | 'openai'
  | 'anthropic'
  | 'deepseek'
  | 'custom'
  | 'local';

export interface AIProviderConfig {
  provider: AIProviderId;
  model: string;
  apiKeys: Partial<Record<AIProviderId, string>>;
  customBaseUrl: string;
  customModel: string;
  autoFallbackLocal: boolean;
  temperature: number;
}

export type EngineSource = 'live-free-ai' | 'byok-ai' | 'local-engine';

export interface AIResultMeta {
  engine: EngineSource;
  providerLabel: string;
  model: string;
  latencyMs: number;
  note?: string;
}

export interface BiasFlag {
  term: string;
  category: 'Gender' | 'Age' | 'Ableist' | 'Jargon' | 'Exclusionary';
  severity: 'low' | 'medium' | 'high';
  suggestion: string;
  reason: string;
}

export interface JDAnalysis {
  title: string;
  department: string;
  seniority: string;
  employmentType: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'On-site' | 'Flexible';
  experienceMin: number;
  experienceMax: number;
  ctcRange: string; // Indian Rupees e.g. ₹20 – ₹35 LPA
  noticePeriodPreference: string;
  summary: string;
  qualityScore: number; // 0-100
  inclusivityScore: number; // 0-100
  clarityScore: number; // 0-100
  completenessScore: number; // 0-100
  mustHaveSkills: string[];
  niceToHaveSkills: string[];
  domainKeywords: string[];
  educationRequirements: string[];
  responsibilities: string[];
  qualifications: string[];
  benefits: string[];
  redFlags: string[];
  biasFlags: BiasFlag[];
  recommendations: string[];
  suggestedTitles: string[];
  interviewQuestions: {
    question: string;
    category: 'Technical' | 'Behavioral' | 'System Design' | 'Culture Fit';
    signal: string;
  }[];
  rewrittenSummary?: string;
  analyzedAt: string;
  meta: AIResultMeta;
}

export type BooleanPlatform =
  | 'linkedin'
  | 'linkedin-special'
  | 'naukri'
  | 'xray-linkedin'
  | 'xray-github'
  | 'indeed';

export type BooleanStrictness = 'strict' | 'balanced' | 'broad';

export interface BooleanConfig {
  titles: string[];
  mustHave: string[];
  optionalSkills: string[];
  locations: string[];
  exclude: string[];
  education: string[];
  strictness: BooleanStrictness;
  includeSynonyms: boolean;
  includeLocationInXray?: boolean;
  openToWorkBoost: boolean;
  immediateJoinerBoost: boolean;
  aiGeneratedStrings?: Partial<Record<BooleanPlatform, string>>;
  aiNotes?: string;
  customNotes?: string;
}

export interface RubricWeights {
  skills: number;        // default 35
  experience: number;    // default 25
  domain: number;        // default 15
  education: number;     // default 10
  impact: number;        // default 10
  presentation: number;  // default 5
}

export const DEFAULT_RUBRIC_WEIGHTS: RubricWeights = {
  skills: 35,
  experience: 25,
  domain: 15,
  education: 10,
  impact: 10,
  presentation: 5,
};

export interface ScoreBreakdownItem {
  key: keyof RubricWeights;
  label: string;
  score: number;
  maxScore: number;
  rationale: string;
}

export interface SkillEvidence {
  skill: string;
  status: 'met' | 'partial' | 'missing';
  importance: 'must-have' | 'nice-to-have';
  evidence?: string;
  confidence?: number; // 0-100
}

export interface MissingSkillDetail {
  skill: string;
  importance: 'must-have' | 'nice-to-have';
  status: 'partial' | 'missing';
  severity: 'Critical' | 'Moderate' | 'Negligible';
  depthNeeded: 'Expert / Production' | 'Hands-on / Intermediate' | 'Working / Familiar';
  rampUpTime: string;
  transferableFrom?: string;
  impactSummary: string;
}

export interface EmploymentEntry {
  company: string;
  role: string;
  period: string;
  durationMonths: number;
  durationLabel: string;
  stabilityFlag: 'Strong Tenure' | 'Healthy' | 'Short Stint' | 'Early / Intern';
  highlights: string[];
}

export interface StabilityAnalysis {
  overallScore: number; // 0-100
  label: 'Very Stable' | 'Balanced' | 'Frequent Transitions' | 'Unverified';
  averageTenureMonths: number;
  averageTenureLabel: string;
  longestTenureLabel: string;
  companyCount: number;
  gapsDetected: string[];
  rationale: string;
}

export interface HiddenInsights {
  jdAlignmentHeadline: string;
  careerTrajectory: string;
  ownershipLevel: 'Architect / Owner' | 'Independent Contributor' | 'Guided / Support';
  senioritySignal: string;
  companyTierSignal: string;
  workStyleSignals: string[];
  unspokenStrengths: string[];
  silentRisks: string[];
}

export interface StructuredResumeData {
  fullName: string;
  headline: string;
  contactLine: string;
  summary: string;
  coreSkills: string[];
  experience: {
    role: string;
    company: string;
    period: string;
    bullets: string[];
  }[];
  education: string[];
  certifications: string[];
}

export type PipelineStage =
  | 'new'
  | 'screened'
  | 'shortlisted'
  | 'interview'
  | 'offer'
  | 'rejected';

export type FitVerdict = 'Strong Match' | 'Good Fit' | 'Maybe / Review' | 'Low Match';

export interface Candidate {
  id: string;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  currentTitle: string;
  currentCompany: string;
  yearsExperience: number;
  education: string;
  linkedinUrl?: string;
  githubUrl?: string;
  sourceFileName?: string;
  rawResumeText: string;
  stage: PipelineStage;
  totalScore: number; // 0-100
  matchConfidence: number; // 0-100
  verdict: FitVerdict;
  breakdown: ScoreBreakdownItem[];
  skillEvidence: SkillEvidence[];
  matchedSkills: string[];
  partialSkills: string[];
  missingSkills: string[];
  missingSkillAnalysis?: MissingSkillDetail[];
  employmentHistory?: EmploymentEntry[];
  stabilityAnalysis?: StabilityAnalysis;
  hiddenInsights?: HiddenInsights;
  structuredResume?: StructuredResumeData;
  originalFileType?: 'pdf' | 'docx' | 'txt' | 'pasted';
  originalFileDataUrl?: string;
  strengths: string[];
  gapsAndFlags: string[];
  keyAchievements: string[];
  aiSummary: string;
  interviewFocus: string[];
  currentCTC?: string;
  expectedCTC?: string;
  ctcAlignment: string;
  noticePeriodEstimate: string;
  recruiterNotes: string;
  tags: string[];
  screenedAt: string;
  updatedAt?: string;
  meta: AIResultMeta;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  meta?: AIResultMeta;
  actionTag?: string;
}

export interface JobRequisition {
  id: string;
  title: string;
  department: string;
  status: 'active' | 'paused' | 'filled';
  createdAt: string;
  updatedAt?: string;
  rawJD: string;
  jdAnalysis: JDAnalysis | null;
  booleanConfig: BooleanConfig;
  rubricWeights: RubricWeights;
  candidates: Candidate[];
  agentMessages: AgentMessage[];
}
