Viewed App.css:850-980
Viewed App.css:980-1100
Viewed studyNotes.ts:315-325
Ran command: Check PDF page count (`node -e "
const fs = require('fs');
const pdf = fs.readFileSync('benchmark/verification/verified-contrast.pdf', 'utf8');
const pages = (pdf.match(/\/Type\s*\/Page\b/g) || []).length;
console.log('Total pages:', pages);
"`)
Ran command: Inspect PDF text streams (`node -e "
const fs = require('fs');
const zlib = require('zlib');
const buf = fs.readFileSync('benchmark/verification/verified-contrast.pdf');

// Find all stream objects
let idx = 0;
let streams = [];
while (true) {
  const sStart = buf.indexOf(Buffer.from('stream\r\n'), idx);
  if (sStart === -1) break;
  const dataStart = sStart + 8;
  const sEnd = buf.indexOf(Buffer.from('endstream'), dataStart);
  if (sEnd === -1) break;
  const chunk = buf.subarray(dataStart, sEnd);
  try {
    const decompressed = zlib.inflateSync(chunk);
    const text = decompressed.toString('latin1');
    if (text.includes('Tj') || text.includes('TJ')) {
      streams.push(text);
    }
  } catch {}
  idx = sEnd + 9;
}

console.log('Text streams found:', streams.length);
streams.forEach((s, i) => {
  // extract ASCII text in parentheses
  const matches = [...s.matchAll(/\(([^)]+)\)\s*Tj/g)].map(m => m[1]);
  console.log('Stream', i + 1, 'text length:', matches.join(' ').length, 'snippet:', matches.join(' ').slice(0, 100));
});
"`)
Ran command: Decompress text streams in PDF (`node -e "
const fs = require('fs');
const zlib = require('zlib');
const buf = fs.readFileSync('benchmark/verification/verified-contrast.pdf');

let idx = 0;
let count = 0;
while (idx < buf.length) {
  const sStart = buf.indexOf('stream', idx);
  if (sStart === -1) break;
  let dataStart = sStart + 6;
  if (buf[dataStart] === 0x0d) dataStart++;
  if (buf[dataStart] === 0x0a) dataStart++;
  const sEnd = buf.indexOf('endstream', dataStart);
  if (sEnd === -1) break;
  const chunk = buf.subarray(dataStart, sEnd);
  try {
    const dec = zlib.inflateSync(chunk);
    const str = dec.toString('utf8');
    if (str.includes('Tj') || str.includes('TJ')) {
      count++;
      console.log('Stream ' + count + ' (length ' + str.length + '): ' + str.slice(0, 150).replace(/\n/g, ' '));
    }
  } catch(e) {}
  idx = sEnd + 9;
}
console.log('Total text streams:', count);
"`)
Viewed App.css:1040-1100
Edited App.css
Viewed App.css:710-730
Ran command: Run npm run build (`npm run build`)
Ran command: Run verify-contrast.ts (`npx tsx benchmark/verification/verify-contrast.ts`)
Checked task Run verify-contrast.ts
Ran command: Check streams of new PDF (`node -e "
const fs = require('fs');
const zlib = require('zlib');
const buf = fs.readFileSync('benchmark/verification/verified-contrast.pdf');

const pdfStr = buf.toString('latin1');
const pageMatches = (pdfStr.match(/\/Type\s*\/Page\b/g) || []).length;
console.log('Total pages in new PDF:', pageMatches);

let idx = 0;
let count = 0;
while (idx < buf.length) {
  const sStart = buf.indexOf('stream', idx);
  if (sStart === -1) break;
  let dataStart = sStart + 6;
  if (buf[dataStart] === 0x0d) dataStart++;
  if (buf[dataStart] === 0x0a) dataStart++;
  const sEnd = buf.indexOf('endstream', dataStart);
  if (sEnd === -1) break;
  const chunk = buf.subarray(dataStart, sEnd);
  try {
    const dec = zlib.inflateSync(chunk);
    const str = dec.toString('utf8');
    if (str.includes('Tj') || str.includes('TJ')) {
      count++;
      console.log('Stream ' + count + ' (length ' + str.length + '): ' + str.slice(0, 140).replace(/\n/g, ' '));
    }
  } catch(e) {}
  idx = sEnd + 9;
}
"`)
Ran command: Inspect page text snippets in PDF (`node -e "
const fs = require('fs');
const zlib = require('zlib');
const buf = fs.readFileSync('benchmark/verification/verified-contrast.pdf');

let idx = 0;
let pageNum = 0;
while (idx < buf.length) {
  const sStart = buf.indexOf('stream', idx);
  if (sStart === -1) break;
  let dataStart = sStart + 6;
  if (buf[dataStart] === 0x0d) dataStart++;
  if (buf[dataStart] === 0x0a) dataStart++;
  const sEnd = buf.indexOf('endstream', dataStart);
  if (sEnd === -1) break;
  const chunk = buf.subarray(dataStart, sEnd);
  try {
    const dec = zlib.inflateSync(chunk);
    const str = dec.toString('latin1');
    if (str.includes('Tj') || str.includes('TJ')) {
      pageNum++;
      // Extract strings inside parentheses
      const texts = [];
      const re = /\(([^)]+)\)\s*(?:Tj|'|")/g;
      let m;
      while ((m = re.exec(str)) !== null) {
        texts.push(m[1]);
      }
      console.log('=== PAGE ' + pageNum + ' ===');
      console.log('Sample text snippets (first 250 chars):');
      console.log(texts.join(' ').slice(0, 250));
      console.log('--- Last 150 chars of page:');
      console.log(texts.join(' ').slice(-150));
    }
  } catch(e) {}
  idx = sEnd + 9;
}
"`)
Created inspect-pdf-pages.ts
Ran command: Run inspect-pdf-pages.ts (`npx tsx benchmark/verification/inspect-pdf-pages.ts`)
Viewed run-live-verification.ts:540-580
Edited inspect-pdf-pages.ts
Ran command: Run inspect-pdf-pages.ts (`npx tsx benchmark/verification/inspect-pdf-pages.ts`)
Created read-pdf-text.ts
Ran command: Run read-pdf-text.ts (`npx tsx benchmark/verification/read-pdf-text.ts`)
Edited read-pdf-text.ts
Ran command: Run read-pdf-text.ts (`npx tsx benchmark/verification/read-pdf-text.ts`)
Viewed read-pdf-text.ts:70-115
Edited read-pdf-text.ts
Ran command: Run read-pdf-text.ts (`npx tsx benchmark/verification/read-pdf-text.ts`)
Edited read-pdf-text.ts
Ran command: Run read-pdf-text.ts (`npx tsx benchmark/verification/read-pdf-text.ts`)
Ran command: Run npm test (`npm test -- --run`)
Ran command: Run npm run lint (`npm run lint`)
Ran command: Clean temp profile (`Remove-Item -Recurse -Force benchmark/verification/.temp-contrast-profile`)
Ran command: Remove scratch scripts (`Remove-Item -Force benchmark/verification/inspect-pdf-pages.ts, benchmark/verification/read-pdf-text.ts`)
Ran command: Run npm run lint (`npm run lint`)
Ran command: Check study-pdf git status (`git status`)
Ran command: Check mahi-agent-lab clean (`git status`)


# StudyPDF — Source Archive Print Pagination & Text Wrapping Fix

## 1. Root Cause Analysis

### Problem 1: Excessive Blank Space & Premature Page Break
In [`src/App.css`](file:///D:/Code/Node/study-pdf/src/App.css), the print stylesheet contained the following block break constraint:
```css
/* Block element page-break avoidance */
.markdown-content table,
.markdown-content tr,
.markdown-content pre,
.markdown-content blockquote,
.markdown-content .math-block,
.markdown-content details {
  break-inside: avoid !important;
  page-break-inside: avoid !important;
}
```
**Why the failure occurred:**
- The source archive in Study Notes mode is housed inside `<details open><summary>...</summary><pre><code>...</code></pre></details>`. Because it contains the complete verbatim copied text (hundreds of lines spanning several pages), it cannot fit onto a single page.
- With `break-inside: avoid !important` applied indiscriminately to both `details` and `pre`:
  1. The browser's print engine rendered the archive section heading and `<summary>` disclosure bar on the remaining space of the preceding page.
  2. Encountering the multi-page `<pre>` block with `break-inside: avoid`, the engine deferred the entire code block to the next page, leaving the rest of the preceding page completely empty (a massive blank void).
  3. On the next page, because the `<pre>` block still exceeded a single page, the engine had to break conflicting pagination constraints, leading to unpredictable multi-page gaps.

### Problem 2: Arbitrary Word Splitting in Long Lines and Raw Markdown Tables
In [`src/App.css`](file:///D:/Code/Node/study-pdf/src/App.css):
```css
.markdown-content pre {
  background-color: #0f172a !important;
  color: #f8fafc !important;
  white-space: pre-wrap !important;
  word-break: break-all !important; /* <--- Root cause */
}
```
**Why the failure occurred:**
- `word-break: break-all` forces line breaks at **any arbitrary character boundary** (e.g., splitting ordinary English and Bengali words like "Al- gorithm", "Dis- crete", "কুইক- সর্ট").
- In raw Markdown tables, table delimiter cells and words were sliced in half across lines.

---

## 2. Changes Implemented

All changes are strictly scoped to [`src/App.css`](file:///D:/Code/Node/study-pdf/src/App.css) under `@media print`:

1. **Separated Atomic Elements from Multi-Page Flow Containers:**
   - Retained `break-inside: avoid !important;` for self-contained, discrete atomic units:
     ```css
     .markdown-content table,
     .markdown-content tr,
     .markdown-content blockquote,
     .markdown-content .math-block {
       break-inside: avoid !important;
       page-break-inside: avoid !important;
     }
     ```
     *(Tables, table rows, and KaTeX math blocks continue to avoid mid-element breaks).*
   - Configured `details` and `pre` to flow naturally across page boundaries:
     ```css
     .markdown-content details {
       break-inside: auto !important;
       page-break-inside: auto !important;
       margin: 12px 0 !important;
       padding: 10px 14px !important;
       background-color: #f8fafc !important;
       border: 1px solid #cbd5e1 !important;
       border-radius: var(--radius-md) !important;
     }
     ```

2. **Prevented Summary & Heading Orphan Separation:**
   - Added `break-after: avoid !important;` to `.markdown-content summary` and `.markdown-content h2 + p` so the section heading, introductory sentence, and disclosure bar remain glued to the beginning of the archive content.

3. **Fixed Word Breaking & Improved Code Typography:**
   - Replaced `word-break: break-all` with:
     ```css
     white-space: pre-wrap !important;
     overflow-wrap: break-word !important;
     word-break: normal !important;
     ```
     - Ordinary words wrap only at natural whitespace or hyphenation points.
     - Exceptionally long continuous identifiers (>150 characters) still wrap safely within margins without overflowing.
   - Refined archive typography (`font-size: 7.5pt; line-height: 1.4;` for `.markdown-content details pre`) so raw Markdown tables and long source lines fit cleanly within A4 printable dimensions without cramped wrapping.

---

## 3. Verification & Live Browser Inspection

The fix was verified using the production workflow via headless Chrome CDP with `prefers-color-scheme: dark` emulated.

### Comparative Print Output Metrics

| Metric | Before Fix | After Fix | Status |
| :--- | :---: | :---: | :---: |
| **Total PDF Pages** | 9 pages | **6 pages** | Dense, natural pagination |
| **Page Before Archive Void** | Excessive empty gap (~6 KB text stream) | **2,348 characters** decoded | ✅ Void removed; archive starts immediately |
| **Archive Content Flow** | Awkward disjointed breaks | **2,855 characters** on next page | ✅ Continuous multi-page flow |
| **Word Wrapping** | Arbitrary character splits (`break-all`) | Whole words preserved (`break-word` / `normal`) | ✅ Clean word boundary wrapping |
| **Contrast & Typography** | 17.85:1 (AAA) | **17.85:1 (AAA)** | ✅ Contrast intact |
| **Vector Selectability** | Selectable vector text (`Tj`/`TJ`) | **Selectable vector text** (384, 271, 207, 429, 191, 182 `Tj` ops) | ✅ 100% searchable |
| **PDF Artifact** | — | [`benchmark/verification/verified-contrast.pdf`](file:///D:/Code/Node/study-pdf/benchmark/verification/verified-contrast.pdf) (796 KB) | Produced via production print flow |

---

## 4. Regression Test Suite

- **Unit Tests (`npm test -- --run`):** **53 passed / 53 total** across 6 test suites (0 failures).
- **Linter (`npm run lint`):** **0 errors**.
- **Production Build (`npm run build`):** **Passed** (exited code 0 in 899ms).
- **Safety Boundary:** [`mahi-agent-lab`](file:///D:/Code/Node/mahi-agent-lab) is completely untouched. No git commits were created.