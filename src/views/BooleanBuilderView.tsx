import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { expandBooleanWithAI } from '../services/aiService';
import { useHiring } from '../store/useHiringStore';
import { BooleanPlatform, BooleanStrictness } from '../types/hiring';
import { copyToClipboard } from '../utils/exportUtils';
import { generateBooleanString } from '../utils/localAI';

const PLATFORMS: { id: BooleanPlatform; label: string; badge: string; tip: string }[] = [
  { id: 'linkedin', label: 'LinkedIn Recruiter', badge: 'Primary', tip: 'Paste directly into the Keywords or Boolean field in LinkedIn Recruiter / Sales Navigator.' },
  { id: 'xray-linkedin', label: 'Google X-Ray (LinkedIn)', badge: 'Free Hack', tip: 'Run on Google to bypass LinkedIn commercial search limits and discover public profiles.' },
  { id: 'xray-github', label: 'Google X-Ray (GitHub)', badge: 'Engineers', tip: 'Surfaces real builders, repositories, and open-source contributors matching your stack.' },
  { id: 'indeed', label: 'Indeed Resume', badge: 'Volume', tip: 'Optimized syntax with title: prefix and minus exclusions for Indeed Resume Search.' },
  { id: 'dice-naukri', label: 'Dice / Naukri / ATS', badge: 'Boolean', tip: 'Clean AND/OR/NOT boolean string compatible with most job boards and Zoho Recruit.' },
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
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className={`chip ${chipClass}`}>
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="rounded-full p-0.5 opacity-60 hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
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
  const { activeJob, updateBooleanConfig, syncBooleanFromJD, aiConfig, showToast } = useHiring();
  const [platform, setPlatform] = useState<BooleanPlatform>('linkedin');
  const [expanding, setExpanding] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cfg = activeJob.booleanConfig;
  const activeString = useMemo(() => generateBooleanString(cfg, platform), [cfg, platform]);
  const allStrings = useMemo(
    () =>
      PLATFORMS.map((p) => ({
        ...p,
        query: generateBooleanString(cfg, p.id),
      })),
    [cfg]
  );

  const handleCopy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setCopiedKey(key);
    showToast('Boolean string copied to clipboard!');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleExpandAI = async () => {
    setExpanding(true);
    try {
      const expanded = await expandBooleanWithAI(cfg, activeJob.title, aiConfig);
      updateBooleanConfig({
        titles: expanded.titles,
        mustHave: expanded.mustHave,
        optionalSkills: expanded.optionalSkills,
        exclude: expanded.exclude,
      });
      showToast(`Expanded titles, synonyms & exclusions via ${expanded.meta.providerLabel}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Expansion failed', 'error');
    } finally {
      setExpanding(false);
    }
  };

  const launchUrl = (p: BooleanPlatform, query: string) => {
    const encoded = encodeURIComponent(query);
    if (p === 'xray-linkedin' || p === 'xray-github') return `https://www.google.com/search?q=${encoded}`;
    if (p === 'linkedin') return `https://www.linkedin.com/search/results/people/?keywords=${encoded}`;
    if (p === 'indeed') return `https://resumes.indeed.com/search?q=${encoded}`;
    return `https://www.google.com/search?q=${encoded}`;
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Left Interactive Builder */}
      <div className="card space-y-5 p-5 xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Visual Boolean Composer
            </h2>
            <p className="text-xs text-slate-500">Synced live with your JD &amp; sourcing controls</p>
          </div>
          <div className="flex gap-1.5">
            <button onClick={syncBooleanFromJD} className="btn-ghost px-2.5 py-1.5 text-xs" title="Sync from JD analysis">
              <RefreshCw className="h-3.5 w-3.5" /> Sync JD
            </button>
            <button onClick={handleExpandAI} disabled={expanding} className="btn-primary px-2.5 py-1.5 text-xs">
              {expanding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              AI Expand
            </button>
          </div>
        </div>

        {/* Strictness Segmented Control */}
        <div>
          <span className="label-xs mb-2 block">Precision vs Reach</span>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            {(
              [
                { id: 'strict', label: 'Strict', sub: 'All must-haves' },
                { id: 'balanced', label: 'Balanced', sub: 'Recommended' },
                { id: 'broad', label: 'Broad', sub: 'Max talent pool' },
              ] as { id: BooleanStrictness; label: string; sub: string }[]
            ).map((s) => (
              <button
                key={s.id}
                onClick={() => updateBooleanConfig({ strictness: s.id })}
                className={`rounded-lg py-2 text-center transition-all ${
                  cfg.strictness === s.id
                    ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-800 dark:text-brand-300'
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
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800">
            <input
              type="checkbox"
              checked={cfg.includeSynonyms}
              onChange={(e) => updateBooleanConfig({ includeSynonyms: e.target.checked })}
              className="h-4 w-4 rounded accent-brand-600"
            />
            <span className="font-medium text-slate-700 dark:text-slate-300">Auto-expand synonyms</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800">
            <input
              type="checkbox"
              checked={cfg.openToWorkBoost}
              onChange={(e) => updateBooleanConfig({ openToWorkBoost: e.target.checked })}
              className="h-4 w-4 rounded accent-brand-600"
            />
            <span className="font-medium text-slate-700 dark:text-slate-300">&quot;Open to work&quot; boost</span>
          </label>
        </div>

        <ChipEditor
          label="Job Titles (OR)"
          values={cfg.titles}
          onChange={(titles) => updateBooleanConfig({ titles })}
          placeholder="Add title (e.g. Staff Engineer) & Enter"
          chipClass="bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
        />
        <ChipEditor
          label="Must-Have Skills (AND)"
          values={cfg.mustHave}
          onChange={(mustHave) => updateBooleanConfig({ mustHave })}
          placeholder="Add required skill & Enter"
          chipClass="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
        />
        <ChipEditor
          label="Nice-to-Have / Optional (OR)"
          values={cfg.optionalSkills}
          onChange={(optionalSkills) => updateBooleanConfig({ optionalSkills })}
          placeholder="Add bonus skill & Enter"
          chipClass="bg-sky-50 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
        />
        <ChipEditor
          label="Locations (OR)"
          values={cfg.locations}
          onChange={(locations) => updateBooleanConfig({ locations })}
          placeholder="e.g. Austin, Remote, London"
          chipClass="bg-violet-50 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
        />
        <ChipEditor
          label="Exclude Terms (NOT)"
          values={cfg.exclude}
          onChange={(exclude) => updateBooleanConfig({ exclude })}
          placeholder="e.g. intern, agency, junior"
          chipClass="bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
        />
      </div>

      {/* Right Generated Output */}
      <div className="space-y-4 xl:col-span-7">
        {/* Featured Active String */}
        <div className="card p-5">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PLATFORMS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPlatform(p.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  platform === p.id
                    ? 'bg-slate-900 text-white dark:bg-brand-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100 dark:border-slate-700">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                <Search className="h-3 w-3" /> {PLATFORMS.find((p) => p.id === platform)?.label} • {cfg.strictness}
              </span>
              <span className="font-mono text-[10px] text-slate-400">{activeString.length} chars</span>
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-indigo-100">
              {activeString}
            </pre>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {PLATFORMS.find((p) => p.id === platform)?.tip}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => handleCopy(activeString, platform)} className="btn-secondary text-xs">
                {copiedKey === platform ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === platform ? 'Copied!' : 'Copy String'}
              </button>
              <a
                href={launchUrl(platform, activeString)}
                target="_blank"
                rel="noreferrer"
                className="btn-primary text-xs"
              >
                Launch Search <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* All Platform Strings Pack */}
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Complete Multi-Channel Sourcing Pack
            </h3>
            <span className="text-[11px] text-slate-400">Copy any channel in 1 click</span>
          </div>
          <div className="space-y-3">
            {allStrings.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</span>
                    <span className="chip bg-slate-100 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {item.badge}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCopy(item.query, `all_${item.id}`)}
                      className="btn-ghost px-2 py-1 text-xs"
                    >
                      {copiedKey === `all_${item.id}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy
                    </button>
                    <a
                      href={launchUrl(item.id, item.query)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-ghost px-2 py-1 text-xs text-brand-600 dark:text-brand-400"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <p className="break-words rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] leading-relaxed text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                  {item.query}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
