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

export const AUDIT_MARKDOWN = `# Comprehensive Algorithms & Systems Architecture: Code Fidelity Benchmark

This benchmark evaluates source code block rendering, indentation preservation, multi-page layout splitting, syntax presentation, and copy fidelity across Python, Java, C++, and JavaScript.

বাংলা লিপি ও সমীকরণ সহাবস্থান পরীক্ষা:
কম্পিউটার বিজ্ঞানের অ্যালগরিদম ও ডেটা স্ট্রাকচার অধ্যয়নে সালোকসংশ্লেষণ মডেলিং: ক্ষমা, বিজ্ঞান, সত্ত্ব, অঙ্ক, কাণ্ড, উষ্ণ, ব্রাহ্মণ, আত্মবিশ্বাস।
$$\\Delta G = -2870\\text{ kJ/mol}, \\quad \\mathcal{O}(V + E)$$

---

## 1. Python Code Block: Matrix Search & Binary Navigation

Python relies strictly on whitespace indentation (4 spaces per block). Preserving leading whitespace on copy is critical for execution without \`IndentationError\`.

\`\`\`python
class Solution:
    """
    Binary Search across a sorted 2D matrix.
    Rows are sorted, and the first integer of each row is greater than the last of the previous.
    """
    def search_matrix(self, matrix: list[list[int]], target: int) -> bool:
        if not matrix or not matrix[0]:
            return False

        rows, cols = len(matrix), len(matrix[0])
        low, high = 0, rows * cols - 1

        while low <= high:
            mid = (low + high) // 2
            mid_value = matrix[mid // cols][mid % cols]

            if mid_value == target:
                return True
            elif mid_value < target:
                low = mid + 1
            else:
                high = mid - 1

        return False
\`\`\`

---

## 2. Java Code Block: Thread-Safe Generic Priority Queue

Tests generic parameters (\`<T extends Comparable<T>>\`), class member indentation, try/catch/finally constructs, annotations, and multi-line method signatures.

\`\`\`java
package com.studypdf.algorithms;

import java.util.*;

public class PriorityTaskQueue<T extends Comparable<T>> {
    private final PriorityQueue<T> heap;
    private final Object lock = new Object();

    public PriorityTaskQueue() {
        this.heap = new PriorityQueue<>();
    }

    public void enqueue(T item) {
        synchronized (lock) {
            if (item == null) {
                throw new IllegalArgumentException("Task item cannot be null");
            }
            heap.offer(item);
        }
    }

    public Optional<T> dequeue() {
        synchronized (lock) {
            return Optional.ofNullable(heap.poll());
        }
    }
}
\`\`\`

---

## 3. C++ Code Block: Templated Range Segment Tree

Tests template declarations (\`template <typename T>\`), reference operators (\`&\`), struct definitions, pointer syntax, and preprocessor directives.

\`\`\`cpp
#include <iostream>
#include <vector>
#include <algorithm>

template <typename T>
class SegmentTree {
private:
    std::vector<T> tree;
    size_t n;

    void build(const std::vector<T>& data, size_t node, size_t start, size_t end) {
        if (start == end) {
            tree[node] = data[start];
            return;
        }
        size_t mid = start + (end - start) / 2;
        build(data, 2 * node, start, mid);
        build(data, 2 * node + 1, mid + 1, end);
        tree[node] = std::max(tree[2 * node], tree[2 * node + 1]);
    }

public:
    explicit SegmentTree(const std::vector<T>& data) {
        n = data.size();
        tree.resize(4 * n, 0);
        if (n > 0) build(data, 1, 0, n - 1);
    }
};
\`\`\`

---

## 4. JavaScript Code Block: Asynchronous API Ingress & Stream Processing

Tests ES6+ async/await, closures, arrow functions, object destructuring, template literals, and error bubbling.

\`\`\`javascript
async function fetchUserStudyNotes(userId, options = {}) {
  const { includeTrash = false, limit = 50 } = options;
  const endpoint = \`/api/v2/users/\${encodeURIComponent(userId)}/documents\`;

  try {
    const response = await fetch(\`\${endpoint}?includeTrash=\${includeTrash}&limit=\${limit}\`);
    if (!response.ok) {
      throw new Error(\`HTTP error! status: \${response.status}\`);
    }

    const payload = await response.json();
    return payload.items.map((doc) => ({
      id: doc.id,
      title: doc.title?.trim() || 'Untitled Document',
      wordCount: doc.wordCount ?? 0,
      isArchived: Boolean(doc.deletedAt),
    }));
  } catch (error) {
    console.error('Failed to load study notes:', error);
    throw error;
  }
}
\`\`\`

---

## 5. Long Multi-Page Neural Network Pipeline (Crossing Page Break Boundary)

This large 45-line deep learning block intentionally spans across the A4 page boundary (Page 1 into Page 2) to test canvas vertical splitting, invisible text layer slice distribution, and selection continuity across pages.

\`\`\`python
class DeepFeedForwardNetwork:
    """
    A multi-layer feedforward neural network pipeline with ReLU hidden layers
    and a sigmoid output layer for binary cross-entropy classification.
    """
    def __init__(self, layer_dims: list[int], learning_rate: float = 0.01):
        self.layer_dims = layer_dims
        self.learning_rate = learning_rate
        self.weights = {}
        self.biases = {}
        self._initialize_parameters()

    def _initialize_parameters(self) -> None:
        for l in range(1, len(self.layer_dims)):
            self.weights[f"W{l}"] = np.random.randn(
                self.layer_dims[l], self.layer_dims[l - 1]
            ) * 0.01
            self.biases[f"b{l}"] = np.zeros((self.layer_dims[l], 1))

    def forward_propagation(self, X: np.ndarray) -> dict[str, np.ndarray]:
        activations = {"A0": X}
        L = len(self.layer_dims) - 1

        for l in range(1, L):
            Z = np.dot(self.weights[f"W{l}"], activations[f"A{l-1}"]) + self.biases[f"b{l}"]
            activations[f"A{l}"] = np.maximum(0, Z)

        ZL = np.dot(self.weights[f"W{L}"], activations[f"A{L-1}"]) + self.biases[f"b{L}"]
        activations[f"A{L}"] = 1.0 / (1.0 + np.exp(-ZL))
        return activations

    def compute_loss(self, AL: np.ndarray, Y: np.ndarray) -> float:
        m = Y.shape[1]
        cost = -(1.0 / m) * np.sum(Y * np.log(AL + 1e-15) + (1 - Y) * np.log(1 - AL + 1e-15))
        return float(np.squeeze(cost))

    def backward_propagation(self, activations: dict, Y: np.ndarray) -> dict[str, np.ndarray]:
        grads = {}
        m = Y.shape[1]
        L = len(self.layer_dims) - 1
        dAL = -(np.divide(Y, activations[f"A{L}"] + 1e-15) - np.divide(1 - Y, 1 - activations[f"A{L}"] + 1e-15))

        for l in reversed(range(1, L + 1)):
            grads[f"dW{l}"] = (1.0 / m) * np.dot(dAL, activations[f"A{l-1}"].T)
            grads[f"db{l}"] = (1.0 / m) * np.sum(dAL, axis=1, keepdims=True)
            if l > 1:
                dAL = np.dot(self.weights[f"W{l}"].T, dAL) * (activations[f"A{l-1}"] > 0)

        return grads
\`\`\`

### Verification Checkpoints Table

| Language | Test Focus | Syntax Constructs | Expected Indentation |
| :--- | :--- | :--- | :--- |
| Python | Indentation & AST | \`def\`, \`class\`, \`while\`, \`if/elif/else\` | 4 spaces strictly |
| Java | OOP & Concurrency | \`public class\`, \`synchronized\`, Generics | 4 spaces |
| C++ | Meta & Pointers | \`template <typename T>\`, \`const std::vector&\` | 4 spaces |
| JavaScript | Async & Flow | \`async/await\`, \`try/catch\`, Arrow functions | 2 spaces |
`;

async function main() {
  const { parseMarkdownToHtml } = await import('../src/lib/markdown');
  const { planPages, roundPageBoundaries } = await import('../src/lib/pdfPagination');
  const {
    extractTextBlocksFromDom,
    assignBlocksToPages,
    stampSelectableTextLayer,
    loadBengaliFontBase64,
  } = await import('../src/lib/pdfTextLayer');

  const renderedHtml = await parseMarkdownToHtml(AUDIT_MARKDOWN);

  const artifactsDir = path.resolve(process.cwd(), 'artifacts');
  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
  }

  // 1. Generate standalone semantic HTML for Chromium print
  const appCss = fs.readFileSync(path.resolve(process.cwd(), 'src/App.css'), 'utf-8');
  const indexCss = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf-8');

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>StudyPDF Code Fidelity Benchmark</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
  <style>
    ${indexCss}
    ${appCss}
    @page {
      size: A4 portrait;
      margin: 15mm 15mm 15mm 15mm;
    }
    body {
      background: #ffffff !important;
      color: #111827 !important;
      margin: 0;
      padding: 24px;
    }
    .document-sheet {
      box-shadow: none !important;
      border: none !important;
      max-width: 100% !important;
      padding: 0 !important;
      margin: 0 !important;
      background: #ffffff !important;
    }
    pre {
      page-break-inside: auto !important;
      break-inside: auto !important;
    }
  </style>
</head>
<body>
  <div id="document-print-area" class="document-sheet">
    <div class="document-sheet-header">
      <span class="sheet-title">StudyPDF</span>
      <span class="sheet-meta">Code Fidelity Benchmark</span>
    </div>
    <article class="markdown-content printable-document">
      ${renderedHtml}
    </article>
    <div class="document-sheet-footer">
      <span>StudyPDF &bull; Client-side document</span>
    </div>
  </div>
</body>
</html>`;

  const htmlPath = path.resolve(artifactsDir, 'code-audit-semantic.html');
  fs.writeFileSync(htmlPath, fullHtml, 'utf-8');
  console.log(`[Fixture] Wrote semantic HTML to: ${htmlPath}`);

  // 2. Build DOM container for dual-layer PDF generation
  const container = dom.window.document.createElement('div');
  container.id = 'document-print-area';
  container.className = 'document-sheet';
  container.innerHTML = `
    <div class="document-sheet-header">StudyPDF Header</div>
    <article class="markdown-content">${renderedHtml}</article>
    <div class="document-sheet-footer">StudyPDF Footer</div>
  `;
  dom.window.document.body.appendChild(container);

  // Set up layout coordinates across ~4 pages
  const containerWidthPx = 794;
  const containerHeightPx = 4700; // ~4 pages of benchmark content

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

    const allCandidates = Array.from(
      container.querySelectorAll('h1, h2, h3, p, li, .math-block, pre code, th, td')
    );
    const idx = allCandidates.indexOf(el);
    let topPx = 40;
    for (let i = 0; i < idx; i++) {
      const prev = allCandidates[i];
      if (prev.tagName === 'PRE' || prev.closest('pre')) {
        const lines = (prev.textContent || '').split('\n').length;
        topPx += Math.max(80, lines * 20 + 30);
      } else if (prev.classList.contains('math-block')) {
        topPx += 60;
      } else {
        topPx += 38;
      }
    }

    let elHeight = 35;
    if (el.tagName === 'PRE' || el.closest('pre')) {
      const lines = (el.textContent || '').split('\n').length;
      elHeight = Math.max(80, lines * 20 + 30);
    } else if (el.classList.contains('math-block')) {
      elHeight = 60;
    }

    return {
      top: topPx,
      left: 30,
      width: 700,
      height: elHeight,
      right: 730,
      bottom: topPx + elHeight,
      x: 30,
      y: topPx,
      toJSON: () => {},
    };
  };

  const plan = planPages({
    canvasWidth: containerWidthPx,
    canvasHeight: containerHeightPx,
    pageWidthPt: A4_WIDTH_PT,
    pageHeightPt: A4_HEIGHT_PT,
    marginPt: DIRECT_PDF_MARGIN_PT,
  });

  const boundaries = roundPageBoundaries(plan.offsets, containerHeightPx);
  console.log(`[DualLayer] Calculated ${plan.pageCount} pages. Boundaries:`, boundaries);

  const pdf = new jsPDF({
    unit: 'pt',
    format: 'a4',
    orientation: 'portrait',
    compress: false,
  });

  const fontBase64 = await loadBengaliFontBase64();
  let hasBengaliFont = false;
  if (fontBase64) {
    try {
      pdf.addFileToVFS('NotoSansBengali.ttf', fontBase64);
      pdf.addFont('NotoSansBengali.ttf', 'NotoSansBengali', 'normal');
      hasBengaliFont = true;
    } catch (fontErr) {
      console.warn('Font error:', fontErr);
    }
  }

  const textBlocks = extractTextBlocksFromDom(container, plan.ptPerPx, DIRECT_PDF_MARGIN_PT);
  console.log(`[DualLayer] Extracted ${textBlocks.length} text blocks.`);

  const pageAssignments = assignBlocksToPages(
    textBlocks,
    boundaries,
    plan.ptPerPx,
    DIRECT_PDF_MARGIN_PT
  );

  const contentWidth = A4_WIDTH_PT - DIRECT_PDF_MARGIN_PT * 2;

  for (let pageIndex = 0; pageIndex < plan.pageCount; pageIndex += 1) {
    const start = boundaries[pageIndex];
    const end = boundaries[pageIndex + 1];

    if (pageIndex > 0) pdf.addPage();

    pdf.setFillColor(255, 255, 255);
    pdf.rect(
      DIRECT_PDF_MARGIN_PT,
      DIRECT_PDF_MARGIN_PT,
      contentWidth,
      (end - start) * plan.ptPerPx,
      'F'
    );

    if (pageAssignments[pageIndex]) {
      stampSelectableTextLayer(pdf, pageAssignments[pageIndex], hasBengaliFont);
    }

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

  const dualLayerPath = path.resolve(artifactsDir, 'code-audit-dual-layer.pdf');
  fs.writeFileSync(dualLayerPath, Buffer.from(pdf.output('arraybuffer')));
  console.log(`[DualLayer] Wrote dual-layer PDF to: ${dualLayerPath}`);
}

main().catch(console.error);
