import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { PROVIDER_PRESETS, fetchProviderModels, getPreset, testAIConnection } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { AIProviderId } from '../types/hiring';

interface AISettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function AISettingsModal({ open, onClose }: AISettingsModalProps) {
  const { aiConfig, setAIConfig, showToast } = useHiring();
  const [draft, setDraft] = useState(aiConfig);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [freeOnly, setFreeOnly] = useState(true);
  const [liveModels, setLiveModels] = useState<Record<string, string[]>>({});
  const [fetchMsg, setFetchMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; latencyMs: number } | null>(null);

  if (!open) return null;

  const preset = getPreset(draft.provider);
  const availableModels = liveModels[draft.provider] || preset.models;
  const canFetchLive = !['local', 'pollinations', 'anthropic'].includes(draft.provider);

  const selectProvider = (id: AIProviderId) => {
    const p = getPreset(id);
    setDraft((prev) => ({
      ...prev,
      provider: id,
      model: p.defaultModel,
    }));
    setTestResult(null);
    setFetchMsg(null);
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    setFetchMsg(null);
    const res = await fetchProviderModels(draft, freeOnly);
    setFetchingModels(false);
    setFetchMsg({ ok: res.ok, text: res.message });
    if (res.ok && res.models.length > 0) {
      setLiveModels((prev) => ({ ...prev, [draft.provider]: res.models }));
      if (draft.provider === 'custom') {
        if (!res.models.includes(draft.customModel)) {
          setDraft((prev) => ({ ...prev, customModel: res.models[0] }));
        }
      } else if (!res.models.includes(draft.model)) {
        setDraft((prev) => ({ ...prev, model: res.models[0] }));
      }
      showToast(res.message);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testAIConnection(draft);
    setTestResult(res);
    setTesting(false);
  };

  const handleSave = () => {
    setAIConfig(draft);
    showToast(`AI Engine switched to ${preset.label} (${draft.provider === 'custom' ? draft.customModel : draft.model})`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-violet-200/70 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0f172a]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-600 to-fuchsia-500 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                AI Engine &amp; Free Models Hub
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use free no-key AI, free-tier APIs (Groq, OpenRouter, Gemini, Cerebras), or your own key with live model fetching.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close settings">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 md:grid-cols-12">
          {/* Provider list */}
          <div className="space-y-2 md:col-span-5">
            <p className="label-xs mb-2">Choose AI Provider</p>
            {PROVIDER_PRESETS.map((p) => {
              const active = draft.provider === p.id;
              const hasKey = Boolean(draft.apiKeys[p.id]);
              const isFreeBadge = p.badge.includes('FREE');
              return (
                <button
                  key={p.id}
                  onClick={() => selectProvider(p.id)}
                  className={`flex w-full items-start justify-between rounded-xl border p-2.5 text-left transition-all ${
                    active
                      ? 'border-violet-500 bg-violet-50/80 shadow-sm dark:border-cyan-400/70 dark:bg-violet-500/15'
                      : 'border-slate-200/80 hover:border-violet-300 hover:bg-slate-50 dark:border-white/[0.08] dark:hover:border-white/20 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                        {p.label}
                      </span>
                      {hasKey && p.requiresKey && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      )}
                    </div>
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide ${
                        isFreeBadge
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      }`}
                    >
                      {p.badge}
                    </span>
                  </div>
                  <div className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${active ? 'border-violet-600 bg-violet-600 dark:border-cyan-400 dark:bg-cyan-400' : 'border-slate-300 dark:border-slate-600'}`} />
                </button>
              );
            })}
          </div>

          {/* Config panel */}
          <div className="flex flex-col justify-between space-y-5 md:col-span-7">
            <div className="space-y-4">
              <div className="rounded-xl border border-violet-200/60 bg-violet-50/40 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{preset.label}</h3>
                  {preset.docsUrl && (
                    <a
                      href={preset.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:underline dark:text-cyan-300"
                    >
                      Get Free Key <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {preset.tagline}
                </p>
              </div>

              {/* API Key input */}
              {preset.id !== 'pollinations' && preset.id !== 'local' && (
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <KeyRound className="h-3.5 w-3.5 text-violet-500" />
                    API Key {preset.requiresKey ? '(Required)' : '(Optional for local servers)'}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={draft.apiKeys[draft.provider] || ''}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            apiKeys: { ...prev.apiKeys, [draft.provider]: e.target.value },
                          }))
                        }
                        placeholder={preset.keyPlaceholder || 'Enter your API key'}
                        className="input-field pr-10 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {canFetchLive && (
                      <button
                        type="button"
                        onClick={handleFetchModels}
                        disabled={fetchingModels}
                        className="btn-secondary shrink-0 px-3 py-2 text-xs"
                        title="Fetch active models directly from this provider's API"
                      >
                        {fetchingModels ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                        Fetch Models
                      </button>
                    )}
                  </div>
                  {draft.provider === 'openrouter' && (
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={freeOnly}
                        onChange={(e) => setFreeOnly(e.target.checked)}
                        className="h-3.5 w-3.5 rounded accent-emerald-600"
                      />
                      Show free models only (:free &amp; openrouter/free)
                    </label>
                  )}
                  {fetchMsg && (
                    <p className={`mt-1.5 text-[11px] font-medium ${fetchMsg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {fetchMsg.text}
                    </p>
                  )}
                </div>
              )}

              {/* Custom Base URL */}
              {draft.provider === 'custom' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    OpenAI-Compatible Endpoint URL
                  </label>
                  <input
                    type="url"
                    value={draft.customBaseUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, customBaseUrl: e.target.value }))}
                    placeholder="http://localhost:11434/v1/chat/completions"
                    className="input-field font-mono text-xs"
                  />
                </div>
              )}

              {/* Model selector + custom editable Model ID */}
              <div className="space-y-2">
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-violet-500" />
                    Model (pick below or type any active ID)
                  </span>
                  {liveModels[draft.provider] && (
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {liveModels[draft.provider].length} live
                    </span>
                  )}
                </label>

                {availableModels.length > 0 && (
                  <select
                    value={
                      availableModels.includes(draft.provider === 'custom' ? draft.customModel : draft.model)
                        ? draft.provider === 'custom'
                          ? draft.customModel
                          : draft.model
                        : ''
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      if (draft.provider === 'custom') {
                        setDraft((prev) => ({ ...prev, customModel: val }));
                      } else {
                        setDraft((prev) => ({ ...prev, model: val }));
                      }
                      setTestResult(null);
                    }}
                    className="input-field font-mono text-xs"
                  >
                    <option value="">-- Select from list ({availableModels.length}) --</option>
                    {availableModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="text"
                  value={draft.provider === 'custom' ? draft.customModel : draft.model}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (draft.provider === 'custom') {
                      setDraft((prev) => ({ ...prev, customModel: val }));
                    } else {
                      setDraft((prev) => ({ ...prev, model: val }));
                    }
                  }}
                  placeholder="Or type exact model ID (e.g. openai/gpt-oss-120b)"
                  className="input-field font-mono text-xs"
                />
              </div>

              {/* Temperature */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Creativity / Temperature</span>
                  <span className="font-mono text-violet-600 dark:text-cyan-300">{draft.temperature.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={draft.temperature}
                  onChange={(e) => setDraft((prev) => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                  className="w-full accent-violet-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Deterministic Scoring (0.0)</span>
                  <span>Balanced (0.2)</span>
                  <span>Creative Posts (1.0)</span>
                </div>
              </div>

              {/* Auto fallback */}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                <input
                  type="checkbox"
                  checked={draft.autoFallbackLocal}
                  onChange={(e) => setDraft((prev) => ({ ...prev, autoFallbackLocal: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded accent-violet-600"
                />
                <div>
                  <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Auto-fallback to Local AI Engine
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ensures JD analysis, Boolean search &amp; 100-pt screening keep working even if a free endpoint hits a rate limit.
                  </span>
                </div>
              </label>

              {/* Privacy note */}
              <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-[11px] text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Privacy-First:</strong> API keys stay strictly inside your browser&apos;s local storage and are sent only directly to your chosen provider.
                </span>
              </div>

              {/* Connection test */}
              <div className="space-y-2">
                <button onClick={handleTest} disabled={testing} className="btn-secondary text-xs">
                  {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />}
                  {testing ? 'Testing connection...' : 'Test Connection'}
                </button>
                {testResult && (
                  <div
                    className={`flex items-start gap-2 rounded-xl p-3 text-xs font-medium ${
                      testResult.ok
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span className="break-words leading-relaxed">
                      {testResult.ok ? `Connected (${testResult.latencyMs}ms): ${testResult.message}` : testResult.message}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200/70 bg-slate-50/80 px-6 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
          <button onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button onClick={handleSave} className="btn-primary">
            Save AI Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
