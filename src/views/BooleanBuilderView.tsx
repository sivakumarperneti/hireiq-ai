import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Filter,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { generateAIBooleanPack } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { BooleanPlatform, BooleanStrictness } from '../types/hiring';
import { copyToClipboard } from '../utils/exportUtils';
import { generateBooleanString, lintBooleanString, sanitizeAndRepairBoolean } from '../utils/localAI';

const PLATFORMS: { id: BooleanPlatform; label: string; badge: string; tip: string }[] = [
  { id: 'linkedin', label: 'LinkedIn Recruiter', badge: 'Primary', tip: 'Pure title & skills Boolean (no location/exp/CTC). Set those filters in LinkedIn Recruiter sidebar.' },
  { id: 'linkedin-special', label: 'LinkedIn Special', badge: 'Power', tip: 'Passive-builder power search targeting ownership terms ("built", "owned", "led") while filtering out recruiters/agencies.' },
  { id: 'naukri', label: 'Naukri Resdex', badge: 'India #1', tip: 'Pure skills Resdex Boolean (no location, experience, CTC, notice, "&", or site:). Set those in Resdex filters!' },
  { id: 'xray-linkedin', label: 'Google X-Ray (LinkedIn)', badge: 'X-Ray', tip: 'Run on Google to bypass commercial search limits and surface public linkedin.com/in/ profiles.' },
  { id: 'xray-github', label: 'Google X-Ray (GitHub)', badge: 'Tech', tip: 'Surfaces real builders, repositories, and open-source contributors matching your core stack.' },
  { id: 'indeed', label: 'Indeed India', badge: 'Volume', tip: 'Optimized title:(...) Boolean with minus exclusions. Apply location/exp filters inside Indeed.' },
];

function ChipEditor({
  label,
  values,
  onChange,
  placeholder,
  chipClass,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  chipClass: string;
}) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!values.some((v) => v.toLowerCase() === clean.toLowerCase())) {
      onChange([...values, clean]);
    }
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="label-xs">{label}</span>
        <span className="text-[10px] text-slate-400">{values.length} terms</span>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span key={v} className={`chip ${chipClass}`}>
              {v}
              <button
                type="button"
                onClick={() => onChange(values.filter((x) => x !== v))}
                className="rounded-full p-0.5 opacity-60 hover:opacity-100"
                aria-label={`Remove ${v}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="input-field py-2 text-xs"
        />
        <button type="button" onClick={add} className="btn-secondary shrink-0 px-3 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>
    </div>
  );
}

export function BooleanBuilderView() {
  const { activeJob, updateBooleanConfig, syncBooleanFromJD, aiConfig, setActiveTab, showToast } = useHiring();
  const [platform, setPlatform] = useState<BooleanPlatform>('linkedin');
  const [generating, setGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cfg = activeJob.booleanConfig;
  const jd = activeJob.jdAnalysis;
  const activeString = useMemo(() => generateBooleanString(cfg, platform), [cfg, platform]);
  const activeWarnings = useMemo(() => lintBooleanString(activeString, platform), [activeString, platform]);
  const isAIOverride = Boolean(cfg.aiGeneratedStrings?.[platform]);
  const isXray = platform === 'xray-linkedin' || platform === 'xray-github';

  const allStrings = useMemo(
    () =>
      PLATFORMS.map((p) => {
        const query = generateBooleanString(cfg, p.id);
        return { ...p, query, warnings: lintBooleanString(query, p.id) };
      }),
    [cfg]
  );

  const updateChips = (patch: Partial<typeof cfg>) => {
    updateBooleanConfig({ ...patch, aiGeneratedStrings: {}, aiNotes: undefined });
  };

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    await copyToClipboard(text);
    setCopiedKey(key);
    showToast('Boolean string copied!');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCraftWithAI = async () => {
    if (!jd && cfg.titles.length === 0 && cfg.mustHave.length === 0) {
      showToast('Analyze a JD or add at least one title/skill first.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const pack = await generateAIBooleanPack(cfg, jd, activeJob.title, aiConfig);
      updateBooleanConfig({
        titles: pack.titles,
        mustHave: pack.mustHave,
        optionalSkills: pack.optionalSkills,
        exclude: pack.exclude,
        aiGeneratedStrings: pack.aiGeneratedStrings,
        aiNotes: pack.aiNotes,
      });
      showToast(`AI crafted 6 syntax-verified Booleans via ${pack.meta.providerLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI Boolean generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const launchUrl = (p: BooleanPlatform, query: string) => {
    const encoded = encodeURIComponent(query);
    if (p === 'xray-linkedin' || p === 'xray-github') return `https://www.google.com/search?q=${encoded}`;
    if (p === 'linkedin' || p === 'linkedin-special') return `https://www.linkedin.com/search/results/people/?keywords=${encoded}`;
    if (p === 'naukri') return `https://resdex.naukri.com/v3/search`;
    if (p === 'indeed') return `https://in.indeed.com/jobs?q=${encoded}`;
    return `https://www.google.com/search?q=${encoded}`;
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Left Interactive Builder */}
      <div className="card space-y-5 p-5 xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              AI Boolean Composer
            </h2>
            <p className="text-xs text-slate-500">Pure skills &amp; titles — zero filter pollution</p>
          </div>
          <div className="flex gap-1.5">
            <button onClick={syncBooleanFromJD} className="btn-ghost px-2.5 py-1.5 text-xs" title="Sync from analyzed JD">
              <RefreshCw className="h-3.5 w-3.5" /> Sync JD
            </button>
            <button onClick={handleCraftWithAI} disabled={generating} className="btn-primary px-3 py-1.5 text-xs">
              {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {generating ? 'Crafting...' : 'AI Craft Boolean'}
            </button>
          </div>
        </div>

        {/* Strictness */}
        <div>
          <span className="label-xs mb-2 block">Precision vs Reach</span>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            {(
              [
                { id: 'strict', label: 'Strict', sub: 'All must-haves' },
                { id: 'balanced', label: 'Balanced', sub: 'Recommended' },
                { id: 'broad', label: 'Broad', sub: 'Max recall' },
              ] as { id: BooleanStrictness; label: string; sub: string }[]
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => updateChips({ strictness: s.id })}
                className={`rounded-lg py-2 text-center transition-all ${
                  cfg.strictness === s.id
                    ? 'bg-white text-violet-700 shadow-sm dark:bg-slate-800 dark:text-cyan-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <p className="text-xs font-bold">{s.label}</p>
                <p className="text-[10px] opacity-75">{s.sub}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="grid gap-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-violet-200/70 p-2.5 text-xs dark:border-white/[0.1]">
            <input
              type="checkbox"
              checked={cfg.includeSynonyms}
              onChange={(e) => updateChips({ includeSynonyms: e.target.checked })}
              className="h-4 w-4 rounded accent-violet-600"
            />
            <span className="font-medium text-slate-700 dark:text-slate-300">Auto-expand skill synonyms &amp; aliases</span>
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-violet-200/70 p-2.5 text-xs dark:border-white/[0.1]">
              <input
                type="checkbox"
                checked={cfg.openToWorkBoost}
                onChange={(e) => updateChips({ openToWorkBoost: e.target.checked })}
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span className="font-medium text-slate-700 dark:text-slate-300">&quot;Open to work&quot;</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-violet-200/70 p-2.5 text-xs dark:border-white/[0.1]">
              <input
                type="checkbox"
                checked={Boolean(cfg.includeLocationInXray)}
                onChange={(e) => updateChips({ includeLocationInXray: e.target.checked })}
                className="h-4 w-4 rounded accent-cyan-600"
              />
              <span className="font-medium text-slate-700 dark:text-slate-300">Location (X-Ray only)</span>
            </label>
          </div>
        </div>

        <ChipEditor
          label="Job Titles (OR)"
          values={cfg.titles}
          onChange={(titles) => updateChips({ titles })}
          placeholder="Add job title & press Enter"
          chipClass="bg-violet-50 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
        />
        <ChipEditor
          label="Must-Have Skills (AND)"
          values={cfg.mustHave}
          onChange={(mustHave) => updateChips({ mustHave })}
          placeholder="Add required skill & Enter"
          chipClass="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
        />
        <ChipEditor
          label="Nice-to-Have / Optional (OR)"
          values={cfg.optionalSkills}
          onChange={(optionalSkills) => updateChips({ optionalSkills })}
          placeholder="Add optional skill & Enter"
          chipClass="bg-cyan-50 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300"
        />
        <ChipEditor
          label="Exclude Terms (NOT)"
          values={cfg.exclude}
          onChange={(exclude) => updateChips({ exclude })}
          placeholder="e.g. intern, fresher, agency"
          chipClass="bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
        />
        <ChipEditor
          label="Locations (used in X-Ray & Separate Filters Guide)"
          values={cfg.locations}
          onChange={(locations) => updateChips({ locations })}
          placeholder="e.g. Bengaluru, Hyderabad"
          chipClass="bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
        />
      </div>

      {/* Right Generated Output */}
      <div className="space-y-4 xl:col-span-7">
        <div className="card p-5">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPlatform(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  platform === p.id
                    ? 'bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.1]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {!activeString ? (
            <div className="bg-ai-grid flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/80 p-8 text-center dark:border-white/10">
              <img
                src={`${import.meta.env.BASE_URL}images/empty-talent-ai.jpg`}
                alt=""
                aria-hidden="true"
                className="mb-2 h-28 w-28 rounded-2xl object-cover opacity-80 mix-blend-multiply dark:invert dark:hue-rotate-180 dark:mix-blend-screen dark:opacity-75"
              />
              <p className="mt-1 font-display text-sm font-bold text-slate-800 dark:text-white">No Boolean Filters Yet</p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Analyze a JD in <strong>JD Analyzer</strong> to auto-fill everything, or add titles &amp; skills on the left and click <strong>AI Craft Boolean</strong>.
              </p>
              <button onClick={() => setActiveTab('jd-analyzer')} className="btn-secondary mt-3 text-xs">
                Go to JD Analyzer
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-cyan-500/20 bg-[#070d1f] p-4 text-slate-100">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      <Search className="h-3 w-3" /> {PLATFORMS.find((p) => p.id === platform)?.label} • {cfg.strictness}
                    </span>
                    {isAIOverride && (
                      <span className="rounded bg-fuchsia-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase text-pink-200">
                        AI Tuned
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const repaired = sanitizeAndRepairBoolean(activeString, platform);
                        updateBooleanConfig({ aiGeneratedStrings: { ...cfg.aiGeneratedStrings, [platform]: repaired } });
                        showToast('Syntax verified, "&" cleaned & parentheses balanced!');
                      }}
                      className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/30"
                      title="Auto-fix quotes, remove '&', uppercase AND/OR/NOT, and balance parentheses"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Auto-Fix Syntax
                    </button>
                    {isAIOverride && (
                      <button
                        onClick={() => updateBooleanConfig({ aiGeneratedStrings: { ...cfg.aiGeneratedStrings, [platform]: undefined } })}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </button>
                    )}
                    <span className="font-mono text-[10px] tabular-nums text-slate-400">{activeString.length} chars</span>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={activeString}
                  onChange={(e) =>
                    updateBooleanConfig({
                      aiGeneratedStrings: { ...cfg.aiGeneratedStrings, [platform]: e.target.value },
                    })
                  }
                  className="w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-indigo-100 focus:outline-none"
                />
              </div>

              {/* Syntax Linter */}
              <div className="mt-2.5">
                {activeWarnings.length === 0 ? (
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Clean Boolean syntax — no &quot;&amp;&quot;, balanced quotes &amp; parentheses
                  </p>
                ) : (
                  <div className="space-y-1">
                    {activeWarnings.map((w, i) => (
                      <p key={i} className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {w}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Separate Platform Filters Guide (for Naukri Resdex, LinkedIn, Indeed) */}
              {!isXray && jd && (
                <div className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-500/20 dark:bg-amber-500/10">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    <Filter className="h-3.5 w-3.5" /> Set Separately in {platform === 'naukri' ? 'Naukri Resdex' : 'Platform'} Filter Dropdowns (Kept Out of Boolean)
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="chip bg-white/90 text-slate-700 ring-1 ring-amber-200/70 dark:bg-black/30 dark:text-slate-200 dark:ring-amber-400/20">
                      Experience: <strong>{jd.experienceMin}–{jd.experienceMax} yrs</strong>
                    </span>
                    {jd.location !== 'Not specified' && (
                      <span className="chip bg-white/90 text-slate-700 ring-1 ring-amber-200/70 dark:bg-black/30 dark:text-slate-200 dark:ring-amber-400/20">
                        Location: <strong>{jd.location}</strong>
                      </span>
                    )}
                    <span className="chip bg-white/90 text-slate-700 ring-1 ring-amber-200/70 dark:bg-black/30 dark:text-slate-200 dark:ring-amber-400/20">
                      CTC: <strong>{jd.ctcRange}</strong>
                    </span>
                    {jd.noticePeriodPreference !== 'Not specified' && (
                      <span className="chip bg-white/90 text-slate-700 ring-1 ring-amber-200/70 dark:bg-black/30 dark:text-slate-200 dark:ring-amber-400/20">
                        Notice: <strong>{jd.noticePeriodPreference}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {cfg.aiNotes && (
                <div className="mt-2.5 rounded-lg bg-violet-50/70 px-3 py-2 text-[11px] text-violet-800 dark:bg-violet-500/10 dark:text-violet-200">
                  <strong>AI Sourcer Note:</strong> {cfg.aiNotes}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {PLATFORMS.find((p) => p.id === platform)?.tip}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => handleCopy(activeString, platform)} className="btn-secondary text-xs">
                    {copiedKey === platform ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === platform ? 'Copied!' : 'Copy String'}
                  </button>
                  <a href={launchUrl(platform, activeString)} target="_blank" rel="noreferrer" className="btn-primary text-xs">
                    Launch Search <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button onClick={() => setActiveTab('resume-screener')} className="btn-secondary text-xs">
                    Next: Screen Resumes <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* All Channel Pack */}
        {allStrings.some((s) => s.query) && (
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Complete Multi-Channel Sourcing Pack
              </h3>
              <span className="text-[11px] text-slate-400">6 precision channels</span>
            </div>
            <div className="space-y-3">
              {allStrings.map((item) => (
                <div key={item.id} className="rounded-xl border border-violet-200/60 p-3.5 dark:border-white/[0.08]">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</span>
                      <span className="chip bg-cyan-50 py-0.5 text-[10px] text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300">
                        {item.badge}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => handleCopy(item.query, `all_${item.id}`)} className="btn-ghost px-2 py-1 text-xs">
                        {copiedKey === `all_${item.id}` ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        Copy
                      </button>
                      <a href={launchUrl(item.id, item.query)} target="_blank" rel="noreferrer" className="btn-ghost px-2 py-1 text-xs text-cyan-600 dark:text-cyan-400">
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  <p className="break-words rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] leading-relaxed text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                    {item.query}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
