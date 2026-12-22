import React from 'react';
import {
  Award,
  Bot,
  Briefcase,
  CheckCircle2,
  FileText,
  Search,
  Sparkles,
  Target,
  UserCheck,
  Users,
} from 'lucide-react';

/**
 * Ultra-subtle, low-opacity hiring & AI ambient background icons.
 * Designed after Apple / Microsoft Fluent / Google Workspace editorial depth:
 * communicates the hiring + AI domain quietly without ever competing with content.
 */
export function HiringAmbientIcons({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Top-right AI sparkle & network */}
      <Sparkles className="absolute right-[4%] top-[10%] h-24 w-24 rotate-12 text-indigo-500/[0.045] dark:text-indigo-400/[0.055] animate-ambient-float" strokeWidth={1.1} />
      {/* Mid-right Briefcase */}
      <Briefcase className="absolute right-[7%] top-[44%] h-28 w-28 -rotate-6 text-slate-500/[0.04] dark:text-sky-300/[0.04]" strokeWidth={1} />
      {/* Bottom-right Candidate Verified */}
      <UserCheck className="absolute bottom-[8%] right-[12%] h-24 w-24 rotate-6 text-emerald-500/[0.045] dark:text-emerald-400/[0.05]" strokeWidth={1.1} />
      {/* Top-left Resume Document */}
      <FileText className="absolute left-[18%] top-[14%] h-24 w-24 -rotate-12 text-indigo-500/[0.035] dark:text-indigo-300/[0.04]" strokeWidth={1} />
      {/* Mid-left Search Lens */}
      <Search className="absolute left-[20%] top-[55%] h-20 w-20 rotate-12 text-sky-500/[0.04] dark:text-sky-400/[0.045]" strokeWidth={1.1} />
      {/* Center-bottom Target / Score */}
      <Target className="absolute bottom-[10%] left-[44%] h-28 w-28 text-violet-500/[0.03] dark:text-violet-400/[0.04]" strokeWidth={0.9} />
      {/* Upper-center Bot / AI */}
      <Bot className="absolute left-[56%] top-[16%] h-20 w-20 -rotate-6 text-indigo-500/[0.035] dark:text-indigo-300/[0.04]" strokeWidth={1} />
      {/* Lower-left Talent Pool */}
      <Users className="absolute bottom-[20%] left-[26%] h-20 w-20 rotate-3 text-slate-500/[0.035] dark:text-slate-400/[0.035]" strokeWidth={1} />
      {/* Soft top-left Award */}
      <Award className="absolute left-[72%] top-[68%] h-16 w-16 -rotate-12 text-emerald-500/[0.04] dark:text-emerald-400/[0.045]" strokeWidth={1.1} />
      <CheckCircle2 className="absolute left-[38%] top-[36%] h-14 w-14 text-indigo-400/[0.03] dark:text-indigo-300/[0.035]" strokeWidth={1} />
    </div>
  );
}

/**
 * Low-opacity subtle card watermark placed cleanly in the bottom-right corner of feature cards.
 */
export function CardWatermark({
  icon: Icon,
  className = '',
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number | string }>;
  className?: string;
}) {
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={1.1}
      className={`pointer-events-none absolute -bottom-4 -right-4 h-28 w-28 rotate-[-10deg] text-slate-900/[0.03] dark:text-white/[0.035] ${className}`}
    />
  );
}
