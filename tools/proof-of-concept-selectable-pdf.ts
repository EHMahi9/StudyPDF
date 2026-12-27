import { jsPDF } from 'jspdf';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  stampSelectableTextLayer,
  PageTextAssignment,
} from '../src/lib/pdfTextLayer';

const OUTPUT_DIR = path.resolve(process.cwd(), 'artifacts');
const OUTPUT_PDF = path.resolve(OUTPUT_DIR, 'proof-of-concept-selectable.pdf');

async function runProofOfConcept() {
  console.log('=== StudyPDF Milestone 8 Proof of Concept: Selectable PDF ===');

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const pdf = new jsPDF({
    unit: 'pt',
    format: 'a4',
    orientation: 'portrait',
    compress: false, // For direct inspection of text streams
  });

  // Load Bengali Unicode Font
  const fontPath = path.resolve(process.cwd(), 'benchmark/fonts/NotoSansBengali-Regular.ttf');
  let hasBengaliFont = false;
  if (fs.existsSync(fontPath)) {
    const fontBase64 = fs.readFileSync(fontPath).toString('base64');
    pdf.addFileToVFS('NotoSansBengali.ttf', fontBase64);
    pdf.addFont('NotoSansBengali.ttf', 'NotoSansBengali', 'normal');
    hasBengaliFont = true;
    console.log('[PoC] Loaded NotoSansBengali font into jsPDF VFS.');
  }

  // --- PAGE 1: Academic Overview, Complex Bengali Script, Headings, Lists ---
  // Background visual box to represent rendered academic sheet
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, 595.28, 841.89, 'F');

  // Decorative header rule
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(1);
  pdf.line(24, 45, 571.28, 45);

  const page1Assignment: PageTextAssignment = {
    pageIndex: 0,
    blocks: [
      {
        text: 'StudyPDF Academic Lecture Notes: Molecular Biology & Bioenergetics',
        xPt: 24,
        yPt: 35,
        fontSizePt: 8,
      },
      {
        text: 'Cellular Respiration & Photosynthesis — Comprehensive Study Notes',
        xPt: 24,
        yPt: 75,
        fontSizePt: 20,
        isHeading: true,
      },
      {
        text: '1. Executive Summary & Core Mechanisms (English & Bengali)',
        xPt: 24,
        yPt: 110,
        fontSizePt: 14,
        isHeading: true,
      },
      {
        text: 'Photosynthesis converts solar light energy into stable chemical energy stored in glucose molecules. In eukaryotic plant cells, the light-dependent reactions take place inside the thylakoid membrane.',
        xPt: 24,
        yPt: 135,
        fontSizePt: 10.5,
      },
      {
        text: 'বাংলা লিপি ও জটিল যুক্তাক্ষর পরীক্ষা (Bengali Script & Conjunct Fidelity):',
        xPt: 24,
        yPt: 175,
        fontSizePt: 12,
        isHeading: true,
      },
      {
        text: 'সালোকসংশ্লেষণ প্রক্রিয়ায় সূর্যালোক ও ক্লোরোফিলের উপস্থিতিতে শর্করা তৈরি হয়।',
        xPt: 24,
        yPt: 198,
        fontSizePt: 11,
      },
      {
        text: 'পরীক্ষামূলক জটিল যুক্তবর্ণ: ক্ষমা, বিজ্ঞান, সত্ত্ব, অঙ্ক, কাণ্ড, উষ্ণ, ব্রাহ্মণ, আত্মবিশ্বাস।',
        xPt: 24,
        yPt: 220,
        fontSizePt: 11,
      },
      {
        text: 'Key Educational Checkpoints (Lists):',
        xPt: 24,
        yPt: 255,
        fontSizePt: 12,
        isHeading: true,
      },
      {
        text: '• Glycolysis occurs in the cytoplasm, yielding a net of 2 ATP and 2 NADH molecules per glucose.',
        xPt: 24,
        yPt: 275,
        fontSizePt: 10.5,
      },
      {
        text: '• The Krebs Cycle (Citric Acid Cycle) occurs within the mitochondrial matrix under aerobic conditions.',
        xPt: 24,
        yPt: 295,
        fontSizePt: 10.5,
      },
      {
        text: '• Oxidative Phosphorylation utilizes ATP Synthase driven by a chemiosmotic proton gradient.',
        xPt: 24,
        yPt: 315,
        fontSizePt: 10.5,
      },
    ],
  };

  stampSelectableTextLayer(pdf, page1Assignment, hasBengaliFont);

  // Footer for Page 1
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(107, 114, 128);
  pdf.text('StudyPDF • Client-side document', 24, 831);
  pdf.text('Page 1 of 2', 571.28, 831, { align: 'right' });

  // --- PAGE 2: KaTeX Math Equations, GFM Tables, Code Blocks, Multipage Content ---
  pdf.addPage();

  // Background visual box
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, 595.28, 841.89, 'F');

  // Decorative header rule
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(1);
  pdf.line(24, 45, 571.28, 45);

  const page2Assignment: PageTextAssignment = {
    pageIndex: 1,
    blocks: [
      {
        text: 'StudyPDF Academic Lecture Notes: Molecular Biology & Bioenergetics',
        xPt: 24,
        yPt: 35,
        fontSizePt: 8,
      },
      {
        text: '2. Mathematical Formulation & KaTeX Formulae',
        xPt: 24,
        yPt: 75,
        fontSizePt: 14,
        isHeading: true,
      },
      {
        text: 'Chemical Reaction Balance: 6CO2 + 6H2O + light -> C6H12O6 + 6O2',
        xPt: 24,
        yPt: 100,
        fontSizePt: 11,
      },
      {
        text: 'Thermodynamic Gibbs Free Energy: Delta G = Delta H - T * Delta S = +2870 kJ/mol',
        xPt: 24,
        yPt: 122,
        fontSizePt: 11,
      },
      {
        text: 'Einstein Mass-Energy Relation: E = mc^2',
        xPt: 24,
        yPt: 144,
        fontSizePt: 11,
      },
      {
        text: '3. Comparative Pathway Analysis (GFM Table)',
        xPt: 24,
        yPt: 180,
        fontSizePt: 14,
        isHeading: true,
      },
      {
        text: 'Pathway | Cellular Location | Oxygen Requirement | Net ATP Yield',
        xPt: 24,
        yPt: 205,
        fontSizePt: 10,
        isHeading: true,
      },
      {
        text: 'Glycolysis | Cytoplasm | Anaerobic | 2 ATP',
        xPt: 24,
        yPt: 225,
        fontSizePt: 10,
      },
      {
        text: 'Krebs Cycle | Mitochondrial Matrix | Aerobic | 2 ATP',
        xPt: 24,
        yPt: 245,
        fontSizePt: 10,
      },
      {
        text: 'Electron Transport | Inner Mitochondrial Membrane | Aerobic | 32-34 ATP',
        xPt: 24,
        yPt: 265,
        fontSizePt: 10,
      },
      {
        text: '4. Algorithmic Simulation Code (Code Block)',
        xPt: 24,
        yPt: 300,
        fontSizePt: 14,
        isHeading: true,
      },
      {
        text: 'function computeEnergyYield(glucoseMoles) {\n  const netAtpPerMole = 36;\n  const totalAtp = glucoseMoles * netAtpPerMole;\n  console.log(`Total ATP Produced: ${totalAtp}`);\n  return totalAtp;\n}',
        xPt: 24,
        yPt: 325,
        fontSizePt: 9.5,
        isCode: true,
      },
    ],
  };

  stampSelectableTextLayer(pdf, page2Assignment, hasBengaliFont);

  // Footer for Page 2
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(107, 114, 128);
  pdf.text('StudyPDF • Client-side document', 24, 831);
  pdf.text('Page 2 of 2', 571.28, 831, { align: 'right' });

  // Save PDF file
  const pdfBuffer = Buffer.from(pdf.output('arraybuffer'));
  fs.writeFileSync(OUTPUT_PDF, pdfBuffer);
  console.log(`[PoC] Successfully generated PDF at: ${OUTPUT_PDF} (${pdfBuffer.length} bytes).`);
}

runProofOfConcept().catch((err) => {
  console.error('[PoC] Error:', err);
  process.exit(1);
});
