import {
  AIProviderConfig,
  AIProviderId,
  AIResultMeta,
  BooleanConfig,
  Candidate,
  JDAnalysis,
  JobRequisition,
  RubricWeights,
} from '../types/hiring';
import {
  analyzeJDLocally,
  answerAgentLocally,
  buildDefaultBooleanFromJD,
  getVerdictFromScore,
  screenResumeLocally,
} from '../utils/localAI';

export interface ProviderPreset {
  id: AIProviderId;
  label: string;
  tagline: string;
  requiresKey: boolean;
  defaultModel: string;
  models: string[];
  baseUrl?: string;
  keyPlaceholder?: string;
  docsUrl?: string;
  badge: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'pollinations',
    label: 'Free Open AI (No Key)',
    tagline: 'Instant zero-signup AI via Pollinations OpenAI-compatible endpoints with smart local fallback.',
    requiresKey: false,
    defaultModel: 'openai',
    models: ['openai', 'mistral', 'llama', 'deepseek'],
    baseUrl: 'https://text.pollinations.ai/openai',
    badge: 'NO API KEY',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    tagline: 'Use your own OpenAI key directly from the browser. Key stays in localStorage only.',
    requiresKey: true,
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    badge: 'BYOK',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    tagline: 'Fast Gemini models via Google’s OpenAI-compatible endpoint.',
    requiresKey: true,
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-pro'],
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    badge: 'BYOK',
  },
  {
    id: 'groq',
    label: 'Groq (Ultra-Fast)',
    tagline: 'Blazing-fast open weights inference (Llama 3.3, Mixtral). Generous free tier.',
    requiresKey: true,
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    keyPlaceholder: 'gsk_...',
    docsUrl: 'https://console.groq.com/keys',
    badge: 'BYOK • FAST',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    tagline: 'One key for 200+ models including free community models.',
    requiresKey: true,
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    models: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet',
      'google/gemini-2.0-flash-001',
    ],
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    keyPlaceholder: 'sk-or-...',
    docsUrl: 'https://openrouter.ai/keys',
    badge: 'BYOK • MULTI',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    tagline: 'Direct browser access to Claude Sonnet & Haiku models.',
    requiresKey: true,
    defaultModel: 'claude-sonnet-4-20250514',
    models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-latest'],
    baseUrl: 'https://api.anthropic.com/v1/messages',
    keyPlaceholder: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/',
    badge: 'BYOK',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    tagline: 'Cost-effective reasoning and structured extraction via DeepSeek API.',
    requiresKey: true,
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    baseUrl: 'https://api.deepseek.com/v1/chat/completions',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/',
    badge: 'BYOK',
  },
  {
    id: 'custom',
    label: 'Custom / Ollama',
    tagline: 'Any OpenAI-compatible server: Ollama, LM Studio, Azure OpenAI, vLLM.',
    requiresKey: false,
    defaultModel: 'llama3.2',
    models: [],
    baseUrl: 'http://localhost:11434/v1/chat/completions',
    keyPlaceholder: 'Optional API key',
    badge: 'FLEXIBLE',
  },
  {
    id: 'local',
    label: 'Local AI Engine Only',
    tagline: '100% offline in-browser NLP & rubric engine. Zero network calls, instant results.',
    requiresKey: false,
    defaultModel: 'HireIQ-NLP-v2',
    models: ['HireIQ-NLP-v2'],
    badge: 'OFFLINE',
  },
];

export const DEFAULT_AI_CONFIG: AIProviderConfig = {
  provider: 'pollinations',
  model: 'openai',
  apiKeys: {},
  customBaseUrl: 'http://localhost:11434/v1/chat/completions',
  customModel: 'llama3.2',
  autoFallbackLocal: true,
  temperature: 0.25,
};

export function getPreset(provider: AIProviderId): ProviderPreset {
  return PROVIDER_PRESETS.find((p) => p.id === provider) || PROVIDER_PRESETS[0];
}

function getEffectiveModel(config: AIProviderConfig): string {
  if (config.provider === 'custom') return config.customModel || 'llama3.2';
  return config.model || getPreset(config.provider).defaultModel;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  // Remove markdown code fences if present
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = 28000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function callLLM(
  messages: ChatMessage[],
  config: AIProviderConfig,
  options?: { maxTokens?: number; timeoutMs?: number }
): Promise<{ text: string; meta: AIResultMeta }> {
  const start = Date.now();
  const preset = getPreset(config.provider);
  const model = getEffectiveModel(config);

  if (config.provider === 'local') {
    throw new Error('LOCAL_ONLY');
  }

  // Anthropic uses its own Messages API format
  if (config.provider === 'anthropic') {
    const apiKey = config.apiKeys.anthropic?.trim();
    if (!apiKey) throw new Error('Anthropic API key is missing. Add it in AI Settings.');
    const systemMsg = messages.find((m) => m.role === 'system')?.content;
    const convMessages = messages.filter((m) => m.role !== 'system').map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const res = await fetchWithTimeout(
      preset.baseUrl!,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: options?.maxTokens || 2048,
          temperature: config.temperature,
          system: systemMsg,
          messages: convMessages,
        }),
      },
      options?.timeoutMs || 30000
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Anthropic HTTP ${res.status}: ${errText.slice(0, 180)}`);
    }
    const data = await res.json();
    const content = data?.content?.[0]?.text || '';
    if (!content) throw new Error('Empty response from Anthropic.');
    return {
      text: content,
      meta: {
        engine: 'byok-ai',
        providerLabel: preset.label,
        model,
        latencyMs: Date.now() - start,
      },
    };
  }

  // Pollinations free no-key provider (tries primary + backup OpenAI-compatible endpoints)
  if (config.provider === 'pollinations') {
    const endpoints = [
      'https://text.pollinations.ai/openai',
      'https://gen.pollinations.ai/v1/chat/completions',
    ];
    let lastError: unknown;
    for (const url of endpoints) {
      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: model || 'openai',
              messages,
              temperature: config.temperature,
            }),
          },
          options?.timeoutMs || 26000
        );
        if (!res.ok) {
          lastError = new Error(`HTTP ${res.status}`);
          continue;
        }
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim().length > 0) {
          return {
            text: content,
            meta: {
              engine: 'live-free-ai',
              providerLabel: 'Free Open AI',
              model: data?.model || model,
              latencyMs: Date.now() - start,
            },
          };
        }
      } catch (err) {
        lastError = err;
      }
    }
    throw new Error(`Free Open AI unavailable: ${lastError instanceof Error ? lastError.message : 'network error'}`);
  }

  // Standard OpenAI-compatible providers (OpenAI, Gemini, Groq, OpenRouter, DeepSeek, Custom)
  let baseUrl = preset.baseUrl || '';
  if (config.provider === 'custom') {
    baseUrl = config.customBaseUrl.trim();
    if (!baseUrl.endsWith('/chat/completions')) {
      baseUrl = baseUrl.replace(/\/+$/, '') + '/chat/completions';
    }
  }
  const apiKey = config.apiKeys[config.provider]?.trim() || '';
  if (preset.requiresKey && !apiKey) {
    throw new Error(`${preset.label} API key is missing. Add it in AI Settings.`);
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'HireIQ AI';
  }

  const res = await fetchWithTimeout(
    baseUrl,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages,
        temperature: config.temperature,
        max_tokens: options?.maxTokens || 2200,
      }),
    },
    options?.timeoutMs || 30000
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`${preset.label} HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error(`Empty response from ${preset.label}.`);
  return {
    text: content,
    meta: {
      engine: 'byok-ai',
      providerLabel: preset.label,
      model: data?.model || model,
      latencyMs: Date.now() - start,
    },
  };
}

export async function testAIConnection(config: AIProviderConfig): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const start = Date.now();
  if (config.provider === 'local') {
    return { ok: true, message: 'Local AI Engine is active and requires zero network connection.', latencyMs: 1 };
  }
  try {
    const res = await callLLM(
      [
        { role: 'system', content: 'Respond with exactly: CONNECTED' },
        { role: 'user', content: 'Ping' },
      ],
      config,
      { maxTokens: 32, timeoutMs: 15000 }
    );
    return {
      ok: true,
      message: `Connected to ${res.meta.providerLabel} (${res.meta.model}) — reply: "${res.text.trim().slice(0, 40)}"`,
      latencyMs: res.meta.latencyMs,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Connection failed.',
      latencyMs: Date.now() - start,
    };
  }
}

export async function analyzeJobDescription(rawJD: string, config: AIProviderConfig): Promise<JDAnalysis> {
  const startedAt = Date.now();
  const baseline = analyzeJDLocally(rawJD, startedAt);

  if (config.provider === 'local') return baseline;

  const prompt = `You are a Principal Technical Recruiter and EEOC Compliance Auditor. Analyze the following Job Description and return ONLY a valid JSON object (no markdown commentary) matching this schema:
{
  "title": string,
  "department": string,
  "seniority": string,
  "employmentType": string,
  "location": string,
  "workMode": "Remote" | "Hybrid" | "On-site" | "Flexible",
  "experienceMin": number,
  "experienceMax": number,
  "salaryRange": string,
  "summary": string,
  "qualityScore": number,
  "inclusivityScore": number,
  "clarityScore": number,
  "completenessScore": number,
  "mustHaveSkills": string[],
  "niceToHaveSkills": string[],
  "domainKeywords": string[],
  "responsibilities": string[],
  "qualifications": string[],
  "benefits": string[],
  "redFlags": string[],
  "recommendations": string[],
  "suggestedTitles": string[],
  "interviewQuestions": [{"question": string, "category": "Technical"|"Behavioral"|"System Design"|"Culture Fit", "signal": string}],
  "rewrittenSummary": string
}

Job Description:
"""
${rawJD.slice(0, 6500)}
"""`;

  try {
    const res = await callLLM(
      [
        { role: 'system', content: 'Return strict valid JSON only. Never invent fake markdown wrapping outside JSON.' },
        { role: 'user', content: prompt },
      ],
      config,
      { maxTokens: 2200, timeoutMs: 28000 }
    );
    const parsed = extractJsonObject<Partial<JDAnalysis>>(res.text);
    if (!parsed || !parsed.title) {
      throw new Error('AI returned unstructured JSON');
    }
    return {
      ...baseline,
      ...parsed,
      biasFlags: baseline.biasFlags, // Always include deterministic EEOC term scanner
      qualityScore: clamp(parsed.qualityScore ?? baseline.qualityScore, 0, 100),
      inclusivityScore: clamp(parsed.inclusivityScore ?? baseline.inclusivityScore, 0, 100),
      clarityScore: clamp(parsed.clarityScore ?? baseline.clarityScore, 0, 100),
      completenessScore: clamp(parsed.completenessScore ?? baseline.completenessScore, 0, 100),
      mustHaveSkills: Array.isArray(parsed.mustHaveSkills) && parsed.mustHaveSkills.length ? parsed.mustHaveSkills.slice(0, 12) : baseline.mustHaveSkills,
      niceToHaveSkills: Array.isArray(parsed.niceToHaveSkills) ? parsed.niceToHaveSkills.slice(0, 10) : baseline.niceToHaveSkills,
      responsibilities: Array.isArray(parsed.responsibilities) && parsed.responsibilities.length ? parsed.responsibilities.slice(0, 8) : baseline.responsibilities,
      qualifications: Array.isArray(parsed.qualifications) && parsed.qualifications.length ? parsed.qualifications.slice(0, 8) : baseline.qualifications,
      interviewQuestions: Array.isArray(parsed.interviewQuestions) && parsed.interviewQuestions.length ? parsed.interviewQuestions.slice(0, 6) : baseline.interviewQuestions,
      analyzedAt: new Date().toISOString(),
      meta: res.meta,
    };
  } catch (err) {
    if (!config.autoFallbackLocal) throw err;
    return {
      ...baseline,
      meta: {
        ...baseline.meta,
        note: `Fallback to Local AI (${err instanceof Error ? err.message : 'unavailable'})`,
      },
    };
  }
}

export async function rewriteInclusiveJD(rawJD: string, jd: JDAnalysis, config: AIProviderConfig): Promise<{ text: string; meta: AIResultMeta }> {
  if (config.provider !== 'local') {
    try {
      const res = await callLLM(
        [
          { role: 'system', content: 'You are an expert inclusive talent marketer. Rewrite job descriptions clearly, concisely, and free of bias.' },
          {
            role: 'user',
            content: `Rewrite this Job Description to score 95+/100 for clarity, inclusivity, and candidate conversion. Keep it structured with clean markdown sections (Overview, First 90-Day Impact, Core Requirements, Nice-to-Have, Compensation & Benefits). Fix these flagged bias items: ${jd.biasFlags.map((b) => b.term).join(', ') || 'none'}.\n\nOriginal JD:\n${rawJD.slice(0, 4500)}`,
          },
        ],
        config,
        { maxTokens: 1600, timeoutMs: 28000 }
      );
      return res;
    } catch (err) {
      if (!config.autoFallbackLocal) throw err;
    }
  }

  let cleaned = rawJD;
  for (const flag of jd.biasFlags) {
    const re = new RegExp(flag.term, 'gi');
    cleaned = cleaned.replace(re, flag.suggestion.split('/')[0].trim());
  }
  const text = [
    `## ${jd.title} — ${jd.department}`,
    `**Location:** ${jd.location} (${jd.workMode}) | **Type:** ${jd.employmentType} | **Compensation:** ${jd.salaryRange}`,
    '',
    `### About the Role`,
    `We are looking for a thoughtful, outcomes-driven **${jd.title}** (${jd.experienceMin}–${jd.experienceMax} years of relevant experience or equivalent impact) to join our ${jd.department} team.`,
    '',
    `### Key Responsibilities & Impact`,
    ...jd.responsibilities.map((r) => `- ${r}`),
    '',
    `### Core Requirements (Must-Have)`,
    ...jd.mustHaveSkills.slice(0, 7).map((s) => `- Hands-on proficiency with **${s}**`),
    '',
    `### Nice-to-Have (Learnable On the Job)`,
    ...(jd.niceToHaveSkills.length ? jd.niceToHaveSkills.map((s) => `- Familiarity with ${s}`) : ['- Experience shipping high-scale B2B SaaS products']),
    '',
    `### What We Offer`,
    ...jd.benefits.map((b) => `- ${b}`),
    '',
    `*We welcome applicants from all backgrounds. Even if you don't meet 100% of the listed qualifications, we encourage you to apply.*`,
  ].join('\n');

  return {
    text,
    meta: {
      engine: 'local-engine',
      providerLabel: 'Local AI Engine',
      model: 'HireIQ-Rewriter-v2',
      latencyMs: 12,
    },
  };
}

export async function expandBooleanWithAI(
  config: BooleanConfig,
  jdTitle: string,
  aiConfig: AIProviderConfig
): Promise<{ titles: string[]; mustHave: string[]; optionalSkills: string[]; exclude: string[]; meta: AIResultMeta }> {
  if (aiConfig.provider !== 'local') {
    try {
      const res = await callLLM(
        [
          { role: 'system', content: 'Return strict JSON only with arrays of short sourcing keywords.' },
          {
            role: 'user',
            content: `As a master technical sourcer, expand these Boolean search terms for "${jdTitle}". Current titles: ${config.titles.join(', ')}. Must-have: ${config.mustHave.join(', ')}. Return ONLY JSON: {"titles": string[], "mustHave": string[], "optionalSkills": string[], "exclude": string[]} adding 3-5 realistic alternate titles, high-signal synonyms/adjacent skills, and smart negative exclusions (no duplicates).`,
          },
        ],
        aiConfig,
        { maxTokens: 600, timeoutMs: 20000 }
      );
      const parsed = extractJsonObject<{ titles?: string[]; mustHave?: string[]; optionalSkills?: string[]; exclude?: string[] }>(res.text);
      if (parsed) {
        return {
          titles: mergeUnique(config.titles, parsed.titles || [], 8),
          mustHave: mergeUnique(config.mustHave, parsed.mustHave || [], 10),
          optionalSkills: mergeUnique(config.optionalSkills, parsed.optionalSkills || [], 10),
          exclude: mergeUnique(config.exclude, parsed.exclude || [], 8),
          meta: res.meta,
        };
      }
    } catch (err) {
      if (!aiConfig.autoFallbackLocal) throw err;
    }
  }

  const base = buildDefaultBooleanFromJD(null);
  return {
    titles: mergeUnique(config.titles, [`Lead ${jdTitle.replace(/Senior|Staff|Lead/i, '').trim()}`, jdTitle.replace(/Engineer/i, 'Architect').replace(/Developer/i, 'Engineer')], 8),
    mustHave: config.mustHave,
    optionalSkills: mergeUnique(config.optionalSkills, base.optionalSkills, 10),
    exclude: mergeUnique(config.exclude, ['intern', 'recruiter', 'agency', 'staffing', 'contractor'], 8),
    meta: {
      engine: 'local-engine',
      providerLabel: 'Local AI Engine',
      model: 'HireIQ-Sourcer-v2',
      latencyMs: 8,
    },
  };
}

export async function screenResumeAgainstJD(params: {
  jobId: string;
  rawResumeText: string;
  jdAnalysis: JDAnalysis;
  weights: RubricWeights;
  fileName?: string;
  config: AIProviderConfig;
}): Promise<Candidate> {
  const { jobId, rawResumeText, jdAnalysis, weights, fileName, config } = params;
  const startedAt = Date.now();
  const baseline = screenResumeLocally({ jobId, rawResumeText, jdAnalysis, weights, fileName, startedAt });

  if (config.provider === 'local') return baseline;

  const prompt = `You are a Principal Recruiter running an objective, bias-free, explainable resume screen. Score this candidate strictly out of 100 points using these EXACT max weights:
- skills: max ${weights.skills} pts
- experience: max ${weights.experience} pts
- domain: max ${weights.domain} pts
- education: max ${weights.education} pts
- impact: max ${weights.impact} pts
- presentation: max ${weights.presentation} pts

JD Title: ${jdAnalysis.title} (${jdAnalysis.seniority}, ${jdAnalysis.experienceMin}-${jdAnalysis.experienceMax} yrs)
Must-Have Skills: ${jdAnalysis.mustHaveSkills.join(', ')}
Nice-to-Have Skills: ${jdAnalysis.niceToHaveSkills.join(', ')}

Return ONLY valid JSON:
{
  "name": string,
  "currentTitle": string,
  "currentCompany": string,
  "yearsExperience": number,
  "location": string,
  "education": string,
  "breakdown": [
    {"key": "skills", "label": "Core & Required Skills", "score": number, "maxScore": ${weights.skills}, "rationale": string},
    {"key": "experience", "label": "Relevant Experience", "score": number, "maxScore": ${weights.experience}, "rationale": string},
    {"key": "domain", "label": "Role & Domain Fit", "score": number, "maxScore": ${weights.domain}, "rationale": string},
    {"key": "education", "label": "Education & Certifications", "score": number, "maxScore": ${weights.education}, "rationale": string},
    {"key": "impact", "label": "Quantified Impact", "score": number, "maxScore": ${weights.impact}, "rationale": string},
    {"key": "presentation", "label": "Resume Clarity & Signals", "score": number, "maxScore": ${weights.presentation}, "rationale": string}
  ],
  "strengths": string[],
  "gapsAndFlags": string[],
  "aiSummary": string,
  "interviewFocus": string[],
  "salaryAlignment": string,
  "matchedSkills": string[],
  "missingSkills": string[]
}

Resume:
"""
${rawResumeText.slice(0, 6500)}
"""`;

  try {
    const res = await callLLM(
      [
        { role: 'system', content: 'Return strict valid JSON only. Ground every claim in the provided resume text.' },
        { role: 'user', content: prompt },
      ],
      config,
      { maxTokens: 2000, timeoutMs: 28000 }
    );
    const parsed = extractJsonObject<Partial<Candidate>>(res.text);
    if (!parsed || !Array.isArray(parsed.breakdown) || parsed.breakdown.length < 4) {
      throw new Error('AI returned incomplete scoring rubric');
    }

    const sanitizedBreakdown = baseline.breakdown.map((b) => {
      const hit = parsed.breakdown?.find((pb) => pb.key === b.key);
      if (!hit) return b;
      return {
        ...b,
        score: clamp(Math.round(Number(hit.score) || 0), 0, b.maxScore),
        rationale: hit.rationale || b.rationale,
      };
    });
    const totalScore = clamp(sanitizedBreakdown.reduce((sum, b) => sum + b.score, 0), 0, 100);
    const verdict = getVerdictFromScore(totalScore);

    return {
      ...baseline,
      name: parsed.name || baseline.name,
      currentTitle: parsed.currentTitle || baseline.currentTitle,
      currentCompany: parsed.currentCompany || baseline.currentCompany,
      yearsExperience: typeof parsed.yearsExperience === 'number' ? parsed.yearsExperience : baseline.yearsExperience,
      location: parsed.location || baseline.location,
      education: parsed.education || baseline.education,
      breakdown: sanitizedBreakdown,
      totalScore,
      verdict,
      stage: totalScore >= 78 ? 'shortlisted' : 'screened',
      strengths: Array.isArray(parsed.strengths) && parsed.strengths.length ? parsed.strengths.slice(0, 5) : baseline.strengths,
      gapsAndFlags: Array.isArray(parsed.gapsAndFlags) ? parsed.gapsAndFlags.slice(0, 5) : baseline.gapsAndFlags,
      aiSummary: parsed.aiSummary || baseline.aiSummary,
      interviewFocus: Array.isArray(parsed.interviewFocus) && parsed.interviewFocus.length ? parsed.interviewFocus.slice(0, 4) : baseline.interviewFocus,
      salaryAlignment: parsed.salaryAlignment || baseline.salaryAlignment,
      matchedSkills: Array.isArray(parsed.matchedSkills) && parsed.matchedSkills.length ? parsed.matchedSkills : baseline.matchedSkills,
      missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : baseline.missingSkills,
      meta: res.meta,
    };
  } catch (err) {
    if (!config.autoFallbackLocal) throw err;
    return {
      ...baseline,
      meta: {
        ...baseline.meta,
        note: `Fallback to Local AI (${err instanceof Error ? err.message : 'unavailable'})`,
      },
    };
  }
}

export async function runHiringAgent(
  userMessage: string,
  job: JobRequisition,
  config: AIProviderConfig
): Promise<{ content: string; meta: AIResultMeta }> {
  const startedAt = Date.now();
  if (config.provider === 'local') {
    return {
      content: answerAgentLocally(userMessage, job, startedAt),
      meta: {
        engine: 'local-engine',
        providerLabel: 'Local AI Engine',
        model: 'HireIQ-Agent-v2',
        latencyMs: Date.now() - startedAt,
      },
    };
  }

  const candidateSnapshot = [...job.candidates]
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 12)
    .map(
      (c, i) =>
        `#${i + 1} ${c.name} | ${c.totalScore}/100 (${c.verdict}) | Stage: ${c.stage} | ${c.currentTitle} @ ${c.currentCompany} (${c.yearsExperience} yrs) | Matched: ${c.matchedSkills.slice(0, 6).join(', ')} | Missing: ${c.missingSkills.slice(0, 4).join(', ')} | Highlights: ${c.keyAchievements[0] || c.aiSummary}`
    )
    .join('\n');

  const systemPrompt = `You are HireIQ, an elite Agentic AI Recruiter & Hiring Copilot (modeled after VeraHire, Flashfox & Zoho Recruit).
Respond concisely in crisp, actionable markdown using tables, bullets, and bold highlights where helpful. Never invent facts outside the active requisition context.

ACTIVE REQUISITION CONTEXT:
- Title: ${job.title} (${job.department})
- JD Summary: ${job.jdAnalysis ? `${job.jdAnalysis.summary} | Quality ${job.jdAnalysis.qualityScore}/100 | Must-Have: ${job.jdAnalysis.mustHaveSkills.join(', ')} | Nice-to-Have: ${job.jdAnalysis.niceToHaveSkills.join(', ')} | Salary: ${job.jdAnalysis.salaryRange} | Bias Flags: ${job.jdAnalysis.biasFlags.map((b) => b.term).join(', ') || 'None'}` : 'Not analyzed yet'}
- Screened Candidates (${job.candidates.length}):
${candidateSnapshot || 'No candidates screened yet.'}`;

  const history: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...job.agentMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  try {
    const res = await callLLM(history, config, { maxTokens: 1600, timeoutMs: 28000 });
    return { content: res.text, meta: res.meta };
  } catch (err) {
    if (!config.autoFallbackLocal) throw err;
    return {
      content: answerAgentLocally(userMessage, job, startedAt),
      meta: {
        engine: 'local-engine',
        providerLabel: 'Local AI Engine',
        model: 'HireIQ-Agent-v2',
        latencyMs: Date.now() - startedAt,
        note: `Fallback to Local AI (${err instanceof Error ? err.message : 'unavailable'})`,
      },
    };
  }
}

export async function draftCandidateMessage(
  type: 'outreach' | 'interview' | 'rejection',
  candidate: Candidate,
  job: JobRequisition,
  config: AIProviderConfig
): Promise<{ text: string; meta: AIResultMeta }> {
  const promptMap = {
    outreach: `Write a crisp, high-conversion personalized recruiter outreach email (under 140 words) to ${candidate.name} (${candidate.currentTitle} at ${candidate.currentCompany}) for the ${job.title} role. Reference their exact strengths (${candidate.matchedSkills.slice(0, 3).join(', ')}) and highlight ${candidate.keyAchievements[0] || 'their impressive background'}. Include Subject line.`,
    interview: `Create a structured 45-minute interview guide and scorecard tailored specifically to ${candidate.name} (${candidate.totalScore}/100) for ${job.title}. Focus on validating their gaps (${candidate.missingSkills.slice(0, 3).join(', ') || 'scalability & architecture'}) and probing their verified achievements.`,
    rejection: `Write a warm, empathetic, brand-protective rejection email to ${candidate.name} for the ${job.title} role. Mention appreciation for their ${candidate.matchedSkills.slice(0, 2).join(' and ')} background without being robotic or legally risky. Include Subject line.`,
  };

  const res = await runHiringAgent(promptMap[type], job, config);
  return { text: res.content, meta: res.meta };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function mergeUnique(base: string[], extra: string[], limit: number): string[] {
  const seen = new Set(base.map((s) => s.toLowerCase()));
  const out = [...base];
  for (const item of extra) {
    const clean = String(item || '').trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      out.push(clean);
    }
    if (out.length >= limit) break;
  }
  return out;
}
