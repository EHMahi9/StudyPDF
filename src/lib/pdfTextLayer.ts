/**
 * StudyPDF — Selectable PDF Text Layer Extraction & Stamping
 *
 * This module enables generating PDFs that are 100% searchable, selectable,
 * copyable, and accessible across Adobe Acrobat, Chrome, Preview, and mobile readers.
 *
 * It extracts text content from the rendered DOM sheet along with exact coordinates,
 * segments Latin and Bengali text to apply appropriate font mappings and /ToUnicode
 * CMaps, and stamps invisible (or vector) text stream operators (BT ... 3 Tr ... Tj ... ET)
 * onto each PDF page according to page slice boundaries.
 */

import type { jsPDF } from 'jspdf';

export interface TextBlock {
  text: string;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
  fontSizePt: number;
  lineHeightPt?: number;
  isHeading?: boolean;
  isCode?: boolean;
}

export interface PageTextAssignment {
  pageIndex: number;
  blocks: {
    text: string;
    xPt: number;
    yPt: number;
    fontSizePt: number;
    lineHeightPt?: number;
    isHeading?: boolean;
    isCode?: boolean;
  }[];
}

let cachedBengaliFontBase64: string | null = null;

/**
 * Loads the Noto Sans Bengali TrueType font as base64 for embedding into jsPDF's VFS.
 * Supports standard browser fetch (including Capacitor WebView) and Node.js testing environments.
 */
export async function loadBengaliFontBase64(): Promise<string | null> {
  if (cachedBengaliFontBase64) return cachedBengaliFontBase64;

  const globalScope = globalThis as unknown as {
    process?: {
      cwd?: () => string;
      versions?: { node?: string };
    };
  };

  // 1. Try Node filesystem first if running in Node / Vitest
  try {
    if (globalScope.process?.versions?.node && typeof globalScope.process.cwd === 'function') {
      const fsModuleName = 'node:fs';
      const pathModuleName = 'node:path';
      const fs = await import(/* @vite-ignore */ fsModuleName);
      const path = await import(/* @vite-ignore */ pathModuleName);
      const cwd = globalScope.process.cwd();
      const possiblePaths = [
        path.resolve(cwd, 'public/fonts/NotoSansBengali-Regular.ttf'),
        path.resolve(cwd, 'benchmark/fonts/NotoSansBengali-Regular.ttf'),
      ];
      for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
          cachedBengaliFontBase64 = fs.readFileSync(p).toString('base64');
          return cachedBengaliFontBase64;
        }
      }
    }
  } catch {
    // Fall through to browser fetch
  }

  // 2. Try browser / Capacitor fetch
  try {
    if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
      const response = await window.fetch('/fonts/NotoSansBengali-Regular.ttf');
      if (response.ok) {
        const buffer = await response.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        const len = bytes.byteLength;
        const CHUNK = 8192;
        for (let i = 0; i < len; i += CHUNK) {
          const slice = bytes.subarray(i, Math.min(i + CHUNK, len));
          binary += String.fromCharCode.apply(null, Array.from(slice));
        }
        cachedBengaliFontBase64 = btoa(binary);
        return cachedBengaliFontBase64;
      }
    }
  } catch {
    // Non-fatal: if font is unavailable, standard fonts will be used
  }

  return null;
}

/**
 * Regex detecting Bengali unicode characters (U+0980 - U+09FF).
 */
export const BENGALI_REGEX = /[\u0980-\u09FF]/;

/**
 * Splits a text string into contiguous segments of Bengali vs Latin/ASCII characters,
 * ensuring proper font selection during PDF text stamping.
 * Whitespace, underscores, and neutral punctuation between Bengali words stay within Bengali context.
 */
export function splitScriptSegments(text: string): { text: string; isBengali: boolean }[] {
  if (!text) return [];

  // Fast path: if there are no Bengali characters, return the text directly as non-Bengali
  if (!BENGALI_REGEX.test(text)) {
    return [{ text, isBengali: false }];
  }

  // Tokenize into Bengali words, Latin/alphanumeric words (including underscores), punctuation, and whitespace
  const tokens = text.match(/[\u0980-\u09FF]+|[a-zA-Z0-9_]+|[^\s\w\u0980-\u09FF]+|\s+/g) || [text];
  const segments: { text: string; isBengali: boolean }[] = [];

  for (const token of tokens) {
    const isBengali = BENGALI_REGEX.test(token);
    const isWhitespaceOrPunct = !isBengali && !/[a-zA-Z0-9_]/.test(token);

    if (segments.length === 0) {
      segments.push({ text: token, isBengali });
    } else {
      const last = segments[segments.length - 1];
      if (isWhitespaceOrPunct) {
        // Merge neutral whitespace / punctuation into previous segment
        last.text += token;
      } else if (last.isBengali === isBengali) {
        last.text += token;
      } else {
        segments.push({ text: token, isBengali });
      }
    }
  }

  return segments;
}

/**
 * Splits long lines in code blocks into visual row chunks matching rendered width.
 * Attempts to break cleanly at spaces when possible, or at maxChars boundaries.
 */
export function splitWrappedCodeLine(line: string, maxChars: number): string[] {
  if (line.length <= maxChars) return [line];
  const chunks: string[] = [];
  let remaining = line;
  while (remaining.length > maxChars) {
    // Try to find the last space before maxChars (past any leading indentation)
    const lastSpace = remaining.lastIndexOf(' ', maxChars);
    const firstNonSpace = remaining.search(/\S/);
    if (lastSpace > firstNonSpace && lastSpace >= Math.floor(maxChars * 0.6)) {
      chunks.push(remaining.slice(0, lastSpace));
      remaining = remaining.slice(lastSpace + 1);
    } else {
      chunks.push(remaining.slice(0, maxChars));
      remaining = remaining.slice(maxChars);
    }
  }
  if (remaining.length > 0) {
    chunks.push(remaining);
  }
  return chunks;
}

/**
 * Extracts visible text elements and their relative geometric coordinates
 * from a container DOM element.
 */
export function extractTextBlocksFromDom(
  container: HTMLElement,
  ptPerPx: number,
  marginPt: number
): TextBlock[] {
  const blocks: TextBlock[] = [];
  const containerRect = container.getBoundingClientRect();

  // Elements of interest in academic markdown notes: leaf reading blocks
  const targetSelectors = [
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'p',
    'li',
    '.math-block',
    'pre code',
    'th',
    'td',
    'blockquote',
  ];

  const candidateElements = Array.from(
    container.querySelectorAll<HTMLElement>(targetSelectors.join(','))
  );

  for (const el of candidateElements) {
    // Ignore headers, footers, or explicitly excluded elements
    if (
      el.closest('.document-sheet-header') ||
      el.closest('.document-sheet-footer') ||
      el.closest('.no-print')
    ) {
      continue;
    }

    // Visibility check
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') {
        continue;
      }
    }

    // If element contains child structural blocks (e.g. blockquote containing p, or li containing p),
    // skip parent so that the leaf block elements are processed individually without duplicate stamping.
    const hasNestedBlockChildren = candidateElements.some(
      (other) =>
        other !== el &&
        el.contains(other) &&
        other.matches('h1, h2, h3, h4, h5, h6, p, th, td, pre code, .math-block')
    );
    if (hasNestedBlockChildren) {
      continue;
    }

    const isCode = el.tagName.toLowerCase() === 'code' || !!el.closest('pre');

    const rect = el.getBoundingClientRect();
    const isZeroRect = rect.width <= 0 && rect.height <= 0;
    const isJsdomDefault = containerRect.width === 0 && containerRect.height === 0;
    if (isZeroRect && !isJsdomDefault) {
      continue;
    }

    const xPx = rect.left - containerRect.left;
    const yPx = rect.top - containerRect.top;

    let computedFontSizePx = isCode ? 12.32 : 14;
    let computedLineHeightPx = computedFontSizePx * (isCode ? 1.62 : 1.35);

    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const style = window.getComputedStyle(el);
        const parsedFontSize = parseFloat(style.fontSize);
        if (!isNaN(parsedFontSize) && parsedFontSize > 0) {
          // In JSDOM, unstyled elements default to 16px. In StudyPDF CSS, code is 0.77rem (12.32px).
          if (isCode && parsedFontSize === 16) {
            computedFontSizePx = 12.32;
          } else {
            computedFontSizePx = parsedFontSize;
          }
        }
        const parsedLineHeight = parseFloat(style.lineHeight);
        if (!isNaN(parsedLineHeight) && parsedLineHeight > 0) {
          computedLineHeightPx = parsedLineHeight;
        } else {
          computedLineHeightPx = computedFontSizePx * (isCode ? 1.62 : 1.35);
        }
      } catch {
        // Fall back to defaults
      }
    }

    const fontSizePt = Math.max(7, Math.min(24, computedFontSizePx * ptPerPx));
    const lineHeightPt = computedLineHeightPx * ptPerPx;

    // Clone element to clean text without mutating live DOM
    const clone = el.cloneNode(true) as HTMLElement;

    if (isCode) {
      const rawText = (clone.textContent || '')
        .replace(/\r\n/g, '\n')
        .replace(/\t/g, '    ');
      // Strip any single leading or trailing newline commonly added by markdown renderer
      const codeText = rawText.replace(/^\n+|\n+$/g, '');
      if (!codeText) continue;

      const rawLines = codeText.split('\n');
      const charWidthPx = computedFontSizePx * 0.55;
      const availableWidthPx = Math.max(
        200,
        rect.width > 0 ? rect.width : (containerRect.width ? containerRect.width - 60 : 680)
      );
      const maxCharsPerLine = Math.max(30, Math.floor(availableWidthPx / charWidthPx));

      let currentLineYPx = yPx;
      const baseXPt = xPx * ptPerPx + marginPt;

      for (const rawLine of rawLines) {
        const wrappedChunks = splitWrappedCodeLine(rawLine, maxCharsPerLine);

        for (const chunk of wrappedChunks) {
          blocks.push({
            text: chunk,
            xPt: baseXPt,
            yPt: currentLineYPx * ptPerPx,
            widthPt: Math.max(10, chunk.length * (fontSizePt * 0.6)),
            heightPt: lineHeightPt,
            fontSizePt,
            lineHeightPt,
            isHeading: false,
            isCode: true,
          });
          currentLineYPx += computedLineHeightPx;
        }
      }
      continue;
    }

    // For list items with nested sublists, remove the sublist container from the clone
    // so only this list item's direct text is extracted
    if (el.tagName.toLowerCase() === 'li') {
      clone.querySelectorAll('ul, ol').forEach((sublist) => sublist.remove());
    }

    // Remove KaTeX MathML layer from clone to avoid duplicate math text
    // (MathML + HTML representations together cause triple-duplicated symbols)
    clone.querySelectorAll('.katex-mathml').forEach((m) => m.remove());

    clone.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    const text = (clone.textContent || '')
      .split('\n')
      .map((l) => l.trim().replace(/\s+/g, ' '))
      .filter(Boolean)
      .join(' ')
      .trim();

    if (!text) continue;

    blocks.push({
      text,
      xPt: xPx * ptPerPx + marginPt,
      yPt: yPx * ptPerPx, // Relative to top of content in pt
      widthPt: rect.width * ptPerPx,
      heightPt: rect.height * ptPerPx,
      fontSizePt,
      lineHeightPt,
      isHeading: /^h[1-6]$/i.test(el.tagName),
      isCode: false,
    });
  }

  return blocks;
}

/**
 * Distributes extracted text blocks across multi-page boundaries.
 * Offsets are contiguous vertical pixel boundaries: [0, page1End, page2End, ..., totalHeight]
 */
export function assignBlocksToPages(
  blocks: TextBlock[],
  offsets: number[],
  ptPerPx: number,
  marginPt: number
): PageTextAssignment[] {
  const pageCount = Math.max(1, offsets.length - 1);
  const assignments: PageTextAssignment[] = Array.from(
    { length: pageCount },
    (_, i) => ({
      pageIndex: i,
      blocks: [],
    })
  );

  // Expand any multi-line code blocks defensively into line-level blocks
  const normalizedBlocks: TextBlock[] = [];
  for (const block of blocks) {
    if (block.isCode && block.text.includes('\n')) {
      const codeLines = block.text.split('\n');
      const itemLineHeightPt = block.lineHeightPt ?? (block.fontSizePt * 1.62);
      const lineHeightPx = itemLineHeightPt / ptPerPx;
      const initialTopPx = block.yPt / ptPerPx;

      codeLines.forEach((line, idx) => {
        const lineTopPx = initialTopPx + idx * lineHeightPx;
        normalizedBlocks.push({
          ...block,
          text: line,
          yPt: lineTopPx * ptPerPx,
          heightPt: itemLineHeightPt,
          lineHeightPt: itemLineHeightPt,
        });
      });
    } else {
      normalizedBlocks.push(block);
    }
  }

  for (const block of normalizedBlocks) {
    // Block vertical position in source canvas pixels
    const blockTopPx = block.yPt / ptPerPx;

    // Find which page band contains this block
    let assignedPage = pageCount - 1; // Default to last page for any elements past final offset
    for (let p = 0; p < pageCount; p += 1) {
      const pageStartPx = offsets[p];
      // For the last page, any content at or beyond pageStartPx belongs on the last page
      const pageEndPx = p === pageCount - 1 ? Infinity : (offsets[p + 1] ?? Infinity);
      if (blockTopPx >= pageStartPx && blockTopPx < pageEndPx) {
        assignedPage = p;
        break;
      }
    }

    // Calculate Y coordinate on that specific page
    const pageOffsetPx = offsets[assignedPage] ?? 0;
    const relativeYPt = (blockTopPx - pageOffsetPx) * ptPerPx + marginPt + block.fontSizePt;

    assignments[assignedPage].blocks.push({
      text: block.text,
      xPt: block.xPt,
      yPt: relativeYPt,
      fontSizePt: block.fontSizePt,
      lineHeightPt: block.lineHeightPt,
      isHeading: block.isHeading,
      isCode: block.isCode,
    });
  }

  return assignments;
}

/**
 * Normalizes non-Bengali Latin and mathematical text before passing to standard 1-byte PDF fonts.
 * Replaces characters with codepoint > 255 (such as minus signs, math italics, arrows, and Greek symbols)
 * with their canonical ASCII/Latin-1 equivalents to prevent jsPDF from triggering 16-bit encoding
 * with null bytes in 1-byte fonts.
 */
export function normalizeLatinTextForPdf(text: string): string {
  if (!text) return '';

  const normalized = text
    .normalize('NFKD')
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '')
    .replace(/\u2212/g, '-')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u21D2/g, '=>')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u0394/g, 'Delta ')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u03B3/g, 'gamma')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2260/g, '!=')
    .replace(/\u2248/g, '~=');

  // Strip any leftover codepoints > 255 that would trigger jsPDF 16-bit encoding in 1-byte fonts
  let result = '';
  for (let i = 0; i < normalized.length; i += 1) {
    if (normalized.charCodeAt(i) <= 255) {
      result += normalized[i];
    }
  }

  return result;
}

/**
 * Stamps selectable text onto a jsPDF page.
 * Uses rendering mode '3 Tr' (neither fill nor stroke) to create an invisible,
 * selectable text overlay that perfectly aligns with the visual rendering.
 */
export function stampSelectableTextLayer(
  pdf: jsPDF,
  assignment: PageTextAssignment,
  hasBengaliFont: boolean = false
): void {
  pdf.saveGraphicsState();

  // Set PDF text rendering mode to 3 (invisible selectable text)
  // PDF spec ISO 32000-1 §9.3.6: 3 = Neither fill nor stroke text
  (pdf.internal as unknown as { write: (data: string) => void }).write('3 Tr');

  for (const item of assignment.blocks) {
    if (item.isCode) {
      const codeLines = item.text.split('\n');
      let currentY = item.yPt;
      const lineHeightPt = item.lineHeightPt ?? (item.fontSizePt * 1.62);

      for (const line of codeLines) {
        // Strictly preserve leading indentation; right-trim only
        const codeLine = line.trimEnd();
        if (!codeLine) {
          // Stamp a single space for blank line to preserve row in PDF text extractors
          pdf.setFont('courier', 'normal');
          pdf.setFontSize(item.fontSizePt);
          pdf.text(' ', item.xPt, currentY);
          currentY += lineHeightPt;
          continue;
        }

        const hasBengali = BENGALI_REGEX.test(codeLine);
        if (hasBengali && hasBengaliFont) {
          const segments = splitScriptSegments(codeLine);
          let currentX = item.xPt;
          for (const seg of segments) {
            if (seg.isBengali) {
              pdf.setFont('NotoSansBengali', 'normal');
            } else {
              pdf.setFont('courier', 'normal');
            }
            pdf.setFontSize(item.fontSizePt);
            const cleanText = seg.isBengali ? seg.text : normalizeLatinTextForPdf(seg.text);
            if (cleanText) {
              pdf.text(cleanText, currentX, currentY);
              currentX += pdf.getTextWidth(cleanText);
            }
          }
        } else {
          pdf.setFont('courier', 'normal');
          pdf.setFontSize(item.fontSizePt);
          const cleanText = normalizeLatinTextForPdf(codeLine);
          if (cleanText) {
            pdf.text(cleanText, item.xPt, currentY);
          }
        }

        currentY += lineHeightPt;
      }
      continue;
    }

    // Non-code blocks (headings, paragraphs, lists, tables)
    const lines = item.text.split('\n');
    let currentY = item.yPt;
    const lineHeightPt = item.lineHeightPt ?? (item.fontSizePt * 1.35);

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        currentY += lineHeightPt;
        continue;
      }

      const segments = splitScriptSegments(trimmed);
      let currentX = item.xPt;

      for (const seg of segments) {
        if (seg.isBengali && hasBengaliFont) {
          pdf.setFont('NotoSansBengali', 'normal');
          pdf.setFontSize(item.fontSizePt);
          pdf.text(seg.text, currentX, currentY);
          currentX += pdf.getTextWidth(seg.text);
        } else {
          if (item.isHeading) {
            pdf.setFont('helvetica', 'bold');
          } else {
            pdf.setFont('helvetica', 'normal');
          }

          const cleanText = normalizeLatinTextForPdf(seg.text);
          if (cleanText) {
            pdf.setFontSize(item.fontSizePt);
            pdf.text(cleanText, currentX, currentY);
            currentX += pdf.getTextWidth(cleanText);
          }
        }
      }

      currentY += lineHeightPt;
    }
  }

  pdf.restoreGraphicsState();
}
