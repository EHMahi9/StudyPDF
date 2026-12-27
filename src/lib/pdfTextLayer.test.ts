import { describe, it, expect } from 'vitest';
import {
  splitScriptSegments,
  assignBlocksToPages,
  stampSelectableTextLayer,
  loadBengaliFontBase64,
  extractTextBlocksFromDom,
  normalizeLatinTextForPdf,
  splitWrappedCodeLine,
  type TextBlock,
} from './pdfTextLayer';
import { jsPDF } from 'jspdf';

describe('pdfTextLayer', () => {
  describe('splitScriptSegments', () => {
    it('splits purely Latin text into a single non-Bengali segment', () => {
      const segs = splitScriptSegments('Photosynthesis and Cellular Respiration');
      expect(segs).toHaveLength(1);
      expect(segs[0].isBengali).toBe(false);
      expect(segs[0].text).toBe('Photosynthesis and Cellular Respiration');
    });

    it('splits purely Bengali text into a single Bengali segment', () => {
      const segs = splitScriptSegments('সালোকসংশ্লেষণ ও কোষীয় শ্বসন');
      expect(segs).toHaveLength(1);
      expect(segs[0].isBengali).toBe(true);
      expect(segs[0].text).toBe('সালোকসংশ্লেষণ ও কোষীয় শ্বসন');
    });

    it('accurately splits mixed Latin and Bengali text into alternating segments', () => {
      const segs = splitScriptSegments('Cellular Respiration (কোষীয় শ্বসন): Delta G = +2870 kJ/mol');
      expect(segs.length).toBeGreaterThanOrEqual(3);

      const bengaliSeg = segs.find((s) => s.isBengali);
      expect(bengaliSeg).toBeDefined();
      expect(bengaliSeg?.text).toContain('কোষীয় শ্বসন');
    });

    it('handles empty text cleanly', () => {
      expect(splitScriptSegments('')).toEqual([]);
    });

    it('preserves code identifiers with underscores without deleting or splitting underscores', () => {
      const testCases = [
        'search_matrix',
        'backward_propagation',
        'learning_rate',
        '_initialize_parameters',
        'MAX_BUFFER_SIZE_2026',
        '__init__',
      ];

      for (const id of testCases) {
        const segs = splitScriptSegments(id);
        expect(segs).toHaveLength(1);
        expect(segs[0].isBengali).toBe(false);
        expect(segs[0].text).toBe(id);
      }
    });

    it('preserves identifiers with underscores when embedded in mixed Bengali prose', () => {
      const input = 'ফাংশন search_matrix এবং backward_propagation সঠিকভাবে কাজ করছে';
      const segs = splitScriptSegments(input);
      const combined = segs.map((s) => s.text).join('');
      expect(combined).toBe(input);

      const searchSeg = segs.find((s) => s.text.includes('search_matrix'));
      expect(searchSeg).toBeDefined();
      expect(searchSeg?.isBengali).toBe(false);

      const backpropSeg = segs.find((s) => s.text.includes('backward_propagation'));
      expect(backpropSeg).toBeDefined();
      expect(backpropSeg?.isBengali).toBe(false);
    });
  });

  describe('splitWrappedCodeLine', () => {
    it('does not wrap lines that fit within maxChars', () => {
      const line = 'def search_matrix(self, matrix: list[list[int]], target: int) -> bool:';
      expect(splitWrappedCodeLine(line, 100)).toEqual([line]);
    });

    it('cleanly splits long lines past maxChars at space boundaries when possible', () => {
      const line = 'const response = await fetch(`${endpoint}?includeTrash=${includeTrash}&limit=${limit}`, { headers: authHeaders });';
      const chunks = splitWrappedCodeLine(line, 60);
      expect(chunks.length).toBeGreaterThanOrEqual(2);
      expect(chunks.join(' ')).toContain('const response = await fetch');
    });

    it('handles empty line without errors', () => {
      expect(splitWrappedCodeLine('', 80)).toEqual(['']);
    });
  });

  describe('assignBlocksToPages', () => {
    it('accurately distributes blocks across page boundaries', () => {
      const ptPerPx = 0.5;
      const marginPt = 24;
      const offsets = [0, 1000, 2000]; // 2 pages: [0-1000], [1000-2000]

      const blocks: TextBlock[] = [
        {
          text: 'Page 1 Heading',
          xPt: 30,
          yPt: 100 * ptPerPx, // 100px down (page 1)
          widthPt: 200,
          heightPt: 20,
          fontSizePt: 16,
          isHeading: true,
        },
        {
          text: 'Page 2 Content',
          xPt: 30,
          yPt: 1200 * ptPerPx, // 1200px down (page 2)
          widthPt: 300,
          heightPt: 15,
          fontSizePt: 12,
        },
      ];

      const assignments = assignBlocksToPages(blocks, offsets, ptPerPx, marginPt);
      expect(assignments).toHaveLength(2);

      expect(assignments[0].pageIndex).toBe(0);
      expect(assignments[0].blocks).toHaveLength(1);
      expect(assignments[0].blocks[0].text).toBe('Page 1 Heading');

      expect(assignments[1].pageIndex).toBe(1);
      expect(assignments[1].blocks).toHaveLength(1);
      expect(assignments[1].blocks[0].text).toBe('Page 2 Content');
      // Relative Y on page 2: (1200 - 1000) * 0.5 + 24 + 12 = 100 + 36 = 136
      expect(assignments[1].blocks[0].yPt).toBeCloseTo(136, 1);
    });

    it('distributes discrete code lines across page boundaries without negative coordinates', () => {
      const ptPerPx = 0.75;
      const marginPt = 24;
      const offsets = [0, 500, 1000]; // Page 1: 0-500px, Page 2: 500-1000px

      // 10 lines of code starting at 400px (each line 20px high)
      // Lines 0-4 are at 400, 420, 440, 460, 480 (Page 1)
      // Lines 5-9 are at 500, 520, 540, 560, 580 (Page 2)
      const blocks: TextBlock[] = Array.from({ length: 10 }, (_, i) => ({
        text: `line_${i}_content`,
        xPt: 30,
        yPt: (400 + i * 20) * ptPerPx,
        widthPt: 150,
        heightPt: 20 * ptPerPx,
        fontSizePt: 10,
        lineHeightPt: 20 * ptPerPx,
        isCode: true,
      }));

      const assignments = assignBlocksToPages(blocks, offsets, ptPerPx, marginPt);
      expect(assignments).toHaveLength(2);

      // Page 1 gets lines 0-4
      expect(assignments[0].blocks).toHaveLength(5);
      expect(assignments[0].blocks[0].text).toBe('line_0_content');
      expect(assignments[0].blocks[4].text).toBe('line_4_content');
      for (const b of assignments[0].blocks) {
        expect(b.yPt).toBeGreaterThan(0);
        expect(b.yPt).toBeLessThan(500 * ptPerPx + marginPt + 20);
      }

      // Page 2 gets lines 5-9
      expect(assignments[1].blocks).toHaveLength(5);
      expect(assignments[1].blocks[0].text).toBe('line_5_content');
      expect(assignments[1].blocks[4].text).toBe('line_9_content');
      // Relative Y on Page 2 must be positive and near the top margin
      expect(assignments[1].blocks[0].yPt).toBeCloseTo((500 - 500) * ptPerPx + marginPt + 10, 1);
      for (const b of assignments[1].blocks) {
        expect(b.yPt).toBeGreaterThan(0);
      }
    });

    it('defensively expands multi-line code block into discrete lines when passed to assignBlocksToPages', () => {
      const ptPerPx = 0.75;
      const marginPt = 24;
      const offsets = [0, 500, 1000];

      // A single TextBlock containing multiple lines crossing 500px boundary
      const multiLineBlock: TextBlock = {
        text: 'line_0\nline_1\nline_2\nline_3',
        xPt: 30,
        yPt: 460 * ptPerPx, // starts at 460px
        widthPt: 200,
        heightPt: 80 * ptPerPx,
        fontSizePt: 10,
        lineHeightPt: 20 * ptPerPx, // 20px per line
        isCode: true,
      };

      const assignments = assignBlocksToPages([multiLineBlock], offsets, ptPerPx, marginPt);
      expect(assignments).toHaveLength(2);

      // line_0 is at 460px (Page 1)
      // line_1 is at 480px (Page 1)
      // line_2 is at 500px (Page 2)
      // line_3 is at 520px (Page 2)
      expect(assignments[0].blocks).toHaveLength(2);
      expect(assignments[0].blocks[0].text).toBe('line_0');
      expect(assignments[0].blocks[1].text).toBe('line_1');

      expect(assignments[1].blocks).toHaveLength(2);
      expect(assignments[1].blocks[0].text).toBe('line_2');
      expect(assignments[1].blocks[1].text).toBe('line_3');
      expect(assignments[1].blocks[0].yPt).toBeGreaterThan(0);
    });
  });

  describe('stampSelectableTextLayer & PDF Generation', () => {
    it('generates a multi-page PDF containing searchable text streams and 3 Tr operator', async () => {
      const fontBase64 = await loadBengaliFontBase64();
      const hasFont = !!fontBase64;

      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        compress: false,
      });

      if (fontBase64) {
        pdf.addFileToVFS('NotoSansBengali.ttf', fontBase64);
        pdf.addFont('NotoSansBengali.ttf', 'NotoSansBengali', 'normal');
      }

      const assignment1 = {
        pageIndex: 0,
        blocks: [
          {
            text: 'Chapter 1: Principles of Cellular Respiration',
            xPt: 24,
            yPt: 60,
            fontSizePt: 16,
            isHeading: true,
          },
          {
            text: 'সালোকসংশ্লেষণ (Photosynthesis) Overview',
            xPt: 24,
            yPt: 100,
            fontSizePt: 12,
          },
        ],
      };

      const assignment2 = {
        pageIndex: 1,
        blocks: [
          {
            text: 'Chapter 2: Mathematical Analysis & Energy Yield',
            xPt: 24,
            yPt: 60,
            fontSizePt: 16,
            isHeading: true,
          },
          {
            text: 'Formula: Delta G = +2870 kJ/mol, ATP Yield = 36',
            xPt: 24,
            yPt: 100,
            fontSizePt: 12,
            isCode: true,
          },
        ],
      };

      // Stamp Page 1
      stampSelectableTextLayer(pdf, assignment1, hasFont);

      // Add Page 2 and Stamp
      pdf.addPage();
      stampSelectableTextLayer(pdf, assignment2, hasFont);

      const rawPdf = pdf.output();

      // 1. Structural validity
      expect(rawPdf.startsWith('%PDF-1.')).toBe(true);
      expect(rawPdf.includes('%%EOF')).toBe(true);

      // 2. Vector text stream operators
      expect(rawPdf.includes('BT')).toBe(true);
      expect(rawPdf.includes('ET')).toBe(true);
      expect(rawPdf.includes('Tj') || rawPdf.includes('TJ')).toBe(true);

      // 3. Invisible selectable text mode: 3 Tr
      expect(rawPdf.includes('3 Tr')).toBe(true);

      // 4. Target search strings in stream
      expect(rawPdf.includes('Principles of Cellular Respiration')).toBe(true);
      expect(rawPdf.includes('Delta G = +2870 kJ/mol')).toBe(true);
    });

    it('preserves leading spaces and underscores in stamped code blocks without stripping', () => {
      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        compress: false,
      });

      const assignment = {
        pageIndex: 0,
        blocks: [
          {
            text: 'class Solution:',
            xPt: 24,
            yPt: 50,
            fontSizePt: 10,
            lineHeightPt: 16.2,
            isCode: true,
          },
          {
            text: '    def search_matrix(self, matrix: list[list[int]], target: int) -> bool:',
            xPt: 24,
            yPt: 66.2,
            fontSizePt: 10,
            lineHeightPt: 16.2,
            isCode: true,
          },
          {
            text: '        if not matrix or not matrix[0]:',
            xPt: 24,
            yPt: 82.4,
            fontSizePt: 10,
            lineHeightPt: 16.2,
            isCode: true,
          },
          {
            text: '            return False',
            xPt: 24,
            yPt: 98.6,
            fontSizePt: 10,
            lineHeightPt: 16.2,
            isCode: true,
          },
        ],
      };

      stampSelectableTextLayer(pdf, assignment, false);
      const rawPdf = pdf.output();

      // Check that underscores are preserved
      expect(rawPdf.includes('search_matrix')).toBe(true);

      // Check that leading spaces are stamped
      expect(rawPdf.includes('    def search_matrix')).toBe(true);
      expect(rawPdf.includes('        if not matrix')).toBe(true);
      expect(rawPdf.includes('            return False')).toBe(true);
    });

    it('stamps blank lines as space tokens to preserve vertical line spacing in text extractors', () => {
      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        compress: false,
      });

      const assignment = {
        pageIndex: 0,
        blocks: [
          {
            text: 'def func_a():\n    pass\n\ndef func_b():\n    pass',
            xPt: 24,
            yPt: 50,
            fontSizePt: 10,
            lineHeightPt: 16.2,
            isCode: true,
          },
        ],
      };

      stampSelectableTextLayer(pdf, assignment, false);
      const rawPdf = pdf.output();

      expect(rawPdf.includes('func_a')).toBe(true);
      expect(rawPdf.includes('func_b')).toBe(true);
      // Ensure space token was stamped
      expect(rawPdf.includes('( ) Tj') || rawPdf.includes('[( )] TJ')).toBe(true);
    });
  });

  describe('extractTextBlocksFromDom', () => {
    it('preserves entire paragraph containing inline KaTeX formula without dropping prose or duplicating symbols', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <p>The Gibbs Free Energy is <span class="katex"><span class="katex-mathml"><math><semantics><annotation encoding="application/x-tex">\\Delta G</annotation><mrow><mi mathvariant="normal">Δ</mi><mi>G</mi></mrow></semantics></math></span><span class="katex-html" aria-hidden="true"><span class="base"><span class="mord">Δ</span><span class="mord mathnormal">G</span></span></span></span> = -2870 kJ/mol under standard conditions.</p>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(1);
      expect(blocks[0].isHeading).toBe(false);
      expect(blocks[0].text).toBe('The Gibbs Free Energy is ΔG = -2870 kJ/mol under standard conditions.');
      expect(blocks[0].text).not.toContain('\\Delta G');
      expect(blocks[0].text).not.toContain('ΔGΔG');
    });

    it('extracts list items containing inline code and sublists without dropping parent item text', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <ul>
          <li>Step 1: Run <code>npm test</code> for validation
            <ul>
              <li>Substep 1a: Check coverage</li>
            </ul>
          </li>
          <li>Step 2: Complete</li>
        </ul>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(3);
      expect(blocks[0].text).toBe('Step 1: Run npm test for validation');
      expect(blocks[1].text).toBe('Substep 1a: Check coverage');
      expect(blocks[2].text).toBe('Step 2: Complete');
    });

    it('extracts table headers and cells accurately with mixed Bengali and English content', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>প্রক্রিয়া (Process)</th><th>অবস্থান (Location)</th></tr>
          </thead>
          <tbody>
            <tr><td>সালোকসংশ্লেষণ</td><td>ক্লোরোপ্লাস্ট (Chloroplast)</td></tr>
          </tbody>
        </table>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(4);
      expect(blocks[0].text).toBe('প্রক্রিয়া (Process)');
      expect(blocks[1].text).toBe('অবস্থান (Location)');
      expect(blocks[2].text).toBe('সালোকসংশ্লেষণ');
      expect(blocks[3].text).toBe('ক্লোরোপ্লাস্ট (Chloroplast)');
    });

    it('correctly splits code blocks into line-level TextBlocks preserving indentation and line order', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <pre><code>function test() {\n  return 42;\n}</code></pre>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(3);
      expect(blocks[0].isCode).toBe(true);
      expect(blocks[0].text).toBe('function test() {');
      expect(blocks[1].isCode).toBe(true);
      expect(blocks[1].text).toBe('  return 42;');
      expect(blocks[2].isCode).toBe(true);
      expect(blocks[2].text).toBe('}');

      // Y positions must advance progressively for each line
      expect(blocks[1].yPt).toBeGreaterThan(blocks[0].yPt);
      expect(blocks[2].yPt).toBeGreaterThan(blocks[1].yPt);
      expect(blocks[0].lineHeightPt).toBeGreaterThan(0);
    });

    it('converts tab characters in code blocks to 4 spaces consistently', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <pre><code>class Service:\n\tdef handle(self):\n\t\treturn True</code></pre>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(3);
      expect(blocks[0].text).toBe('class Service:');
      expect(blocks[1].text).toBe('    def handle(self):');
      expect(blocks[2].text).toBe('        return True');
    });

    it('preserves blank lines within code blocks', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <pre><code>def a():\n    pass\n\ndef b():\n    pass</code></pre>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(5);
      expect(blocks[0].text).toBe('def a():');
      expect(blocks[1].text).toBe('    pass');
      expect(blocks[2].text).toBe('');
      expect(blocks[3].text).toBe('def b():');
      expect(blocks[4].text).toBe('    pass');
    });

    it('ignores no-print and header/footer elements', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div class="document-sheet-header">Header text</div>
        <p>Visible content</p>
        <div class="no-print">Hidden action bar</div>
      `;

      const blocks = extractTextBlocksFromDom(container, 0.75, 24);
      expect(blocks).toHaveLength(1);
      expect(blocks[0].text).toBe('Visible content');
    });
  });

  describe('normalizeLatinTextForPdf', () => {
    it('normalizes math minus, arrows, and mathematical italic symbols to ASCII', () => {
      const input = '6CO2 + 6H2O → C6H12O6 + 6O2, ΔG = −2870 kJ/mol, 𝑉max / 𝐾m';
      const output = normalizeLatinTextForPdf(input);
      expect(output).toBe('6CO2 + 6H2O -> C6H12O6 + 6O2, Delta G = -2870 kJ/mol, Vmax / Km');
    });

    it('strips zero-width spaces and zero-width joiners emitted by KaTeX HTML', () => {
      const input = 'V\u200Bmax\u200C and \uFEFFclean';
      const output = normalizeLatinTextForPdf(input);
      expect(output).toBe('Vmax and clean');
    });

    it('handles empty input gracefully', () => {
      expect(normalizeLatinTextForPdf('')).toBe('');
    });
  });
});
