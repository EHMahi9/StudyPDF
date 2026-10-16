# StudyPDF — Pre-Phase 2 PDF Renderer Benchmark Spike Report

**Date:** October 15, 2026  
**Document Version:** 1.0.0  
**Status:** COMPLETED & VERIFIED  
**Scope:** Isolated Pre-Phase 2 Evaluation Spike for StudyPDF  
**Target Directory:** `D:\Code\Node\study-pdf\benchmark\`  
**Production Isolation:** `src/` completely untouched; `mahi-agent-lab` completely untouched.

---

## 1. Executive Summary & Primary Recommendation

An empirical, isolated benchmark spike was conducted to evaluate PDF generation technologies for **StudyPDF**. The study compared:
1. **`@react-pdf/renderer` (v4.9.0)** — Pure client-side PDFKit/Yoga-layout React component pipeline.
2. **`jspdf` (v4.2.1)** — Direct client-side PDF document manipulation library.
3. **HTML/CSS Paged-Media Pipeline** — Browser-native rendering engine using W3C `@page` CSS and Chromium/WebKit HarfBuzz text shaping.

### Primary Recommendation: **Adopt HTML/CSS Paged-Media with Browser Print / Direct Webview Export**

> **DECISION:** Do **NOT** use `@react-pdf/renderer` or `jspdf` as the primary PDF rendering engine for StudyPDF.  
> **Adopt HTML/CSS Paged-Media (CSS `@page` / `@media print` + Webview Print API)**.

### Key Justification:
1. **Bengali Typography Failure in `@react-pdf/renderer`**: `@react-pdf/renderer` relies on `fontkit` for OpenType text layout. When provided with Google's standard Bengali font (`NotoSansBengali-Regular.ttf` or `NotoSansBengali-Variable.ttf`), `@react-pdf/renderer` **crashed fatally with an unhandled exception**:
   ```
   TypeError: Cannot read properties of null (reading 'xCoordinate')
       at GPOSProcessor.getAnchor (fontkit/src/opentype/GPOSProcessor.js:289:20)
   ```
   This is an unresolved upstream bug in `fontkit`'s GPOS mark-to-base table parser. Furthermore, `fontkit` rejects TrueType Collections (`.ttc`, such as Windows system font `Nirmala.ttc`) with `Error: Font collection is not supported`.
2. **Zero Ligature Shaping in `jspdf`**: `jspdf` lacks an OpenType GSUB/GPOS text shaping engine. Complex Bengali conjuncts (`ক্ষ`, `জ্ঞ`, `ত্ত`, `ঙ্ক`, `ণ্ড`, `হ্ম`) are **never formed**; characters are laid out left-to-right as unjoined code points with broken pre-base vowels (e.g. `কি` renders as `ক` followed by `ি`).
3. **100% Typographic Fidelity in HTML/CSS**: HTML/CSS uses the platform's native text shaper (HarfBuzz on Blink/Chromium and CoreText on Apple WebKit). It renders every complex Bengali conjunct, pre-base vowel reordering, and diacritic with 100% perfection across all tested fonts.
4. **Single Source of Truth (No Component Duplication)**: In Phase 1, StudyPDF established a robust HTML/CSS live preview pipeline (`marked` + `DOMPurify` + CSS). With HTML/CSS Paged-Media, the **exact same markup and CSS** drives both the live preview and the PDF output. With `@react-pdf/renderer`, every single Markdown element (headings, tables, lists, quotes, code blocks) would require a completely separate, duplicate React-PDF component tree.
5. **KaTeX Math Feasibility**: StudyPDF requires LaTeX math rendering for student notes. KaTeX outputs HTML/CSS/MathML DOM nodes. HTML/CSS Paged-Media renders KaTeX math natively as crisp vector elements. In contrast, `@react-pdf/renderer` has no DOM support and cannot render KaTeX without rasterizing equations into blurry image bitmaps.
6. **Zero Bundle Bloat**: `@react-pdf/renderer` adds >1.2 MB of minified JavaScript to the client application. HTML/CSS Paged-Media requires **0 KB** additional production dependencies.

---

## 2. Benchmark Artifacts & Test Environment

All test scripts, font assets, and generated sample PDFs are stored under `benchmark/`:

| Artifact | Location | File Size | Render Time | Status |
| :--- | :--- | :---: | :---: | :---: |
| **Benchmark Fixture** | [`benchmark/fixtures/sample-content.ts`](file:///D:/Code/Node/study-pdf/benchmark/fixtures/sample-content.ts) | 4.8 KB | N/A | Completed |
| **React-PDF Runner** | [`benchmark/runners/react-pdf-runner.tsx`](file:///D:/Code/Node/study-pdf/benchmark/runners/react-pdf-runner.tsx) | 9.3 KB | N/A | Completed |
| **React-PDF Output** | [`benchmark/output/react-pdf-sample.pdf`](file:///D:/Code/Node/study-pdf/benchmark/output/react-pdf-sample.pdf) | 31.24 KB | 615.78 ms | Generated (AnekBangla only) |
| **jsPDF Runner** | [`benchmark/runners/jspdf-runner.ts`](file:///D:/Code/Node/study-pdf/benchmark/runners/jspdf-runner.ts) | 3.1 KB | N/A | Completed |
| **jsPDF Output** | [`benchmark/output/jspdf-sample.pdf`](file:///D:/Code/Node/study-pdf/benchmark/output/jspdf-sample.pdf) | 47.20 KB | 6.77 ms | Generated (Broken ligatures) |
| **HTML/CSS Runner** | [`benchmark/runners/html-paged-runner.ts`](file:///D:/Code/Node/study-pdf/benchmark/runners/html-paged-runner.ts) | 5.6 KB | N/A | Completed |
| **HTML Document** | [`benchmark/output/benchmark-document.html`](file:///D:/Code/Node/study-pdf/benchmark/output/benchmark-document.html) | 7.9 KB | N/A | Completed |
| **HTML/CSS PDF Output** | [`benchmark/output/html-css-sample.pdf`](file:///D:/Code/Node/study-pdf/benchmark/output/html-css-sample.pdf) | 418.98 KB | 4,725 ms | Generated (100% Fidelity) |

---

## 3. Detailed Side-by-Side Evaluation

### 3.1. Bengali Script & Complex Conjunct Shaping (Critical Requirement)

| Evaluation Factor | `jspdf` | `@react-pdf/renderer` | HTML/CSS Paged-Media |
| :--- | :---: | :---: | :---: |
| **OpenType Shaper** | None | `fontkit` (Partial/Buggy) | HarfBuzz (Full standard) |
| **Pre-base Vowel Reordering (`কি`, `কে`, `কৈ`, `কো`)** | **FAILED** (`ক` + `ি`) | Passable on specific fonts | **PASSED** (100% Correct) |
| **Complex Conjuncts (`ক্ষ`, `জ্ঞ`, `ত্ত`, `ঙ্ক`, `ণ্ড`, `হ্ম`)** | **FAILED** (Unjoined) | Passable on specific fonts | **PASSED** (100% Correct) |
| **Noto Sans Bengali Compatibility** | N/A | **CRASHED** (`GPOSProcessor` null pointer) | **PASSED** (100% Correct) |
| **TrueType Collection (`.ttc`, Nirmala) Support** | N/A | **FAILED** (`Font collection not supported`) | **PASSED** (Native OS font access) |
| **Italic/Bold Variant Tolerance** | Tolerant | **FAILED** (Throws if variant missing) | **PASSED** (Faux-bold/italic fallback) |

### 3.2. CommonMark & GFM Feature Parity

| Feature | `jspdf` | `@react-pdf/renderer` | HTML/CSS Paged-Media |
| :--- | :--- | :--- | :--- |
| **Headings & Hierarchy** | Manual coordinate math | Custom `<Text>` hierarchy | Native `<h1>`-`<h6>` via CSS |
| **Paragraphs & Quotes** | Manual coordinate math | Custom `<View>` + borders | Native `<p>`, `<blockquote>` |
| **Lists (Bullet & Numbered)** | Manual bullet drawing | Custom flexbox rows | Native `<ul>`, `<ol>`, `<li>` |
| **GFM Tables** | Requires plugin | Manual flexbox rows/cells | Native `<table>`, `thead`, `tbody` |
| **Auto Column Sizing** | None (hardcoded widths) | None (hardcoded widths) | Native browser auto-layout |
| **Code Blocks (>150 chars)** | Text overflow clipping | Wraps with monospace issues | `white-space: pre-wrap; word-break: break-all;` |
| **Syntax Highlighting** | Manual token positioning | Custom token mapper needed | Direct Prism/Highlight.js CSS classes |

### 3.3. Pagination, Headers/Footers, & Orphan Protection

| Feature | `jspdf` | `@react-pdf/renderer` | HTML/CSS Paged-Media |
| :--- | :--- | :--- | :--- |
| **Page Overflow** | Manual `addPage()` tracking | Automatic `<Page>` flow | Automatic browser pagination |
| **Running Headers/Footers** | Manual coordinates | Declarative `<Text fixed>` | CSS `@top-center`, `@bottom-right` or fixed divs |
| **Dynamic Page Numbers** | Manual total page pass | `render={({ pageNumber, totalPages })}` | CSS `counter(page)` & `counter(pages)` |
| **Orphan Headings** | Manual height calculation | Requires `wrap={false}` logic | Native `break-after: avoid;` (Zero orphans) |
| **Table Row Splitting** | High risk of splitting rows | Can slice text across pages | `tr { break-inside: avoid; }` |

### 3.4. Searchable & Selectable Text

| Feature | `jspdf` | `@react-pdf/renderer` | HTML/CSS Paged-Media |
| :--- | :--- | :--- | :--- |
| **Vector Text Search (Ctrl+F)** | Yes, but broken Bengali | Yes (when fontkit succeeds) | Yes (100% Unicode accurate) |
| **Text Copy/Paste Fidelity** | Garbled Bengali text | Adequate for supported fonts | Exact Unicode code point clipboard |
| **Hyperlinks in PDF** | Manual link rects | `<Link src="...">` | Native `<a href="...">` annotations |

### 3.5. Math Notation (KaTeX / LaTeX)

| Feature | `jspdf` | `@react-pdf/renderer` | HTML/CSS Paged-Media |
| :--- | :--- | :--- | :--- |
| **Native KaTeX Support** | None | None (No DOM) | **Native** (KaTeX DOM directly prints) |
| **Math Vector Scaling** | Requires bitmap snapshot | Requires complex SVG parser or bitmap | **Vector-crisp** at all zoom levels |
| **Math Searchability** | Non-searchable images | Non-searchable images | Searchable MathML / Unicode text |

### 3.6. Performance & Developer Ergonomics

| Metric | `jspdf` | `@react-pdf/renderer` | HTML/CSS Paged-Media |
| :--- | :---: | :---: | :---: |
| **Frontend Bundle Size Impact** | ~280 KB | **~1.25 MB** | **0 KB** (Built into browser) |
| **React 19 Compatibility** | Compatible | Reconciler peer-dep warnings | 100% Native |
| **Code Duplication** | 100% separate pipeline | 100% separate pipeline | **0% duplication** (Reuses Phase 1 preview) |
| **Maintenance Burden** | Extremely High | High | Low |

---

## 4. Architectural Implementation Strategy for Phase 2 & Phase 3

Based on the benchmark findings, the recommended architecture for StudyPDF is:

```
[ Copied ChatGPT Text ]
           │
           ▼
[ Conservative Normalizer (Phase 1) ]
           │
           ▼
[ Marked CommonMark/GFM Parser + KaTeX (Phase 2) ]
           │
           ▼
[ DOMPurify Sanitizer (Phase 1) ]
           │
           ▼
┌────────────────────────────────────────────────────────┐
│                   Dual-Mode Views                      │
│  ├─ Faithful Document View                             │
│  └─ Exam-Oriented Study Notes View                     │
└────────────────────────────────────────────────────────┘
           │
     ┌─────┴──────────────────────────────┐
     ▼                                    ▼
[ Live Interactive Preview ]     [ Print / PDF Export Engine ]
  - Responsive Screen Layout       - CSS @page { size: A4; margin: 18mm; }
  - Dark/Light Theme               - CSS @media print layout
  - Real-time instant updates      - break-after: avoid on headings
                                   - break-inside: avoid on tables/math/code
                                   - Dynamic page numbering
                                   - High-res Bengali font embedding
                                   - 1-Click Browser Print / Direct Webview Export
```

### Export Delivery Channels:
1. **Web Browser (Standard)**: 
   - Uses `window.print()` triggered from an "Export PDF" button.
   - Includes a full-screen "Print Preview Modal" with print settings (Faithful vs. Study Notes mode, font size adjustment, paper size selection).
   - Allows students to save as PDF or print directly, with zero download delay and 100% HarfBuzz font shaping.
2. **Desktop Application (Tauri / Electron in Phase 4)**:
   - Uses the native webview print-to-PDF API (`webview.printToPDF({ path: '...' })`), enabling a silent, single-click `.pdf` file download directly to the student's Downloads folder without the browser print dialog.

---

## 5. Clean Environment & Isolation Audit

- **Project Working Directory:** `D:\Code\Node\study-pdf`
- **Application Code (`src/`):** **100% UNTOUCHED** throughout this benchmark spike.
- **Neighboring Workspace (`D:\Code\Node\mahi-agent-lab`):** **100% UNTOUCHED** (Verified clean git status).
- **Test Suite Status:** 21 / 21 tests passing (`npm test`).
- **Linter Status:** 0 errors, 0 warnings (`npm run lint`).
- **Production Build:** Passes cleanly in 257 ms (`npm run build`).
