import React, { useEffect, useState } from 'react';
import {
  Bot,
  Cloud,
  FileSearch,
  KeyRound,
  LayoutDashboard,
  Plug,
  ScanText,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { useHiring } from '../store/useHiringStore';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenSync: () => void;
  onOpenIntegrations: () => void;
  onOpenNewJob: () => void;
}

export function CommandPalette({ open, onClose, onOpenSettings, onOpenSync, onOpenIntegrations, onOpenNewJob }: CommandPaletteProps) {
  const { setActiveTab, activeJob, jobs, setActiveJobId } = useHiring();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const actions = [
    { id: 'dashboard', label: 'Go to Command Center', group: 'Navigate', icon: LayoutDashboard, run: () => setActiveTab('dashboard') },
    { id: 'jd', label: 'Analyze Job Description (JD Analyzer)', group: 'Navigate', icon: FileSearch, run: () => setActiveTab('jd-analyzer') },
    { id: 'bool', label: 'Open Boolean Search Builder', group: 'Navigate', icon: Search, run: () => setActiveTab('boolean-builder') },
    { id: 'screen', label: 'Screen Resumes & 100-pt Rubric', group: 'Navigate', icon: ScanText, run: () => setActiveTab('resume-screener') },
    { id: 'cands', label: `View Candidates & ATS (${activeJob.candidates.length})`, group: 'Navigate', icon: Users, run: () => setActiveTab('candidates') },
    { id: 'agent', label: 'Ask AI Hiring Agent', group: 'Navigate', icon: Bot, run: () => setActiveTab('agent') },
    { id: 'newjob', label: 'Create New Job Requisition', group: 'Actions', icon: Sparkles, run: onOpenNewJob },
    { id: 'integrations', label: 'Open Integrations Hub (Calendar, Slack, ATS)', group: 'Actions', icon: Plug, run: onOpenIntegrations },
    { id: 'sync', label: 'Cloudflare D1 Cross-Device Sync', group: 'Actions', icon: Cloud, run: onOpenSync },
    { id: 'keys', label: 'Configure AI Engine & API Keys', group: 'Actions', icon: KeyRound, run: onOpenSettings },
    ...jobs
      .filter((j) => j.id !== activeJob.id)
      .slice(0, 5)
      .map((j) => ({
        id: `job_${j.id}`,
        label: `Switch to: ${j.title}`,
        group: 'Requisitions',
        icon: FileSearch,
        run: () => setActiveJobId(j.id),
      })),
  ];

  const filtered = actions.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-24 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a tool, action, or AI setting..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
          />
          <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800">
            ESC
          </kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400">No matching commands found.</p>
          ) : (
            filtered.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  a.run();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700 dark:text-slate-200 dark:hover:bg-brand-500/15 dark:hover:text-brand-200"
              >
                <a.icon className="h-4 w-4 text-slate-400" />
                <span className="flex-1">{a.label}</span>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">{a.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
