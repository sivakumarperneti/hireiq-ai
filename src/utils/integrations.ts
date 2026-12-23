import { Candidate, JobRequisition } from '../types/hiring';

export interface IntegrationSettings {
  slackWebhookUrl: string;
  teamsWebhookUrl: string;
  atsWebhookUrl: string;
  defaultMeetingPlatform: 'Google Meet' | 'Zoom' | 'Microsoft Teams' | 'Phone Call';
  defaultMeetingLink: string;
  defaultDurationMin: number;
  recruiterName: string;
  companyName: string;
}

export const DEFAULT_INTEGRATIONS: IntegrationSettings = {
  slackWebhookUrl: '',
  teamsWebhookUrl: '',
  atsWebhookUrl: '',
  defaultMeetingPlatform: 'Google Meet',
  defaultMeetingLink: '',
  defaultDurationMin: 45,
  recruiterName: '',
  companyName: '',
};

const STORAGE_KEY_INTEGRATIONS = 'hireiq_integrations_v1';

export function loadIntegrations(): IntegrationSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_INTEGRATIONS);
    if (!raw) return { ...DEFAULT_INTEGRATIONS };
    return { ...DEFAULT_INTEGRATIONS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_INTEGRATIONS };
  }
}

export function saveIntegrations(next: IntegrationSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_INTEGRATIONS, JSON.stringify(next));
  } catch {
    // ignore
  }
}

/** Formats phone digits safely for WhatsApp (defaults to +91 for 10-digit Indian numbers). */
export function buildWhatsAppUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const intl = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
  const cleanTo = to.trim();
  return `mailto:${encodeURIComponent(cleanTo)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function extractSubjectAndBody(draftText: string, fallbackSubject: string): { subject: string; body: string } {
  const lines = draftText.split('\n');
  let subject = fallbackSubject;
  const bodyLines: string[] = [];

  for (const line of lines) {
    const subMatch = line.match(/^\*{0,2}Subject:\*{0,2}\s*(.+)$/i);
    if (subMatch && subject === fallbackSubject) {
      subject = subMatch[1].replace(/\*\*/g, '').trim();
      continue;
    }
    if (/^###\s/.test(line.trim())) continue;
    bodyLines.push(line.replace(/\*\*/g, '').replace(/`/g, ''));
  }

  return {
    subject,
    body: bodyLines.join('\n').trim(),
  };
}

function toICSDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export interface InterviewEventInput {
  title: string;
  start: Date;
  durationMin: number;
  location: string;
  description: string;
  attendeeEmail?: string;
}

export function buildGoogleCalendarUrl(ev: InterviewEventInput): string {
  const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${toICSDate(ev.start)}/${toICSDate(end)}`,
    details: ev.description,
    location: ev.location,
  });
  if (ev.attendeeEmail) params.set('add', ev.attendeeEmail);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildOutlookCalendarUrl(ev: InterviewEventInput): string {
  const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: ev.title,
    startdt: ev.start.toISOString(),
    enddt: end.toISOString(),
    body: ev.description,
    location: ev.location,
  });
  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function downloadICSFile(ev: InterviewEventInput, fileName = 'hireiq-interview.ics'): void {
  const end = new Date(ev.start.getTime() + ev.durationMin * 60000);
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HireIQ AI//Interview Scheduler//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@hireiq-ai`,
    `DTSTAMP:${toICSDate(new Date())}`,
    `DTSTART:${toICSDate(ev.start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${esc(ev.title)}`,
    `LOCATION:${esc(ev.location)}`,
    `DESCRIPTION:${esc(ev.description)}`,
    ...(ev.attendeeEmail ? [`ATTENDEE;CN=Candidate;RSVP=TRUE:mailto:${ev.attendeeEmail}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatHiringManagerBrief(candidate: Candidate, job: JobRequisition): string {
  const topEvidence = candidate.skillEvidence
    .filter((s) => s.status === 'met' && s.evidence)
    .slice(0, 3)
    .map((s) => `• ${s.skill}: "${s.evidence}"`);

  return [
    `📌 *Candidate Shortlist Brief — ${job.title}*`,
    `👤 *${candidate.name}* — *${candidate.totalScore}/100* (${candidate.verdict})`,
    `💼 ${candidate.currentTitle} @ ${candidate.currentCompany} • ${candidate.yearsExperience} yrs`,
    `📍 ${candidate.location} | Stage: ${candidate.stage.toUpperCase()}`,
    `💰 CTC: ${candidate.currentCTC || 'N/A'} (Cur) / ${candidate.expectedCTC || 'N/A'} (Exp) | Band: ${job.jdAnalysis?.ctcRange || 'N/A'}`,
    `⏱ Notice Period: ${candidate.noticePeriodEstimate}`,
    '',
    `✅ *Strengths:*`,
    ...candidate.strengths.slice(0, 3).map((s) => `• ${s}`),
    '',
    `⚠️ *Gaps / Probe Areas:*`,
    ...(candidate.gapsAndFlags.length ? candidate.gapsAndFlags.slice(0, 3).map((g) => `• ${g}`) : ['• None flagged']),
    ...(topEvidence.length ? ['', `🔍 *Verified Evidence:*`, ...topEvidence] : []),
    ...(candidate.email || candidate.phone ? ['', `📬 ${candidate.email || ''} ${candidate.phone ? `• ${candidate.phone}` : ''}`] : []),
  ].join('\n');
}

export async function sendCandidateWebhook(
  target: 'slack' | 'teams' | 'ats',
  url: string,
  candidate: Candidate,
  job: JobRequisition
): Promise<{ ok: boolean; message: string }> {
  const cleanUrl = url.trim();
  if (!cleanUrl) return { ok: false, message: `Add your ${target.toUpperCase()} webhook URL in Integrations first.` };

  const brief = formatHiringManagerBrief(candidate, job);
  let body: Record<string, unknown>;

  if (target === 'slack') {
    body = { text: brief };
  } else if (target === 'teams') {
    body = {
      title: `HireIQ Candidate Brief: ${candidate.name} (${candidate.totalScore}/100)`,
      text: brief.replace(/\*/g, '**'),
    };
  } else {
    body = {
      event: 'hireiq.candidate.shared',
      timestamp: new Date().toISOString(),
      job: {
        id: job.id,
        title: job.title,
        department: job.department,
        ctcRange: job.jdAnalysis?.ctcRange || null,
      },
      candidate: {
        id: candidate.id,
        name: candidate.name,
        email: candidate.email,
        phone: candidate.phone,
        currentTitle: candidate.currentTitle,
        currentCompany: candidate.currentCompany,
        yearsExperience: candidate.yearsExperience,
        currentCTC: candidate.currentCTC || null,
        expectedCTC: candidate.expectedCTC || null,
        noticePeriod: candidate.noticePeriodEstimate,
        totalScore: candidate.totalScore,
        verdict: candidate.verdict,
        stage: candidate.stage,
        matchedSkills: candidate.matchedSkills,
        missingSkills: candidate.missingSkills,
        aiSummary: candidate.aiSummary,
        recruiterNotes: candidate.recruiterNotes,
      },
    };
  }

  try {
    const res = await fetch(cleanUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, message: `Webhook returned HTTP ${res.status}` };
    return { ok: true, message: `Sent ${candidate.name} to ${target.toUpperCase()}!` };
  } catch (err) {
    return {
      ok: false,
      message: `Browser blocked or failed webhook request (CORS is common on direct Slack/Teams calls — use Zapier/Make/n8n or a CORS proxy). (${err instanceof Error ? err.message : 'network error'})`,
    };
  }
}
