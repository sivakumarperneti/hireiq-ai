import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Serve the bundled PDF.js worker locally from /public so PDF parsing
// works reliably on Cloudflare Pages without any external CDN dependency.
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
}

export interface ParsedFileResult {
  fileName: string;
  text: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'unknown';
  charCount: number;
}

export async function parseUploadedFile(file: File): Promise<ParsedFileResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.rtf') || file.type === 'text/plain') {
    const text = await file.text();
    return {
      fileName: file.name,
      text: normalizeText(text),
      fileType: 'txt',
      charCount: text.length,
    };
  }

  if (lower.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const text = normalizeText(result.value || '');
    return {
      fileName: file.name,
      text,
      fileType: 'docx',
      charCount: text.length,
    };
  }

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    try {
      const buffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: buffer });
      const pdf = await loadingTask.promise;
      const pageTexts: string[] = [];

      for (let i = 1; i <= Math.min(pdf.numPages, 15); i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        // Reconstruct lines using vertical Y-coordinate jumps so bullets & headers survive cleanly
        let lastY: number | null = null;
        const lines: string[] = [];
        let currentLine = '';

        for (const item of content.items) {
          if (!('str' in item)) continue;
          const str = item.str;
          const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            if (currentLine.trim()) lines.push(currentLine.trim());
            currentLine = str;
          } else {
            currentLine += currentLine && str && !currentLine.endsWith(' ') && !str.startsWith(' ') ? ` ${str}` : str;
          }
          if (y !== null) lastY = y;
        }
        if (currentLine.trim()) lines.push(currentLine.trim());
        pageTexts.push(lines.join('\n'));
      }

      const text = normalizeText(pageTexts.join('\n\n'));
      return {
        fileName: file.name,
        text,
        fileType: 'pdf',
        charCount: text.length,
      };
    } catch (err) {
      throw new Error(
        `Could not parse PDF "${file.name}". Please ensure it is a text-based PDF (not a scanned image) or paste the text directly. (${err instanceof Error ? err.message : 'parse error'})`
      );
    }
  }

  const fallbackText = await file.text();
  return {
    fileName: file.name,
    text: normalizeText(fallbackText),
    fileType: 'unknown',
    charCount: fallbackText.length,
  };
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\(cid:\d+\)/g, '')
    .replace(/[\u2022\u25CF\u25AA\u25E6\u2023\u2043]/g, '- ')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
