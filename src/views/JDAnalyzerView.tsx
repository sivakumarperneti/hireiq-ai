import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSearch,
  Hash,
  HelpCircle,
  Loader2,
  Share2,
  ShieldAlert,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { CardWatermark } from '../components/HiringWatermark';
import { MarkdownLite } from '../components/MarkdownLite';
import { ScoreRing } from '../components/ScoreRing';
import {
  LinkedInJobPostOptions,
  analyzeJobDescription,
  generateLinkedInJobPost,
  rewriteInclusiveJD,
} from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { copyToClipboard } from '../utils/exportUtils';
import { parseUploadedFile } from '../utils/fileParser';
import { loadIntegrations } from '../utils/integrations';

export function JDAnalyzerView() {
  const { activeJob, updateActiveJobJD, applyJDAnalysis, aiConfig, setActiveTab, showToast } = useHiring();
  const [analyzing, setAnalyzing] = useState(false);
  const [rewriting, setRewriting] = useState(false);
  const [rewrittenJD, setRewrittenJD] = useState('');
  const [activePanel, setActivePanel] = useState<'overview' | 'bias' | 'questions' | 'rewrite' | 'linkedin-post'>('overview');
  const [postGenerating, setPostGenerating] = useState(false);
  const [postText, setPostText] = useState('');
  const [postHashtags, setPostHashtags] = useState<string[]>([]);
  const [postOpts, setPostOpts] = useState<LinkedInJobPostOptions>(() => {
    const prefs = loadIntegrations();
    return {
      tone: 'engaging',
      includeCTC: true,
      includeLocation: true,
      includeNotice: true,
      includeEmojis: true,
      companyName: prefs.companyName || '',
      applyContact: '',
    };
  });
  const fileRef = useRef<HTMLInputElement>(null);

  const jd = activeJob.jdAnalysis;

  const handleGenerateLinkedInPost = async () => {
    if (!jd) return;
    setPostGenerating(true);
    setActivePanel('linkedin-post');
    try {
      const res = await generateLinkedInJobPost(jd, activeJob.rawJD, postOpts, aiConfig);
      setPostText(res.post);
      setPostHashtags(res.hashtags);
      showToast(`Generated LinkedIn job post + ${res.hashtags.length} hashtags via ${res.meta.providerLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Post generation failed', 'error');
    } finally {
      setPostGenerating(false);
    }
  };

  const fullLinkedInPost = postText
    ? `${postText.trim()}\n\n${postHashtags.join(' ')}`
    : '';

  const handleAnalyze = async () => {
    if (!activeJob.rawJD.trim()) {
      showToast('Paste or upload a Job Description first.', 'error');
      return;
    }
    setAnalyzing(true);
    try {
      const result = await analyzeJobDescription(activeJob.rawJD, aiConfig);
      applyJDAnalysis(result);
      showToast(`JD analyzed (${result.qualityScore}/100) via ${result.meta.providerLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Analysis failed', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRewrite = async () => {
    if (!jd) return;
    setRewriting(true);
    setActivePanel('rewrite');
    try {
      const res = await rewriteInclusiveJD(activeJob.rawJD, jd, aiConfig);
      setRewrittenJD(res.text);
      showToast('Generated inclusive, high-converting JD rewrite!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rewrite failed', 'error');
    } finally {
      setRewriting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseUploadedFile(file);
      updateActiveJobJD(parsed.text);
      showToast(`Imported ${parsed.fileName} (${parsed.charCount} chars)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not parse file', 'error');
    }
    e.target.value = '';
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Input Column */}
      <div className="space-y-4 lg:col-span-5">
        <div className="card p-5">
          <CardWatermark icon={FileSearch} />
          <div className="relative mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Job Description Input
              </h2>
              <p className="text-xs text-slate-500">Paste a JD or upload PDF, DOCX, or TXT</p>
            </div>
            <div className="flex items-center gap-1.5">
              {activeJob.rawJD && (
                <button
                  onClick={() => updateActiveJobJD('')}
                  className="btn-ghost px-2.5 py-1.5 text-xs"
                >
                  Clear
                </button>
              )}
              <button onClick={() => fileRef.current?.click()} className="btn-secondary px-2.5 py-1.5 text-xs">
                <Upload className="h-3.5 w-3.5" /> Upload
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt,.md"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </div>

          <textarea
            value={activeJob.rawJD}
            onChange={(e) => updateActiveJobJD(e.target.value)}
            rows={17}
            placeholder="Paste the full Job Description here (title, responsibilities, requirements, nice-to-haves, compensation, benefits)..."
            className="input-field resize-y font-sans text-xs leading-relaxed"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              {activeJob.rawJD.split(/\s+/).filter(Boolean).length} words
            </span>
            <button onClick={handleAnalyze} disabled={analyzing} className="btn-primary">
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {analyzing ? 'Analyzing with AI...' : 'Analyze Job Description'}
            </button>
          </div>
        </div>
      </div>

      {/* Right Analysis Column */}
      <div className="space-y-4 lg:col-span-7">
        {!jd ? (
          <div className="card bg-ai-grid flex min-h-[440px] flex-col items-center justify-center p-10 text-center">
            <img
              src={`${import.meta.env.BASE_URL}images/empty-talent-ai.jpg`}
              alt=""
              aria-hidden="true"
              className="mb-3 h-40 w-40 rounded-3xl object-cover opacity-90 mix-blend-multiply dark:invert dark:hue-rotate-180 dark:mix-blend-screen dark:opacity-75"
            />
            <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              Ready to Dissect Your JD
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Paste or upload a real Job Description and click <strong>Analyze Job Description</strong> to extract must-have skills, <strong>₹ CTC band</strong>, notice period, bias/inclusivity alerts, a 100-pt quality score, and tailored interview questions.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span className="chip bg-white/80 ring-1 ring-slate-200/70 dark:bg-white/[0.06] dark:ring-white/10">95+ Skill Ontology</span>
              <span className="chip bg-white/80 ring-1 ring-slate-200/70 dark:bg-white/[0.06] dark:ring-white/10">₹ LPA / Cr CTC</span>
              <span className="chip bg-white/80 ring-1 ring-slate-200/70 dark:bg-white/[0.06] dark:ring-white/10">Bias &amp; EEOC Check</span>
            </div>
          </div>
        ) : (
          <>
            {/* Score Header Card */}
            <div className="card p-5">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <ScoreRing score={jd.qualityScore} size={86} strokeWidth={8} label="JD Quality" />
                  <div>
                    <span className="chip bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                      {jd.meta.providerLabel} • {jd.meta.latencyMs}ms
                    </span>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                      {jd.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {jd.seniority} • {jd.department} • {jd.workMode} • {jd.experienceMin}–{jd.experienceMax} yrs
                      {jd.location !== 'Not specified' ? ` • ${jd.location}` : ''}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        CTC: {jd.ctcRange}
                      </span>
                      {jd.noticePeriodPreference && jd.noticePeriodPreference !== 'Not specified' && (
                        <span className="chip bg-sky-50 py-0.5 text-[10px] text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                          Notice: {jd.noticePeriodPreference}
                        </span>
                      )}
                      {jd.educationRequirements?.length > 0 && (
                        <span className="chip bg-slate-100 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Edu: {jd.educationRequirements.slice(0, 2).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Clarity', val: jd.clarityScore },
                    { label: 'Inclusive', val: jd.inclusivityScore },
                    { label: 'Complete', val: jd.completenessScore },
                  ].map((m) => (
                    <div key={m.label} className="rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-white/[0.04]">
                      <p className="whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-wide text-slate-400">{m.label}</p>
                      <p className="font-display text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">{m.val}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Strip */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'overview', label: 'Skills & Structure' },
                    { id: 'bias', label: `Bias Audit (${jd.biasFlags.length})` },
                    { id: 'questions', label: `Interview Plan (${jd.interviewQuestions.length})` },
                    { id: 'rewrite', label: 'AI Rewrite' },
                    { id: 'linkedin-post', label: 'LinkedIn Post' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setActivePanel(t.id as typeof activePanel)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        activePanel === t.id
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setActiveTab('boolean-builder')}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    2. Boolean Search <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveTab('resume-screener')}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    3. Screen Resumes <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Sub-panels */}
            {activePanel === 'overview' && (
              <div className="space-y-4">
                <div className="card p-5 space-y-4">
                  <div>
                    <p className="label-xs mb-1">Executive Summary</p>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{jd.summary}</p>
                  </div>

                  <div>
                    <p className="label-xs mb-2">Must-Have Skills ({jd.mustHaveSkills.length})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {jd.mustHaveSkills.map((s) => (
                        <span key={s} className="chip bg-brand-50 text-brand-700 ring-1 ring-brand-200/60 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/30">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {jd.niceToHaveSkills.length > 0 && (
                    <div>
                      <p className="label-xs mb-2">Nice-to-Have / Bonus Skills ({jd.niceToHaveSkills.length})</p>
                      <div className="flex flex-wrap gap-1.5">
                        {jd.niceToHaveSkills.map((s) => (
                          <span key={s} className="chip bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="card p-5">
                    <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Core Responsibilities
                    </h4>
                    <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {jd.responsibilities.map((r, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="card p-5">
                    <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      JD Recommendations &amp; Gaps
                    </h4>
                    <ul className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {jd.redFlags.map((f, i) => (
                        <li key={`rf_${i}`} className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span>{f}</span>
                        </li>
                      ))}
                      {jd.recommendations.map((rec, i) => (
                        <li key={`rec_${i}`} className="flex items-start gap-2">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-500" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activePanel === 'bias' && (
              <div className="card space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      EEOC &amp; Inclusive Language Audit
                    </h4>
                    <p className="text-xs text-slate-500">Identifies gendered, ageist, ableist, or exclusionary jargon</p>
                  </div>
                  <button onClick={handleRewrite} disabled={rewriting} className="btn-primary text-xs">
                    <Wand2 className="h-3.5 w-3.5" /> Auto-Fix with AI Rewrite
                  </button>
                </div>

                {jd.biasFlags.length === 0 ? (
                  <div className="rounded-xl bg-emerald-50 p-6 text-center dark:bg-emerald-500/10">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                    <p className="mt-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      Excellent! Zero bias flags detected.
                    </p>
                    <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80">
                      Your job description reads clearly and inclusively.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {jd.biasFlags.map((b, i) => (
                      <div key={i} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-500/20 dark:bg-amber-500/5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <ShieldAlert className="h-4 w-4 text-amber-600" />
                            <code className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                              &quot;{b.term}&quot;
                            </code>
                            <span className="text-[11px] font-medium text-slate-500">{b.category}</span>
                          </div>
                          <span
                            className={`chip py-0.5 text-[10px] font-bold uppercase ${
                              b.severity === 'high'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                            }`}
                          >
                            {b.severity} risk
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{b.reason}</p>
                        <p className="mt-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Suggested replacement: {b.suggestion}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activePanel === 'questions' && (
              <div className="card space-y-3 p-5">
                <div>
                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Structured Interview Question Bank
                  </h4>
                  <p className="text-xs text-slate-500">Aligned to the extracted role competencies &amp; signals</p>
                </div>
                {jd.interviewQuestions.map((iq, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="mb-1.5 flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-brand-500" />
                      <span className="chip bg-brand-50 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                        {iq.category}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{iq.question}</p>
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <strong className="text-slate-700 dark:text-slate-300">What to listen for:</strong> {iq.signal}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activePanel === 'rewrite' && (
              <div className="card space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Inclusive High-Converting JD Rewrite
                    </h4>
                    <p className="text-xs text-slate-500">Optimized for clarity, SEO, and diverse applicant conversion</p>
                  </div>
                  <div className="flex gap-2">
                    {rewrittenJD && (
                      <button
                        onClick={async () => {
                          await copyToClipboard(rewrittenJD);
                          showToast('Rewritten JD copied!');
                        }}
                        className="btn-secondary text-xs"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                    )}
                    <button onClick={handleRewrite} disabled={rewriting} className="btn-primary text-xs">
                      {rewriting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                      {rewrittenJD ? 'Regenerate' : 'Generate Rewrite'}
                    </button>
                  </div>
                </div>

                {rewriting ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-10 dark:border-slate-700">
                    <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
                    <p className="mt-2 text-xs text-slate-500">Crafting bias-free, high-impact JD...</p>
                  </div>
                ) : rewrittenJD ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-900/50">
                    <MarkdownLite content={rewrittenJD} />
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500 dark:border-slate-700">
                    Click <strong>Generate Rewrite</strong> to produce an inclusive, bias-free version targeting 95+/100 JD quality.
                  </div>
                )}
              </div>
            )}

            {activePanel === 'linkedin-post' && (
              <div className="card space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                      <Share2 className="h-4 w-4 text-sky-500" /> AI LinkedIn Job Post Generator
                    </h4>
                    <p className="text-xs text-slate-500">Scroll-stopping hiring post with curated hashtags &amp; 1-click LinkedIn launch</p>
                  </div>
                  <button onClick={handleGenerateLinkedInPost} disabled={postGenerating} className="btn-primary text-xs">
                    {postGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {postText ? 'Regenerate Post' : 'Generate LinkedIn Post'}
                  </button>
                </div>

                {/* Controls */}
                <div className="grid gap-3 rounded-xl border border-violet-200/70 bg-violet-50/40 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03] sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Tone</label>
                    <select
                      value={postOpts.tone}
                      onChange={(e) => setPostOpts((p) => ({ ...p, tone: e.target.value as LinkedInJobPostOptions['tone'] }))}
                      className="input-field py-1.5 text-xs"
                    >
                      <option value="engaging">Engaging &amp; Modern</option>
                      <option value="startup">Startup / High-Growth</option>
                      <option value="executive">Executive &amp; Formal</option>
                      <option value="urgent">Urgent Hiring</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Company Name</label>
                    <input
                      value={postOpts.companyName || ''}
                      onChange={(e) => setPostOpts((p) => ({ ...p, companyName: e.target.value }))}
                      placeholder="Optional company name"
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">Apply Email / Link</label>
                    <input
                      value={postOpts.applyContact || ''}
                      onChange={(e) => setPostOpts((p) => ({ ...p, applyContact: e.target.value }))}
                      placeholder="careers@company.com or URL"
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                  {[
                    { key: 'includeCTC' as const, label: 'Include ₹ CTC' },
                    { key: 'includeLocation' as const, label: 'Include Location / Mode' },
                    { key: 'includeNotice' as const, label: 'Include Notice Period' },
                    { key: 'includeEmojis' as const, label: 'Include Emojis' },
                  ].map((opt) => (
                    <label key={opt.key} className="inline-flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={postOpts[opt.key]}
                        onChange={(e) => setPostOpts((p) => ({ ...p, [opt.key]: e.target.checked }))}
                        className="h-3.5 w-3.5 rounded accent-violet-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                {postGenerating ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-violet-300 p-10 dark:border-white/15">
                    <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
                    <p className="mt-2 text-xs text-slate-500">AI is crafting your LinkedIn post &amp; trending hashtags...</p>
                  </div>
                ) : postText ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <textarea
                        rows={11}
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                        className="input-field resize-y text-xs leading-relaxed"
                      />
                      <span className="absolute bottom-2.5 right-3 rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-500 dark:bg-slate-900/80">
                        {fullLinkedInPost.length} / 3000 chars
                      </span>
                    </div>

                    {postHashtags.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="label-xs flex items-center gap-1"><Hash className="h-3 w-3 text-cyan-500" /> Generated Hashtags</span>
                        <div className="flex flex-wrap gap-1.5">
                          {postHashtags.map((tag) => (
                            <span
                              key={tag}
                              className="chip bg-sky-50 text-sky-700 ring-1 ring-sky-200/70 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30"
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => setPostHashtags((prev) => prev.filter((x) => x !== tag))}
                                className="opacity-60 hover:opacity-100"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        onClick={async () => {
                          await copyToClipboard(fullLinkedInPost);
                          showToast('Post + hashtags copied to clipboard!');
                        }}
                        className="btn-secondary text-xs"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Post + Hashtags
                      </button>
                      <a
                        href={`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(fullLinkedInPost)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={async () => {
                          await copyToClipboard(fullLinkedInPost);
                          showToast('Opened LinkedIn composer (post also copied as backup!)');
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0A66C2] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#004182]"
                      >
                        Post on LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-violet-300/70 p-10 text-center text-xs text-slate-500 dark:border-white/10">
                    Click <strong>Generate LinkedIn Post</strong> to create an engaging post with hook, key skills, ₹ CTC (optional), and curated hashtags ready to publish on LinkedIn.
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
