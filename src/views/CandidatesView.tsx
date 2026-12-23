import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Columns3,
  Download,
  FileDown,
  FileJson,
  FileSpreadsheet,
  FileText,
  GitCompare,
  List,
  Search,
  Users,
} from 'lucide-react';
import { CompareModal } from '../components/CompareModal';
import { ScoreRing } from '../components/ScoreRing';
import { useHiring } from '../store/useHiringStore';
import { Candidate, PipelineStage } from '../types/hiring';
import { enrichCandidateInsights } from '../utils/candidateInsights';
import { downloadCandidateScorecardPDF } from '../utils/documentExport';
import { exportCandidatesCSV, exportJobJSON, exportJobReportMarkdown } from '../utils/exportUtils';

const PIPELINE_COLUMNS: { id: PipelineStage; label: string; color: string }[] = [
  { id: 'new', label: 'New', color: 'bg-slate-400' },
  { id: 'screened', label: 'Screened', color: 'bg-sky-500' },
  { id: 'shortlisted', label: 'Shortlisted', color: 'bg-brand-500' },
  { id: 'interview', label: 'Interview', color: 'bg-emerald-500' },
  { id: 'offer', label: 'Offer', color: 'bg-violet-500' },
  { id: 'rejected', label: 'Rejected', color: 'bg-rose-400' },
];

export function CandidatesView({
  onSelectCandidate,
}: {
  onSelectCandidate: (c: Candidate) => void;
}) {
  const { activeJob, updateCandidateStage, setActiveTab, showToast } = useHiring();
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<PipelineStage | 'all'>('all');
  const [minScore, setMinScore] = useState(0);
  const [sortBy, setSortBy] = useState<'score' | 'exp' | 'recent'>('score');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStage | null>(null);

  const filtered = useMemo(() => {
    return activeJob.candidates
      .filter((c) => {
        if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
        if (c.totalScore < minScore) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            c.name.toLowerCase().includes(q) ||
            c.currentTitle.toLowerCase().includes(q) ||
            c.currentCompany.toLowerCase().includes(q) ||
            c.matchedSkills.some((s) => s.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'exp') return b.yearsExperience - a.yearsExperience;
        if (sortBy === 'recent') return new Date(b.screenedAt).getTime() - new Date(a.screenedAt).getTime();
        return b.totalScore - a.totalScore;
      });
  }, [activeJob.candidates, stageFilter, minScore, query, sortBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkStage = (stage: PipelineStage) => {
    selectedIds.forEach((id) => updateCandidateStage(id, stage));
    showToast(`Moved ${selectedIds.length} candidate(s) to ${stage}`);
    setSelectedIds([]);
  };

  const selectedCandidates = activeJob.candidates.filter((c) => selectedIds.includes(c.id));

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, role, or skill..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as PipelineStage | 'all')}
            className="input-field w-auto py-2 text-xs"
          >
            <option value="all">All Stages</option>
            {PIPELINE_COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                {col.label}
              </option>
            ))}
          </select>

          <select
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="input-field w-auto py-2 text-xs"
          >
            <option value={0}>Any Score</option>
            <option value={80}>80+ Strong Match</option>
            <option value={68}>68+ Good Fit</option>
            <option value={50}>50+ Maybe</option>
          </select>

          <button
            onClick={() => setSortBy((s) => (s === 'score' ? 'exp' : s === 'exp' ? 'recent' : 'score'))}
            className="btn-secondary px-3 py-2 text-xs"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Sort: {sortBy === 'score' ? 'Score' : sortBy === 'exp' ? 'Experience' : 'Newest'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            <button
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              title="Table leaderboard view"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              aria-label="Kanban view"
              title="Kanban pipeline view"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                exportCandidatesCSV(activeJob.candidates, activeJob.title);
                showToast('Exported CSV leaderboard');
              }}
              className="btn-secondary px-2.5 py-2 text-xs"
              title="Export CSV"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> CSV
            </button>
            <button
              onClick={() => {
                exportJobReportMarkdown(activeJob);
                showToast('Exported Markdown hiring report');
              }}
              className="btn-secondary px-2.5 py-2 text-xs"
              title="Export Markdown Report"
            >
              <FileText className="h-3.5 w-3.5 text-brand-500" /> Report
            </button>
            <button
              onClick={() => {
                exportJobJSON(activeJob);
                showToast('Exported full JSON snapshot');
              }}
              aria-label="Export JSON"
              className="btn-secondary px-2.5 py-2 text-xs"
              title="Export JSON"
            >
              <FileJson className="h-3.5 w-3.5 text-slate-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-2 border-indigo-200/80 bg-indigo-50/70 px-4 py-2.5 dark:border-indigo-500/25 dark:bg-indigo-500/10">
          <span className="text-xs font-bold text-indigo-800 dark:text-indigo-200">
            {selectedIds.length} candidate{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedIds.length >= 2 && selectedIds.length <= 3 && (
              <button onClick={() => setCompareOpen(true)} className="btn-primary px-2.5 py-1.5 text-xs">
                <GitCompare className="h-3.5 w-3.5" /> Compare ({selectedIds.length})
              </button>
            )}
            <button onClick={() => handleBulkStage('shortlisted')} className="btn-secondary px-2.5 py-1.5 text-xs">
              Shortlist All
            </button>
            <button onClick={() => handleBulkStage('rejected')} className="btn-secondary px-2.5 py-1.5 text-xs text-rose-600">
              Reject All
            </button>
            <button
              onClick={() => {
                exportCandidatesCSV(selectedCandidates, `${activeJob.title}-selected`);
                showToast(`Exported ${selectedCandidates.length} selected candidate(s)`);
              }}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Export Selected
            </button>
            <button onClick={() => setSelectedIds([])} className="btn-ghost px-2 py-1.5 text-xs">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {activeJob.candidates.length === 0 ? (
        <div className="card bg-ai-grid flex flex-col items-center justify-center p-14 text-center">
          <img
            src={`${import.meta.env.BASE_URL}images/empty-talent-ai.jpg`}
            alt=""
            aria-hidden="true"
            className="mb-3 h-36 w-36 rounded-3xl object-cover opacity-90 mix-blend-multiply dark:invert dark:hue-rotate-180 dark:mix-blend-screen dark:opacity-75"
          />
          <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
            Your Candidate Pipeline is Empty
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Upload or paste resumes in the Resume Screener to rank candidates out of 100 points and unlock side-by-side comparisons.
          </p>
          <button onClick={() => setActiveTab('resume-screener')} className="btn-primary mt-4 text-xs">
            <Download className="h-3.5 w-3.5 rotate-180" /> Screen Resumes
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* Table Leaderboard */
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="w-9 px-3 py-3">Sel</th>
                  <th className="px-3 py-3">Score</th>
                  <th className="px-3 py-3">Candidate</th>
                  <th className="px-3 py-3">Exp</th>
                  <th className="hidden px-3 py-3 lg:table-cell">Matched Skills</th>
                  <th className="hidden px-3 py-3 md:table-cell">Gap Severity</th>
                  <th className="px-3 py-3">Stage</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((rawC) => {
                  const c = enrichCandidateInsights(rawC, activeJob.jdAnalysis);
                  const checked = selectedIds.includes(c.id);
                  const criticalCount = (c.missingSkillAnalysis || []).filter((g) => g.severity === 'Critical').length;
                  const modCount = (c.missingSkillAnalysis || []).filter((g) => g.severity === 'Moderate').length;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelectCandidate(c)}
                      className={`cursor-pointer transition-colors hover:bg-violet-50/40 dark:hover:bg-white/[0.04] ${
                        checked ? 'bg-violet-50/30 dark:bg-violet-500/5' : ''
                      }`}
                    >
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(c.id)}
                          aria-label={`Select ${c.name} for comparison`}
                          className="h-4 w-4 rounded accent-violet-600"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <ScoreRing score={c.totalScore} size={42} strokeWidth={4} />
                          <span className="hidden text-[11px] font-semibold text-slate-500 2xl:inline">{c.verdict}</span>
                        </div>
                      </td>
                      <td className="max-w-[230px] px-3 py-3">
                        <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {c.currentTitle} @ <span className="font-semibold text-violet-600 dark:text-cyan-300">{c.currentCompany}</span>
                        </p>
                        <span className="mt-0.5 inline-block text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                          {c.stabilityAnalysis?.label} • {c.stabilityAnalysis?.averageTenureLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {c.yearsExperience} yrs
                      </td>
                      <td className="hidden px-3 py-3 lg:table-cell">
                        <div className="flex max-w-[180px] flex-wrap gap-1">
                          {c.matchedSkills.slice(0, 2).map((s) => (
                            <span key={s} className="chip bg-emerald-50 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                              {s}
                            </span>
                          ))}
                          {c.matchedSkills.length > 2 && (
                            <span className="text-[10px] text-slate-400">+{c.matchedSkills.length - 2}</span>
                          )}
                        </div>
                      </td>
                      <td className="hidden whitespace-nowrap px-3 py-3 md:table-cell">
                        <div className="flex max-w-[160px] flex-wrap gap-1">
                          {criticalCount > 0 ? (
                            <span className="chip bg-rose-100 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                              {criticalCount} Critical
                            </span>
                          ) : modCount > 0 ? (
                            <span className="chip bg-amber-100 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                              {modCount} Trainable
                            </span>
                          ) : c.missingSkills.length > 0 ? (
                            <span className="chip bg-slate-100 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Minor only
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-emerald-600">Full match</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={c.stage}
                          onChange={(e) => updateCandidateStage(c.id, e.target.value as PipelineStage)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold capitalize text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {PIPELINE_COLUMNS.map((col) => (
                            <option key={col.id} value={col.id}>
                              {col.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadCandidateScorecardPDF(c, activeJob);
                              showToast(`Downloaded ${c.name}'s Scorecard PDF`);
                            }}
                            title="Download Scorecard PDF"
                            aria-label={`Download ${c.name} scorecard PDF`}
                            className="btn-ghost p-1.5 text-slate-500 hover:text-violet-600"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCandidate(c);
                            }}
                            className="btn-ghost px-2.5 py-1.5 text-xs text-violet-600 dark:text-cyan-400"
                          >
                            Evaluate
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <p className="p-8 text-center text-xs text-slate-400">No candidates match your active filters.</p>
          )}
        </div>
      ) : (
        /* Kanban Pipeline with real HTML5 drag-and-drop */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_COLUMNS.map((col) => {
            const colItems = filtered.filter((c) => c.stage === col.id);
            const isOver = dragOverStage === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(col.id);
                }}
                onDragLeave={() => setDragOverStage((curr) => (curr === col.id ? null : curr))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || draggedId;
                  setDragOverStage(null);
                  setDraggedId(null);
                  if (id) {
                    const target = activeJob.candidates.find((x) => x.id === id);
                    if (target && target.stage !== col.id) {
                      updateCandidateStage(id, col.id);
                      showToast(`Moved ${target.name} to ${col.label}`);
                    }
                  }
                }}
                className={`flex w-72 shrink-0 flex-col rounded-2xl border p-3 transition-all ${
                  isOver
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/10'
                    : 'border-slate-200/80 bg-slate-50/70 dark:border-white/[0.08] dark:bg-white/[0.03]'
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.color}`} />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{col.label}</span>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-500 shadow-sm dark:bg-slate-800">
                    {colItems.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-[11px] text-slate-400 dark:border-white/10">
                      Drop candidate here
                    </div>
                  ) : (
                    colItems.map((rawC) => {
                      const c = enrichCandidateInsights(rawC, activeJob.jdAnalysis);
                      const criticalCount = (c.missingSkillAnalysis || []).filter((g) => g.severity === 'Critical').length;
                      const modCount = (c.missingSkillAnalysis || []).filter((g) => g.severity === 'Moderate').length;
                      return (
                      <div
                        key={c.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedId(c.id);
                          e.dataTransfer.setData('text/plain', c.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverStage(null);
                        }}
                        onClick={() => onSelectCandidate(c)}
                        className={`card-hover cursor-grab space-y-2 p-3.5 active:cursor-grabbing ${
                          draggedId === c.id ? 'opacity-45' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                            <p className="truncate text-[11px] text-slate-500">
                              {c.currentTitle} @ {c.currentCompany}
                            </p>
                          </div>
                          <ScoreRing score={c.totalScore} size={42} strokeWidth={4} />
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {c.matchedSkills.slice(0, 2).map((s) => (
                            <span key={s} className="chip bg-emerald-50 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                              {s}
                            </span>
                          ))}
                          {criticalCount > 0 ? (
                            <span className="chip bg-rose-100 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                              {criticalCount} Critical
                            </span>
                          ) : modCount > 0 ? (
                            <span className="chip bg-amber-100 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                              {modCount} Trainable
                            </span>
                          ) : c.missingSkills.length > 0 ? (
                            <span className="chip bg-slate-100 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              Minor only
                            </span>
                          ) : null}
                        </div>
                        <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={c.stage}
                            onChange={(e) => updateCandidateStage(c.id, e.target.value as PipelineStage)}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            {PIPELINE_COLUMNS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                Move to: {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {compareOpen && (
        <CompareModal candidates={selectedCandidates} onClose={() => setCompareOpen(false)} />
      )}
    </div>
  );
}
