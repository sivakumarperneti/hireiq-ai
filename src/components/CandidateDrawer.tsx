import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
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
  Sparkles,
  Trash2,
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
  candidate,
  onClose,
}: {
  candidate: Candidate | null;
  onClose: () => void;
}) {
  const { activeJob, aiConfig, updateCandidateStage, updateCandidateNotes, deleteCandidate, showToast } = useHiring();
  const [subTab, setSubTab] = useState<'overview' | 'evidence' | 'drafts' | 'resume'>('overview');
  const [draftType, setDraftType] = useState<'outreach' | 'interview' | 'rejection' | null>(null);
  const [draftText, setDraftText] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [sharing, setSharing] = useState<string | null>(null);

  if (!candidate) return null;

  const integrations = loadIntegrations();

  const handleCopyBrief = async () => {
    const brief = formatHiringManagerBrief(candidate, activeJob);
    await copyToClipboard(brief);
    showToast('Hiring Manager brief copied — paste into Slack, Teams, or Email!');
  };

  const handleWebhookPush = async (target: 'slack' | 'teams' | 'ats') => {
    const urlMap = {
      slack: integrations.slackWebhookUrl,
      teams: integrations.teamsWebhookUrl,
      ats: integrations.atsWebhookUrl,
    };
    const url = urlMap[target];
    if (!url.trim()) {
      showToast(`Add a ${target.toUpperCase()} webhook URL in Integrations Hub first.`, 'info');
      return;
    }
    setSharing(target);
    const res = await sendCandidateWebhook(target, url, candidate, activeJob);
    setSharing(null);
    showToast(res.message, res.ok ? 'success' : 'error');
  };

  const radarData = candidate.breakdown.map((b) => ({
    metric: b.label.split(' ')[0],
    score: Math.round((b.score / Math.max(1, b.maxScore)) * 100),
    fullLabel: b.label,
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

  const handleCopyDraft = async () => {
    if (!draftText) return;
    await copyToClipboard(draftText);
    showToast('Draft copied to clipboard');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl animate-slide-in-right dark:border-slate-800 dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-4">
            <ScoreRing score={candidate.totalScore} size={74} strokeWidth={7} />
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
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                        : candidate.totalScore >= 50
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                  }`}
                >
                  {candidate.verdict}
                </span>
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  {candidate.currentTitle} @ {candidate.currentCompany}
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>{candidate.yearsExperience} yrs</span>
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                {candidate.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {candidate.location}
                  </span>
                )}
                {candidate.email && (
                  <a href={`mailto:${candidate.email}`} className="inline-flex items-center gap-1 hover:text-brand-600">
                    <Mail className="h-3 w-3" /> {candidate.email}
                  </a>
                )}
                {candidate.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {candidate.phone}
                  </span>
                )}
                {candidate.linkedinUrl && (
                  <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-600 hover:underline">
                    <ExternalLink className="h-3 w-3" /> LinkedIn
                  </a>
                )}
                {candidate.githubUrl && (
                  <a href={candidate.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-600 hover:underline dark:text-slate-300">
                    <ExternalLink className="h-3 w-3" /> GitHub
                  </a>
                )}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost shrink-0 p-2" aria-label="Close drawer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pipeline Stage + AI Actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-6 py-3 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Stage</span>
            <select
              value={candidate.stage}
              onChange={(e) => {
                updateCandidateStage(candidate.id, e.target.value as PipelineStage);
                showToast(`Moved ${candidate.name} to ${e.target.value}`);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => setScheduleOpen(true)} className="btn-primary px-2.5 py-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5" /> Schedule
            </button>
            <button onClick={handleCopyBrief} className="btn-secondary px-2.5 py-1.5 text-xs" title="Copy formatted brief for Hiring Manager">
              <Share2 className="h-3.5 w-3.5 text-indigo-500" /> Brief
            </button>
            <button onClick={() => generateDraft('outreach')} className="btn-secondary px-2.5 py-1.5 text-xs">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" /> Outreach
            </button>
            <button onClick={() => generateDraft('interview')} className="btn-secondary px-2.5 py-1.5 text-xs">
              <ClipboardCheck className="h-3.5 w-3.5 text-emerald-500" /> Guide
            </button>
            <button onClick={() => generateDraft('rejection')} className="btn-secondary px-2.5 py-1.5 text-xs">
              <MessageSquare className="h-3.5 w-3.5 text-slate-400" /> Reject
            </button>
          </div>
        </div>

        {/* Subtabs */}
        <div className="flex gap-1 border-b border-slate-200 px-6 pt-2 dark:border-slate-800">
          {[
            { id: 'overview', label: '100-Pt Rubric' },
            { id: 'evidence', label: `Skills & Evidence (${candidate.skillEvidence.length})` },
            { id: 'drafts', label: 'AI Copilot Drafts' },
            { id: 'resume', label: 'Parsed Resume' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
                subTab === t.id
                  ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {subTab === 'overview' && (
            <>
              <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                    Explainable AI Summary
                  </span>
                  <span className="text-[10px] font-medium text-brand-600/80 dark:text-brand-300/80">
                    {candidate.meta.providerLabel} • {candidate.meta.model}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{candidate.aiSummary}</p>
              </div>

              {/* Radar + Rubric breakdown */}
              <div className="grid gap-4 md:grid-cols-12">
                <div className="h-52 rounded-xl border border-slate-200 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-slate-900/40 md:col-span-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#CBD5E1" strokeOpacity={0.4} />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#64748B' }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Tooltip formatter={(val) => [`${val}%`, 'Match']} />
                      <Radar dataKey="score" stroke="#4F46E5" fill="#6366F1" fillOpacity={0.32} />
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
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {b.score}
                            <span className="font-normal text-slate-400">/{b.maxScore}</span>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-brand-500' : 'bg-amber-500'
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
                    {candidate.strengths.map((s, i) => (
                      <li key={i} className="leading-relaxed">• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> Gaps &amp; Red Flags
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {candidate.gapsAndFlags.length ? (
                      candidate.gapsAndFlags.map((g, i) => (
                        <li key={i} className="leading-relaxed">• {g}</li>
                      ))
                    ) : (
                      <li className="text-emerald-600">No material red flags detected.</li>
                    )}
                  </ul>
                </div>
              </div>

              {/* Quick meta row */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <span className="label-xs flex items-center gap-1"><GraduationCap className="h-3 w-3" /> Education</span>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-2">{candidate.education}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <span className="label-xs">CTC Alignment (₹)</span>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                    {candidate.currentCTC || candidate.expectedCTC
                      ? `Cur: ${candidate.currentCTC || 'N/A'} / Exp: ${candidate.expectedCTC || 'N/A'}`
                      : candidate.ctcAlignment}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <span className="label-xs">Notice Period</span>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                    {candidate.noticePeriodEstimate}
                    <span className="ml-1.5 text-[10px] text-slate-400">({candidate.matchConfidence}% conf.)</span>
                  </p>
                </div>
              </div>

              {/* Recruiter notes */}
              <div>
                <label className="label-xs mb-1.5 block">Recruiter Notes</label>
                <textarea
                  rows={3}
                  value={candidate.recruiterNotes}
                  onChange={(e) => updateCandidateNotes(candidate.id, e.target.value)}
                  placeholder="Add hiring manager feedback, compensation notes, or follow-up items..."
                  className="input-field resize-none text-xs"
                />
              </div>
            </>
          )}

          {subTab === 'evidence' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                VeraHire-style explainable citations pulled directly from the candidate&apos;s resume for every JD requirement.
              </p>
              {candidate.skillEvidence.map((ev) => (
                <div
                  key={`${ev.importance}-${ev.skill}`}
                  className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {ev.status === 'met' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : ev.status === 'partial' ? (
                        <MinusCircle className="h-4 w-4 text-amber-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{ev.skill}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {ev.importance}
                      </span>
                      <span
                        className={`chip py-0.5 text-[10px] font-bold uppercase ${
                          ev.status === 'met'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : ev.status === 'partial'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>
                  </div>
                  {ev.evidence ? (
                    <div className="mt-2 flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-xs italic text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                      <Quote className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                      <span>{ev.evidence}</span>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-slate-400">No direct evidence found — consider validating during phone screen.</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {subTab === 'drafts' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => generateDraft('outreach')}
                  className={draftType === 'outreach' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                >
                  <Sparkles className="h-3.5 w-3.5" /> Personalized Outreach
                </button>
                <button
                  onClick={() => generateDraft('interview')}
                  className={draftType === 'interview' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                >
                  <ClipboardCheck className="h-3.5 w-3.5" /> 45-Min Interview Guide
                </button>
                <button
                  onClick={() => generateDraft('rejection')}
                  className={draftType === 'rejection' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Empathetic Rejection
                </button>
              </div>

              {drafting ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-10 dark:border-slate-700">
                  <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
                  <p className="mt-2 text-xs font-medium text-slate-500">AI Copilot is drafting...</p>
                </div>
              ) : draftText ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="label-xs">Generated Draft</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(() => {
                        const { subject, body } = extractSubjectAndBody(draftText, `Regarding ${activeJob.title}`);
                        const waUrl = candidate.phone ? buildWhatsAppUrl(candidate.phone, body) : null;
                        return (
                          <>
                            <a
                              href={buildMailtoUrl(candidate.email || '', subject, body)}
                              className="btn-secondary px-2.5 py-1 text-xs"
                              title="Open pre-filled email client"
                            >
                              <Mail className="h-3.5 w-3.5 text-indigo-500" /> Mail
                            </a>
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-secondary px-2.5 py-1 text-xs"
                                title="Send via WhatsApp"
                              >
                                <MessageCircle className="h-3.5 w-3.5 text-emerald-500" /> WhatsApp
                              </a>
                            )}
                          </>
                        );
                      })()}
                      <button onClick={handleCopyDraft} className="btn-secondary px-2.5 py-1 text-xs">
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                    </div>
                  </div>
                  <MarkdownLite content={draftText} />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
                  Choose one of the AI Copilot buttons above to instantly generate tailored recruiting messages.
                </div>
              )}
            </div>
          )}

          {subTab === 'resume' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="label-xs">{candidate.sourceFileName || 'Pasted Resume Text'}</span>
                <button
                  onClick={async () => {
                    await copyToClipboard(candidate.rawResumeText);
                    showToast('Resume text copied');
                  }}
                  className="btn-ghost text-xs"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                {candidate.rawResumeText}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                deleteCandidate(candidate.id);
                onClose();
              }}
              className="btn-ghost px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
            {(integrations.slackWebhookUrl || integrations.teamsWebhookUrl || integrations.atsWebhookUrl) && (
              <>
                {integrations.slackWebhookUrl && (
                  <button
                    onClick={() => void handleWebhookPush('slack')}
                    disabled={sharing === 'slack'}
                    className="btn-secondary px-2.5 py-1.5 text-xs"
                  >
                    <Send className="h-3 w-3 text-indigo-500" /> Slack
                  </button>
                )}
                {integrations.teamsWebhookUrl && (
                  <button
                    onClick={() => void handleWebhookPush('teams')}
                    disabled={sharing === 'teams'}
                    className="btn-secondary px-2.5 py-1.5 text-xs"
                  >
                    <Send className="h-3 w-3 text-sky-500" /> Teams
                  </button>
                )}
                {integrations.atsWebhookUrl && (
                  <button
                    onClick={() => void handleWebhookPush('ats')}
                    disabled={sharing === 'ats'}
                    className="btn-secondary px-2.5 py-1.5 text-xs"
                  >
                    <Send className="h-3 w-3 text-emerald-500" /> ATS
                  </button>
                )}
              </>
            )}
          </div>
          <button onClick={onClose} className="btn-primary text-xs">
            Done
          </button>
        </div>
      </div>

      {scheduleOpen && (
        <ScheduleInterviewModal candidate={candidate} onClose={() => setScheduleOpen(false)} />
      )}
    </div>
  );
}
