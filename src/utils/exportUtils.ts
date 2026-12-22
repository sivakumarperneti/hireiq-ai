import { Candidate, JobRequisition } from '../types/hiring';

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCandidatesCSV(candidates: Candidate[], jobTitle: string) {
  const headers = [
    'Rank',
    'Name',
    'Email',
    'Phone',
    'Current Title',
    'Current Company',
    'Location',
    'Experience (yrs)',
    'Education',
    'Current CTC (INR)',
    'Expected CTC (INR)',
    'Notice Period',
    'Total Score (/100)',
    'Confidence (%)',
    'Verdict',
    'Stage',
    'Matched Skills',
    'Partial Skills',
    'Missing Skills',
    'Strengths',
    'Gaps & Red Flags',
    'AI Summary',
    'Recruiter Notes',
  ];

  const sorted = [...candidates].sort((a, b) => b.totalScore - a.totalScore);
  const escape = (val: string | number | undefined) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = sorted.map((c, idx) =>
    [
      idx + 1,
      c.name,
      c.email,
      c.phone,
      c.currentTitle,
      c.currentCompany,
      c.location,
      c.yearsExperience,
      c.education,
      c.currentCTC || 'Not specified',
      c.expectedCTC || 'Not specified',
      c.noticePeriodEstimate,
      c.totalScore,
      c.matchConfidence,
      c.verdict,
      c.stage,
      c.matchedSkills.join('; '),
      c.partialSkills.join('; '),
      c.missingSkills.join('; '),
      c.strengths.join('; '),
      c.gapsAndFlags.join('; '),
      c.aiSummary,
      c.recruiterNotes,
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.map(escape).join(','), ...rows].join('\n');
  const slug = jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'candidates';
  downloadFile(csv, `hireiq-${slug}-candidates.csv`, 'text/csv;charset=utf-8;');
}

export function exportJobReportMarkdown(job: JobRequisition) {
  const sorted = [...job.candidates].sort((a, b) => b.totalScore - a.totalScore);
  const lines: string[] = [
    `# HireIQ AI — Hiring Report: ${job.title}`,
    `Generated: ${new Date().toLocaleString()}`,
    `Department: ${job.department} | Status: ${job.status.toUpperCase()}`,
    '',
  ];

  if (job.jdAnalysis) {
    const jd = job.jdAnalysis;
    lines.push(
      `## Job Description Analysis`,
      `- **Quality Score:** ${jd.qualityScore}/100 (Inclusivity: ${jd.inclusivityScore}, Clarity: ${jd.clarityScore}, Completeness: ${jd.completenessScore})`,
      `- **Seniority:** ${jd.seniority} | **Experience:** ${jd.experienceMin}–${jd.experienceMax} years | **Mode:** ${jd.workMode}`,
      `- **Location:** ${jd.location} | **CTC Band:** ${jd.ctcRange} | **Notice Period:** ${jd.noticePeriodPreference}`,
      `- **Must-Have Skills:** ${jd.mustHaveSkills.join(', ')}`,
      `- **Nice-to-Have Skills:** ${jd.niceToHaveSkills.join(', ')}`,
      '',
      `### Executive Summary`,
      jd.summary,
      ''
    );
  }

  lines.push(`## Candidate Leaderboard (${sorted.length} Screened)`, '');
  sorted.forEach((c, idx) => {
    lines.push(
      `### #${idx + 1} ${c.name} — ${c.totalScore}/100 (${c.verdict})`,
      `- **Role:** ${c.currentTitle} at ${c.currentCompany} (${c.yearsExperience} yrs) | **Stage:** ${c.stage.toUpperCase()}`,
      `- **CTC:** Current ${c.currentCTC || 'N/A'} / Expected ${c.expectedCTC || 'N/A'} | **Notice:** ${c.noticePeriodEstimate}`,
      `- **Contact:** ${c.email || 'N/A'} | ${c.phone || 'N/A'} | ${c.location || 'N/A'}`,
      `- **Matched Skills:** ${c.matchedSkills.join(', ') || 'None'}`,
      `- **Missing Skills:** ${c.missingSkills.join(', ') || 'None'}`,
      `- **Summary:** ${c.aiSummary}`,
      `- **Key Strengths:** ${c.strengths.join(' | ')}`,
      `- **Gaps / Flags:** ${c.gapsAndFlags.join(' | ') || 'None flagged'}`,
      ''
    );
  });

  const slug = job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'report';
  downloadFile(lines.join('\n'), `hireiq-${slug}-report.md`, 'text/markdown;charset=utf-8;');
}

export function exportJobJSON(job: JobRequisition) {
  const slug = job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'job';
  downloadFile(JSON.stringify(job, null, 2), `hireiq-${slug}.json`, 'application/json;charset=utf-8;');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}
