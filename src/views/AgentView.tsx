import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Copy,
  KeyRound,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { MarkdownLite } from '../components/MarkdownLite';
import { getPreset, runHiringAgent } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { copyToClipboard } from '../utils/exportUtils';

const PLAYBOOKS = [
  { label: 'Compare top candidates', prompt: 'Compare my top candidates in a concise decision matrix and recommend who to advance.' },
  { label: 'Draft #1 outreach email', prompt: 'Draft a crisp, personalized outreach email to my highest-scoring candidate.' },
  { label: '45-min interview guide', prompt: 'Generate a structured 45-minute technical & behavioral interview guide with scorecard criteria.' },
  { label: 'Boolean (LinkedIn + Naukri)', prompt: 'Generate precision Boolean strings for LinkedIn Recruiter and Naukri Resdex for this role.' },
  { label: 'Audit JD for bias', prompt: 'Audit the active JD for bias, inclusivity gaps, and conversion improvements.' },
  { label: 'Empathetic rejection email', prompt: 'Draft a warm, brand-protective rejection email for the lowest-scoring candidate.' },
];

export function AgentView({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { activeJob, aiConfig, addAgentMessage, clearAgentMessages, showToast } = useHiring();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeJob.agentMessages.length, sending]);

  const preset = getPreset(aiConfig.provider);

  const sendPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean || sending) return;

    addAgentMessage({
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
      createdAt: new Date().toISOString(),
    });
    setInput('');
    setSending(true);

    try {
      const res = await runHiringAgent(clean, activeJob, aiConfig);
      addAgentMessage({
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.content,
        createdAt: new Date().toISOString(),
        meta: res.meta,
      });
    } catch (err) {
      addAgentMessage({
        id: `e_${Date.now()}`,
        role: 'assistant',
        content: `I encountered an error: **${err instanceof Error ? err.message : 'Request failed'}**. Check your AI Engine settings or enable Auto-fallback.`,
        createdAt: new Date().toISOString(),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="card flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col overflow-hidden">
      {/* Header with whisper-soft AI hiring banner texture */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden border-b border-slate-200/70 px-5 py-3.5 dark:border-white/[0.08]">
        <img
          src={`${import.meta.env.BASE_URL}images/hero-hiring-ai.jpg`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.06] dark:opacity-[0.16]"
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-600 to-sky-500 text-white shadow-md shadow-indigo-500/25 ring-1 ring-white/25">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              HireIQ Agentic Recruiter Copilot
            </h2>
            <p className="text-[11px] text-slate-500">
              Live context: {activeJob.title} • {activeJob.candidates.length} candidate(s) •{' '}
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{preset.label}</span>
            </p>
          </div>
        </div>
        <div className="relative flex items-center gap-1.5">
          <button onClick={onOpenSettings} className="btn-secondary px-2.5 py-1.5 text-xs">
            <KeyRound className="h-3.5 w-3.5" /> Engine
          </button>
          <button onClick={clearAgentMessages} className="btn-ghost px-2.5 py-1.5 text-xs">
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
      </div>

      {/* Playbook Chips */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800/80 dark:bg-slate-900/40">
        {PLAYBOOKS.map((p) => (
          <button
            key={p.label}
            disabled={sending}
            onClick={() => sendPrompt(p.prompt)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-brand-500/40"
          >
            <Sparkles className="h-3 w-3 text-brand-500" /> {p.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="bg-ai-grid flex-1 space-y-4 overflow-y-auto p-5">
        {activeJob.agentMessages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`group relative max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[75%] ${
                  isUser
                    ? 'bg-brand-600 text-white'
                    : 'border border-slate-200/80 bg-slate-50/80 text-slate-800 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                ) : (
                  <MarkdownLite content={msg.content} />
                )}
                {!isUser && (
                  <div className="mt-2 flex items-center justify-between gap-4 border-t border-slate-200/60 pt-1.5 text-[10px] text-slate-400 dark:border-slate-800">
                    <span>
                      {msg.meta ? `${msg.meta.providerLabel} • ${msg.meta.model} (${msg.meta.latencyMs}ms)` : 'HireIQ Copilot'}
                    </span>
                    <button
                      onClick={async () => {
                        await copyToClipboard(msg.content);
                        showToast('Response copied!');
                      }}
                      className="inline-flex items-center gap-1 hover:text-brand-600"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                )}
              </div>
              {isUser && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
              Thinking across your JD, Boolean rules &amp; candidate scores...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="flex items-end gap-2 border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50"
      >
        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendPrompt(input);
            }
          }}
          placeholder="Ask to compare candidates, draft outreach, or build scorecards..."
          className="input-field max-h-32 resize-none py-2.5 text-sm"
        />
        <button type="submit" disabled={sending || !input.trim()} className="btn-primary shrink-0 px-4 py-2.5">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Send
        </button>
      </form>
    </div>
  );
}
