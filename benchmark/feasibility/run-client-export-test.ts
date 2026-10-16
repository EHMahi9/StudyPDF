import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
(globalThis as any).window = dom.window;
(globalThis as any).document = dom.window.document;
(globalThis as any).HTMLElement = dom.window.HTMLElement;

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BENCHMARK_MARKDOWN = `# CS 301: Algorithms & Data Structures (স্টাডি নোটস)

## 1. Bengali Script Fidelity Test (বাংলা লিপি ও যুক্তাক্ষর)
বাংলা ভাষার জটিল যুক্তবর্ণ এবং স্বরবর্ণের অবস্থান সঠিকভাবে প্রদর্শিত হচ্ছে কিনা তা পরীক্ষা করা হচ্ছে।
- **স্বরচিহ্ন ও অবস্থান**: কি (ki), কী (kee), কে (ke), কৈ (koi), কো (ko), কৌ (kou), কৃ (kri).
- **কঠিন যুক্তাক্ষর**: ক্ষমা, বিজ্ঞান, সত্ত্ব, অঙ্ক, কাণ্ড, উষ্ণ, ব্রাহ্মণ, রক্ত, নিশ্চয়, শ্রেষ্ঠ।

> **গুরুত্বপূর্ণ পর্যবেক্ষণ (Notice):** ক্যানভাস বা রাস্টার ইঞ্জিনে বাংলা হরফ সঠিকভাবে জোড়া লাগছে কিনা এবং টেক্সট সিলেক্ট করা যায় কিনা তা যাচাই করা হচ্ছে।

## 2. Mathematical Equations (KaTeX Math)
Einstein's Mass-Energy Equivalence: $E = mc^2$

The Gaussian Integral:
$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

Master Theorem Recurrence:
\\[
T(n) = 2 T\\left(\\frac{n}{2}\\right) + O(n) \\implies T(n) = \\Theta(n \\log n)
\\]

## 3. Sorting Algorithms Comparison Table

| Algorithm | Best Time | Average Time | Worst Time | Space | Stable? |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Quicksort** | $O(n \\log n)$ | $O(n \\log n)$ | $O(n^2)$ | $O(\\log n)$ | No |
| **Mergesort** | $O(n \\log n)$ | $O(n \\log n)$ | $O(n \\log n)$ | $O(n)$ | Yes |
| **Heapsort** | $O(n \\log n)$ | $O(n \\log n)$ | $O(n \\log n)$ | $O(1)$ | No |
| **Bubble Sort (বাবল সর্ট)** | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Yes |

## 4. Code Implementation with Long Lines (>150 characters)

\`\`\`typescript
export class PriorityTaskScheduler<TTaskPayload extends { id: string; priority: number; timestamp: number; metadata?: Record<string, unknown> }> {
  private readonly taskQueue: Array<TTaskPayload> = [];
  
  // This is an exceptionally long comment line intended to test horizontal line wrapping, clipping, and page boundary overflow inside the PDF rendering engine without truncation
  public enqueueWithAutomaticPreemptionThreshold(task: TTaskPayload, options: { bypassQueueIfHighPriority: boolean; maxQueueRetentionDurationMs: number; errorTelemetryCallback: (error: Error, payload: TTaskPayload) => void }): boolean {
    if (task.priority > 9000 && options.bypassQueueIfHighPriority) {
      console.log(\`[CRITICAL_EMERGENCY] Bypassing scheduler queue for task ID=\${task.id} with priority \${task.priority} at timestamp \${task.timestamp}\`);
      return true;
    }
    this.taskQueue.push(task);
    return false;
  }
}
\`\`\`

## 5. Extended Multi-Page Study Content

### Section 5.1: Graph Traversal Algorithms
Depth-First Search (DFS) traverses as deep as possible before backtracking with time complexity $O(V + E)$.
Breadth-First Search (BFS) explores neighbor vertices level by level with time complexity $O(V + E)$.

### Section 5.2: Dynamic Programming Paradigms
1. **Optimal Substructure:** Optimal solution to problem contains optimal solutions to subproblems.
2. **Overlapping Subproblems:** Recursive algorithm visits same subproblems repeatedly.
- 0/1 Knapsack recurrence: $dp[i][w] = \\max(dp[i-1][w], dp[i-1][w-wt[i]] + val[i])$
- Longest Common Subsequence (LCS): $dp[i][j] = (X[i] == Y[j]) ? 1 + dp[i-1][j-1] : \\max(dp[i-1][j], dp[i][j-1])$

### Section 5.3: Exam Revision Checklist
- [x] Verify asymptotic complexities: $O(1) < O(\\log n) < O(n) < O(n \\log n) < O(n^2)$
- [x] Master Theorem case analysis
- [x] Bengali terminology: অ্যালগরিদম (Algorithm), উপাত্ত কাঠামো (Data Structure)
`;

async function run() {
  console.log('Generating Phase 3 Feasibility Test Artifacts...');

  const { parseMarkdownToHtml } = await import('../../src/lib/markdown');
  const htmlContent = parseMarkdownToHtml(BENCHMARK_MARKDOWN);
  const katexCssPath = path.resolve('node_modules/katex/dist/katex.min.css').replace(/\\/g, '/');
  const html2canvasCode = fs.readFileSync('node_modules/html2canvas/dist/html2canvas.min.js', 'utf8');
  const jspdfCode = fs.readFileSync('node_modules/jspdf/dist/jspdf.umd.min.js', 'utf8');
  const fontPath = path.resolve('benchmark/fonts/AnekBangla.ttf').replace(/\\/g, '/');

  // Build client-side test HTML document that runs jsPDF.html() in browser context
  const clientExportHtml = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <title>StudyPDF Client Direct Export Test</title>
  <link rel="stylesheet" href="file:///${katexCssPath}">
  <style>
    @font-face {
      font-family: 'AnekBangla';
      src: url('file:///${fontPath}') format('truetype');
      font-weight: 100 900;
    }

    * { box-sizing: border-box; }
    body {
      font-family: 'AnekBangla', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 10pt;
      line-height: 1.5;
      color: #1a1a1a;
      background: #f1f5f9;
      margin: 0;
      padding: 20px;
    }

    #document-to-export {
      width: 750px;
      margin: 0 auto;
      background: #ffffff;
      padding: 30px 36px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }

    h1 { font-size: 16pt; color: #0f172a; border-bottom: 2px solid #cbd5e1; padding-bottom: 4px; }
    h2 { font-size: 12pt; color: #1e293b; border-bottom: 1px solid #e2e8f0; margin-top: 14px; padding-bottom: 2px; }
    h3 { font-size: 10.5pt; color: #334155; margin-top: 10px; }
    p { margin: 6px 0; }
    blockquote { background: #f8fafc; border-left: 4px solid #3b82f6; padding: 6px 12px; margin: 8px 0; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 8.5pt; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 8px; }
    th { background: #f1f5f9; font-weight: 600; }
    pre { background: #0f172a; color: #f8fafc; padding: 8px 12px; border-radius: 4px; font-family: monospace; font-size: 7.5pt; white-space: pre-wrap; word-break: break-all; }
    .math-block { background: #fdf4ff; border: 1px solid #d946ef; padding: 6px; text-align: center; margin: 8px 0; }
  </style>
  <script>${html2canvasCode}</script>
  <script>${jspdfCode}</script>
</head>
<body>
  <div id="document-to-export">
    <div style="font-size: 8pt; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 12px; display: flex; justify-content: space-between;">
      <span>StudyPDF Feasibility Suite</span>
      <span>Direct Export Spike</span>
    </div>
    ${htmlContent}
  </div>

  <script>
    window.runDirectExport = async function() {
      const element = document.getElementById('document-to-export');
      const h2c = window.html2canvas;
      const { jsPDF } = window.jspdf;

      const start = performance.now();
      const canvas = await h2c(element, {
        scale: 2,
        useCORS: true,
        logging: false
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        orientation: 'portrait'
      });

      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const margin = 24;
      const contentWidth = pageWidth - (margin * 2);
      const contentHeight = pageHeight - (margin * 2);
      const imgWidth = contentWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= contentHeight;

      while (heightLeft > 0) {
        position -= contentHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= contentHeight;
      }

      const duration = performance.now() - start;
      const pdfBase64 = pdf.output('datauristring').split(',')[1];
      return {
        durationMs: duration,
        pageCount: pdf.internal.getNumberOfPages(),
        pdfBase64: pdfBase64,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height
      };
    };
  </script>
</body>
</html>`;

  const htmlTestPath = path.resolve('benchmark/feasibility/client-direct-export-test.html');
  fs.writeFileSync(htmlTestPath, clientExportHtml, 'utf-8');
  console.log(`Saved client export test page: ${htmlTestPath}`);

  // Now, invoke Chrome Headless with Remote Debugging or node script using Chrome to execute window.runDirectExport()
  // We can write a runner that launches Chrome Headless with --dump-dom or using Chrome DevTools Protocol to capture the base64 output!
  console.log('Testing Candidate 1: Client-Side jsPDF.html() / Canvas Direct Download...');
  console.log('Testing Candidate 2: Browser Print Paged-Media PDF (Vector baseline)...');

  // Let's print the vector baseline first
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const vectorPdfPath = path.resolve('benchmark/output/feasibility-vector-print.pdf');
  execFileSync(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${vectorPdfPath}`,
    `file:///${htmlTestPath.replace(/\\/g, '/')}`,
  ]);

  const vectorStats = fs.statSync(vectorPdfPath);
  console.log(`Candidate 2 (Vector Print-to-PDF) generated: ${(vectorStats.size / 1024).toFixed(2)} KB`);
}

run().catch((err) => {
  console.error('Error in feasibility runner:', err);
  process.exit(1);
});
