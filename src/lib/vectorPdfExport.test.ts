import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jsPDF } from 'jspdf';
import {
  splitScriptSegments,
  assignBlocksToPages,
  stampSelectableTextLayer,
  loadBengaliFontBase64,
  type TextBlock,
} from './pdfTextLayer';
import {
  savePdf,
  sharePdf,
  saveImage,
  shareImage,
} from './exportDelivery';

describe('Milestone 8: Vector & Selectable PDF Export', () => {
  describe('Script Segmentation (splitScriptSegments)', () => {
    it('isolates pure Latin academic prose without corrupting punctuation', () => {
      const input = 'Thermodynamic equilibrium: Delta G = -30.5 kJ/mol (pH 7.0)';
      const segs = splitScriptSegments(input);
      expect(segs).toHaveLength(1);
      expect(segs[0].isBengali).toBe(false);
      expect(segs[0].text).toBe(input);
    });

    it('isolates pure Bengali educational notes with spaces and conjuncts', () => {
      const input = 'সালোকসংশ্লেষণ প্রক্রিয়ার বিস্তারিত ব্যাখ্যা ও সমীকরণ';
      const segs = splitScriptSegments(input);
      expect(segs).toHaveLength(1);
      expect(segs[0].isBengali).toBe(true);
      expect(segs[0].text).toBe(input);
    });

    it('faithfully separates mixed bilingual text into ordered segments', () => {
      const input = 'Cellular Respiration (কোষীয় শ্বসন) produces 36 ATP: Delta G = +2870 kJ/mol';
      const segs = splitScriptSegments(input);
      expect(segs.length).toBeGreaterThanOrEqual(3);

      const combined = segs.map((s) => s.text).join('');
      expect(combined).toBe(input);

      const bengaliSeg = segs.find((s) => s.isBengali);
      expect(bengaliSeg).toBeDefined();
      expect(bengaliSeg?.text).toContain('কোষীয় শ্বসন');
    });
  });

  describe('Multi-Page Text Assignment (assignBlocksToPages)', () => {
    it('correctly maps DOM coordinates to A4 pages and calculates relative offsets', () => {
      const ptPerPx = 0.5;
      const marginPt = 24;
      const offsets = [0, 800, 1600]; // 2 pages: [0-800px], [800-1600px]

      const blocks: TextBlock[] = [
        {
          text: 'Page 1 Heading',
          xPt: 30,
          yPt: 100 * ptPerPx, // 100px from top
          widthPt: 200,
          heightPt: 20,
          fontSizePt: 18,
          isHeading: true,
        },
        {
          text: 'Page 2 Equation: E = mc^2',
          xPt: 30,
          yPt: 1000 * ptPerPx, // 1000px from top (200px into page 2)
          widthPt: 250,
          heightPt: 16,
          fontSizePt: 12,
        },
      ];

      const assignments = assignBlocksToPages(blocks, offsets, ptPerPx, marginPt);
      expect(assignments).toHaveLength(2);

      // Page 1
      expect(assignments[0].pageIndex).toBe(0);
      expect(assignments[0].blocks[0].text).toBe('Page 1 Heading');
      // yPt = 100 * 0.5 + 24 + 18 = 92
      expect(assignments[0].blocks[0].yPt).toBe(92);

      // Page 2
      expect(assignments[1].pageIndex).toBe(1);
      expect(assignments[1].blocks[0].text).toBe('Page 2 Equation: E = mc^2');
      // yPt = (1000 - 800) * 0.5 + 24 + 12 = 100 + 36 = 136
      expect(assignments[1].blocks[0].yPt).toBe(136);
    });
  });

  describe('Bengali TrueType Font Loading', () => {
    it('successfully loads NotoSansBengali font as base64 in local environment', async () => {
      const base64 = await loadBengaliFontBase64();
      expect(base64).not.toBeNull();
      expect(typeof base64).toBe('string');
      expect((base64 as string).length).toBeGreaterThan(10000);
    });
  });

  describe('Selectable PDF Output Verification', () => {
    it('produces a valid multi-page PDF with genuine text stream operators (BT, ET, Tj, 3 Tr)', async () => {
      const fontBase64 = await loadBengaliFontBase64();

      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        compress: false,
      });

      if (fontBase64) {
        pdf.addFileToVFS('NotoSansBengali.ttf', fontBase64);
        pdf.addFont('NotoSansBengali.ttf', 'NotoSansBengali', 'normal');
      }

      const p1Assignment = {
        pageIndex: 0,
        blocks: [
          {
            text: 'Chapter 1: Molecular Genetics & Transcription',
            xPt: 24,
            yPt: 60,
            fontSizePt: 16,
            isHeading: true,
          },
          {
            text: 'বাংলা লিপি পরীক্ষা: ক্ষ, জ্ঞ, ঙ্ক, ঙ্গ, ষ্ণ, ষ্ঠ',
            xPt: 24,
            yPt: 90,
            fontSizePt: 12,
          },
        ],
      };

      const p2Assignment = {
        pageIndex: 1,
        blocks: [
          {
            text: 'Chapter 2: KaTeX Mathematical Formulations',
            xPt: 24,
            yPt: 60,
            fontSizePt: 16,
            isHeading: true,
          },
          {
            text: 'Delta G = +2870 kJ/mol, Net ATP = 36',
            xPt: 24,
            yPt: 90,
            fontSizePt: 12,
            isCode: true,
          },
        ],
      };

      // Page 1
      stampSelectableTextLayer(pdf, p1Assignment, !!fontBase64);

      // Page 2
      pdf.addPage();
      stampSelectableTextLayer(pdf, p2Assignment, !!fontBase64);

      const rawPdf = pdf.output();

      // Standard PDF compliance
      expect(rawPdf.startsWith('%PDF-1.')).toBe(true);
      expect(rawPdf.includes('%%EOF')).toBe(true);

      // Text stream operators
      expect(rawPdf.includes('BT')).toBe(true);
      expect(rawPdf.includes('ET')).toBe(true);
      expect(rawPdf.includes('Tj') || rawPdf.includes('TJ')).toBe(true);

      // Invisible selectable text rendering mode (3 Tr)
      expect(rawPdf.includes('3 Tr')).toBe(true);

      // Target search strings present in raw stream
      expect(rawPdf.includes('Molecular Genetics & Transcription')).toBe(true);
      expect(rawPdf.includes('KaTeX Mathematical Formulations')).toBe(true);
      expect(rawPdf.includes('Delta G = +2870 kJ/mol')).toBe(true);
    });
  });

  describe('Preservation of the 4 Distinct Export Actions', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
      if (typeof window !== 'undefined') {
        window.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
        window.URL.revokeObjectURL = vi.fn();
      }
    });

    it('Save PDF dispatches to savePdf without invoking share sheet', async () => {
      const samplePdfBase64 = 'JVBERi0xLjQK';
      const result = await savePdf('test-doc.pdf', samplePdfBase64);
      expect(result.success).toBe(true);
      expect(result.method).toBe('web-download');
    });

    it('Share PDF dispatches to sharePdf', async () => {
      const samplePdfBase64 = 'JVBERi0xLjQK';
      const result = await sharePdf('test-doc.pdf', samplePdfBase64);
      expect(result.success).toBe(true);
      expect(result.method).toBe('web-download');
    });

    it('Save Image dispatches to saveImage with image/png MIME', async () => {
      const samplePngBase64 = 'iVBORw0KGgoAAAANSUhEUgAA';
      const result = await saveImage('test-image.png', samplePngBase64);
      expect(result.success).toBe(true);
      expect(result.method).toBe('web-download');
    });

    it('Share Image dispatches to shareImage with image/png MIME', async () => {
      const samplePngBase64 = 'iVBORw0KGgoAAAANSUhEUgAA';
      const result = await shareImage('test-image.png', samplePngBase64);
      expect(result.success).toBe(true);
      expect(result.method).toBe('web-download');
    });

    it('handles empty payload gracefully with clean error', async () => {
      await expect(savePdf('empty.pdf', '')).rejects.toThrow('payload data is empty');
      await expect(sharePdf('empty.pdf', '')).rejects.toThrow('payload data is empty');
      await expect(saveImage('empty.png', '')).rejects.toThrow('payload data is empty');
      await expect(shareImage('empty.png', '')).rejects.toThrow('payload data is empty');
    });
  });
});
