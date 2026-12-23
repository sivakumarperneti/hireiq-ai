import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { generateSecureSyncKey } from '../services/cloudSync';
import { useHiring } from '../store/useHiringStore';
import { copyToClipboard, downloadFile } from '../utils/exportUtils';

export function CloudSyncModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    jobs,
    syncKey,
    autoSync,
    syncStatus,
    syncMessage,
    lastSyncedAt,
    cloudBound,
    setAutoSync,
    connectAndSync,
    syncNow,
    pullNow,
    disconnectCloudSync,
    refreshCloudHealth,
    importWorkspaceJSON,
    showToast,
  } = useHiring();

  const [draftKey, setDraftKey] = useState(syncKey);
  const [showKey, setShowKey] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const busy = syncStatus === 'syncing' || syncStatus === 'checking';

  const handleExportAll = () => {
    downloadFile(JSON.stringify(jobs, null, 2), `hireiq-workspace-backup.json`, 'application/json;charset=utf-8;');
    showToast(`Exported ${jobs.length} requisition(s) as backup JSON`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    importWorkspaceJSON(text);
    e.target.value = '';
  };

  const statusBadge = () => {
    if (syncStatus === 'synced') {
      return (
        <span className="chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" /> Synced to Cloudflare D1
        </span>
      );
    }
    if (syncStatus === 'syncing' || syncStatus === 'checking') {
      return (
        <span className="chip bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Syncing...
        </span>
      );
    }
    if (syncStatus === 'needs-setup' || cloudBound === false) {
      return (
        <span className="chip bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          <AlertCircle className="h-3.5 w-3.5" /> D1 Binding Pending
        </span>
      );
    }
    if (syncStatus === 'error') {
      return (
        <span className="chip bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
          <AlertCircle className="h-3.5 w-3.5" /> Sync Error
        </span>
      );
    }
    return (
      <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <CloudOff className="h-3.5 w-3.5" /> Local Only
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0f172a]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-md">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Cloudflare D1 Cross-Device Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Keep your JDs, Booleans &amp; screened resumes synced across every laptop.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close cloud sync modal">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
            {statusBadge()}
            <div className="flex items-center gap-2">
              {lastSyncedAt && (
                <span className="text-[11px] tabular-nums text-slate-400">
                  Last: {new Date(lastSyncedAt).toLocaleTimeString()}
                </span>
              )}
              <button onClick={() => void refreshCloudHealth()} className="btn-ghost px-2 py-1 text-xs" title="Check D1 health">
                <RefreshCw className="h-3.5 w-3.5" /> Check
              </button>
            </div>
          </div>

          {syncMessage && (
            <p className="rounded-xl bg-indigo-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-200">
              {syncMessage}
            </p>
          )}

          {/* Setup hint when D1 binding isn't attached yet */}
          {cloudBound === false && (
            <div className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 text-xs text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-bold">One-time Cloudflare D1 setup (takes 60 seconds):</p>
              <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
                <li>
                  Open Cloudflare Dashboard → <strong>Storage &amp; Databases → D1 SQL Database → Create</strong> (name: <code>hireiq-db</code>).
                </li>
                <li>
                  Go to <strong>Workers &amp; Pages → hireiq-ai → Settings → Bindings → Add → D1 database</strong>.
                </li>
                <li>
                  Set Variable name to <strong><code>DB</code></strong>, select <strong><code>hireiq-db</code></strong>, Save &amp; Redeploy.
                </li>
              </ol>
              <p className="text-[11px] opacity-80">Tables auto-create on the first sync — no SQL commands needed!</p>
            </div>
          )}

          {/* Workspace Sync Key */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
                Workspace Sync Key (use the same key on every laptop)
              </label>
              <button
                type="button"
                onClick={() => {
                  const gen = generateSecureSyncKey();
                  setDraftKey(gen);
                  setShowKey(true);
                  showToast('Generated secure Sync Key — copy & save it!');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <Sparkles className="h-3 w-3" /> Generate Key
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="Enter a private key (min 6 chars), e.g. HIQ-XXXX-XXXX-XXXX"
                  className="input-field pr-10 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle key visibility"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!draftKey) return;
                  await copyToClipboard(draftKey);
                  showToast('Sync Key copied!');
                }}
                className="btn-secondary shrink-0 px-3"
                aria-label="Copy Sync Key"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span>Auto-sync changes across devices (debounced 1.5s)</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void connectAndSync(draftKey)}
              disabled={busy || draftKey.trim().length < 6}
              className="btn-primary text-xs"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Cloud className="h-3.5 w-3.5" />}
              {syncKey ? 'Save & Sync Now' : 'Connect & Sync'}
            </button>
            {syncKey && (
              <>
                <button onClick={() => void pullNow()} disabled={busy} className="btn-secondary text-xs">
                  <RefreshCw className="h-3.5 w-3.5" /> Pull Latest
                </button>
                <button onClick={() => void syncNow()} disabled={busy} className="btn-secondary text-xs">
                  Push &amp; Merge
                </button>
                <button onClick={disconnectCloudSync} className="btn-ghost text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                  Disconnect
                </button>
              </>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-[11px] text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Private by Design:</strong> Your Sync Key is hashed with SHA-256 on the edge — the raw key is never stored in D1. Your AI API keys stay strictly on each device.
            </span>
          </div>

          {/* Instant Manual Backup / Restore */}
          <div className="border-t border-slate-200/70 pt-4 dark:border-white/[0.08]">
            <p className="label-xs mb-2">Full Workspace Backup / Transfer (JSON)</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={handleExportAll} className="btn-secondary text-xs">
                <Download className="h-3.5 w-3.5" /> Export All ({jobs.length})
              </button>
              <button onClick={() => fileRef.current?.click()} className="btn-secondary text-xs">
                <Upload className="h-3.5 w-3.5" /> Import &amp; Merge JSON
              </button>
              <input ref={fileRef} type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
