import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import { Candidate, JobRequisition, StructuredResumeData } from '../types/hiring';
import { enrichCandidateInsights } from './candidateInsights';

function safeSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'candidate';
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates a crisp, ATS-clean vector PDF resume from structured AI resume data.
 */
export function downloadStructuredResumePDF(resume: StructuredResumeData) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 40) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Header accent bar
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageWidth, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text(resume.fullName, margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(79, 70, 229);
  doc.text(resume.headline, margin, y);
  y += 16;

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  const contactLines = doc.splitTextToSize(resume.contactLine, contentWidth);
  doc.text(contactLines, margin, y);
  y += contactLines.length * 12 + 8;

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  const drawSection = (title: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(79, 70, 229);
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // Summary
  drawSection('Professional Summary');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(51, 65, 85);
  const sumLines = doc.splitTextToSize(resume.summary, contentWidth);
  doc.text(sumLines, margin, y);
  y += sumLines.length * 13.5 + 12;

  // Core Skills
  if (resume.coreSkills.length > 0) {
    drawSection('Core Skills & Technologies');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    const skillLines = doc.splitTextToSize(resume.coreSkills.join('  •  '), contentWidth);
    doc.text(skillLines, margin, y);
    y += skillLines.length * 13.5 + 12;
  }

  // Experience
  if (resume.experience.length > 0) {
    drawSection('Experience');
    for (const exp of resume.experience) {
      ensureSpace(48);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${exp.role}`, margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(exp.period, pageWidth - margin, y, { align: 'right' });
      y += 13;

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      doc.text(exp.company, margin, y);
      y += 14;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.3);
      doc.setTextColor(51, 65, 85);
      for (const b of exp.bullets) {
        const bLines = doc.splitTextToSize(`•  ${b}`, contentWidth - 8);
        ensureSpace(bLines.length * 13);
        doc.text(bLines, margin + 6, y);
        y += bLines.length * 12.8 + 2;
      }
      y += 8;
    }
  }

  // Education
  if (resume.education.length > 0) {
    drawSection('Education');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    for (const ed of resume.education) {
      const lines = doc.splitTextToSize(`•  ${ed}`, contentWidth);
      ensureSpace(lines.length * 13);
      doc.text(lines, margin + 4, y);
      y += lines.length * 13 + 3;
    }
    y += 8;
  }

  // Certifications
  if (resume.certifications.length > 0) {
    drawSection('Certifications');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    for (const cert of resume.certifications) {
      const lines = doc.splitTextToSize(`•  ${cert}`, contentWidth);
      ensureSpace(lines.length * 13);
      doc.text(lines, margin + 4, y);
      y += lines.length * 13 + 3;
    }
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Formatted cleanly by HireIQ AI Resume Studio', margin, doc.internal.pageSize.getHeight() - 22);

  doc.save(`${safeSlug(resume.fullName)}-ai-resume.pdf`);
}

/**
 * Generates a real, editable Microsoft Word (.docx) resume from structured AI resume data.
 */
export async function downloadStructuredResumeDOCX(resume: StructuredResumeData) {
  const sectionHeading = (title: string) =>
    new Paragraph({
      spacing: { before: 220, after: 80 },
      border: { bottom: { color: 'C7D2FE', space: 4, style: BorderStyle.SINGLE, size: 6 } },
      children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 20, color: '4F46E5', font: 'Calibri' })],
    });

  const children: Paragraph[] = [
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: resume.fullName, bold: true, size: 36, color: '0F172A', font: 'Calibri' })],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: resume.headline, bold: true, size: 22, color: '4F46E5', font: 'Calibri' })],
    }),
    new Paragraph({
      spacing: { after: 140 },
      children: [new TextRun({ text: resume.contactLine, size: 18, color: '64748B', font: 'Calibri' })],
    }),
    sectionHeading('Professional Summary'),
    new Paragraph({
      spacing: { after: 100 },
      children: [new TextRun({ text: resume.summary, size: 20, color: '334155', font: 'Calibri' })],
    }),
  ];

  if (resume.coreSkills.length > 0) {
    children.push(sectionHeading('Core Skills & Technologies'));
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [new TextRun({ text: resume.coreSkills.join('  •  '), size: 20, color: '1E293B', font: 'Calibri' })],
      })
    );
  }

  if (resume.experience.length > 0) {
    children.push(sectionHeading('Experience'));
    for (const exp of resume.experience) {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 20 },
          children: [
            new TextRun({ text: `${exp.role}  —  ${exp.company}`, bold: true, size: 22, color: '0F172A', font: 'Calibri' }),
            new TextRun({ text: `   (${exp.period})`, italics: true, size: 18, color: '64748B', font: 'Calibri' }),
          ],
        })
      );
      for (const b of exp.bullets) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: b, size: 19, color: '334155', font: 'Calibri' })],
          })
        );
      }
    }
  }

  if (resume.education.length > 0) {
    children.push(sectionHeading('Education'));
    for (const ed of resume.education) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [new TextRun({ text: ed, size: 20, color: '1E293B', font: 'Calibri' })],
        })
      );
    }
  }

  if (resume.certifications.length > 0) {
    children.push(sectionHeading('Certifications'));
    for (const cert of resume.certifications) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [new TextRun({ text: cert, size: 20, color: '1E293B', font: 'Calibri' })],
        })
      );
    }
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  const blob = await Packer.toBlob(doc);
  saveBlob(blob, `${safeSlug(resume.fullName)}-ai-resume.docx`);
}

/**
 * Generates an executive Candidate Scorecard PDF containing:
 * JD-aligned summary, /100 score & rubric, full skillset & missing depth/severity,
 * company stability timeline, and visible/invisible AI insights.
 */
export function downloadCandidateScorecardPDF(rawCandidate: Candidate, job: JobRequisition) {
  const c = enrichCandidateInsights(rawCandidate, job.jdAnalysis);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
  let y = 46;

  const ensureSpace = (needed = 44) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 44) {
      doc.addPage();
      y = 44;
    }
  };

  // Branded banner
  doc.setFillColor(24, 17, 64);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(103, 232, 249);
  doc.text('HIREIQ AI  •  EXECUTIVE CANDIDATE SCORECARD', margin, 26);

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(c.name, margin, 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Target Role: ${job.title}   |   Current: ${c.currentTitle} @ ${c.currentCompany}`, margin, 68);

  // Score pill top-right
  doc.setFillColor(c.totalScore >= 82 ? 5 : c.totalScore >= 68 ? 79 : 217, c.totalScore >= 82 ? 150 : c.totalScore >= 68 ? 70 : 119, c.totalScore >= 82 ? 105 : c.totalScore >= 68 ? 229 : 6);
  doc.roundedRect(pageWidth - margin - 82, 18, 82, 48, 8, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text(`${c.totalScore}`, pageWidth - margin - 41, 44, { align: 'center' });
  doc.setFontSize(7.5);
  doc.text(`${c.verdict.toUpperCase()}`, pageWidth - margin - 41, 58, { align: 'center' });

  y = 108;

  const drawHeading = (text: string) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(79, 70, 229);
    doc.text(text.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // Key metadata row
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const metaText = [
    `Experience: ${c.yearsExperience} yrs`,
    `Stability: ${c.stabilityAnalysis?.label || 'Unverified'} (${c.stabilityAnalysis?.averageTenureLabel || 'N/A'})`,
    `Notice: ${c.noticePeriodEstimate}`,
    `CTC: ${c.currentCTC || 'N/A'} / ${c.expectedCTC || 'N/A'}`,
  ].join('   •   ');
  const mLines = doc.splitTextToSize(metaText, contentWidth);
  doc.text(mLines, margin, y);
  y += mLines.length * 13 + 10;

  // Executive JD-Aligned Summary
  drawHeading('JD-Aligned Executive Summary');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  const hlLines = doc.splitTextToSize(c.hiddenInsights?.jdAlignmentHeadline || c.aiSummary, contentWidth);
  doc.text(hlLines, margin, y);
  y += hlLines.length * 13 + 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(71, 85, 105);
  const sumLines = doc.splitTextToSize(c.aiSummary, contentWidth);
  doc.text(sumLines, margin, y);
  y += sumLines.length * 12.5 + 12;

  // 100-Point Rubric Breakdown
  drawHeading('100-Point Rubric Breakdown');
  for (const b of c.breakdown) {
    ensureSpace(26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(30, 41, 59);
    doc.text(b.label, margin, y);
    doc.text(`${b.score} / ${b.maxScore}`, pageWidth - margin, y, { align: 'right' });
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const rLines = doc.splitTextToSize(b.rationale, contentWidth);
    doc.text(rLines, margin, y);
    y += rLines.length * 11 + 6;
  }
  y += 6;

  // Full Skillset Matrix
  drawHeading('Skillset Details & Missing Skill Severity');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(5, 150, 105);
  const matchedLines = doc.splitTextToSize(`Verified Matched (${c.matchedSkills.length}): ${c.matchedSkills.join(', ') || 'None'}`, contentWidth);
  ensureSpace(matchedLines.length * 12 + 6);
  doc.text(matchedLines, margin, y);
  y += matchedLines.length * 12 + 8;

  for (const gap of c.missingSkillAnalysis || []) {
    ensureSpace(32);
    const sevColor: [number, number, number] =
      gap.severity === 'Critical' ? [225, 29, 72] : gap.severity === 'Moderate' ? [217, 119, 6] : [100, 116, 139];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...sevColor);
    doc.text(`[${gap.severity.toUpperCase()}]  ${gap.skill}  (${gap.depthNeeded} • Ramp: ${gap.rampUpTime})`, margin, y);
    y += 11;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(71, 85, 105);
    const impLines = doc.splitTextToSize(gap.impactSummary, contentWidth - 10);
    doc.text(impLines, margin + 8, y);
    y += impLines.length * 11 + 4;
  }
  y += 6;

  // Employment Stability Timeline
  drawHeading('Company Stability & Tenure Timeline');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const stabLines = doc.splitTextToSize(c.stabilityAnalysis?.rationale || '', contentWidth);
  doc.text(stabLines, margin, y);
  y += stabLines.length * 12 + 6;

  for (const h of c.employmentHistory || []) {
    ensureSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`${h.company} — ${h.role}`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(100, 116, 139);
    doc.text(`${h.period} (${h.durationLabel} • ${h.stabilityFlag})`, pageWidth - margin, y, { align: 'right' });
    y += 14;
  }
  y += 6;

  // Visible & Invisible AI Insights
  if (c.hiddenInsights) {
    drawHeading('Visible & Invisible AI Signals');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    doc.text(`Trajectory: ${c.hiddenInsights.careerTrajectory}   |   Environment: ${c.hiddenInsights.companyTierSignal}`, margin, y);
    y += 13;
    for (const s of c.hiddenInsights.unspokenStrengths.slice(0, 3)) {
      const lines = doc.splitTextToSize(`+ Strength Signal: ${s}`, contentWidth);
      ensureSpace(lines.length * 11);
      doc.setTextColor(5, 150, 105);
      doc.text(lines, margin, y);
      y += lines.length * 11 + 2;
    }
    for (const r of c.hiddenInsights.silentRisks.slice(0, 3)) {
      const lines = doc.splitTextToSize(`! Silent Risk: ${r}`, contentWidth);
      ensureSpace(lines.length * 11);
      doc.setTextColor(180, 83, 9);
      doc.text(lines, margin, y);
      y += lines.length * 11 + 2;
    }
  }

  doc.setFontSize(7.8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated by HireIQ AI  •  ${new Date().toLocaleDateString()}`, margin, doc.internal.pageSize.getHeight() - 20);

  doc.save(`${safeSlug(c.name)}-scorecard-${c.totalScore}.pdf`);
}

/**
 * Generates an editable Microsoft Word (.docx) executive Candidate Scorecard.
 */
export async function downloadCandidateScorecardDOCX(rawCandidate: Candidate, job: JobRequisition) {
  const c = enrichCandidateInsights(rawCandidate, job.jdAnalysis);

  const heading = (title: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 220, after: 80 },
      border: { bottom: { color: 'C7D2FE', space: 4, style: BorderStyle.SINGLE, size: 6 } },
      children: [new TextRun({ text: title, bold: true, size: 22, color: '4F46E5', font: 'Calibri' })],
    });

  const rubricTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: ['Dimension', 'Score', 'Rationale'].map(
          (text) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: 'EEF2FF' },
              children: [new Paragraph({ children: [new TextRun({ text, bold: true, size: 18, color: '312E81' })] })],
            })
        ),
      }),
      ...c.breakdown.map(
        (b) =>
          new TableRow({
            children: [
              new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: b.label, bold: true, size: 18 })] })] }),
              new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${b.score}/${b.maxScore}`, bold: true, size: 18 })] })] }),
              new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: b.rationale, size: 17, color: '475569' })] })] }),
            ],
          })
      ),
    ],
  });

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            spacing: { after: 40 },
            children: [new TextRun({ text: 'HIREIQ AI — EXECUTIVE CANDIDATE SCORECARD', bold: true, size: 16, color: '7C3AED' })],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: `${c.name}  —  ${c.totalScore}/100 (${c.verdict})`, bold: true, size: 32, color: '0F172A' })],
          }),
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `Role: ${job.title} | Current: ${c.currentTitle} @ ${c.currentCompany} | Exp: ${c.yearsExperience} yrs | Notice: ${c.noticePeriodEstimate} | CTC: ${c.currentCTC || 'N/A'} / ${c.expectedCTC || 'N/A'}`,
                size: 18,
                color: '475569',
              }),
            ],
          }),
          heading('JD-Aligned Summary'),
          new Paragraph({ children: [new TextRun({ text: c.hiddenInsights?.jdAlignmentHeadline || c.aiSummary, bold: true, size: 20 })] }),
          new Paragraph({ spacing: { before: 40, after: 80 }, children: [new TextRun({ text: c.aiSummary, size: 19, color: '334155' })] }),
          heading('100-Point Rubric Breakdown'),
          rubricTable,
          heading('Skillset & Missing Skill Severity'),
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: `Verified Matched (${c.matchedSkills.length}): ${c.matchedSkills.join(', ') || 'None'}`, bold: true, size: 19, color: '059669' })],
          }),
          ...(c.missingSkillAnalysis || []).map(
            (g) =>
              new Paragraph({
                bullet: { level: 0 },
                spacing: { after: 40 },
                children: [
                  new TextRun({ text: `[${g.severity}] ${g.skill} (${g.depthNeeded}, ramp ${g.rampUpTime}): `, bold: true, size: 18, color: g.severity === 'Critical' ? 'E11D48' : g.severity === 'Moderate' ? 'D97706' : '64748B' }),
                  new TextRun({ text: g.impactSummary, size: 18, color: '334155' }),
                ],
              })
          ),
          heading('Company Stability & Tenure'),
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: `${c.stabilityAnalysis?.label || 'Unverified'} (${c.stabilityAnalysis?.averageTenureLabel || 'N/A'}) — ${c.stabilityAnalysis?.rationale || ''}`, size: 19 })],
          }),
          ...(c.employmentHistory || []).map(
            (h) =>
              new Paragraph({
                bullet: { level: 0 },
                spacing: { after: 40 },
                children: [new TextRun({ text: `${h.company} — ${h.role} | ${h.period} (${h.durationLabel}, ${h.stabilityFlag})`, size: 18 })],
              })
          ),
          heading('Visible & Invisible AI Insights'),
          ...(c.hiddenInsights?.unspokenStrengths || []).map(
            (s) => new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: `Strength Signal: ${s}`, size: 18, color: '065F46' })] })
          ),
          ...(c.hiddenInsights?.silentRisks || []).map(
            (r) => new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: `Silent Risk: ${r}`, size: 18, color: '92400E' })] })
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveBlob(blob, `${safeSlug(c.name)}-scorecard-${c.totalScore}.docx`);
}
