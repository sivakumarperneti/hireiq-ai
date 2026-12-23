import React from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  FileSearch,
  ScanText,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHiring } from '../store/useHiringStore';
import { Candidate } from '../types/hiring';
import { CardWatermark } from '../components/HiringWatermark';
import { ScoreRing } from '../components/ScoreRing';

export function DashboardView({ onSelectCandidate }: { onSelectCandidate: (c: Candidate) => void }) {
  const { activeJob, setActiveTab } = useHiring();
  const candidates = activeJob.candidates;
  const sorted = [...candidates].sort((a, b) => b.totalScore - a.totalScore);
  const avgScore = candidates.length
    ? Math.round(candidates.reduce((sum, c) => sum + c.totalScore, 0) / candidates.length)
    : 0;
  const strongMatches = candidates.filter((c) => c.totalScore >= 80).length;
  const shortlisted = candidates.filter((c) => ['shortlisted', 'interview', 'offer'].includes(c.stage)).length;
  const jdScore = activeJob.jdAnalysis?.qualityScore ?? 0;

  const scoreDist = [
    { range: '90–100', count: candidates.filter((c) => c.totalScore >= 90).length, color: '#059669' },
    { range: '80–89', count: candidates.filter((c) => c.totalScore >= 80 && c.totalScore < 90).length, color: '#10B981' },
    { range: '68–79', count: candidates.filter((c) => c.totalScore >= 68 && c.totalScore < 80).length, color: '#4F46E5' },
    { range: '50–67', count: candidates.filter((c) => c.totalScore >= 50 && c.totalScore < 68).length, color: '#D97706' },
    { range: '<50', count: candidates.filter((c) => c.totalScore < 50).length, color: '#E11D48' },
  ];

  const funnelData = [
    { stage: 'New', count: candidates.filter((c) => c.stage === 'new').length },
    { stage: 'Screened', count: candidates.filter((c) => c.stage === 'screened').length },
    { stage: 'Shortlisted', count: candidates.filter((c) => c.stage === 'shortlisted').length },
    { stage: 'Interview', count: candidates.filter((c) => c.stage === 'interview').length },
    { stage: 'Offer', count: candidates.filter((c) => c.stage === 'offer').length },
  ];

  const workflowSteps = [
    {
      num: '01',
      title: 'Analyze & Audit JD',
      desc: activeJob.jdAnalysis ? `Score ${jdScore}/100 • ${activeJob.jdAnalysis.mustHaveSkills.length} skills` : 'Skills, ₹ CTC & bias audit',
      done: Boolean(activeJob.jdAnalysis),
      tab: 'jd-analyzer' as const,
      icon: FileSearch,
    },
    {
      num: '02',
      title: 'Generate Boolean Search',
      desc: `${activeJob.booleanConfig.titles.length} titles • ${activeJob.booleanConfig.strictness} mode`,
      done: activeJob.booleanConfig.mustHave.length > 0,
      tab: 'boolean-builder' as const,
      icon: Search,
    },
    {
      num: '03',
      title: 'Screen & Score Resumes',
      desc: `${candidates.length} scored /100 pts`,
      done: candidates.length > 0,
      tab: 'resume-screener' as const,
      icon: ScanText,
    },
    {
      num: '04',
      title: 'Compare & Engage',
      desc: `${shortlisted} shortlisted`,
      done: shortlisted > 0,
      tab: 'candidates' as const,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero banner — colorful aurora glass aesthetic */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#120A33] via-[#1B1348] to-[#08243E] p-6 text-white shadow-2xl shadow-violet-900/25 sm:p-9">
        <img
          src={`${import.meta.env.BASE_URL}images/hero-hiring-ai.jpg`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-75"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0F0929]/95 via-[#181140]/75 to-cyan-950/20" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-indigo-400/0 via-fuchsia-400/60 to-cyan-300/60" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-indigo-100 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              Agentic AI Hiring Command Center • Zero API Key Required
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {activeJob.title}
            </h2>
            <p className="text-sm leading-relaxed text-indigo-100/85">
              {activeJob.jdAnalysis
                ? `${activeJob.jdAnalysis.seniority} • ${activeJob.jdAnalysis.workMode} (${activeJob.jdAnalysis.location}) • CTC: ${activeJob.jdAnalysis.ctcRange}`
                : 'Start by pasting or uploading a Job Description to unlock AI Boolean strings, ₹ CTC benchmarking, and explainable 100-point resume screening.'}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                onClick={() => setActiveTab(activeJob.jdAnalysis ? 'resume-screener' : 'jd-analyzer')}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition-all hover:bg-indigo-50"
              >
                {activeJob.jdAnalysis ? (
                  <>
                    <ScanText className="h-4 w-4 text-brand-600" /> Screen New Resumes
                  </>
                ) : (
                  <>
                    <FileSearch className="h-4 w-4 text-brand-600" /> Analyze Your First JD
                  </>
                )}
              </button>
              <button
                onClick={() => setActiveTab('agent')}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white ring-1 ring-white/20 transition-all hover:bg-white/20"
              >
                <Bot className="h-4 w-4 text-emerald-300" /> Launch AI Copilot
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm">
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">JD Quality</p>
              <p className="font-display text-3xl font-extrabold text-white">{jdScore}</p>
              <p className="text-[10px] text-emerald-300">Inclusivity {activeJob.jdAnalysis?.inclusivityScore ?? 0}</p>
            </div>
            <div className="h-12 w-px bg-white/15" />
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">Top Match</p>
              <p className="font-display text-3xl font-extrabold text-emerald-300">
                {sorted[0]?.totalScore ?? '—'}
              </p>
              <p className="max-w-[90px] truncate text-[10px] text-indigo-100">{sorted[0]?.name || 'No resumes'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Connected Workflow Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {workflowSteps.map((step) => (
          <button
            key={step.num}
            onClick={() => setActiveTab(step.tab)}
            className="card-hover group flex items-start gap-3.5 p-4 text-left"
          >
            <CardWatermark icon={step.icon} className="h-20 w-20 -bottom-3 -right-3 opacity-80" />
            <div
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                step.done
                  ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500/15 dark:bg-indigo-500/15 dark:text-indigo-400'
              }`}
            >
              <step.icon className="h-5 w-5" />
            </div>
            <div className="relative min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-slate-400">STEP {step.num}</span>
                {step.done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              </div>
              <p className="mt-0.5 text-sm font-bold text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                {step.title}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{step.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* KPI Tiles — colorful jewel-accented cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Screened', value: candidates.length, sub: 'Parsed & scored /100 pts', icon: Users, color: 'text-indigo-600 bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 ring-1 ring-indigo-500/20 dark:text-cyan-300' },
          { label: 'Strong Fit', value: strongMatches, sub: candidates.length ? `${Math.round((strongMatches / candidates.length) * 100)}% scored 80+` : 'Upload resumes', icon: Award, color: 'text-emerald-600 bg-gradient-to-br from-emerald-500/15 to-teal-500/15 ring-1 ring-emerald-500/20 dark:text-emerald-300' },
          { label: 'Avg Score', value: `${avgScore}/100`, sub: 'Weighted rubric average', icon: TrendingUp, color: 'text-fuchsia-600 bg-gradient-to-br from-violet-500/15 to-pink-500/15 ring-1 ring-fuchsia-500/20 dark:text-pink-300' },
          { label: 'Bias Audit', value: activeJob.jdAnalysis ? (activeJob.jdAnalysis.biasFlags.length ? `${activeJob.jdAnalysis.biasFlags.length} Alerts` : 'Clean') : '—', sub: activeJob.jdAnalysis ? `Inclusivity ${activeJob.jdAnalysis.inclusivityScore}/100` : 'Run JD Analyzer', icon: ShieldCheck, color: 'text-amber-600 bg-gradient-to-br from-amber-500/15 to-orange-500/15 ring-1 ring-amber-500/20 dark:text-amber-300' },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <CardWatermark icon={k.icon} />
            <div className="relative flex items-center justify-between gap-2">
              <span className="label-xs whitespace-nowrap">{k.label}</span>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${k.color}`}>
                <k.icon className="h-4 w-4" />
              </span>
            </div>
            <p className="relative mt-2 font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">{k.value}</p>
            <p className="relative mt-1 text-xs text-slate-500 dark:text-slate-400">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts + Leaderboard */}
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="card p-5 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Score Distribution</h3>
              <p className="text-xs text-slate-500">100-point rubric breakdown across candidates</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreDist} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" strokeOpacity={0.5} vertical={false} />
                <XAxis dataKey="range" interval={0} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(99,102,241,0.06)' }} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {scoreDist.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Top Shortlisted Candidates</h3>
              <p className="text-xs text-slate-500">Click any candidate for VeraHire-style explainable evidence</p>
            </div>
            <button onClick={() => setActiveTab('candidates')} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {sorted.length === 0 ? (
            <div className="relative flex h-52 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300/80 bg-ai-grid p-6 text-center dark:border-white/10">
              <img
                src={`${import.meta.env.BASE_URL}images/empty-talent-ai.jpg`}
                alt=""
                aria-hidden="true"
                className="mb-2 h-24 w-24 rounded-2xl object-cover opacity-85 mix-blend-multiply dark:invert dark:hue-rotate-180 dark:mix-blend-screen dark:opacity-75"
              />
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">No candidates screened yet for this role.</p>
              <button onClick={() => setActiveTab('resume-screener')} className="btn-primary mt-3 text-xs">
                Screen Resumes
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sorted.slice(0, 4).map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => onSelectCandidate(c)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200/80 p-3 text-left transition-all hover:border-brand-300 hover:bg-brand-50/30 dark:border-slate-800 dark:hover:border-brand-500/40 dark:hover:bg-slate-800/40"
                >
                  <span className="w-5 shrink-0 font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                  <ScoreRing score={c.totalScore} size={46} strokeWidth={4} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                      <span className="chip shrink-0 bg-slate-100 py-0.5 text-[10px] capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {c.stage}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {c.currentTitle} @ {c.currentCompany} • {c.yearsExperience} yrs
                    </p>
                  </div>
                  <div className="hidden shrink-0 flex-wrap justify-end gap-1 2xl:flex">
                    {c.matchedSkills.slice(0, 2).map((s) => (
                      <span key={s} className="chip bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {s}
                      </span>
                    ))}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Funnel Bar */}
      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">ATS Pipeline Funnel</h3>
          <span className="text-xs text-slate-500">{candidates.length} active candidates</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {funnelData.map((f) => (
            <div key={f.stage} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center dark:border-slate-800 dark:bg-slate-900/50">
              <p className="label-xs">{f.stage}</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 dark:text-white">{f.count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
