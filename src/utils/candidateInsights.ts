import {
  Candidate,
  EmploymentEntry,
  HiddenInsights,
  JDAnalysis,
  MissingSkillDetail,
  SkillEvidence,
  StabilityAnalysis,
  StructuredResumeData,
} from '../types/hiring';

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
  apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
  aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9,
  nov: 10, november: 10, dec: 11, december: 11,
};

function parseMonthYear(token: string): { year: number; month: number; isPresent: boolean } | null {
  const clean = token.trim().toLowerCase();
  if (/^(present|current|now|till\s*date|ongoing)$/.test(clean)) {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth(), isPresent: true };
  }
  const mY = clean.match(/([a-z]{3,9})\.?\s*,?\s*'?((?:19|20)\d{2})/);
  if (mY && MONTH_MAP[mY[1]] !== undefined) {
    return { year: parseInt(mY[2], 10), month: MONTH_MAP[mY[1]], isPresent: false };
  }
  const numMY = clean.match(/(\d{1,2})\s*[/\-]\s*((?:19|20)\d{2})/);
  if (numMY) {
    const m = Math.max(0, Math.min(11, parseInt(numMY[1], 10) - 1));
    return { year: parseInt(numMY[2], 10), month: m, isPresent: false };
  }
  const yr = clean.match(/\b((?:19|20)\d{2})\b/);
  if (yr) return { year: parseInt(yr[1], 10), month: 5, isPresent: false };
  return null;
}

export function formatMonths(months: number): string {
  const m = Math.max(1, Math.round(months));
  const yrs = Math.floor(m / 12);
  const rem = m % 12;
  if (yrs === 0) return `${rem} mo${rem === 1 ? '' : 's'}`;
  if (rem === 0) return `${yrs} yr${yrs === 1 ? '' : 's'}`;
  return `${yrs} yr${yrs === 1 ? '' : 's'} ${rem} mo${rem === 1 ? '' : 's'}`;
}

export function parseEmploymentHistory(rawText: string): {
  entries: EmploymentEntry[];
  gaps: string[];
} {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const dateRangeRe = /((?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*,?\s*)?(?:19|20)\d{2}|\d{1,2}[/-](?:19|20)\d{2})\s*(?:-|–|—|to)\s*((?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*,?\s*)?(?:19|20)\d{2}|\d{1,2}[/-](?:19|20)\d{2}|present|current|now|till\s*date|ongoing)/i;
  const stopSectionRe = /^(education|academic|certifications?|skills|technical skills|projects|languages|achievements|awards|references)\b/i;

  const parsed: (EmploymentEntry & { startIdx: number; endIdx: number })[] = [];
  let inEdu = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (stopSectionRe.test(line.replace(/[:#*]+$/g, '').trim()) && line.length < 40) {
      inEdu = /^(education|academic)/i.test(line);
      continue;
    }
    if (inEdu) continue;

    const dm = line.match(dateRangeRe);
    if (!dm) continue;
    // Skip obvious degree lines containing date ranges
    if (/\b(b\.tech|b\.e\.|m\.tech|mca|bca|b\.sc|m\.sc|university|college|institute of|school)\b/i.test(line)) {
      continue;
    }

    const start = parseMonthYear(dm[1]);
    const end = parseMonthYear(dm[2]);
    if (!start || !end) continue;
    const startIdx = start.year * 12 + start.month;
    const endIdx = end.year * 12 + end.month;
    if (endIdx < startIdx || endIdx - startIdx > 360) continue;

    const durationMonths = Math.max(1, endIdx - startIdx + 1);
    const cleanedLine = line.replace(dm[0], '').replace(/[()|•–—-]+$/g, '').replace(/^[()|•–—-]+/g, '').trim();

    let role = 'Role';
    let company = 'Organization';
    if (cleanedLine.length >= 4) {
      const splitParts = cleanedLine.split(/\s+at\s+|\s+@\s+|\s*[|•–—]\s*/i).map((s) => s.trim()).filter(Boolean);
      role = splitParts[0] || role;
      company = splitParts[1] || company;
    } else if (i > 0 && lines[i - 1].length < 85) {
      const splitParts = lines[i - 1].split(/\s+at\s+|\s+@\s+|\s*[|•–—]\s*/i).map((s) => s.trim()).filter(Boolean);
      role = splitParts[0] || role;
      company = splitParts[1] || company;
    }

    // Grab up to 3 highlights immediately following this date header
    const highlights: string[] = [];
    for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
      const next = lines[j];
      if (dateRangeRe.test(next) || (stopSectionRe.test(next) && next.length < 36)) break;
      if (next.length > 22 && next.length < 220) {
        highlights.push(next.replace(/^[-•*▪◦\d.)]+\s*/, '').trim());
      }
      if (highlights.length >= 3) break;
    }

    // If company wasn't on the same line, check the line right after if short
    if (company === 'Organization' && i + 1 < lines.length && lines[i + 1].length < 55 && !/^[-•*]/.test(lines[i + 1]) && !dateRangeRe.test(lines[i + 1])) {
      company = lines[i + 1].split(/[|,]/)[0].trim();
    }

    const isIntern = /\b(intern|trainee|apprentice)\b/i.test(role);
    const stabilityFlag: EmploymentEntry['stabilityFlag'] = isIntern
      ? 'Early / Intern'
      : durationMonths >= 30
        ? 'Strong Tenure'
        : durationMonths >= 16
          ? 'Healthy'
          : 'Short Stint';

    // Deduplicate overlapping identical company+period entries
    if (parsed.some((p) => p.startIdx === startIdx && p.endIdx === endIdx)) continue;

    parsed.push({
      company: company.slice(0, 56),
      role: role.slice(0, 68),
      period: dm[0].trim(),
      durationMonths,
      durationLabel: formatMonths(durationMonths),
      stabilityFlag,
      highlights,
      startIdx,
      endIdx,
    });
  }

  // Sort most-recent first
  parsed.sort((a, b) => b.endIdx - a.endIdx || b.startIdx - a.startIdx);

  // Detect real employment gaps > 4 months between consecutive roles
  const gaps: string[] = [];
  for (let i = 0; i < parsed.length - 1; i++) {
    const newer = parsed[i];
    const older = parsed[i + 1];
    const diff = newer.startIdx - older.endIdx;
    if (diff >= 5 && diff <= 120) {
      gaps.push(`~${formatMonths(diff)} gap between ${older.company} and ${newer.company}`);
    }
  }

  const entries: EmploymentEntry[] = parsed.slice(0, 8).map(({ startIdx: _s, endIdx: _e, ...rest }) => rest);
  return { entries, gaps };
}

export function computeStabilityAnalysis(entries: EmploymentEntry[], gaps: string[]): StabilityAnalysis {
  const nonIntern = entries.filter((e) => e.stabilityFlag !== 'Early / Intern');
  const pool = nonIntern.length > 0 ? nonIntern : entries;

  if (pool.length === 0) {
    return {
      overallScore: 60,
      label: 'Unverified',
      averageTenureMonths: 0,
      averageTenureLabel: 'Dates not parsed',
      longestTenureLabel: 'Not specified',
      companyCount: 0,
      gapsDetected: [],
      rationale: 'Clear employment date ranges were not detected in the resume text — verify tenure and transition history during screening.',
    };
  }

  const totalMonths = pool.reduce((sum, e) => sum + e.durationMonths, 0);
  const avgMonths = Math.round(totalMonths / pool.length);
  const longest = Math.max(...pool.map((e) => e.durationMonths));
  const shortStints = pool.filter((e) => e.stabilityFlag === 'Short Stint').length;

  let score = 70;
  if (avgMonths >= 36) score = 95;
  else if (avgMonths >= 26) score = 86;
  else if (avgMonths >= 18) score = 74;
  else if (avgMonths >= 12) score = 58;
  else score = 42;

  score = Math.max(25, Math.min(98, score - Math.min(shortStints * 10, 28) - Math.min(gaps.length * 6, 15)));

  const label: StabilityAnalysis['label'] =
    score >= 80 ? 'Very Stable' : score >= 62 ? 'Balanced' : 'Frequent Transitions';

  const rationale =
    label === 'Very Stable'
      ? `Strong commitment across ${pool.length} role(s), averaging ${formatMonths(avgMonths)} per tenure${longest >= 36 ? ` with a standout ${formatMonths(longest)} stint` : ''}.`
      : label === 'Balanced'
        ? `Healthy career progression averaging ${formatMonths(avgMonths)} per company${shortStints ? ` (${shortStints} shorter move to clarify briefly)` : ''}.`
        : `${shortStints} short stint(s) detected with ${formatMonths(avgMonths)} average tenure — probe career motivation and retention fit during screen.`;

  return {
    overallScore: score,
    label,
    averageTenureMonths: avgMonths,
    averageTenureLabel: `${formatMonths(avgMonths)} avg`,
    longestTenureLabel: formatMonths(longest),
    companyCount: pool.length,
    gapsDetected: gaps,
    rationale,
  };
}

export function buildMissingSkillAnalysis(
  skillEvidence: SkillEvidence[],
  jd?: JDAnalysis | null
): MissingSkillDetail[] {
  const gaps = skillEvidence.filter((s) => s.status === 'missing' || s.status === 'partial');
  const mustCount = Math.max(1, jd?.mustHaveSkills.length || 5);

  return gaps.map((ev) => {
    const isMust = ev.importance === 'must-have';
    const isPartial = ev.status === 'partial';
    const isCoreFirst = isMust && (jd?.mustHaveSkills.slice(0, Math.min(4, mustCount)).includes(ev.skill) ?? true);

    let severity: MissingSkillDetail['severity'];
    let depthNeeded: MissingSkillDetail['depthNeeded'];
    let rampUpTime: string;
    let impactSummary: string;

    if (isMust && !isPartial && isCoreFirst) {
      severity = 'Critical';
      depthNeeded = 'Expert / Production';
      rampUpTime = '3–6+ months';
      impactSummary = `BIG DEAL — Core Day-1 requirement missing with no adjacent skill found. Expect slower ramp-up unless verified in interview.`;
    } else if (isMust && !isPartial) {
      severity = 'Moderate';
      depthNeeded = 'Hands-on / Intermediate';
      rampUpTime = '4–8 weeks';
      impactSummary = `Trainable gap — Required by JD, though strong fundamentals usually enable ramp-up within 1–2 months.`;
    } else if (isMust && isPartial) {
      severity = 'Moderate';
      depthNeeded = 'Hands-on / Intermediate';
      rampUpTime = '2–4 weeks';
      impactSummary = `Low-friction gap — Adjacent transferable experience detected; validate syntax/tooling depth in technical screen.`;
    } else {
      severity = 'Negligible';
      depthNeeded = 'Working / Familiar';
      rampUpTime = '1–2 weeks';
      impactSummary = `NEGLIGIBLE — Nice-to-have skill only. Should not block shortlisting a strong candidate.`;
    }

    const transferableMatch = isPartial && ev.evidence?.match(/experience with ([^.]+)\.?/i)?.[1];

    return {
      skill: ev.skill,
      importance: ev.importance,
      status: ev.status as 'partial' | 'missing',
      severity,
      depthNeeded,
      rampUpTime,
      transferableFrom: transferableMatch || undefined,
      impactSummary,
    };
  }).sort((a, b) => {
    const order = { Critical: 0, Moderate: 1, Negligible: 2 };
    return order[a.severity] - order[b.severity];
  });
}

export function buildHiddenInsights(
  candidate: Candidate,
  history: EmploymentEntry[],
  stability: StabilityAnalysis,
  missingAnalysis: MissingSkillDetail[],
  jd?: JDAnalysis | null
): HiddenInsights {
  const lower = candidate.rawResumeText.toLowerCase();
  const criticalCount = missingAnalysis.filter((m) => m.severity === 'Critical').length;

  // Ownership signal
  const ownerHits = (lower.match(/\b(architected|spearheaded|owned|founded|led a team|mentored|end-to-end|0 to 1|zero to one|designed from scratch|principal|staff)\b/g) || []).length;
  const ownershipLevel: HiddenInsights['ownershipLevel'] =
    ownerHits >= 3 ? 'Architect / Owner' : /\b(built|developed|implemented|delivered|managed|launched|optimized)\b/.test(lower) ? 'Independent Contributor' : 'Guided / Support';

  // Career trajectory
  const rolesText = history.map((h) => h.role.toLowerCase()).join(' | ') + ' ' + candidate.currentTitle.toLowerCase();
  let careerTrajectory = 'Steady Functional Progression';
  if (/intern|junior|trainee/.test(rolesText) && /senior|lead|staff|manager|architect/.test(rolesText)) {
    careerTrajectory = 'Ascending (Early → Senior / Lead growth)';
  } else if (/lead|manager|head|director|principal|staff/.test(candidate.currentTitle.toLowerCase())) {
    careerTrajectory = 'Senior Leadership Track';
  } else if (history.length >= 2 && history[0].role.toLowerCase() === history[1].role.toLowerCase()) {
    careerTrajectory = 'Deep Specialist (Consistent Role Focus)';
  }

  // Company environment signal
  const companySignals = `${candidate.currentCompany} ${history.map((h) => h.company).join(' ')} ${lower.slice(0, 1200)}`.toLowerCase();
  let companyTierSignal = 'Mixed / General Commercial';
  if (/\b(tcs|infosys|wipro|cognizant|accenture|capgemini|hcl|tech mahindra|lti|deloitte|ibm|ey|kpmg|pwc)\b/.test(companySignals)) {
    companyTierSignal = 'Enterprise IT Services / Consulting';
  } else if (/\b(saas|series [a-d]|startup|b2b|fintech|ai platform|product company|multi-tenant)\b/.test(companySignals)) {
    companyTierSignal = 'Product / High-Growth Startup Environment';
  } else if (/\b(bank|hdfc|icici|jpmorgan|goldman|citi|barclays|hsbc|bfsi|nbfc)\b/.test(companySignals)) {
    companyTierSignal = 'Regulated Banking / BFSI';
  }

  // Work style signals
  const workStyleSignals: string[] = [];
  if (/\d+%|\d+x|₹|crore|lakh|million|\$\d/.test(lower)) workStyleSignals.push('Data & Metrics Driven');
  if (/mentor|coach|code review|hired|team of/.test(lower)) workStyleSignals.push('Mentoring & Team Multiplier');
  if (/cross-functional|stakeholder|product and design|business/.test(lower)) workStyleSignals.push('Strong Stakeholder Alignment');
  if (/ci\/cd|automated|testing|playwright|jest|junit|sre|observability/.test(lower)) workStyleSignals.push('Quality & Reliability Mindset');
  if (/agile|scrum|sprint|roadmap/.test(lower)) workStyleSignals.push('Structured Agile Execution');
  if (workStyleSignals.length === 0) workStyleSignals.push('Execution-Focused');

  // Unspoken (invisible) strengths
  const unspokenStrengths: string[] = [];
  if (stability.overallScore >= 80) unspokenStrengths.push(`High retention probability (${stability.averageTenureLabel} tenure suggests low flight risk).`);
  if (ownerHits >= 2) unspokenStrengths.push('Language reflects true end-to-end ownership rather than passive ticket execution.');
  if (candidate.matchedSkills.length >= 4) unspokenStrengths.push(`Breadth of verified matching stack (${candidate.matchedSkills.length} hits) reduces onboarding drag.`);
  if (candidate.keyAchievements.length >= 2) unspokenStrengths.push('Consistently frames work around measurable outcomes — strong hiring-manager signal.');
  if (candidate.githubUrl) unspokenStrengths.push('Public GitHub profile signals builder mindset and verifiable code craftsmanship.');
  if (unspokenStrengths.length === 0) unspokenStrengths.push('Potential may exceed resume writing quality — probe actual project depth on call.');

  // Silent risks
  const silentRisks: string[] = [];
  if (criticalCount > 0) silentRisks.push(`${criticalCount} critical must-have skill gap(s) could slow Day-1 productivity.`);
  if (stability.label === 'Frequent Transitions') silentRisks.push(`Average tenure is ${stability.averageTenureLabel} — check reasons for transitions & long-term motivation.`);
  if (stability.gapsDetected.length > 0) silentRisks.push(stability.gapsDetected[0]);
  if (candidate.keyAchievements.length === 0) silentRisks.push('Resume lists duties without numbers — risk of contributor vs owner ambiguity.');
  if (!candidate.email && !candidate.phone) silentRisks.push('Missing direct contact details — sourcing outreach may require LinkedIn InMail.');
  if (jd && candidate.yearsExperience > jd.experienceMax + 3) {
    silentRisks.push(`Over-experienced (${candidate.yearsExperience} yrs vs ${jd.experienceMax} max) — verify CTC fit & role challenge expectation.`);
  }
  if (silentRisks.length === 0) silentRisks.push('No major hidden risks detected from resume signals.');

  const senioritySignal = `${ownershipLevel} • ~${candidate.yearsExperience || 'N/A'} yrs experience${jd ? ` (Target: ${jd.experienceMin}–${jd.experienceMax} yrs)` : ''}`;
  const jdAlignmentHeadline =
    candidate.totalScore >= 82
      ? `Top-tier match for ${jd?.title || 'this role'} — strong stack coverage with ${criticalCount === 0 ? 'zero critical gaps' : `${criticalCount} gap(s) to probe`}.`
      : candidate.totalScore >= 68
        ? `Solid shortlist contender — ${candidate.matchedSkills.length} verified skills; ${criticalCount > 0 ? `validate ${criticalCount} critical gap(s)` : 'minor gaps look trainable'}.`
        : `Selective fit (${candidate.totalScore}/100) — best considered only if hiring bar allows ramp-up on ${criticalCount || 'missing'} core areas.`;

  return {
    jdAlignmentHeadline,
    careerTrajectory,
    ownershipLevel,
    senioritySignal,
    companyTierSignal,
    workStyleSignals,
    unspokenStrengths,
    silentRisks,
  };
}

export function buildStructuredResume(
  candidate: Candidate,
  history: EmploymentEntry[],
  jd?: JDAnalysis | null
): StructuredResumeData {
  const contactParts = [candidate.location, candidate.email, candidate.phone, candidate.linkedinUrl ? 'LinkedIn' : '', candidate.githubUrl ? 'GitHub' : '']
    .filter((p) => p && p !== 'Not specified');

  const skills = Array.from(
    new Set([
      ...candidate.matchedSkills,
      ...(jd ? jd.niceToHaveSkills.filter((s) => candidate.rawResumeText.toLowerCase().includes(s.toLowerCase().split('/')[0].trim())) : []),
    ])
  ).slice(0, 18);

  const summary =
    candidate.aiSummary ||
    `Results-driven ${candidate.currentTitle} with ${candidate.yearsExperience}+ years of experience${candidate.currentCompany !== 'Not specified' ? ` at ${candidate.currentCompany}` : ''}. Core expertise spans ${skills.slice(0, 6).join(', ') || 'cross-functional execution'}.`;

  // Extract experience blocks cleanly; fallback to bullet lines from raw resume if no dated blocks parsed
  let experience = history.map((h) => ({
    role: h.role,
    company: h.company,
    period: h.period,
    bullets: h.highlights.length > 0 ? h.highlights : [`Contributed as ${h.role} at ${h.company} (${h.durationLabel}).`],
  }));

  if (experience.length === 0) {
    const rawBullets = candidate.rawResumeText
      .split('\n')
      .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
      .filter((l) => l.length > 28 && l.length < 220)
      .slice(0, 6);
    experience = [
      {
        role: candidate.currentTitle !== 'Not specified' ? candidate.currentTitle : 'Professional Experience',
        company: candidate.currentCompany !== 'Not specified' ? candidate.currentCompany : 'Summary Highlights',
        period: candidate.yearsExperience > 0 ? `${candidate.yearsExperience}+ years total` : 'Career Summary',
        bullets: rawBullets.length ? rawBullets : [summary],
      },
    ];
  }

  const certMatches = candidate.rawResumeText.match(/(?:aws certified|cka|ckad|pmp|scrum master|csm|gcp certified|azure certified|google cloud certified|six sigma|istqb|ceh|cissp)[^\n,;]{0,45}/gi) || [];

  return {
    fullName: candidate.name,
    headline: `${candidate.currentTitle !== 'Not specified' ? candidate.currentTitle : 'Candidate'}${candidate.yearsExperience ? ` • ${candidate.yearsExperience} Years Experience` : ''}`,
    contactLine: contactParts.join('  |  ') || 'Contact details pending verification',
    summary,
    coreSkills: skills.length ? skills : ['Communication', 'Problem Solving'],
    experience,
    education: candidate.education && candidate.education !== 'Not specified' ? [candidate.education] : [],
    certifications: Array.from(new Set(certMatches.map((c) => c.trim()))).slice(0, 5),
  };
}

/**
 * Guarantees every Candidate (including legacy localStorage or D1-synced records)
 * always has rich stability, gap depth, hidden AI insights, and structured resume data.
 */
export function enrichCandidateInsights(candidate: Candidate, jd?: JDAnalysis | null): Candidate {
  const { entries, gaps } = candidate.employmentHistory?.length
    ? { entries: candidate.employmentHistory, gaps: candidate.stabilityAnalysis?.gapsDetected || [] }
    : parseEmploymentHistory(candidate.rawResumeText || '');

  const stabilityAnalysis = candidate.stabilityAnalysis || computeStabilityAnalysis(entries, gaps);
  const missingSkillAnalysis = candidate.missingSkillAnalysis?.length
    ? candidate.missingSkillAnalysis
    : buildMissingSkillAnalysis(candidate.skillEvidence || [], jd);
  const hiddenInsights = candidate.hiddenInsights || buildHiddenInsights(candidate, entries, stabilityAnalysis, missingSkillAnalysis, jd);
  const structuredResume = candidate.structuredResume || buildStructuredResume(candidate, entries, jd);

  return {
    ...candidate,
    employmentHistory: entries,
    stabilityAnalysis,
    missingSkillAnalysis,
    hiddenInsights,
    structuredResume,
  };
}
