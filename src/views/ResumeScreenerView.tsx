import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ScoreRing } from '../components/ScoreRing';
import { screenResumeAgainstJD } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { Candidate, DEFAULT_RUBRIC_WEIGHTS, RubricWeights } from '../types/hiring';
import { parseUploadedFile } from '../utils/fileParser';
import { analyzeJDLocally } from '../utils/localAI';

export function ResumeScreenerView({
  onSelectCandidate,
}: {
  onSelectCandidate: (c: Candidate) => void;
}) {
  const {
    activeJob,
    aiConfig,
    applyJDAnalysis,
    updateRubricWeights,
    rescoreAllCandidates,
    addCandidate,
    setActiveTab,
    showToast,
  } = useHiring();

  const [pastedResume, setPastedResume] = useState('');
  const [candidateLabel, setCandidateLabel] = useState('');
  const [dragging, setDragging] = useState(false);
  const [screening, setScreening] = useState(false);
  const [queueStatus, setQueueStatus] = useState<string>('');
  const [recentResults, setRecentResults] = useState<Candidate[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const weights = activeJob.rubricWeights;
  const totalWeight = (Object.values(weights) as number[]).reduce((a, b) => a + b, 0);

  const ensureJD = () => {
    if (activeJob.jdAnalysis) return activeJob.jdAnalysis;
    if (activeJob.rawJD.trim()) {
      const analyzed = analyzeJDLocally(activeJob.rawJD);
      applyJDAnalysis(analyzed);
      return analyzed;
    }
    showToast('Please analyze a Job Description first in JD Analyzer.', 'error');
    setActiveTab('jd-analyzer');
    return null;
  };

  const processOneResume = async (
    text: string,
    fileName?: string,
    originalMeta?: { fileType?: 'pdf' | 'docx' | 'txt' | 'pasted'; dataUrl?: string }
  ) => {
    const jd = ensureJD();
    if (!jd) return null;
    const rawCand = await screenResumeAgainstJD({
      jobId: activeJob.id,
      rawResumeText: text,
      jdAnalysis: jd,
      weights,
      fileName,
      config: aiConfig,
    });
    const cand: Candidate = {
      ...rawCand,
      originalFileType: originalMeta?.fileType || 'pasted',
      originalFileDataUrl: originalMeta?.dataUrl,
    };
    addCandidate(cand);
    setRecentResults((prev) => [cand, ...prev].slice(0, 8));
    return cand;
  };

  const handleScreenPasted = async () => {
    if (!pastedResume.trim()) {
      showToast('Paste a resume first or upload files.', 'error');
      return;
    }
    setScreening(true);
    setQueueStatus('Scoring resume against JD rubric...');
    try {
      const cand = await processOneResume(pastedResume, candidateLabel.trim() || undefined);
      if (cand) {
        setPastedResume('');
        setCandidateLabel('');
        showToast(`${cand.name} scored ${cand.totalScore}/100 (${cand.verdict})`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Screening failed', 'error');
    } finally {
      setScreening(false);
      setQueueStatus('');
    }
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (!ensureJD()) return;

    const files = Array.from(fileList);
    setScreening(true);
    let done = 0;

    for (const file of files) {
      try {
        setQueueStatus(`Parsing & scoring ${file.name} (${done + 1}/${files.length})...`);
        const parsed = await parseUploadedFile(file);
        if (parsed.text.length < 30) {
          showToast(`"${file.name}" contained very little readable text.`, 'error');
          continue;
        }
        let dataUrl: string | undefined;
        // Keep compact PDF preview inline when <= 350 KB so localStorage stays lightweight
        if (parsed.fileType === 'pdf' && file.size <= 350 * 1024) {
          dataUrl = await new Promise<string | undefined>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
            reader.onerror = () => resolve(undefined);
            reader.readAsDataURL(file);
          });
        }
        await processOneResume(parsed.text, parsed.fileName, {
          fileType: parsed.fileType === 'unknown' ? 'txt' : parsed.fileType,
          dataUrl,
        });
        done++;
      } catch (err) {
        showToast(err instanceof Error ? err.message : `Failed to process ${file.name}`, 'error');
      }
    }

    setScreening(false);
    setQueueStatus('');
    if (done > 0) showToast(`Screened & scored ${done} resume(s) out of 100 points!`);
  };

  const setWeight = (key: keyof RubricWeights, value: number) => {
    updateRubricWeights({ ...weights, [key]: value });
  };

  const weightLabels: { key: keyof RubricWeights; label: string }[] = [
    { key: 'skills', label: 'Core & Required Skills' },
    { key: 'experience', label: 'Relevant Experience' },
    { key: 'domain', label: 'Role & Domain Fit' },
    { key: 'education', label: 'Education & Certifications' },
    { key: 'impact', label: 'Quantified Impact' },
    { key: 'presentation', label: 'Clarity & Structure' },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Left: Dropzone + Paste */}
      <div className="space-y-5 xl:col-span-7">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`card relative flex flex-col items-center justify-center border-2 border-dashed p-9 text-center transition-all ${
            dragging
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
              : 'border-slate-300/80 dark:border-white/15'
          }`}
        >
          <img
            src={`${import.meta.env.BASE_URL}images/empty-talent-ai.jpg`}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-1/2 hidden h-36 w-36 -translate-y-1/2 rounded-3xl object-cover opacity-[0.22] mix-blend-multiply sm:block dark:opacity-[0.14] dark:mix-blend-screen"
          />
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/15 to-sky-500/15 text-indigo-600 ring-1 ring-indigo-500/20 dark:from-indigo-400/20 dark:to-sky-400/20 dark:text-indigo-300">
            {screening ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
          </div>
          <h2 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            {screening ? queueStatus : 'Batch Upload Resumes (PDF, DOCX, TXT)'}
          </h2>
          <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Drag &amp; drop one or multiple resumes to parse, verify skills with inline resume quotes, and score out of <strong>100 points</strong>.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button onClick={() => fileRef.current?.click()} disabled={screening} className="btn-primary text-xs">
              <Upload className="h-3.5 w-3.5" /> Choose Resume Files
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Paste Resume */}
        <div className="card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Or Paste Resume Text
              </h3>
              <p className="text-xs text-slate-500">Great for LinkedIn PDF copy-paste or quick phone screens</p>
            </div>
            <input
              value={candidateLabel}
              onChange={(e) => setCandidateLabel(e.target.value)}
              placeholder="Optional name / label"
              className="input-field w-48 py-1.5 text-xs"
            />
          </div>
          <textarea
            rows={8}
            value={pastedResume}
            onChange={(e) => setPastedResume(e.target.value)}
            placeholder="Paste candidate resume content here..."
            className="input-field resize-y text-xs leading-relaxed"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              Active target: <strong className="text-slate-600 dark:text-slate-300">{activeJob.title}</strong>
            </span>
            <button onClick={handleScreenPasted} disabled={screening} className="btn-primary text-xs">
              {screening ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Screen &amp; Score /100
            </button>
          </div>
        </div>

        {/* Recently Screened */}
        {recentResults.length > 0 && (
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Just Screened ({recentResults.length})
              </h3>
              <button
                onClick={() => setActiveTab('candidates')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                Open Full ATS <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2.5">
              {recentResults.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSelectCandidate(c)}
                  className="flex w-full items-center gap-3.5 rounded-xl border border-slate-200 p-3 text-left transition-all hover:border-brand-300 dark:border-slate-800 dark:hover:border-brand-500/40"
                >
                  <ScoreRing score={c.totalScore} size={50} strokeWidth={5} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-slate-900 dark:text-white">{c.name}</span>
                      <span className="chip bg-emerald-50 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        {c.verdict}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {c.matchConfidence}% confidence • Notice: {c.noticePeriodEstimate}
                      {c.expectedCTC || c.currentCTC ? ` • CTC: ${c.expectedCTC || c.currentCTC}` : ''}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: 100-Point Customizable Rubric */}
      <div className="space-y-4 xl:col-span-5">
        <div className="card space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  100-Point Scoring Rubric
                </h3>
                <p className="text-[11px] text-slate-500">Customize weights for this requisition</p>
              </div>
            </div>
            <span
              className={`chip font-mono text-xs font-bold ${
                totalWeight === 100
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
              }`}
            >
              Total: {totalWeight}/100
            </span>
          </div>

          <div className="space-y-3.5">
            {weightLabels.map((item) => (
              <div key={item.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                    {weights[item.key]} pts
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={5}
                  value={weights[item.key]}
                  onChange={(e) => setWeight(item.key, Number(e.target.value))}
                  className="w-full accent-brand-600"
                />
              </div>
            ))}
          </div>

          {totalWeight !== 100 && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Weights sum to <strong>{totalWeight}</strong>. Adjust sliders to equal <strong>100</strong> for exact normalized scoring.</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              onClick={() => {
                updateRubricWeights({ ...DEFAULT_RUBRIC_WEIGHTS });
                showToast('Rubric reset to industry defaults');
              }}
              className="btn-secondary flex-1 text-xs"
            >
              Reset Default
            </button>
            <button
              onClick={rescoreAllCandidates}
              disabled={activeJob.candidates.length === 0}
              className="btn-primary flex-1 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Re-score All ({activeJob.candidates.length})
            </button>
          </div>
        </div>

        {/* JD Checklist */}
        <div className="card space-y-3 p-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Screening Criteria
          </h4>
          {activeJob.jdAnalysis ? (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Matching resumes against <strong>{activeJob.jdAnalysis.mustHaveSkills.length} must-have</strong> and{' '}
                <strong>{activeJob.jdAnalysis.niceToHaveSkills.length} nice-to-have</strong> skills, targeting{' '}
                <strong>{activeJob.jdAnalysis.experienceMin}–{activeJob.jdAnalysis.experienceMax} years</strong>.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeJob.jdAnalysis.mustHaveSkills.map((s) => (
                  <span key={s} className="chip bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                    <CheckCircle2 className="h-3 w-3" /> {s}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400">Analyze a JD first to lock screening criteria.</p>
          )}
        </div>
      </div>
    </div>
  );
}
