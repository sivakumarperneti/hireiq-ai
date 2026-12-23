import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Cloud,
  ExternalLink,
  Link2,
  Loader2,
  MessageSquare,
  Plug,
  Send,
  ShieldCheck,
  Sparkles,
  Webhook,
  X,
} from 'lucide-react';
import { useHiring } from '../store/useHiringStore';
import { IntegrationSettings, loadIntegrations, saveIntegrations } from '../utils/integrations';

interface IntegrationsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenCloudSync: () => void;
  onOpenAISettings: () => void;
}

export function IntegrationsModal({ open, onClose, onOpenCloudSync, onOpenAISettings }: IntegrationsModalProps) {
  const { syncStatus, aiConfig, showToast } = useHiring();
  const [settings, setSettings] = useState<IntegrationSettings>(() => loadIntegrations());
  const [testingKey, setTestingKey] = useState<string | null>(null);

  if (!open) return null;

  const update = <K extends keyof IntegrationSettings>(key: K, value: IntegrationSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    saveIntegrations(settings);
    showToast('Integrations & workflow preferences saved');
    onClose();
  };

  const testWebhook = async (key: 'slack' | 'teams' | 'ats', url: string) => {
    if (!url.trim()) {
      showToast('Paste a webhook URL first.', 'error');
      return;
    }
    setTestingKey(key);
    try {
      const res = await fetch(url.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          key === 'ats'
            ? { event: 'hireiq.ping', message: 'Test ping from HireIQ AI' }
            : { text: '✅ HireIQ AI test notification — your hiring channel is connected!' }
        ),
      });
      if (res.ok) showToast(`${key.toUpperCase()} test ping succeeded!`);
      else showToast(`${key.toUpperCase()} returned HTTP ${res.status}`, 'error');
    } catch {
      showToast('Direct browser webhook blocked by CORS or unreachable URL. Use Make/Zapier/n8n webhook URLs for browser POST.', 'error');
    } finally {
      setTestingKey(null);
    }
  };

  const sourcingPortals = [
    { name: 'LinkedIn Recruiter', url: 'https://www.linkedin.com/talent/', tag: 'Sourcing' },
    { name: 'Naukri Resdex', url: 'https://resdex.naukri.com/', tag: 'India #1' },
    { name: 'Foundit (Monster)', url: 'https://recruiter.foundit.in/', tag: 'India' },
    { name: 'Instahyre', url: 'https://www.instahyre.com/recruiters/', tag: 'Tech' },
    { name: 'Indeed India', url: 'https://in.indeed.com/hire', tag: 'Volume' },
    { name: 'Zoho Recruit', url: 'https://www.zoho.com/recruit/', tag: 'ATS' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0f172a]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-600 to-sky-500 text-white shadow-md">
              <Plug className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Integrations &amp; Hiring Ecosystem
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect your AI engine, Cloudflare D1 sync, Calendar scheduling, Slack/Teams &amp; ATS webhooks.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close integrations">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Core Connected Services Grid */}
          <div>
            <p className="label-xs mb-2.5">Core Platform Connections</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => {
                  onClose();
                  onOpenAISettings();
                }}
                className="card-hover flex items-center justify-between p-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">AI Provider (Free / BYOK)</p>
                    <p className="text-xs capitalize text-slate-500">{aiConfig.provider} • {aiConfig.model}</p>
                  </div>
                </div>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </button>

              <button
                onClick={() => {
                  onClose();
                  onOpenCloudSync();
                }}
                className="card-hover flex items-center justify-between p-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                    <Cloud className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">Cloudflare D1 Sync</p>
                    <p className="text-xs capitalize text-slate-500">{syncStatus === 'synced' ? 'Live across devices' : 'Configure sync key / DB'}</p>
                  </div>
                </div>
                <span className={`h-2.5 w-2.5 rounded-full ${syncStatus === 'synced' ? 'bg-emerald-500' : 'bg-amber-400'}`} />
              </button>
            </div>
          </div>

          {/* Interview Calendar Defaults */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Calendar &amp; Outreach Defaults
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Your Name (for invites/emails)</label>
                <input
                  value={settings.recruiterName}
                  onChange={(e) => update('recruiterName', e.target.value)}
                  placeholder="e.g., Shiva Perneti"
                  className="input-field py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Company Name</label>
                <input
                  value={settings.companyName}
                  onChange={(e) => update('companyName', e.target.value)}
                  placeholder="e.g., Acme Technologies"
                  className="input-field py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Default Meeting Platform</label>
                <select
                  value={settings.defaultMeetingPlatform}
                  onChange={(e) => update('defaultMeetingPlatform', e.target.value as IntegrationSettings['defaultMeetingPlatform'])}
                  className="input-field py-2 text-xs"
                >
                  <option>Google Meet</option>
                  <option>Zoom</option>
                  <option>Microsoft Teams</option>
                  <option>Phone Call</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Default Duration (minutes)</label>
                <select
                  value={settings.defaultDurationMin}
                  onChange={(e) => update('defaultDurationMin', Number(e.target.value))}
                  className="input-field py-2 text-xs"
                >
                  <option value={15}>15 min (Quick Intro)</option>
                  <option value={30}>30 min (HR Screen)</option>
                  <option value={45}>45 min (Technical Round)</option>
                  <option value={60}>60 min (Panel / System Design)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Default Video Meeting Link (Optional)</label>
              <input
                value={settings.defaultMeetingLink}
                onChange={(e) => update('defaultMeetingLink', e.target.value)}
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                className="input-field py-2 font-mono text-xs"
              />
            </div>
          </div>

          {/* Webhooks (Slack / MS Teams / Zapier / Make / Zoho Recruit) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Webhook className="h-4 w-4 text-indigo-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Outgoing Webhooks (Slack, Teams, Zapier / Make / Zoho Recruit)
              </h3>
            </div>
            {[
              { id: 'slack' as const, label: 'Slack Incoming Webhook', placeholder: 'https://hooks.slack.com/services/...', val: settings.slackWebhookUrl, field: 'slackWebhookUrl' as const, icon: MessageSquare },
              { id: 'teams' as const, label: 'Microsoft Teams Webhook', placeholder: 'https://outlook.office.com/webhook/...', val: settings.teamsWebhookUrl, field: 'teamsWebhookUrl' as const, icon: MessageSquare },
              { id: 'ats' as const, label: 'Custom ATS / Zapier / n8n Webhook', placeholder: 'https://hooks.zapier.com/hooks/catch/...', val: settings.atsWebhookUrl, field: 'atsWebhookUrl' as const, icon: Link2 },
            ].map((w) => (
              <div key={w.id} className="space-y-1">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <w.icon className="h-3.5 w-3.5 text-slate-400" /> {w.label}
                </label>
                <div className="flex gap-2">
                  <input
                    value={w.val}
                    onChange={(e) => update(w.field, e.target.value)}
                    placeholder={w.placeholder}
                    className="input-field py-2 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void testWebhook(w.id, w.val)}
                    disabled={testingKey === w.id || !w.val.trim()}
                    className="btn-secondary shrink-0 px-3 py-2 text-xs"
                  >
                    {testingKey === w.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Test
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-2.5 text-[11px] text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>Webhook URLs stay privately in your browser&apos;s local storage and trigger only when you click Share.</span>
            </div>
          </div>

          {/* Quick Job Portal Launchpad */}
          <div>
            <p className="label-xs mb-2.5">Sourcing Portals Quick Launch</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {sourcingPortals.map((p) => (
                <a
                  key={p.name}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-white/[0.08] dark:text-slate-200 dark:hover:border-indigo-400/30"
                >
                  <span className="truncate">{p.name}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200/70 bg-slate-50/70 px-6 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} className="btn-primary">Save Integrations</button>
        </div>
      </div>
    </div>
  );
}
