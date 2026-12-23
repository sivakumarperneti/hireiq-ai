import {
  AIProviderConfig,
  AIProviderId,
  AIResultMeta,
  BooleanConfig,
  BooleanPlatform,
  Candidate,
  JDAnalysis,
  JobRequisition,
  RubricWeights,
  SkillEvidence,
} from '../types/hiring';
import {
  analyzeJDLocally,
  answerAgentLocally,
  estimateCTCBySeniority,
  generateBooleanString,
  getVerdictFromScore,
  sanitizeAndRepairBoolean,
  screenResumeLocally,
} from '../utils/localAI';
import { enrichCandidateInsights } from '../utils/candidateInsights';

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
    tagline: 'Instant zero-signup AI via Pollinations OpenAI-compatible endpoints with smart local NLP fallback.',
    requiresKey: false,
    defaultModel: 'openai',
    models: ['openai', 'mistral', 'llama', 'deepseek'],
    baseUrl: 'https://text.pollinations.ai/openai',
    badge: 'FREE • NO KEY',
  },
  {
    id: 'groq',
    label: 'Groq (Free Tier)',
    tagline: 'Ultra-fast free API tier (no credit card). Click "Fetch Live Models" after pasting your key to see all active models on your account.',
    requiresKey: true,
    defaultModel: 'openai/gpt-oss-120b',
    models: [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b',
    ],
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    keyPlaceholder: 'gsk_...',
    docsUrl: 'https://console.groq.com/keys',
    badge: 'FREE TIER • FAST',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter (Free Models)',
    tagline: 'One free key for rotating free models. Default "openrouter/free" automatically routes to the best available free model!',
    requiresKey: true,
    defaultModel: 'openrouter/free',
    models: [
      'openrouter/free',
      'nvidia/nemotron-3-ultra-550b-a55b:free',
      'nvidia/nemotron-3.5-super-vl:free',
      'nvidia/nemotron-3.5-lightning:free',
    ],
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    keyPlaceholder: 'sk-or-...',
    docsUrl: 'https://openrouter.ai/keys',
    badge: 'FREE ROUTER',
  },
  {
    id: 'gemini',
    label: 'Google Gemini (Free Tier)',
    tagline: 'Free Google AI Studio tier via Gemini’s OpenAI-compatible endpoint. Supports live model fetching.',
    requiresKey: true,
    defaultModel: 'gemini-3-8-flash',
    models: [
      'gemini-3-8-flash',
      'gemini-4-hydrogen',
      'gemini-3-6-flash',
      'gemini-3-5-flash-lite',
    ],
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    badge: 'FREE TIER',
  },
  {
    id: 'cerebras',
    label: 'Cerebras (Free Tier)',
    tagline: 'Wafer-scale blazing fast open-weights models with OpenAI compatibility (may require CORS proxy in some browsers).',
    requiresKey: true,
    defaultModel: 'gpt-oss-120b',
    models: ['gpt-oss-120b', 'qwen-3.8-27b'],
    baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
    keyPlaceholder: 'csk-...',
    docsUrl: 'https://cloud.cerebras.ai/',
    badge: 'FREE TIER • ULTRA',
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
    badge: 'FREE • LOCAL',
  },
  {
    id: 'local',
    label: 'Local AI Engine Only',
    tagline: '100% offline in-browser NLP & rubric engine. Zero network calls, instant results.',
    requiresKey: false,
    defaultModel: 'HireIQ-NLP-v3',
    models: ['HireIQ-NLP-v3'],
    badge: 'FREE • OFFLINE',
  },
];

// Automatically migrates deprecated saved model IDs from old localStorage configs
const DEPRECATED_MODEL_MAP: Record<string, string> = {
  'mixtral-8x7b-32768': 'openai/gpt-oss-120b',
  'llama-3.3-70b-versatile': 'openai/gpt-oss-120b',
  'llama-3.1-8b-instant': 'openai/gpt-oss-20b',
  'meta-llama/llama-3.3-70b-instruct:free': 'openrouter/free',
  'gemini-2.5-flash': 'gemini-3-8-flash',
  'gemini-2.0-flash': 'gemini-3-8-flash',
  'gemini-1.5-pro': 'gemini-3-6-flash',
};

export function migrateAIConfig(raw: Partial<AIProviderConfig>): AIProviderConfig {
  const merged = { ...DEFAULT_AI_CONFIG, ...raw };
  if (merged.model && DEPRECATED_MODEL_MAP[merged.model]) {
    merged.model = DEPRECATED_MODEL_MAP[merged.model];
  }
  return merged;
}

function parseProviderError(rawText: string, status: number, label: string): string {
  try {
    const json = JSON.parse(rawText);
    const msg =
      json?.error?.message ||
      (Array.isArray(json) ? json[0]?.error?.message : undefined) ||
      json?.message ||
      rawText;
    const code = json?.error?.code ? ` [${json.error.code}]` : '';
    return `${label} (${status})${code}: ${String(msg).slice(0, 260)}`;
  } catch {
    return `${label} HTTP ${status}: ${rawText.slice(0, 240)}`;
  }
}

/**
 * Fetches live active models directly from the provider's /models endpoint
 * so recruiters never hit deprecated/decommissioned model errors.
 */
export async function fetchProviderModels(
  config: AIProviderConfig,
  freeOnly = false
): Promise<{ ok: boolean; models: string[]; message: string }> {
  const preset = getPreset(config.provider);
  if (config.provider === 'local' || config.provider === 'pollinations' || config.provider === 'anthropic') {
    return { ok: true, models: preset.models, message: `Loaded ${preset.models.length} built-in model(s).` };
  }

  let modelsUrl = '';
  if (config.provider === 'custom') {
    const base = config.customBaseUrl.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
    modelsUrl = `${base}/models`;
  } else if (config.provider === 'gemini') {
    modelsUrl = 'https://generativelanguage.googleapis.com/v1beta/openai/models';
  } else if (preset.baseUrl) {
    modelsUrl = preset.baseUrl.replace(/\/chat\/completions$/, '/models');
  }

  const apiKey = config.apiKeys[config.provider]?.trim() || '';
  if (preset.requiresKey && !apiKey) {
    return { ok: false, models: [], message: `Paste your ${preset.label} API key first to fetch live models.` };
  }

  try {
    const headers: Record<string, string> = {};
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const res = await fetchWithTimeout(modelsUrl, { method: 'GET', headers }, 15000);
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, models: [], message: parseProviderError(txt, res.status, preset.label) };
    }
    const data = await res.json();
    const list: { id?: string; pricing?: { prompt?: string; completion?: string } }[] = Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.models)
        ? data.models
        : [];

    let ids = list
      .filter((m) => {
        const id = String(m?.id || '');
        if (!id) return false;
        // Hide non-chat audio/embedding/guard/tts models automatically
        if (/whisper|tts|embedding|guard|safeguard|playai|orpheus|moderation|imagen|veo/i.test(id)) return false;
        if (freeOnly && config.provider === 'openrouter') {
          const isFree =
            id === 'openrouter/free' ||
            id.endsWith(':free') ||
            (m.pricing?.prompt === '0' && m.pricing?.completion === '0');
          return isFree;
        }
        return true;
      })
      .map((m) => String(m.id).replace(/^models\//, ''));

    ids = Array.from(new Set(ids)).sort((a, b) => a.localeCompare(b));
    if (config.provider === 'openrouter' && freeOnly && !ids.includes('openrouter/free')) {
      ids.unshift('openrouter/free');
    }
    if (ids.length === 0) {
      return { ok: false, models: preset.models, message: 'No matching chat models returned — showing defaults.' };
    }
    return {
      ok: true,
      models: ids,
      message: `Loaded ${ids.length} live ${freeOnly && config.provider === 'openrouter' ? 'free ' : ''}model(s) from ${preset.label}!`,
    };
  } catch (err) {
    return {
      ok: false,
      models: preset.models,
      message: `Could not fetch models (${err instanceof Error ? err.message : 'CORS or network error'}).`,
    };
  }
}

export const DEFAULT_AI_CONFIG: AIProviderConfig = {
  provider: 'pollinations',
  model: 'openai',
  apiKeys: {},
  customBaseUrl: 'http://localhost:11434/v1/chat/completions',
  customModel: 'llama3.2',
  autoFallbackLocal: true,
  temperature: 0.2,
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
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const slice = candidate.slice(start, end + 1).replace(/,\s*([}\]])/g, '$1');
      try {
        return JSON.parse(slice) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = 30000): Promise<Response> {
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
  options?: { maxTokens?: number; timeoutMs?: number; jsonMode?: boolean }
): Promise<{ text: string; meta: AIResultMeta }> {
  const start = Date.now();
  const preset = getPreset(config.provider);
  const model = getEffectiveModel(config);

  if (config.provider === 'local') {
    throw new Error('LOCAL_ONLY');
  }

  // Anthropic Messages API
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
          max_tokens: options?.maxTokens || 2400,
          temperature: config.temperature,
          system: systemMsg,
          messages: convMessages,
        }),
      },
      options?.timeoutMs || 35000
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
      meta: { engine: 'byok-ai', providerLabel: preset.label, model, latencyMs: Date.now() - start },
    };
  }

  // Free Open AI (Pollinations OpenAI-compatible endpoints)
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
              ...(options?.jsonMode ? { response_format: { type: 'json_object' } } : {}),
            }),
          },
          options?.timeoutMs || 32000
        );
        if (!res.ok && options?.jsonMode) {
          // Retry without response_format in case endpoint rejects it
          const retry = await fetchWithTimeout(
            url,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ model: model || 'openai', messages, temperature: config.temperature }),
            },
            options?.timeoutMs || 32000
          );
          if (retry.ok) {
            const d = await retry.json();
            const c = d?.choices?.[0]?.message?.content;
            if (typeof c === 'string' && c.trim()) {
              return {
                text: c,
                meta: { engine: 'live-free-ai', providerLabel: 'Free Open AI', model: d?.model || model, latencyMs: Date.now() - start },
              };
            }
          }
        }
        if (!res.ok) {
          lastError = new Error(`HTTP ${res.status}`);
          continue;
        }
        const data = await res.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim().length > 0) {
          return {
            text: content,
            meta: { engine: 'live-free-ai', providerLabel: 'Free Open AI', model: data?.model || model, latencyMs: Date.now() - start },
          };
        }
      } catch (err) {
        lastError = err;
      }
    }
    throw new Error(`Free Open AI unavailable: ${lastError instanceof Error ? lastError.message : 'network error'}`);
  }

  // OpenAI-compatible BYOK providers (OpenAI, Gemini, Groq, OpenRouter, DeepSeek, Custom)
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

  const makeReq = (withJsonMode: boolean) =>
    fetchWithTimeout(
      baseUrl,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages,
          temperature: config.temperature,
          max_tokens: options?.maxTokens || 2400,
          ...(withJsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
      },
      options?.timeoutMs || 35000
    );

  let res = await makeReq(Boolean(options?.jsonMode));
  if (!res.ok && options?.jsonMode && res.status === 400) {
    res = await makeReq(false);
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(parseProviderError(errText, res.status, preset.label));
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error(`Empty response from ${preset.label}.`);
  return {
    text: content,
    meta: { engine: 'byok-ai', providerLabel: preset.label, model: data?.model || model, latencyMs: Date.now() - start },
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

  const prompt = `You are a Principal Technical & Executive Recruiter specializing in the Indian and global talent markets.
Carefully dissect the Job Description below. Do NOT hallucinate facts not present in the JD (except estimating a realistic Indian market CTC band in ₹ LPA if omitted, clearly marked "(Est.)").
Convert any compensation/salary figures into Indian Rupees (₹ LPA / ₹ Cr) format. If the JD already specifies a ₹ CTC range, preserve it accurately.

Return ONLY a valid JSON object matching this exact schema:
{
  "title": string,
  "department": string,
  "seniority": string,
  "employmentType": "Full-Time" | "Contract" | "Part-Time" | "Internship",
  "location": string,
  "workMode": "Remote" | "Hybrid" | "On-site" | "Flexible",
  "experienceMin": number,
  "experienceMax": number,
  "ctcRange": string,
  "noticePeriodPreference": string,
  "summary": string,
  "qualityScore": number,
  "inclusivityScore": number,
  "clarityScore": number,
  "completenessScore": number,
  "mustHaveSkills": string[],
  "niceToHaveSkills": string[],
  "domainKeywords": string[],
  "educationRequirements": string[],
  "responsibilities": string[],
  "qualifications": string[],
  "benefits": string[],
  "redFlags": string[],
  "recommendations": string[],
  "suggestedTitles": string[],
  "interviewQuestions": [
    {"question": string, "category": "Technical"|"Behavioral"|"System Design"|"Culture Fit", "signal": string}
  ]
}

Rules:
- Separate strictly required Day-1 skills into "mustHaveSkills" (include domain-specific tools/certs even outside software engineering).
- Put learnable/bonus items into "niceToHaveSkills".
- "suggestedTitles" must contain 4-6 realistic alternate job titles used on LinkedIn & Naukri for Boolean search.
- Provide 5 sharp, role-specific "interviewQuestions" with concrete "signal" descriptions of what strong answers include.
- Never repeat the seniority word twice in "summary".

Job Description:
"""
${rawJD.slice(0, 7500)}
"""`;

  try {
    const res = await callLLM(
      [
        { role: 'system', content: 'Return strict valid JSON only. Express all compensation/CTC in Indian Rupees (₹ LPA / ₹ Cr). Zero hallucination.' },
        { role: 'user', content: prompt },
      ],
      config,
      { maxTokens: 2600, timeoutMs: 32000, jsonMode: true }
    );
    const parsed = extractJsonObject<Partial<JDAnalysis>>(res.text);
    if (!parsed || !parsed.title) throw new Error('AI returned unstructured JSON');

    const ctcRaw = parsed.ctcRange || baseline.ctcRange;
    const normalizedCTC = /₹|lpa|cr|lakh/i.test(ctcRaw) ? ctcRaw : estimateCTCBySeniority(parsed.seniority || baseline.seniority);

    return {
      ...baseline,
      ...parsed,
      ctcRange: normalizedCTC,
      noticePeriodPreference: parsed.noticePeriodPreference || baseline.noticePeriodPreference,
      biasFlags: baseline.biasFlags, // Always run deterministic bias scanner too
      qualityScore: clamp(parsed.qualityScore ?? baseline.qualityScore, 0, 100),
      inclusivityScore: clamp(parsed.inclusivityScore ?? baseline.inclusivityScore, 0, 100),
      clarityScore: clamp(parsed.clarityScore ?? baseline.clarityScore, 0, 100),
      completenessScore: clamp(parsed.completenessScore ?? baseline.completenessScore, 0, 100),
      mustHaveSkills: cleanStringList(parsed.mustHaveSkills, 14) || baseline.mustHaveSkills,
      niceToHaveSkills: cleanStringList(parsed.niceToHaveSkills, 10) || baseline.niceToHaveSkills,
      domainKeywords: cleanStringList(parsed.domainKeywords, 8) || baseline.domainKeywords,
      educationRequirements: cleanStringList(parsed.educationRequirements, 6) || baseline.educationRequirements,
      responsibilities: cleanStringList(parsed.responsibilities, 10) || baseline.responsibilities,
      qualifications: cleanStringList(parsed.qualifications, 10) || baseline.qualifications,
      benefits: cleanStringList(parsed.benefits, 8) || baseline.benefits,
      redFlags: cleanStringList(parsed.redFlags, 6) || baseline.redFlags,
      recommendations: cleanStringList(parsed.recommendations, 6) || baseline.recommendations,
      suggestedTitles: cleanStringList(parsed.suggestedTitles, 6) || baseline.suggestedTitles,
      interviewQuestions: Array.isArray(parsed.interviewQuestions) && parsed.interviewQuestions.length ? parsed.interviewQuestions.slice(0, 6) : baseline.interviewQuestions,
      analyzedAt: new Date().toISOString(),
      meta: res.meta,
    };
  } catch (err) {
    if (!config.autoFallbackLocal) throw err;
    return {
      ...baseline,
      meta: { ...baseline.meta, note: `Fallback to Local AI (${err instanceof Error ? err.message : 'unavailable'})` },
    };
  }
}

export async function rewriteInclusiveJD(rawJD: string, jd: JDAnalysis, config: AIProviderConfig): Promise<{ text: string; meta: AIResultMeta }> {
  if (config.provider !== 'local') {
    try {
      const res = await callLLM(
        [
          { role: 'system', content: 'You are an expert inclusive talent marketer. Express compensation/CTC in Indian Rupees (₹ LPA / ₹ Cr).' },
          {
            role: 'user',
            content: `Rewrite this Job Description to score 95+/100 for clarity, inclusivity, and high candidate conversion. Use clean markdown sections (Overview, First 90-Day Impact, Must-Have Requirements, Good-to-Have, CTC & Benefits, Notice Period & Process). Show CTC in ₹ LPA. Fix these flagged bias terms: ${jd.biasFlags.map((b) => b.term).join(', ') || 'none'}.\n\nOriginal JD:\n${rawJD.slice(0, 5000)}`,
          },
        ],
        config,
        { maxTokens: 1800, timeoutMs: 32000 }
      );
      return res;
    } catch (err) {
      if (!config.autoFallbackLocal) throw err;
    }
  }

  const text = [
    `## ${jd.title} — ${jd.department}`,
    `**Location:** ${jd.location} (${jd.workMode}) | **Type:** ${jd.employmentType} | **CTC:** ${jd.ctcRange} | **Notice Period:** ${jd.noticePeriodPreference}`,
    '',
    `### About the Role`,
    `We are looking for a thoughtful, outcomes-driven **${jd.title}** (${jd.experienceMin}–${jd.experienceMax} years of relevant experience or equivalent demonstrated impact) to join our ${jd.department} team.`,
    '',
    `### Key Responsibilities & Impact`,
    ...jd.responsibilities.map((r) => `- ${r}`),
    '',
    `### Core Requirements (Must-Have)`,
    ...jd.mustHaveSkills.slice(0, 8).map((s) => `- Hands-on proficiency with **${s}**`),
    '',
    `### Nice-to-Have (Learnable On the Job)`,
    ...(jd.niceToHaveSkills.length ? jd.niceToHaveSkills.map((s) => `- Exposure to ${s}`) : ['- Familiarity with modern workflows and collaboration tools']),
    '',
    `### Compensation & Benefits`,
    `- **CTC Band:** ${jd.ctcRange}`,
    ...(jd.benefits.length ? jd.benefits.map((b) => `- ${b}`) : ['- Competitive benefits package & growth opportunities']),
    '',
    `*We welcome applicants from all backgrounds. Even if you don't meet 100% of listed criteria, we encourage you to apply.*`,
  ].join('\n');

  return {
    text,
    meta: { engine: 'local-engine', providerLabel: 'Local AI Engine', model: 'HireIQ-Rewriter-v3', latencyMs: 12 },
  };
}

/**
 * Generates platform-native, AI-tuned Boolean strings for LinkedIn, Naukri Resdex, Google X-Ray & Indeed
 * while also expanding recruiter chips (titles, synonyms, exclusions).
 */
export async function generateAIBooleanPack(
  config: BooleanConfig,
  jd: JDAnalysis | null,
  fallbackTitle: string,
  aiConfig: AIProviderConfig
): Promise<{
  titles: string[];
  mustHave: string[];
  optionalSkills: string[];
  exclude: string[];
  aiGeneratedStrings: Partial<Record<BooleanPlatform, string>>;
  aiNotes: string;
  meta: AIResultMeta;
}> {
  const roleName = jd?.title || fallbackTitle || 'Target Role';

  if (aiConfig.provider !== 'local') {
    const prompt = `You are a Master Technical & Corporate Sourcer specializing in LinkedIn Recruiter, Naukri Resdex, and Google X-Ray.
Generate precision-crafted, syntax-valid Boolean search strings for this role.

Role: ${roleName}
Department: ${jd?.department || 'General'}
Strictness: ${config.strictness} (strict = tight AND matching, balanced = high signal + good volume, broad = maximum recall)
Include synonyms: ${config.includeSynonyms}
Open to Work boost: ${config.openToWorkBoost}
Include Location in X-Ray ONLY: ${Boolean(config.includeLocationInXray)} (Locations: ${config.locations.join(', ') || jd?.location || 'none'})
Current Titles: ${config.titles.join(', ') || roleName}
Must-Have Skills: ${config.mustHave.join(', ') || jd?.mustHaveSkills.join(', ') || 'derive from role'}
Optional Skills: ${config.optionalSkills.join(', ') || jd?.niceToHaveSkills.join(', ') || 'none'}
Exclude: ${config.exclude.join(', ') || 'intern, fresher, recruiter, trainer'}

Return ONLY valid JSON:
{
  "titles": string[],
  "mustHave": string[],
  "optionalSkills": string[],
  "exclude": string[],
  "strings": {
    "linkedin": string,
    "linkedin-special": string,
    "naukri": string,
    "xray-linkedin": string,
    "xray-github": string,
    "indeed": string
  },
  "notes": string
}

STRICT SOURCING RULES (DO NOT VIOLATE):
1. NEVER use the literal "&" symbol in any Boolean string — replace with AND or OR!
2. NEVER split "CI/CD" into "CI OR CD" — keep it as ("CI/CD" OR CICD).
3. NEVER put Location, Experience Range, CTC, Salary, or Notice Period keywords inside "linkedin", "linkedin-special", "naukri", or "indeed" Boolean strings! Recruiters apply those in the dedicated platform filter dropdowns.
4. Use UPPERCASE AND, OR, NOT with perfectly balanced parentheses and quotes.
5. "naukri": crisp pure-skills Resdex Boolean (under 320 chars), NO site:, NO location, NO exp, NO CTC, NO notice period.
6. "linkedin-special": passive builder power query combining role titles + core skills + action/ownership terms ("built" OR "architected" OR "owned" OR "led") while excluding recruiters/staffing/hiring managers.
7. "xray-linkedin": start with site:linkedin.com/in/ and exclude -intitle:jobs -inurl:dir -"hiring now".
8. "xray-github": start with site:github.com with -inurl:tab -inurl:issues -inurl:pull.
9. "indeed": use title:(...) and minus exclusions, NO location or exp.`;

    try {
      const res = await callLLM(
        [
          { role: 'system', content: 'Return strict valid JSON only. Zero "&" symbols. Zero location/exp/CTC/notice filters inside Naukri or LinkedIn Booleans.' },
          { role: 'user', content: prompt },
        ],
        aiConfig,
        { maxTokens: 1800, timeoutMs: 30000, jsonMode: true }
      );
      const parsed = extractJsonObject<{
        titles?: string[];
        mustHave?: string[];
        optionalSkills?: string[];
        exclude?: string[];
        strings?: Partial<Record<BooleanPlatform, string>>;
        notes?: string;
      }>(res.text);

      if (parsed && parsed.strings) {
        const cleanBool = (platform: BooleanPlatform) => {
          const candidate = parsed.strings?.[platform];
          if (typeof candidate === 'string' && candidate.trim().length > 10) {
            return sanitizeAndRepairBoolean(candidate, platform);
          }
          return generateBooleanString({ ...config, aiGeneratedStrings: {} }, platform);
        };
        return {
          titles: mergeUnique(config.titles, parsed.titles || [], 8),
          mustHave: mergeUnique(config.mustHave, parsed.mustHave || [], 10),
          optionalSkills: mergeUnique(config.optionalSkills, parsed.optionalSkills || [], 10),
          exclude: mergeUnique(config.exclude, parsed.exclude || [], 8),
          aiGeneratedStrings: {
            linkedin: cleanBool('linkedin'),
            'linkedin-special': cleanBool('linkedin-special'),
            naukri: cleanBool('naukri'),
            'xray-linkedin': cleanBool('xray-linkedin'),
            'xray-github': cleanBool('xray-github'),
            indeed: cleanBool('indeed'),
          },
          aiNotes: parsed.notes || 'Pure skills & title Booleans — set Location, Experience, CTC & Notice Period separately in Resdex / LinkedIn filters.',
          meta: res.meta,
        };
      }
    } catch (err) {
      if (!aiConfig.autoFallbackLocal) throw err;
    }
  }

  // Smart local expansion fallback
  const nextTitles = mergeUnique(config.titles, jd?.suggestedTitles || [roleName], 8);
  const nextMust = mergeUnique(config.mustHave, jd?.mustHaveSkills || [], 10);
  const nextOpt = mergeUnique(config.optionalSkills, jd?.niceToHaveSkills || [], 10);
  const nextExclude = mergeUnique(config.exclude, ['intern', 'fresher', 'recruiter', 'agency', 'trainer'], 8);
  const updatedCfg: BooleanConfig = {
    ...config,
    titles: nextTitles,
    mustHave: nextMust,
    optionalSkills: nextOpt,
    exclude: nextExclude,
    aiGeneratedStrings: {},
  };

  return {
    titles: nextTitles,
    mustHave: nextMust,
    optionalSkills: nextOpt,
    exclude: nextExclude,
    aiGeneratedStrings: {
      linkedin: generateBooleanString(updatedCfg, 'linkedin'),
      'linkedin-special': generateBooleanString(updatedCfg, 'linkedin-special'),
      naukri: generateBooleanString(updatedCfg, 'naukri'),
      'xray-linkedin': generateBooleanString(updatedCfg, 'xray-linkedin'),
      'xray-github': generateBooleanString(updatedCfg, 'xray-github'),
      indeed: generateBooleanString(updatedCfg, 'indeed'),
    },
    aiNotes: 'Pure skills & title Booleans (no "&", no location/exp/CTC/notice). Apply those separately in Naukri Resdex & LinkedIn filter panels.',
    meta: { engine: 'local-engine', providerLabel: 'Local AI Engine', model: 'HireIQ-Sourcer-v4', latencyMs: 12 },
  };
}

export interface LinkedInJobPostOptions {
  tone: 'engaging' | 'executive' | 'startup' | 'urgent';
  includeCTC: boolean;
  includeLocation: boolean;
  includeNotice: boolean;
  includeEmojis: boolean;
  companyName?: string;
  applyContact?: string;
}

export async function generateLinkedInJobPost(
  jd: JDAnalysis,
  rawJD: string,
  opts: LinkedInJobPostOptions,
  aiConfig: AIProviderConfig
): Promise<{ post: string; hashtags: string[]; meta: AIResultMeta }> {
  const startedAt = Date.now();
  const company = opts.companyName?.trim() || 'our team';
  const applyLine = opts.applyContact?.trim()
    ? `📩 Apply / share your CV: ${opts.applyContact.trim()}`
    : `📩 Interested? Drop a comment "Interested" or DM me your resume directly!`;

  if (aiConfig.provider !== 'local') {
    const prompt = `Write a scroll-stopping, high-conversion LinkedIn hiring post for the job below.
Tone: ${opts.tone}
Company Name: ${company}
Include ₹ CTC Band (${jd.ctcRange}): ${opts.includeCTC}
Include Location/Mode (${jd.location} / ${jd.workMode}): ${opts.includeLocation}
Include Experience & Notice (${jd.experienceMin}-${jd.experienceMax} yrs, ${jd.noticePeriodPreference}): ${opts.includeNotice}
Include Emojis: ${opts.includeEmojis}
Apply Instruction: ${applyLine}

Return ONLY valid JSON:
{
  "post": string,
  "hashtags": string[]
}

Rules:
- Strong scroll-stopping opening hook (1-2 lines).
- Short readable paragraphs & crisp bullets (no walls of text).
- Keep total post under 1,800 characters so LinkedIn doesn't cut off key info.
- Express compensation strictly in Indian Rupees (₹ LPA / ₹ Cr) if included.
- Generate 8-12 targeted, high-reach hashtags (mix of role, top skills, city/India, and hiring tags — each starting with #).

Job Summary: ${jd.summary}
Must-Have Skills: ${jd.mustHaveSkills.join(', ')}
Nice-to-Have: ${jd.niceToHaveSkills.join(', ')}
Responsibilities: ${jd.responsibilities.slice(0, 4).join(' | ')}
Original JD snippet: ${rawJD.slice(0, 2200)}`;

    try {
      const res = await callLLM(
        [
          { role: 'system', content: 'Return strict valid JSON only with a polished LinkedIn job post and relevant #hashtags.' },
          { role: 'user', content: prompt },
        ],
        aiConfig,
        { maxTokens: 1200, timeoutMs: 28000, jsonMode: true }
      );
      const parsed = extractJsonObject<{ post?: string; hashtags?: string[] }>(res.text);
      if (parsed?.post && parsed.post.trim().length > 40) {
        const cleanTags = Array.isArray(parsed.hashtags)
          ? parsed.hashtags.map((h) => (String(h).trim().startsWith('#') ? String(h).trim() : `#${String(h).replace(/[^a-zA-Z0-9]/g, '')}`)).filter((h) => h.length > 2)
          : [];
        return {
          post: parsed.post.trim(),
          hashtags: cleanTags.length ? cleanTags.slice(0, 12) : buildFallbackHashtags(jd),
          meta: res.meta,
        };
      }
    } catch (err) {
      if (!aiConfig.autoFallbackLocal) throw err;
    }
  }

  // Sharp deterministic LinkedIn post fallback
  const e = (icon: string) => (opts.includeEmojis ? `${icon} ` : '');
  const hookMap: Record<LinkedInJobPostOptions['tone'], string> = {
    engaging: `${e('🚀')}We're hiring a **${jd.title}** to join ${company}!`,
    executive: `${e('📌')}Career Opportunity: ${jd.title} at ${company}.`,
    startup: `${e('🔥')}Love building from zero to scale? ${company} is looking for a ${jd.title}!`,
    urgent: `${e('⚡')}Urgent Opening — ${jd.title} | ${company} is actively interviewing this week!`,
  };

  const quickFacts: string[] = [];
  quickFacts.push(`${e('💼')}Experience: ${jd.experienceMin}–${jd.experienceMax} years`);
  if (opts.includeLocation) quickFacts.push(`${e('📍')}Location: ${jd.location !== 'Not specified' ? jd.location : 'Flexible'} (${jd.workMode})`);
  if (opts.includeCTC) quickFacts.push(`${e('💰')}CTC: ${jd.ctcRange}`);
  if (opts.includeNotice && jd.noticePeriodPreference !== 'Not specified') quickFacts.push(`${e('⏱')}Notice Period: ${jd.noticePeriodPreference}`);

  const bullets = jd.mustHaveSkills.slice(0, 6).map((s) => `${e('•')}${s}`).join('\n');
  const post = [
    hookMap[opts.tone].replace(/\*\*/g, ''),
    '',
    `If you enjoy solving real-world problems with measurable impact, we'd love to connect.`,
    '',
    ...quickFacts,
    '',
    `${e('🛠')}Key Skills We're Looking For:`,
    bullets,
    '',
    jd.responsibilities[0] ? `${e('🎯')}What You'll Own:\n- ${jd.responsibilities.slice(0, 2).join('\n- ')}\n` : '',
    applyLine.replace(/^📩\s*/, opts.includeEmojis ? '📩 ' : ''),
    `Know someone who would be a great fit? Tag them or share this post!`,
  ]
    .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
    .join('\n');

  return {
    post: post.trim(),
    hashtags: buildFallbackHashtags(jd),
    meta: { engine: 'local-engine', providerLabel: 'Local AI Engine', model: 'HireIQ-PostAI-v1', latencyMs: Date.now() - startedAt },
  };
}

function buildFallbackHashtags(jd: JDAnalysis): string[] {
  const tagify = (s: string) => `#${s.replace(/[^a-zA-Z0-9]+/g, '')}`;
  const raw = [
    '#Hiring',
    '#NowHiring',
    tagify(jd.title),
    ...jd.mustHaveSkills.slice(0, 4).map((s) => tagify(s.split('/')[0])),
    ...(jd.location !== 'Not specified' ? [tagify(`${jd.location.split(',')[0].trim()}Jobs`)] : []),
    '#JobsInIndia',
    '#CareerOpportunity',
    '#TechHiring',
  ];
  return Array.from(new Set(raw.filter((t) => t.length > 2 && t.length < 28))).slice(0, 12);
}

/**
 * Verifies an AI-quoted evidence snippet really appears in the resume (prevents hallucinated citations).
 */
function verifyQuoteInResume(quote: string | undefined, resumeText: string): boolean {
  if (!quote || quote.trim().length < 8) return false;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const qNorm = norm(quote);
  const rNorm = norm(resumeText);
  if (rNorm.includes(qNorm.slice(0, Math.min(45, qNorm.length)))) return true;
  // Check if at least 60% of meaningful quote words appear in resume
  const words = qNorm.split(' ').filter((w) => w.length > 3);
  if (words.length < 3) return false;
  const hits = words.filter((w) => rNorm.includes(w)).length;
  return hits / words.length >= 0.65;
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

  const prompt = `You are a Principal Recruiter running an objective, bias-free, evidence-backed resume screen for a real hiring pipeline.
Score this candidate strictly out of 100 points using these EXACT max weights:
- skills: max ${weights.skills} pts
- experience: max ${weights.experience} pts
- domain: max ${weights.domain} pts
- education: max ${weights.education} pts
- impact: max ${weights.impact} pts
- presentation: max ${weights.presentation} pts

TARGET JD:
- Title: ${jdAnalysis.title} (${jdAnalysis.seniority}, ${jdAnalysis.experienceMin}-${jdAnalysis.experienceMax} yrs)
- Target CTC: ${jdAnalysis.ctcRange}
- Target Notice Period: ${jdAnalysis.noticePeriodPreference}
- Must-Have Skills: ${jdAnalysis.mustHaveSkills.join(', ')}
- Nice-to-Have Skills: ${jdAnalysis.niceToHaveSkills.join(', ')}

CRITICAL RULES:
1. Ground EVERY score, claim, and quote verbatim in the resume text below. Do NOT invent skills, companies, CTC, or quotes.
2. Express CTC in Indian Rupees (₹ LPA / ₹ Cr) if mentioned in the resume, otherwise return null.
3. For each JD skill (must-have and nice-to-have), mark status as "met", "partial" (transferable/adjacent), or "missing", and copy a SHORT verbatim quote from the resume as evidence.
4. Call out real gaps, career transitions, short stints, or missing mandatory skills honestly.

Return ONLY valid JSON:
{
  "name": string,
  "currentTitle": string,
  "currentCompany": string,
  "yearsExperience": number,
  "location": string,
  "education": string,
  "currentCTC": string | null,
  "expectedCTC": string | null,
  "noticePeriodEstimate": string,
  "ctcAlignment": string,
  "matchConfidence": number,
  "breakdown": [
    {"key": "skills", "label": "Core & Required Skills", "score": number, "maxScore": ${weights.skills}, "rationale": string},
    {"key": "experience", "label": "Relevant Experience", "score": number, "maxScore": ${weights.experience}, "rationale": string},
    {"key": "domain", "label": "Role & Domain Fit", "score": number, "maxScore": ${weights.domain}, "rationale": string},
    {"key": "education", "label": "Education & Certifications", "score": number, "maxScore": ${weights.education}, "rationale": string},
    {"key": "impact", "label": "Quantified Impact", "score": number, "maxScore": ${weights.impact}, "rationale": string},
    {"key": "presentation", "label": "Resume Clarity & Signals", "score": number, "maxScore": ${weights.presentation}, "rationale": string}
  ],
  "skillEvidence": [
    {"skill": string, "status": "met"|"partial"|"missing", "importance": "must-have"|"nice-to-have", "evidence": string, "confidence": number}
  ],
  "strengths": string[],
  "gapsAndFlags": string[],
  "keyAchievements": string[],
  "aiSummary": string,
  "interviewFocus": string[]
}

RESUME TEXT:
"""
${rawResumeText.slice(0, 7500)}
"""`;

  try {
    const res = await callLLM(
      [
        { role: 'system', content: 'Return strict valid JSON only. Zero hallucinations. All CTC values in Indian Rupees (₹ LPA / ₹ Cr).' },
        { role: 'user', content: prompt },
      ],
      config,
      { maxTokens: 2400, timeoutMs: 35000, jsonMode: true }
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

    // Merge & verify AI skill evidence against actual resume text (prevents hallucinated quotes!)
    const mergedEvidence: SkillEvidence[] = baseline.skillEvidence.map((localEv) => {
      const aiEv = Array.isArray(parsed.skillEvidence)
        ? parsed.skillEvidence.find((e) => e.skill?.toLowerCase() === localEv.skill.toLowerCase())
        : undefined;
      if (!aiEv) return localEv;
      const quoteValid = verifyQuoteInResume(aiEv.evidence, rawResumeText);
      const status = aiEv.status === 'met' || aiEv.status === 'partial' || aiEv.status === 'missing' ? aiEv.status : localEv.status;
      return {
        skill: localEv.skill,
        importance: localEv.importance,
        status: quoteValid ? status : localEv.status,
        evidence: quoteValid ? aiEv.evidence : localEv.evidence,
        confidence: clamp(Math.round(Number(aiEv.confidence) || (quoteValid ? 92 : 70)), 30, 99),
      };
    });

    const matchedSkills = mergedEvidence.filter((s) => s.status === 'met').map((s) => s.skill);
    const partialSkills = mergedEvidence.filter((s) => s.status === 'partial').map((s) => s.skill);
    const missingSkills = mergedEvidence.filter((s) => s.status === 'missing').map((s) => s.skill);

    const merged: Candidate = {
      ...baseline,
      name: parsed.name || baseline.name,
      currentTitle: parsed.currentTitle || baseline.currentTitle,
      currentCompany: parsed.currentCompany || baseline.currentCompany,
      yearsExperience: typeof parsed.yearsExperience === 'number' && parsed.yearsExperience >= 0 ? parsed.yearsExperience : baseline.yearsExperience,
      location: parsed.location || baseline.location,
      education: parsed.education || baseline.education,
      currentCTC: parsed.currentCTC || baseline.currentCTC,
      expectedCTC: parsed.expectedCTC || baseline.expectedCTC,
      noticePeriodEstimate: parsed.noticePeriodEstimate || baseline.noticePeriodEstimate,
      ctcAlignment: parsed.ctcAlignment || baseline.ctcAlignment,
      matchConfidence: clamp(Math.round(Number(parsed.matchConfidence) || baseline.matchConfidence), 40, 99),
      breakdown: sanitizedBreakdown,
      skillEvidence: mergedEvidence,
      matchedSkills,
      partialSkills,
      missingSkills,
      totalScore,
      verdict,
      stage: totalScore >= 78 ? 'shortlisted' : 'screened',
      strengths: cleanStringList(parsed.strengths, 5) || baseline.strengths,
      gapsAndFlags: cleanStringList(parsed.gapsAndFlags, 5) || baseline.gapsAndFlags,
      keyAchievements: cleanStringList(parsed.keyAchievements, 5) || baseline.keyAchievements,
      aiSummary: parsed.aiSummary || baseline.aiSummary,
      interviewFocus: cleanStringList(parsed.interviewFocus, 4) || baseline.interviewFocus,
      employmentHistory: Array.isArray(parsed.employmentHistory) && parsed.employmentHistory.length ? parsed.employmentHistory : undefined,
      stabilityAnalysis: parsed.stabilityAnalysis || undefined,
      missingSkillAnalysis: Array.isArray(parsed.missingSkillAnalysis) && parsed.missingSkillAnalysis.length ? parsed.missingSkillAnalysis : undefined,
      hiddenInsights: parsed.hiddenInsights || undefined,
      structuredResume: parsed.structuredResume || undefined,
      meta: res.meta,
    };
    return enrichCandidateInsights(merged, jdAnalysis);
  } catch (err) {
    if (!config.autoFallbackLocal) throw err;
    return {
      ...baseline,
      meta: { ...baseline.meta, note: `Fallback to Local AI (${err instanceof Error ? err.message : 'unavailable'})` },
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
      content: answerAgentLocally(userMessage, job),
      meta: { engine: 'local-engine', providerLabel: 'Local AI Engine', model: 'HireIQ-Agent-v3', latencyMs: Date.now() - startedAt },
    };
  }

  const candidateSnapshot = [...job.candidates]
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 15)
    .map(
      (c, i) =>
        `#${i + 1} ${c.name} | ${c.totalScore}/100 (${c.verdict}) | Stage: ${c.stage} | ${c.currentTitle} @ ${c.currentCompany} (${c.yearsExperience} yrs) | CTC: ${c.currentCTC || 'N/A'}/${c.expectedCTC || 'N/A'} | Notice: ${c.noticePeriodEstimate} | Matched: ${c.matchedSkills.slice(0, 6).join(', ')} | Missing: ${c.missingSkills.slice(0, 4).join(', ')} | Highlight: ${c.keyAchievements[0] || c.aiSummary}`
    )
    .join('\n');

  const systemPrompt = `You are HireIQ, an elite Agentic AI Recruiter & Hiring Copilot for Indian and global hiring.
Express all compensation/CTC strictly in Indian Rupees (₹ LPA / ₹ Cr). Respond concisely in crisp markdown with tables and bullets. Never hallucinate candidate facts outside the context below.

ACTIVE REQUISITION:
- Title: ${job.title} (${job.department})
- JD: ${job.jdAnalysis ? `${job.jdAnalysis.summary} | Quality ${job.jdAnalysis.qualityScore}/100 | CTC: ${job.jdAnalysis.ctcRange} | Notice: ${job.jdAnalysis.noticePeriodPreference} | Must-Have: ${job.jdAnalysis.mustHaveSkills.join(', ')} | Bias Flags: ${job.jdAnalysis.biasFlags.map((b) => b.term).join(', ') || 'None'}` : 'Not analyzed yet'}
- Screened Candidates (${job.candidates.length}):
${candidateSnapshot || 'No candidates screened yet.'}`;

  const history: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...job.agentMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  try {
    const res = await callLLM(history, config, { maxTokens: 1600, timeoutMs: 30000 });
    return { content: res.text, meta: res.meta };
  } catch (err) {
    if (!config.autoFallbackLocal) throw err;
    return {
      content: answerAgentLocally(userMessage, job),
      meta: {
        engine: 'local-engine',
        providerLabel: 'Local AI Engine',
        model: 'HireIQ-Agent-v3',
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
    outreach: `Write a crisp, high-conversion personalized recruiter outreach email (under 140 words) to ${candidate.name} (${candidate.currentTitle} at ${candidate.currentCompany}) for ${job.title} (CTC band: ${job.jdAnalysis?.ctcRange || 'competitive ₹ LPA'}). Reference verified skills (${candidate.matchedSkills.slice(0, 3).join(', ')}) and ${candidate.keyAchievements[0] || 'their background'}. Include Subject line.`,
    interview: `Create a structured 45-minute interview guide & 1–4 scorecard tailored to ${candidate.name} (${candidate.totalScore}/100) for ${job.title}. Focus on validating gaps (${candidate.missingSkills.slice(0, 3).join(', ') || 'depth & ownership'}), CTC/notice alignment (${candidate.noticePeriodEstimate}), and probing achievements.`,
    rejection: `Write a warm, respectful, brand-protective rejection email to ${candidate.name} for the ${job.title} role. Acknowledge their ${candidate.matchedSkills.slice(0, 2).join(' and ') || 'relevant'} experience. Include Subject line.`,
  };
  const res = await runHiringAgent(promptMap[type], job, config);
  return { text: res.content, meta: res.meta };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function cleanStringList(val: unknown, limit: number): string[] | null {
  if (!Array.isArray(val) || val.length === 0) return null;
  const cleaned = val.map((x) => String(x || '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned.slice(0, limit) : null;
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
