import { JSDOM } from 'jsdom';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { jsPDF } from 'jspdf';

const dom = new JSDOM(`<!DOCTYPE html><html><body></body></html>`, {
  pretendToBeVisual: true,
});
globalThis.window = dom.window as unknown as Window & typeof globalThis;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;
const DIRECT_PDF_MARGIN_PT = 24;

async function main() {
  console.log('=== StudyPDF Milestone 8 Follow-up: Integrated Export Validation ===');

  const { parseMarkdownToHtml } = await import('../src/lib/markdown');
  const { planPages, roundPageBoundaries } = await import('../src/lib/pdfPagination');
  const {
    extractTextBlocksFromDom,
    assignBlocksToPages,
    stampSelectableTextLayer,
    loadBengaliFontBase64,
  } = await import('../src/lib/pdfTextLayer');

  // Authentic multi-page academic markdown
  const markdownSource = `# Molecular Biology & Bioenergetics: Comprehensive Study Notes

Cellular respiration is the biochemical process by which eukaryotic organisms convert nutrients into adenosine triphosphate (ATP), releasing waste products. In plant cells, photosynthesis operates in reverse, capturing radiant photon energy to synthesize glucose.

বাংলা লিপি ও জটিল যুক্তাক্ষর পরীক্ষা (Bengali Script & Conjunct Fidelity):
সালোকসংশ্লেষণ প্রক্রিয়ায় সূর্যালোক ও ক্লোরোফিলের উপস্থিতিতে শর্করা তৈরি হয়।
পরীক্ষামূলক জটিল যুক্তবর্ণ: ক্ষমা, বিজ্ঞান, সত্ত্ব, অঙ্ক, কাণ্ড, উষ্ণ, ব্রাহ্মণ, আত্মবিশ্বাস।

## Core Thermodynamic Equations

The general balanced equation of aerobic respiration is:
$$6CO_2 + 6H_2O \\rightarrow C_6H_{12}O_6 + 6O_2$$

The standard Gibbs Free Energy change of complete glucose oxidation is $\\Delta G = -2870\\text{ kJ/mol}$ under standard physiological conditions ($25^\\circ\\text{C}$, $1\\text{ atm}$, $\\text{pH } 7.0$).

### Key Metabolic Checkpoints

- Glycolysis occurs in the cytoplasm and produces a net of $2$ ATP molecules along with $2$ NADH.
- The Krebs Cycle occurs in the mitochondrial matrix, processing Acetyl-CoA into electron carriers.
- Oxidative Phosphorylation utilizes ATP Synthase driven by a proton gradient to generate $32-34$ ATP.

| Metabolic Pathway | Cellular Location | Oxygen Requirement | Net ATP Yield |
| :--- | :--- | :--- | :--- |
| Glycolysis | Cytoplasm | Anaerobic | 2 ATP |
| Citric Acid Cycle | Mitochondrial Matrix | Aerobic | 2 ATP |
| Oxidative Phosphorylation | Inner Mitochondrial Membrane | Aerobic | 34 ATP |

---

## Second Section: Biochemical Regulation & Code Analysis

Regulation of cellular respiration occurs predominantly through allosteric enzyme feedback inhibition. High concentrations of ATP and citrate inhibit phosphofructokinase-1 (PFK-1), slowing down glycolysis when cellular energy levels are sufficient.

\`\`\`javascript
function calculateTheoreticalATP(glucoseMoles) {
  const glycolysisYield = 2;
  const krebsYield = 2;
  const oxidativePhosphorylationYield = 32;
  return glucoseMoles * (glycolysisYield + krebsYield + oxidativePhosphorylationYield);
}
\`\`\`

The enzyme kinetics and regulation follow standard Michaelis-Menten dynamics:
$$v = \\frac{V_{\\max} [S]}{K_m + [S]}$$

Where $V_{\\max}$ represents maximum reaction velocity, and $K_m$ is the substrate concentration at half-maximal velocity.
`;

  const renderedHtml = await parseMarkdownToHtml(markdownSource);

  const container = dom.window.document.createElement('div');
  container.id = 'document-print-area';
  container.className = 'document-sheet';
  container.innerHTML = `
    <div class="document-sheet-header">StudyPDF Header (Excluded)</div>
    <article class="markdown-content">${renderedHtml}</article>
    <div class="document-sheet-footer">StudyPDF Footer (Excluded)</div>
    <div class="no-print">Action Controls (Excluded)</div>
  `;
  dom.window.document.body.appendChild(container);

  // Set up realistic mock bounding client rects to simulate visual layout across 2 A4 pages
  // Content height ~1600px, width ~794px (A4 aspect ratio at 96 DPI: 794 x 1123)
  const containerWidthPx = 794;
  const containerHeightPx = 1600;

  dom.window.Element.prototype.getBoundingClientRect = function () {
    const el = this as HTMLElement;
    if (el.id === 'document-print-area') {
      return {
        top: 0,
        left: 0,
        width: containerWidthPx,
        height: containerHeightPx,
        right: containerWidthPx,
        bottom: containerHeightPx,
        x: 0,
        y: 0,
        toJSON: () => {},
      };
    }

    // Determine vertical offset based on DOM position
    const allCandidates = Array.from(
      container.querySelectorAll('h1, h2, h3, p, li, .math-block, pre code, th, td')
    );
    const idx = allCandidates.indexOf(el);
    const topPx = idx >= 0 ? 50 + idx * 48 : 50;
    const heightPx = el.tagName === 'PRE' || el.classList.contains('math-block') ? 80 : 35;

    return {
      top: topPx,
      left: 30,
      width: 700,
      height: heightPx,
      right: 730,
      bottom: topPx + heightPx,
      x: 30,
      y: topPx,
      toJSON: () => {},
    };
  };

  // Plan pages using the exact same dimensions as ExportModal.tsx
  const plan = planPages({
    canvasWidth: containerWidthPx,
    canvasHeight: containerHeightPx,
    pageWidthPt: A4_WIDTH_PT,
    pageHeightPt: A4_HEIGHT_PT,
    marginPt: DIRECT_PDF_MARGIN_PT,
  });

  const boundaries = roundPageBoundaries(plan.offsets, containerHeightPx);
  console.log(`[Validation] Calculated ${plan.pageCount} pages. Boundaries:`, boundaries);

  const pdf = new jsPDF({
    unit: 'pt',
    format: 'a4',
    orientation: 'portrait',
    compress: false, // uncompressed for inspection of streams
  });

  const fontBase64 = await loadBengaliFontBase64();
  let hasBengaliFont = false;
  if (fontBase64) {
    try {
      pdf.addFileToVFS('NotoSansBengali.ttf', fontBase64);
      pdf.addFont('NotoSansBengali.ttf', 'NotoSansBengali', 'normal');
      hasBengaliFont = true;
      console.log('[Validation] Embedded NotoSansBengali font into jsPDF VFS.');
    } catch (fontErr) {
      console.warn('[Validation] Font embedding error:', fontErr);
    }
  }

  // Extract text blocks using the refined extractTextBlocksFromDom
  const textBlocks = extractTextBlocksFromDom(container, plan.ptPerPx, DIRECT_PDF_MARGIN_PT);
  console.log(`[Validation] Extracted ${textBlocks.length} text blocks from DOM.`);

  // Assign blocks to pages
  const pageAssignments = assignBlocksToPages(
    textBlocks,
    boundaries,
    plan.ptPerPx,
    DIRECT_PDF_MARGIN_PT
  );

  const contentWidth = A4_WIDTH_PT - DIRECT_PDF_MARGIN_PT * 2;

  // Stamping loop matching ExportModal.tsx
  for (let pageIndex = 0; pageIndex < plan.pageCount; pageIndex += 1) {
    const start = boundaries[pageIndex];
    const end = boundaries[pageIndex + 1];

    if (pageIndex > 0) pdf.addPage();

    // In actual app, pdf.addImage() draws the raster canvas band here.
    // For test validation, draw white background rect representing paper
    pdf.setFillColor(255, 255, 255);
    pdf.rect(
      DIRECT_PDF_MARGIN_PT,
      DIRECT_PDF_MARGIN_PT,
      contentWidth,
      (end - start) * plan.ptPerPx,
      'F'
    );

    // Stamp selectable text layer
    if (pageAssignments[pageIndex]) {
      stampSelectableTextLayer(pdf, pageAssignments[pageIndex], hasBengaliFont);
    }

    // Stamp footer matching ExportModal.tsx
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(107, 114, 128);
    const baseline = A4_HEIGHT_PT - 10.5;
    if (pageIndex === 0) {
      pdf.text('StudyPDF • Client-side document', DIRECT_PDF_MARGIN_PT, baseline);
    }
    const pageLabel = `Page ${pageIndex + 1} of ${plan.pageCount}`;
    pdf.text(pageLabel, A4_WIDTH_PT - DIRECT_PDF_MARGIN_PT, baseline, { align: 'right' });
  }

  const artifactsDir = path.resolve(process.cwd(), 'artifacts');
  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
  }

  const outputPath = path.resolve(artifactsDir, 'integrated-export-validation.pdf');
  const pdfBytes = pdf.output('arraybuffer');
  fs.writeFileSync(outputPath, Buffer.from(pdfBytes));

  console.log(`[Validation] Successfully generated integrated PDF export at: ${outputPath}`);
  console.log(`[Validation] File size: ${fs.statSync(outputPath).size} bytes.`);
}

main().catch((err) => {
  console.error('[Validation] Error during validation execution:', err);
  process.exit(1);
});
