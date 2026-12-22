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
        const line = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ');
        pageTexts.push(line);
      }
      const text = normalizeText(pageTexts.join('\n\n'));
      return {
        fileName: file.name,
        text,
        fileType: 'pdf',
        charCount: text.length,
      };
    } catch (err) {
      // Fallback: extract printable ASCII/UTF-8 strings if PDF worker fails offline
      const text = await file.text();
      const cleaned = text.replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s{3,}/g, ' ').trim();
      throw new Error(
        `Could not fully parse PDF "${file.name}". Please ensure internet access for the PDF worker or paste the text directly. (${err instanceof Error ? err.message : 'parse error'}) ${cleaned.length > 0 ? '' : ''}`
      );
    }
  }

  // Try plain text fallback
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
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
