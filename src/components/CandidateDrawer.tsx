import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  MinusCircle,
  Phone,
  Quote,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { draftCandidateMessage } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { Candidate, PipelineStage } from '../types/hiring';
import { enrichCandidateInsights } from '../utils/candidateInsights';
import {
  downloadCandidateScorecardDOCX,
  downloadCandidateScorecardPDF,
  downloadStructuredResumeDOCX,
  downloadStructuredResumePDF,
} from '../utils/documentExport';
import { copyToClipboard } from '../utils/exportUtils';
import {
  buildMailtoUrl,
  buildWhatsAppUrl,
  extractSubjectAndBody,
  formatHiringManagerBrief,
  loadIntegrations,
  sendCandidateWebhook,
} from '../utils/integrations';
import { MarkdownLite } from './MarkdownLite';
import { ScheduleInterviewModal } from './ScheduleInterviewModal';
import { ScoreRing } from './ScoreRing';

const STAGES: { id: PipelineStage; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'screened', label: 'Screened' },
  { id: 'shortlisted', label: 'Shortlisted' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'rejected', label: 'Rejected' },
];

export function CandidateDrawer({
  candidate: rawCandidate,
  onClose,
}: {
  candidate: Candidate | null;
  onClose: () => void;
}) {
  const { activeJob, aiConfig, updateCandidateStage, updateCandidateNotes, deleteCandidate, showToast } = useHiring();
  const [subTab, setSubTab] = useState<'overview' | 'gaps' | 'career' | 'resume' | 'drafts'>('overview');
  const [resumeView, setResumeView] = useState<'ai' | 'original'>('ai');
  const [draftType, setDraftType] = useState<'outreach' | 'interview' | 'rejection' | null>(null);
  const [draftText, setDraftText] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const candidate = useMemo(
    () => (rawCandidate ? enrichCandidateInsights(rawCandidate, activeJob.jdAnalysis) : null),
    [rawCandidate, activeJob.jdAnalysis]
  );

  if (!candidate) return null;

  const integrations = loadIntegrations();
  const stability = candidate.stabilityAnalysis!;
  const gaps = candidate.missingSkillAnalysis || [];
  const hidden = candidate.hiddenInsights!;
  const history = candidate.employmentHistory || [];
  const structured = candidate.structuredResume!;

  const criticalGaps = gaps.filter((g) => g.severity === 'Critical');
  const moderateGaps = gaps.filter((g) => g.severity === 'Moderate');
  const negligibleGaps = gaps.filter((g) => g.severity === 'Negligible');

  const radarData = candidate.breakdown.map((b) => ({
    metric: b.label.split(' ')[0],
    score: Math.round((b.score / Math.max(1, b.maxScore)) * 100),
  }));

  const generateDraft = async (type: 'outreach' | 'interview' | 'rejection') => {
    setSubTab('drafts');
    setDraftType(type);
    setDrafting(true);
    setDraftText('');
    try {
      const res = await draftCandidateMessage(type, candidate, activeJob, aiConfig);
      setDraftText(res.text);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Drafting failed', 'error');
    } finally {
      setDrafting(false);
    }
  };

  const handleCopyBrief = async () => {
    await copyToClipboard(formatHiringManagerBrief(candidate, activeJob));
    showToast('Hiring Manager brief copied!');
  };

  const handleWebhookPush = async (target: 'slack' | 'teams' | 'ats') => {
    const url = target === 'slack' ? integrations.slackWebhookUrl : target === 'teams' ? integrations.teamsWebhookUrl : integrations.atsWebhookUrl;
    if (!url.trim()) {
      showToast(`Add a ${target.toUpperCase()} webhook URL in Integrations Hub first.`, 'info');
      return;
    }
    setSharing(target);
    const res = await sendCandidateWebhook(target, url, candidate, activeJob);
    setSharing(null);
    showToast(res.message, res.ok ? 'success' : 'error');
  };

  const runDownload = async (id: string, fn: () => void | Promise<void>, okMsg: string) => {
    setDownloading(id);
    try {
      await fn();
      showToast(okMsg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed', 'error');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-3xl flex-col border-l border-violet-200/60 bg-white shadow-2xl animate-slide-in-right dark:border-white/[0.1] dark:bg-[#0d1326]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex min-w-0 items-center gap-4">
            <ScoreRing score={candidate.totalScore} size={72} strokeWidth={7} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-xl font-bold text-slate-900 dark:text-white">
                  {candidate.name}
                </h2>
                <span
                  className={`chip ${
                    candidate.totalScore >= 82
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : candidate.totalScore >= 68
                        ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                        : candidate.totalScore >= 50
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                  }`}
                >
                  {candidate.verdict}
                </span>
                <span
                  className={`chip ${
                    stability.label === 'Very Stable'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25'
                      : stability.label === 'Balanced'
                        ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25'
                        : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25'
                  }`}
                >
                  <Building2 className="h-3 w-3" /> {stability.label} ({stability.averageTenureLabel})
                </span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-800 dark:text-slate-100">{candidate.currentTitle}</span>
                <span className="text-slate-400">at</span>
                <span className="font-semibold text-violet-700 dark:text-cyan-300">{candidate.currentCompany}</span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>{candidate.yearsExperience} yrs</span>
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                {candidate.location && candidate.location !== 'Not specified' && (
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {candidate.location}</span>
                )}
                {candidate.email && (
                  <a href={`mailto:${candidate.email}`} className="inline-flex items-center gap-1 hover:text-violet-600"><Mail className="h-3 w-3" /> {candidate.email}</a>
                )}
                {candidate.phone && (
                  <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {candidate.phone}</span>
                )}
                {candidate.linkedinUrl && (
                  <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-600 hover:underline"><ExternalLink className="h-3 w-3" /> LinkedIn</a>
                )}
                {candidate.githubUrl && (
                  <a href={candidate.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-600 hover:underline dark:text-slate-300"><ExternalLink className="h-3 w-3" /> GitHub</a>
                )}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost shrink-0 p-2" aria-label="Close drawer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Stage & Primary Actions Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 bg-violet-50/40 px-6 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Stage</span>
            <select
              value={candidate.stage}
              onChange={(e) => {
                updateCandidateStage(candidate.id, e.target.value as PipelineStage);
                showToast(`Moved ${candidate.name} to ${e.target.value}`);
              }}
              className="rounded-lg border border-violet-200/80 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-violet-500 focus:outline-none dark:border-white/15 dark:bg-slate-800 dark:text-white"
            >
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => setScheduleOpen(true)} className="btn-primary px-2.5 py-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5" /> Schedule
            </button>
            <button
              onClick={() => void runDownload('sc-pdf', () => downloadCandidateScorecardPDF(candidate, activeJob), 'Downloaded Scorecard PDF!')}
              disabled={downloading === 'sc-pdf'}
              className="btn-secondary px-2.5 py-1.5 text-xs"
              title="Download executive Scorecard PDF"
            >
              {downloading === 'sc-pdf' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5 text-violet-500" />} Scorecard PDF
            </button>
            <button
              onClick={() => void runDownload('sc-docx', () => downloadCandidateScorecardDOCX(candidate, activeJob), 'Downloaded Scorecard DOCX!')}
              disabled={downloading === 'sc-docx'}
              className="btn-secondary px-2.5 py-1.5 text-xs"
              title="Download editable Scorecard DOCX"
            >
              <Download className="h-3.5 w-3.5 text-cyan-600" /> DOCX
            </button>
            <button onClick={handleCopyBrief} className="btn-secondary px-2.5 py-1.5 text-xs" title="Copy brief for Hiring Manager">
              <Share2 className="h-3.5 w-3.5 text-emerald-500" /> Brief
            </button>
          </div>
        </div>

        {/* Clean 5-Tab Bar */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200/80 px-6 pt-1 dark:border-white/[0.08]">
          {[
            { id: 'overview', label: 'Evaluation' },
            { id: 'gaps', label: `Gap Depth (${gaps.length})` },
            { id: 'career', label: `Stability & AI (${history.length})` },
            { id: 'resume', label: 'Resume Studio' },
            { id: 'drafts', label: 'Outreach' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
                subTab === t.id
                  ? 'border-violet-600 text-violet-700 dark:border-cyan-400 dark:text-cyan-300'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* TAB 1: EVALUATION */}
          {subTab === 'overview' && (
            <>
              {/* Executive Headline */}
              <div className="rounded-2xl border border-violet-200/70 bg-gradient-to-r from-violet-50/80 via-fuchsia-50/50 to-cyan-50/70 p-4 dark:border-violet-400/20 dark:from-violet-500/10 dark:via-fuchsia-500/10 dark:to-cyan-500/10">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-violet-700 dark:text-cyan-300">
                    JD-Aligned Executive Takeaway
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {candidate.meta.providerLabel} • {candidate.matchConfidence}% confidence
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{hidden.jdAlignmentHeadline}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{candidate.aiSummary}</p>
              </div>

              {/* Quick Signal Strip */}
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                  <span className="label-xs">Current Company</span>
                  <p className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">{candidate.currentCompany}</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                  <span className="label-xs">Stability</span>
                  <p className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">{stability.overallScore}/100 • {stability.label}</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                  <span className="label-xs">Critical Gaps</span>
                  <p className={`mt-1 text-xs font-bold ${criticalGaps.length > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {criticalGaps.length > 0 ? `${criticalGaps.length} Big Deal` : 'None (Clean)'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                  <span className="label-xs">Notice &amp; CTC</span>
                  <p className="mt-1 truncate text-xs font-bold text-slate-900 dark:text-white">{candidate.noticePeriodEstimate}</p>
                </div>
              </div>

              {/* Radar + Rubric */}
              <div className="grid gap-4 md:grid-cols-12">
                <div className="h-52 rounded-xl border border-slate-200/80 bg-slate-50/50 p-2 dark:border-white/[0.08] dark:bg-white/[0.02] md:col-span-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#94A3B8" strokeOpacity={0.3} />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#64748B' }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Tooltip formatter={(val) => [`${val}%`, 'Match']} />
                      <Radar dataKey="score" stroke="#7C3AED" fill="#8B5CF6" fillOpacity={0.35} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 md:col-span-7">
                  {candidate.breakdown.map((b) => {
                    const pct = Math.round((b.score / Math.max(1, b.maxScore)) * 100);
                    return (
                      <div key={b.key}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{b.label}</span>
                          <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                            {b.score}<span className="font-normal text-slate-400">/{b.maxScore}</span>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              pct >= 80 ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : pct >= 60 ? 'bg-gradient-to-r from-violet-500 to-cyan-400' : 'bg-gradient-to-r from-amber-500 to-orange-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{b.rationale}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Strengths & Gaps */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Key Strengths
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {candidate.strengths.map((s, i) => <li key={i} className="leading-relaxed">• {s}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> Gaps &amp; Probe Areas
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {candidate.gapsAndFlags.length ? candidate.gapsAndFlags.map((g, i) => <li key={i} className="leading-relaxed">• {g}</li>) : <li className="text-emerald-600">No material red flags flagged.</li>}
                  </ul>
                </div>
              </div>

              {/* Education & CTC */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                  <span className="label-xs flex items-center gap-1"><GraduationCap className="h-3 w-3" /> Education</span>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">{candidate.education}</p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.08]">
                  <span className="label-xs">CTC Alignment (₹)</span>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                    {candidate.currentCTC || candidate.expectedCTC
                      ? `Cur: ${candidate.currentCTC || 'N/A'} / Exp: ${candidate.expectedCTC || 'N/A'}`
                      : candidate.ctcAlignment}
                  </p>
                </div>
              </div>

              <div>
                <label className="label-xs mb-1.5 block">Recruiter Notes</label>
                <textarea
                  rows={3}
                  value={candidate.recruiterNotes}
                  onChange={(e) => updateCandidateNotes(candidate.id, e.target.value)}
                  placeholder="Add hiring manager feedback, compensation notes, or interview follow-ups..."
                  className="input-field resize-none text-xs"
                />
              </div>
            </>
          )}

          {/* TAB 2: GAP DEPTH & EVIDENCE */}
          {subTab === 'gaps' && (
            <div className="space-y-4">
              {/* Summary severity counters */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 p-3 dark:border-rose-500/25 dark:bg-rose-500/10">
                  <p className="font-display text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">{criticalGaps.length}</p>
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">Critical (Big Deal)</p>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 dark:border-amber-500/25 dark:bg-amber-500/10">
                  <p className="font-display text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">{moderateGaps.length}</p>
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Moderate (Trainable)</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.04]">
                  <p className="font-display text-2xl font-extrabold tabular-nums text-slate-600 dark:text-slate-300">{negligibleGaps.length}</p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Negligible (Minor)</p>
                </div>
              </div>

              {gaps.length === 0 ? (
                <div className="rounded-xl bg-emerald-50 p-6 text-center dark:bg-emerald-500/10">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                  <p className="mt-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">Full Skill Coverage — Zero Gaps!</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {gaps.map((g) => (
                    <div
                      key={g.skill}
                      className={`rounded-xl border p-4 ${
                        g.severity === 'Critical'
                          ? 'border-rose-200 bg-rose-50/40 dark:border-rose-500/25 dark:bg-rose-500/5'
                          : g.severity === 'Moderate'
                            ? 'border-amber-200 bg-amber-50/40 dark:border-amber-500/25 dark:bg-amber-500/5'
                            : 'border-slate-200 bg-slate-50/50 dark:border-white/10 dark:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {g.status === 'partial' ? <MinusCircle className="h-4 w-4 text-amber-500" /> : <XCircle className="h-4 w-4 text-rose-500" />}
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{g.skill}</span>
                          <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500 ring-1 ring-slate-200/70 dark:bg-black/30 dark:text-slate-300 dark:ring-white/10">
                            {g.importance}
                          </span>
                        </div>
                        <span
                          className={`chip py-0.5 text-[10px] font-bold uppercase ${
                            g.severity === 'Critical'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : g.severity === 'Moderate'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {g.severity === 'Critical' ? 'Big Deal' : g.severity}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">{g.impactSummary}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Depth Needed: <strong className="text-slate-700 dark:text-slate-200">{g.depthNeeded}</strong></span>
                        <span>•</span>
                        <span>Est. Ramp-Up: <strong className="text-slate-700 dark:text-slate-200">{g.rampUpTime}</strong></span>
                        {g.transferableFrom && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-600 dark:text-emerald-400">Transferable: {g.transferableFrom}</span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Verified Skill Evidence Citations */}
              <div className="pt-2">
                <p className="label-xs mb-2">Verified Matched Skills &amp; Resume Quotes ({candidate.matchedSkills.length})</p>
                <div className="space-y-2">
                  {candidate.skillEvidence
                    .filter((s) => s.status === 'met')
                    .map((ev) => (
                      <div key={ev.skill} className="rounded-xl border border-emerald-200/60 bg-emerald-50/25 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> {ev.skill}
                          </span>
                          <span className="text-[10px] uppercase text-slate-400">{ev.importance}</span>
                        </div>
                        {ev.evidence && (
                          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] italic text-slate-600 dark:text-slate-300">
                            <Quote className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                            <span>{ev.evidence}</span>
                          </p>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STABILITY & HIDDEN AI INSIGHTS */}
          {subTab === 'career' && (
            <div className="space-y-5">
              {/* Stability Meter */}
              <div className="rounded-2xl border border-violet-200/70 bg-gradient-to-br from-slate-50 to-violet-50/50 p-4 dark:border-white/[0.1] dark:from-white/[0.03] dark:to-violet-500/10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <ScoreRing score={stability.overallScore} size={62} strokeWidth={6} />
                    <div>
                      <p className="label-xs">Company Stability Index</p>
                      <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">{stability.label}</h4>
                      <p className="text-xs text-slate-500">
                        {stability.companyCount} role(s) • {stability.averageTenureLabel} • Longest: {stability.longestTenureLabel}
                      </p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{stability.rationale}</p>
                {stability.gapsDetected.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {stability.gapsDetected.map((gap, i) => (
                      <span key={i} className="chip bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" /> {gap}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Company-by-Company Tenure Timeline */}
              <div>
                <p className="label-xs mb-2.5 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-violet-500" /> Stability Per Company Timeline
                </p>
                {history.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-white/10">
                    No explicit company date ranges parsed — verify work history in the Resume Studio tab.
                  </p>
                ) : (
                  <div className="space-y-3 border-l-2 border-violet-200 pl-4 dark:border-violet-500/30">
                    {history.map((h, i) => (
                      <div key={i} className="relative rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.08]">
                        <span
                          className={`absolute -left-[22px] top-4 h-3 w-3 rounded-full ring-4 ring-white dark:ring-[#0d1326] ${
                            h.stabilityFlag === 'Strong Tenure' ? 'bg-emerald-500' : h.stabilityFlag === 'Healthy' ? 'bg-sky-500' : h.stabilityFlag === 'Short Stint' ? 'bg-amber-500' : 'bg-slate-400'
                          }`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{h.role}</p>
                            <p className="text-xs font-semibold text-violet-600 dark:text-cyan-300">{h.company}</p>
                          </div>
                          <div className="text-right">
                            <span
                              className={`chip py-0.5 text-[10px] font-bold ${
                                h.stabilityFlag === 'Strong Tenure'
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : h.stabilityFlag === 'Healthy'
                                    ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                                    : h.stabilityFlag === 'Short Stint'
                                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {h.durationLabel} • {h.stabilityFlag}
                            </span>
                            <p className="mt-1 font-mono text-[10px] text-slate-400">{h.period}</p>
                          </div>
                        </div>
                        {h.highlights.length > 0 && (
                          <ul className="mt-2 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                            {h.highlights.slice(0, 2).map((hl, idx) => <li key={idx}>• {hl}</li>)}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Visible & Invisible AI Insights */}
              <div className="space-y-3 rounded-2xl border border-cyan-200/70 bg-cyan-50/30 p-4 dark:border-cyan-500/20 dark:bg-cyan-500/5">
                <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                  <Eye className="h-4 w-4 text-cyan-600 dark:text-cyan-400" /> Visible &amp; Invisible AI Insights
                </h4>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl bg-white/80 p-3 dark:bg-black/25">
                    <span className="label-xs flex items-center gap-1"><TrendingUp className="h-3 w-3 text-violet-500" /> Trajectory</span>
                    <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-100">{hidden.careerTrajectory}</p>
                  </div>
                  <div className="rounded-xl bg-white/80 p-3 dark:bg-black/25">
                    <span className="label-xs">Company DNA Signal</span>
                    <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-100">{hidden.companyTierSignal}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {hidden.workStyleSignals.map((w) => (
                    <span key={w} className="chip bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">{w}</span>
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2 pt-1">
                  <div>
                    <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Unspoken Strengths (Inferred)
                    </p>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {hidden.unspokenStrengths.map((s, i) => <li key={i}>• {s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1 flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      <ShieldAlert className="h-3 w-3" /> Silent Risks (Watchlist)
                    </p>
                    <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {hidden.silentRisks.map((r, i) => <li key={i}>• {r}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RESUME STUDIO (AI Formatted Resume + Original Viewer + PDF/DOCX Downloads) */}
          {subTab === 'resume' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <button
                    onClick={() => setResumeView('ai')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      resumeView === 'ai' ? 'bg-white text-violet-700 shadow-sm dark:bg-slate-900 dark:text-cyan-300' : 'text-slate-500'
                    }`}
                  >
                    <Sparkles className="mr-1 inline h-3 w-3" /> AI Built Resume
                  </button>
                  <button
                    onClick={() => setResumeView('original')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      resumeView === 'original' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500'
                    }`}
                  >
                    <FileText className="mr-1 inline h-3 w-3" /> Attached / Raw
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => void runDownload('res-pdf', () => downloadStructuredResumePDF(structured), 'Downloaded clean AI Resume (PDF)!')}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    <FileDown className="h-3.5 w-3.5" /> Resume PDF
                  </button>
                  <button
                    onClick={() => void runDownload('res-docx', () => downloadStructuredResumeDOCX(structured), 'Downloaded editable AI Resume (DOCX)!')}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Resume DOCX
                  </button>
                </div>
              </div>

              {resumeView === 'ai' ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-950/70">
                  <div className="border-b-2 border-indigo-600 pb-3">
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">{structured.fullName}</h3>
                    <p className="text-sm font-semibold text-indigo-600 dark:text-cyan-400">{structured.headline}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{structured.contactLine}</p>
                  </div>

                  <div className="mt-4 space-y-4 text-xs">
                    <section>
                      <h4 className="mb-1 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:border-white/10 dark:text-cyan-300">
                        Professional Summary
                      </h4>
                      <p className="leading-relaxed text-slate-700 dark:text-slate-300">{structured.summary}</p>
                    </section>

                    <section>
                      <h4 className="mb-1.5 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:border-white/10 dark:text-cyan-300">
                        Core Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {structured.coreSkills.map((s) => (
                          <span key={s} className="chip bg-indigo-50 py-0.5 text-[11px] text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200">{s}</span>
                        ))}
                      </div>
                    </section>

                    <section>
                      <h4 className="mb-2 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:border-white/10 dark:text-cyan-300">
                        Experience
                      </h4>
                      <div className="space-y-3">
                        {structured.experience.map((exp, i) => (
                          <div key={i}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{exp.role} <span className="font-normal text-slate-500">— {exp.company}</span></p>
                              <span className="font-mono text-[10px] text-slate-400">{exp.period}</span>
                            </div>
                            <ul className="mt-1 space-y-1 pl-4 text-slate-700 dark:text-slate-300 list-disc">
                              {exp.bullets.map((b, idx) => <li key={idx} className="leading-relaxed">{b}</li>)}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>

                    {structured.education.length > 0 && (
                      <section>
                        <h4 className="mb-1 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:border-white/10 dark:text-cyan-300">
                          Education
                        </h4>
                        <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
                          {structured.education.map((ed, i) => <li key={i}>{ed}</li>)}
                        </ul>
                      </section>
                    )}

                    {structured.certifications.length > 0 && (
                      <section>
                        <h4 className="mb-1 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:border-white/10 dark:text-cyan-300">
                          Certifications
                        </h4>
                        <ul className="list-disc pl-4 text-slate-700 dark:text-slate-300">
                          {structured.certifications.map((cert, i) => <li key={i}>{cert}</li>)}
                        </ul>
                      </section>
                    )}
                  </div>
                </div>
              ) : candidate.originalFileDataUrl && candidate.originalFileType === 'pdf' ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                  <iframe
                    src={candidate.originalFileDataUrl}
                    title={`Attached PDF — ${candidate.name}`}
                    className="h-[520px] w-full bg-slate-100"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="label-xs">{candidate.sourceFileName || 'Raw Pasted Resume Text'}</span>
                    <button
                      onClick={async () => {
                        await copyToClipboard(candidate.rawResumeText);
                        showToast('Raw resume copied');
                      }}
                      className="btn-ghost text-xs"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-300">
                    {candidate.rawResumeText}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: OUTREACH */}
          {subTab === 'drafts' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button onClick={() => generateDraft('outreach')} className={draftType === 'outreach' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
                  <Sparkles className="h-3.5 w-3.5" /> Personalized Outreach
                </button>
                <button onClick={() => generateDraft('interview')} className={draftType === 'interview' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
                  <ClipboardCheck className="h-3.5 w-3.5" /> 45-Min Interview Guide
                </button>
                <button onClick={() => generateDraft('rejection')} className={draftType === 'rejection' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>
                  <MessageSquare className="h-3.5 w-3.5" /> Empathetic Rejection
                </button>
              </div>

              {drafting ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-10 dark:border-white/15">
                  <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
                  <p className="mt-2 text-xs font-medium text-slate-500">AI Copilot is drafting...</p>
                </div>
              ) : draftText ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="label-xs">Generated Draft</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(() => {
                        const { subject, body } = extractSubjectAndBody(draftText, `Regarding ${activeJob.title}`);
                        const waUrl = candidate.phone ? buildWhatsAppUrl(candidate.phone, body) : null;
                        return (
                          <>
                            <a href={buildMailtoUrl(candidate.email || '', subject, body)} className="btn-secondary px-2.5 py-1 text-xs">
                              <Mail className="h-3.5 w-3.5 text-indigo-500" /> Mail
                            </a>
                            {waUrl && (
                              <a href={waUrl} target="_blank" rel="noreferrer" className="btn-secondary px-2.5 py-1 text-xs">
                                <MessageCircle className="h-3.5 w-3.5 text-emerald-500" /> WhatsApp
                              </a>
                            )}
                          </>
                        );
                      })()}
                      <button
                        onClick={async () => {
                          await copyToClipboard(draftText);
                          showToast('Draft copied!');
                        }}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                    </div>
                  </div>
                  <MarkdownLite content={draftText} />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-white/10">
                  Pick an action above to generate personalized outreach, a tailored interview guide, or an empathetic rejection draft.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/70 px-6 py-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                deleteCandidate(candidate.id);
                onClose();
              }}
              className="btn-ghost px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
            {integrations.slackWebhookUrl && (
              <button onClick={() => void handleWebhookPush('slack')} disabled={sharing === 'slack'} className="btn-secondary px-2.5 py-1.5 text-xs">
                <Send className="h-3 w-3 text-indigo-500" /> Slack
              </button>
            )}
            {integrations.teamsWebhookUrl && (
              <button onClick={() => void handleWebhookPush('teams')} disabled={sharing === 'teams'} className="btn-secondary px-2.5 py-1.5 text-xs">
                <Send className="h-3 w-3 text-sky-500" /> Teams
              </button>
            )}
            {integrations.atsWebhookUrl && (
              <button onClick={() => void handleWebhookPush('ats')} disabled={sharing === 'ats'} className="btn-secondary px-2.5 py-1.5 text-xs">
                <Send className="h-3 w-3 text-emerald-500" /> ATS
              </button>
            )}
          </div>
          <button onClick={onClose} className="btn-primary text-xs">Done</button>
        </div>
      </div>

      {scheduleOpen && <ScheduleInterviewModal candidate={candidate} onClose={() => setScheduleOpen(false)} />}
    </div>
  );
}
