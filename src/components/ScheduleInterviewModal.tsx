import React, { useState } from 'react';
import { Calendar, Download, ExternalLink, X } from 'lucide-react';
import { useHiring } from '../store/useHiringStore';
import { Candidate } from '../types/hiring';
import {
  buildGoogleCalendarUrl,
  buildOutlookCalendarUrl,
  downloadICSFile,
  loadIntegrations,
} from '../utils/integrations';

export function ScheduleInterviewModal({
  candidate,
  onClose,
}: {
  candidate: Candidate;
  onClose: () => void;
}) {
  const { activeJob, updateCandidateStage, updateCandidateNotes, showToast } = useHiring();
  const prefs = loadIntegrations();

  const defaultStart = new Date();
  defaultStart.setDate(defaultStart.getDate() + 1);
  defaultStart.setHours(11, 0, 0, 0);
  const defaultDate = defaultStart.toISOString().slice(0, 10);

  const [round, setRound] = useState('Technical Screen');
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState('11:00');
  const [durationMin, setDurationMin] = useState(prefs.defaultDurationMin || 45);
  const [location, setLocation] = useState(prefs.defaultMeetingLink || prefs.defaultMeetingPlatform);
  const [notes, setNotes] = useState(
    `Interview focus areas:\n${candidate.interviewFocus.map((f) => `• ${f}`).join('\n')}`
  );

  const buildEvent = () => {
    const start = new Date(`${date}T${time}:00`);
    const companyPart = prefs.companyName ? ` @ ${prefs.companyName}` : '';
    return {
      title: `${round}: ${candidate.name} — ${activeJob.title}${companyPart}`,
      start: isNaN(start.getTime()) ? new Date() : start,
      durationMin,
      location: location || prefs.defaultMeetingPlatform,
      description: [
        `Candidate: ${candidate.name} (${candidate.totalScore}/100 — ${candidate.verdict})`,
        `Current Role: ${candidate.currentTitle} @ ${candidate.currentCompany}`,
        `CTC: ${candidate.currentCTC || 'N/A'} / ${candidate.expectedCTC || 'N/A'} | Notice: ${candidate.noticePeriodEstimate}`,
        ...(candidate.email ? [`Email: ${candidate.email}`] : []),
        ...(candidate.phone ? [`Phone: ${candidate.phone}`] : []),
        '',
        notes,
      ].join('\n'),
      attendeeEmail: candidate.email || undefined,
    };
  };

  const markScheduled = (label: string) => {
    updateCandidateStage(candidate.id, 'interview');
    const stamp = `[Scheduled ${round} — ${date} ${time} (${durationMin}m) via ${label}]`;
    const mergedNotes = candidate.recruiterNotes ? `${stamp}\n${candidate.recruiterNotes}` : stamp;
    updateCandidateNotes(candidate.id, mergedNotes);
    showToast(`Moved ${candidate.name} to Interview & generated ${label} invite`);
  };

  const ev = buildEvent();

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0f172a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/70 px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Schedule Interview</h3>
              <p className="text-xs text-slate-500">{candidate.name} • {activeJob.title}</p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5" aria-label="Close scheduler">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Interview Round</label>
              <select value={round} onChange={(e) => setRound(e.target.value)} className="input-field py-2 text-xs">
                <option>HR / Intro Screen</option>
                <option>Technical Screen</option>
                <option>Hiring Manager Round</option>
                <option>System Design / Case</option>
                <option>Final Culture Panel</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Duration</label>
              <select value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} className="input-field py-2 text-xs">
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Start Time</label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input-field py-2 text-xs" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Meeting Link / Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Google Meet / Zoom / Teams URL or office address"
              className="input-field py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Interviewer Scorecard Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field resize-none text-xs"
            />
          </div>

          <div className="grid gap-2 pt-2 sm:grid-cols-3">
            <a
              href={buildGoogleCalendarUrl(ev)}
              target="_blank"
              rel="noreferrer"
              onClick={() => markScheduled('Google Calendar')}
              className="btn-primary px-3 py-2 text-xs"
            >
              Google Cal <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={buildOutlookCalendarUrl(ev)}
              target="_blank"
              rel="noreferrer"
              onClick={() => markScheduled('Outlook')}
              className="btn-secondary px-3 py-2 text-xs"
            >
              Outlook <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => {
                downloadICSFile(ev, `interview-${candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`);
                markScheduled('.ics file');
              }}
              className="btn-secondary px-3 py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" /> .ics File
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
