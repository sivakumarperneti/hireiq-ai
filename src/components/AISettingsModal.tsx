import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { PROVIDER_PRESETS, getPreset, testAIConnection } from '../services/aiService';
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
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; latencyMs: number } | null>(null);

  if (!open) return null;

  const preset = getPreset(draft.provider);

  const selectProvider = (id: AIProviderId) => {
    const p = getPreset(id);
    setDraft((prev) => ({
      ...prev,
      provider: id,
      model: p.defaultModel,
    }));
    setTestResult(null);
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
    showToast(`AI Engine switched to ${preset.label}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                AI Engine &amp; API Key Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Works free with no API key, or connect your own OpenAI, Gemini, Claude, Groq, or Ollama key.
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
              return (
                <button
                  key={p.id}
                  onClick={() => selectProvider(p.id)}
                  className={`flex w-full items-start justify-between rounded-xl border p-3 text-left transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 shadow-sm dark:border-brand-500/70 dark:bg-brand-500/10'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {p.label}
                      </span>
                      {hasKey && p.requiresKey && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      )}
                    </div>
                    <span
                      className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                        !p.requiresKey && p.id !== 'local'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : p.id === 'local'
                            ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      }`}
                    >
                      {p.badge}
                    </span>
                  </div>
                  <div className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${active ? 'border-brand-600 bg-brand-600' : 'border-slate-300 dark:border-slate-600'}`} />
                </button>
              );
            })}
          </div>

          {/* Config panel */}
          <div className="flex flex-col justify-between space-y-5 md:col-span-7">
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{preset.label}</h3>
                  {preset.docsUrl && (
                    <a
                      href={preset.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                    >
                      Get API Key <ExternalLink className="h-3 w-3" />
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
                    <KeyRound className="h-3.5 w-3.5 text-brand-500" />
                    API Key {preset.requiresKey ? '(Required)' : '(Optional for local servers)'}
                  </label>
                  <div className="relative">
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

              {/* Model selection */}
              {draft.provider === 'custom' ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Model ID
                  </label>
                  <input
                    type="text"
                    value={draft.customModel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, customModel: e.target.value }))}
                    placeholder="llama3.2, qwen2.5, mistral..."
                    className="input-field font-mono text-xs"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Cpu className="h-3.5 w-3.5 text-brand-500" />
                    Model
                  </label>
                  <select
                    value={draft.model}
                    onChange={(e) => setDraft((prev) => ({ ...prev, model: e.target.value }))}
                    className="input-field font-mono text-xs"
                  >
                    {preset.models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Temperature */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Creativity / Temperature</span>
                  <span className="font-mono text-brand-600 dark:text-brand-400">{draft.temperature.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={draft.temperature}
                  onChange={(e) => setDraft((prev) => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                  className="w-full accent-brand-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Deterministic Scoring (0.0)</span>
                  <span>Balanced (0.3)</span>
                  <span>Creative Outreach (1.0)</span>
                </div>
              </div>

              {/* Auto fallback */}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <input
                  type="checkbox"
                  checked={draft.autoFallbackLocal}
                  onChange={(e) => setDraft((prev) => ({ ...prev, autoFallbackLocal: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded accent-brand-600"
                />
                <div>
                  <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Auto-fallback to Local AI Engine
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Guarantees instant JD analysis &amp; 100-pt screening even if a free endpoint is rate-limited or offline.
                  </span>
                </div>
              </label>

              {/* Privacy note */}
              <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-[11px] text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Privacy-First:</strong> All API keys and candidate resumes live strictly in your browser&apos;s local storage and are sent only to your chosen AI provider.
                </span>
              </div>

              {/* Connection test */}
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={handleTest} disabled={testing} className="btn-secondary text-xs">
                  {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />}
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
                {testResult && (
                  <div
                    className={`flex items-center gap-1.5 text-xs font-medium ${
                      testResult.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {testResult.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    <span className="max-w-xs truncate" title={testResult.message}>
                      {testResult.ok ? `Connected (${testResult.latencyMs}ms)` : testResult.message}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/80 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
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
