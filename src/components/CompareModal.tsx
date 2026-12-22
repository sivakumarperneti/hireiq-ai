import React from 'react';
import { Award, CheckCircle2, MinusCircle, X, XCircle } from 'lucide-react';
import { Candidate } from '../types/hiring';
import { ScoreRing } from './ScoreRing';

export function CompareModal({
  candidates,
  onClose,
}: {
  candidates: Candidate[];
  onClose: () => void;
}) {
  if (candidates.length === 0) return null;
  const maxScore = Math.max(...candidates.map((c) => c.totalScore));
  const allSkills = Array.from(
    new Set(candidates.flatMap((c) => c.skillEvidence.filter((s) => s.importance === 'must-have').map((s) => s.skill)))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Side-by-Side Candidate Comparison
            </h2>
            <p className="text-xs text-slate-500">Comparing {candidates.length} candidates across 100-point rubric &amp; must-have skills</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-auto p-6">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="w-48 border-b border-slate-200 p-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                  Criteria
                </th>
                {candidates.map((c) => (
                  <th
                    key={c.id}
                    className={`border-b border-slate-200 p-4 text-center align-top dark:border-slate-800 ${
                      c.totalScore === maxScore ? 'rounded-t-xl bg-emerald-50/50 dark:bg-emerald-500/5' : ''
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      {c.totalScore === maxScore && (
                        <span className="chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                          <Award className="h-3 w-3" /> Top Match
                        </span>
                      )}
                      <ScoreRing score={c.totalScore} size={68} strokeWidth={6} />
                      <div>
                        <p className="font-display font-bold text-slate-900 dark:text-white">{c.name}</p>
                        <p className="text-xs font-normal text-slate-500">{c.currentTitle}</p>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              <tr>
                <td className="p-3 text-xs font-semibold text-slate-500">Experience</td>
                {candidates.map((c) => (
                  <td key={c.id} className="p-3 text-center font-semibold text-slate-800 dark:text-slate-200">
                    {c.yearsExperience} years
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 text-xs font-semibold text-slate-500">Location</td>
                {candidates.map((c) => (
                  <td key={c.id} className="p-3 text-center text-xs text-slate-600 dark:text-slate-300">
                    {c.location}
                  </td>
                ))}
              </tr>
              {candidates[0].breakdown.map((b) => (
                <tr key={b.key}>
                  <td className="p-3 text-xs font-semibold text-slate-500">
                    {b.label} <span className="font-normal text-slate-400">(/{b.maxScore})</span>
                  </td>
                  {candidates.map((c) => {
                    const hit = c.breakdown.find((x) => x.key === b.key);
                    const pct = hit ? (hit.score / hit.maxScore) * 100 : 0;
                    return (
                      <td key={c.id} className="p-3 text-center">
                        <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
                          {hit?.score ?? 0}
                        </span>
                        <span className="text-xs text-slate-400">/{hit?.maxScore ?? b.maxScore}</span>
                        <div className="mx-auto mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-brand-500' : 'bg-amber-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
              {allSkills.map((skill) => (
                <tr key={skill}>
                  <td className="p-3 text-xs font-medium text-slate-600 dark:text-slate-300">{skill}</td>
                  {candidates.map((c) => {
                    const ev = c.skillEvidence.find((s) => s.skill === skill);
                    return (
                      <td key={c.id} className="p-3 text-center">
                        {ev?.status === 'met' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" /> Met
                          </span>
                        ) : ev?.status === 'partial' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            <MinusCircle className="h-4 w-4" /> Adjacent
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500">
                            <XCircle className="h-4 w-4" /> Missing
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
