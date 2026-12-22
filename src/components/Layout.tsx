import React, { useState } from 'react';
import {
  Bot,
  ChevronDown,
  Command,
  FileSearch,
  KeyRound,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  ScanText,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getPreset } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { NavTab } from '../types/hiring';

interface LayoutProps {
  children: React.ReactNode;
  onOpenSettings: () => void;
  onOpenNewJob: () => void;
  onOpenCommand: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
  { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard, desc: 'Hiring metrics & pipeline' },
  { id: 'jd-analyzer', label: 'JD Analyzer', icon: FileSearch, desc: 'Quality, skills & bias audit' },
  { id: 'boolean-builder', label: 'Boolean Builder', icon: Search, desc: 'LinkedIn, Naukri & X-Ray' },
  { id: 'resume-screener', label: 'Resume Screener', icon: ScanText, desc: 'Batch upload & 100-pt rubric' },
  { id: 'candidates', label: 'Candidates & ATS', icon: Users, desc: 'Table, Kanban & compare' },
  { id: 'agent', label: 'AI Hiring Agent', icon: Bot, desc: 'Context-aware copilot' },
];

export function Layout({ children, onOpenSettings, onOpenNewJob, onOpenCommand }: LayoutProps) {
  const {
    jobs,
    activeJob,
    activeTab,
    setActiveTab,
    setActiveJobId,
    aiConfig,
    darkMode,
    toggleDarkMode,
    clearWorkspace,
    toast,
  } = useHiring();
  const [mobileOpen, setMobileOpen] = useState(false);

  const preset = getPreset(aiConfig.provider);
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const isLiveNoKey = aiConfig.provider === 'pollinations';
  const hasByokKey = Boolean(aiConfig.apiKeys[aiConfig.provider]);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 py-4">
        <button onClick={() => setActiveTab('dashboard')} className="flex items-center gap-2.5 text-left">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                HireIQ
              </span>
              <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                AI
              </span>
            </div>
            <p className="text-[10px] font-medium text-slate-400">Agentic Hiring Suite</p>
          </div>
        </button>
        <button onClick={() => setMobileOpen(false)} className="btn-ghost p-1.5 lg:hidden">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Job Selector */}
      <div className="px-3 pb-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Active Requisition
            </span>
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenNewJob();
              }}
              className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              <Plus className="h-3 w-3" /> New
            </button>
          </div>
          <div className="relative">
            <select
              value={activeJob.id}
              onChange={(e) => setActiveJobId(e.target.value)}
              className="w-full appearance-none truncate rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-7 text-xs font-semibold text-slate-800 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-1">
        <p className="label-xs px-2 pb-1">Hiring Pipeline</p>
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const badge =
            item.id === 'candidates'
              ? activeJob.candidates.length
              : item.id === 'jd-analyzer' && activeJob.jdAnalysis
                ? `${activeJob.jdAnalysis.qualityScore}`
                : null;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileOpen(false);
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
              }`}
            >
              <item.icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-slate-400 group-hover:text-brand-600 dark:group-hover:text-brand-400'}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold leading-tight">{item.label}</p>
                <p className={`truncate text-[10px] ${active ? 'text-brand-100' : 'text-slate-400'}`}>
                  {item.desc}
                </p>
              </div>
              {badge !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Engine Card */}
      <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          onClick={() => {
            setMobileOpen(false);
            onOpenSettings();
          }}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/50 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-brand-500/40"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                isLiveNoKey || hasByokKey ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]' : aiConfig.provider === 'local' ? 'bg-sky-500' : 'bg-amber-500'
              }`}
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                {preset.label}
              </p>
              <p className="truncate font-mono text-[10px] text-slate-400">
                {aiConfig.provider === 'custom' ? aiConfig.customModel : aiConfig.model}
              </p>
            </div>
          </div>
          <KeyRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </button>

        <div className="flex items-center justify-between px-1">
          <button onClick={toggleDarkMode} className="btn-ghost px-2 py-1.5 text-xs">
            {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
            {darkMode ? 'Light' : 'Dark'}
          </button>
          <button
            onClick={() => {
              if (window.confirm('Clear all requisitions, JDs, and screened resumes from this browser?')) {
                clearWorkspace();
              }
            }}
            className="btn-ghost px-2 py-1.5 text-xs hover:text-rose-600"
            title="Clear all saved workspace data"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Data
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7FB] dark:bg-[#0B0F19]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0F1623] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-72 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1623]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F1623]/85 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="btn-ghost p-2 lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                {currentNav.label}
              </h1>
              <p className="hidden truncate text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                {activeJob.title} • {activeJob.department}
                {activeJob.jdAnalysis ? ` • ${activeJob.jdAnalysis.workMode}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCommand}
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400 md:flex"
            >
              <Command className="h-3.5 w-3.5" /> Quick jump
              <kbd className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold shadow-sm dark:bg-slate-900">⌘K</kbd>
            </button>
            <button onClick={onOpenSettings} className="btn-secondary px-3 py-2 text-xs">
              <KeyRound className="h-3.5 w-3.5 text-brand-500" />
              <span className="hidden sm:inline">{preset.requiresKey ? 'API Key' : 'Free AI'}</span>
            </button>
            <button onClick={() => setActiveTab('resume-screener')} className="btn-primary px-3 py-2 text-xs">
              <ScanText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Screen Resumes</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 sm:p-6 sm:pb-24">
          <div className="animate-fade-in">{children}</div>
        </main>
      </div>

      {/* Floating Agent button (hidden on Agent tab) */}
      {activeTab !== 'agent' && (
        <button
          onClick={() => setActiveTab('agent')}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-4 py-3 text-xs font-bold text-white shadow-lg shadow-brand-600/30 transition-all hover:scale-105 hover:shadow-xl active:scale-95"
        >
          <Bot className="h-4 w-4" />
          <span>Ask AI Agent</span>
        </button>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg animate-fade-in ${
            toast.type === 'error' ? 'bg-rose-600' : toast.type === 'info' ? 'bg-slate-800' : 'bg-emerald-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
