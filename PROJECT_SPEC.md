# StudyPDF — Product & Technical Specification

## 1. Overview & Objective

**StudyPDF** is a standalone, client-side web application tailored for students. It takes pasted ChatGPT responses and transforms them into clean, high-readability, printable PDFs.

Students frequently struggle with:
- Cluttered copy-pastes from web interfaces.
- Poor formatting and awkward page breaks when printing directly from browsers.
- Wasted paper and poor scanning efficiency during exam revision.

StudyPDF bridges this gap through a distraction-free web tool focused specifically on academic reading and revision.

---

## 2. Core Constraints & Architectural Boundaries

1. **Standalone Architecture**: Operates as an independent application completely isolated from any parent or neighboring repositories (e.g., MAHI).
2. **Zero Backend**: All application logic, parsing, and rendering execute entirely inside the client's browser (React + TypeScript).
3. **Privacy by Design**: No authentication, no database storage, and no network transmission of student notes. Everything stays local in the user's browser session.
4. **No External AI APIs**: Content structuring does not rely on calling OpenAI, Claude, or Gemini APIs. The reorganization must be deterministic, transparent, and client-side to maintain speed, privacy, and zero operating costs.

---

## 3. Dual Export Modes

The core differentiator of StudyPDF is its dual export architecture:

```
[ Copied ChatGPT Response ]
           │
           ▼
[ Markdown & Text Normalizer ]
           │
     ┌─────┴────────────────┐
     ▼                      ▼
[ Mode 1: Faithful PDF ]   [ Mode 2: Study Notes ]
- Exact source wording     - Restructured for active recall
- Verbatim structure       - Core takeaways & definitions
- Formal document layout   - High-density revision cards
```

### Mode 1: Faithful PDF

- **Core Principle**: **Preserve source wording and structure without alteration.**
- **Target Use Case**: Formal assignments, research reference, verbatim archival, and direct reading.
- **Behavior & Rules**:
  - **Text Verbatim**: Zero omissions, zero rephrasing, and zero additions to the source text.
  - **Structural Preservation**: Exactly matches the heading hierarchy (`h1`, `h2`, `h3`), paragraph order, bulleted/numbered lists, blockquotes, and tables as provided by the model.
  - **Code Blocks**: Formatted with monospace typography, background shading, line wrapping/numbering, and preservation of indentation.
  - **Document Layout**: Standard academic margins (A4 or US Letter), standard typography (e.g., 11pt/1.4 line height), page numbers (`Page X of Y`), and page-break controls to reduce heading orphans and split code blocks (exact pagination may vary across browser print engines and content lengths).

### Mode 2: Study Notes

- **Core Principle**: **Reorganize content for efficient revision using deterministic rule-based heuristics while keeping original source accessible.**
- **Target Use Case**: Exam revision, active recall, flashcard preparation, and high-density review.
- **Behavior & Rules**:
  - **Deterministic Heuristic Extraction**: Extracts structural elements directly from source markdown without generative AI in the initial release.
  - **Core Takeaways Box**: Elevates initial definitions, conclusions, or bolded key concepts into an executive summary block at the top.
  - **Definitions & Glossary**: Detects `**Term**: Definition` and list patterns to render distinct flashcard-style definition callouts.
  - **Visual Hierarchy & Callouts**: Converts tips, warnings, and notes into distinct visual badges and callout containers.
  - **High-Density Print Layout**: Optimized compact margins, two-column layouts where appropriate (e.g., terms and definitions), and checklist-ready bullet items for exam prep.
  - **Transparent Limitations & Pre-Export Review**: Rather than claiming absolute 100% factual fidelity, the interface clearly discloses heuristic extraction boundaries, preserves the complete original source, provides an editable review space before export, and validates extraction against representative student test suites.

---

## 4. Input & Processing Pipeline

1. **Input Stage**: Multi-line paste area supporting user-initiated paste of raw text, formatted text, and Markdown (common ChatGPT output format).
2. **Normalization Stage**: Cleans raw web copy artifacts (e.g., "Copy code" buttons, extraneous whitespace, chat bubbles).
3. **AST / Block Analysis**: Parses markdown into an Abstract Syntax Tree (headings, paragraphs, lists, code fences, blockquotes, tables, and optional KaTeX math).
4. **Layout Mapping**:
   - For *Faithful PDF*: Passes AST directly to the linear document renderer.
   - For *Study Notes*: Groups AST nodes into summary cards, key term grids, and structured body blocks with pre-export editing.
5. **PDF Generation Workflow**:
   - Primary: Single-click direct PDF download (library choice pending benchmark of HTML/CSS print-to-PDF vs. `@react-pdf/renderer`).
   - Secondary: Browser print dialog via `@media print`.

---

## 5. Phased Implementation Roadmap

- [x] **Phase 0: Project Foundation** (Completed Baseline)
  - Vite + React 19 + TypeScript standalone scaffold.
  - Clean responsive UI shell and dual-mode selector.
  - Approved SRS v1.2.0 and specification documentation.
  - Build, lint, and repository separation verified.
- [x] **Phase 1: Input Ingestion, Normalization & Core Preview** (Completed)
  - Universal user-initiated paste workspace & drag-and-drop file import.
  - Conservative copy-artifact sanitization and CommonMark + GFM parsing (headings, lists, code fences, tables).
  - Safe HTML rendering with DOMPurify XSS sanitization and secure link handling.
  - Live split/stacked responsive preview (KaTeX, local history, and PWA deferred).
- [x] **Benchmark Spike: PDF Renderer Evaluation** (Pre-Phase 2 Completed)
  - Isolated comparative spike of HTML/CSS print-to-PDF vs. `@react-pdf/renderer` vs. `jspdf`.
  - Empirically proven: `@react-pdf/renderer` crashed on `NotoSansBengali-Regular.ttf` with null `xCoordinate` in fontkit, rejected `.ttc` fonts, and cannot render DOM-based KaTeX math; `jspdf` produced unjoined, broken ligatures; HTML/CSS Paged-Media provided accurate typography, properly shaped Bengali conjuncts, and vector KaTeX output in tested browser engines.
  - Formally documented in `benchmark/BENCHMARK_REPORT.md`.
- [x] **Phase 2: Dual-Mode Layout Engine, Editable Review & KaTeX Math** (Completed)
  - Faithful Mode preserving source wording, order, and structure verbatim.
  - Deterministic, rule-based Study Notes extractor (core takeaways, glossary definitions, callout cards, exam checklist).
  - Complete original source preservation (verbatim archive details block; zero content loss).
  - Pre-export editable review workspace allowing student customization before export, with one-click reset to generated.
  - Client-side KaTeX LaTeX math formula rendering (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`) with DOMPurify MathML & SVG profiles.
  - Transparent heuristic disclaimer banner communicating rule-based boundaries without external AI.
  - Print-oriented CSS foundations (`@page`, `@media print`, page-break controls to reduce heading orphans, and break-inside protection for tables and code blocks; exact pagination can vary by browser and content).
  - Comprehensive unit and integration test suite passing with 35 tests.
- [x] **Phase 3: Production PDF Export & Local Storage Integration (Web Implementation)** [Implemented & Automated-Test Verified]
  - **ADR-001 Architecture Recommendation (Option C)**: Proposed differentiated export strategy (Web: High-Fidelity Vector Print-to-PDF with interactive guidance UI; Desktop: Native direct-to-file save via custom WebView2 `PrintToPdfAsync` in Phase 4). The web implementation is completed; formal stakeholder decision on Option C remains pending approval.
  - **Primary Web Export**: Integrated primary "Save as PDF (Vector)" action utilizing the browser's native HarfBuzz paged-media engine, delivering vector text, properly shaped Bengali conjuncts, and vector KaTeX math output in the tested Chromium print pipeline. Verified in Chromium headless/live testing (including large-document wrapping tests); cross-browser (Firefox, Safari) and physical print checks remain pending.
  - **Export Guidance Modal**: Integrated user-friendly pre-export modal providing 1-step destination guidance ("Save as PDF"), live suggested filename preview (`StudyPDF-[Mode]-[Topic]-[Date].pdf`), and dynamic document title injection.
  - **Fallback Export**: Secondary "Download Image PDF" action using dynamic-imported `html2canvas` + `jsPDF` with explicit non-searchable disclaimer for restricted environments (implemented as fallback; awaiting final product acceptance).
  - **Storage Abstraction Layer (`REQ-STO`)**: Decoupled `DocumentStorageAdapter` interface with IndexedDB web adapter and resilient in-memory fallback.
  - **Local History & Privacy**: Slide-over history drawer with configurable 20-document FIFO limit, granular document deletion, and immediate "Clear All Local Data" purge action.
  - **Automated Test Suite**: 53 unit and component tests passing across storage, export, study notes, normalization, and UI integration.
- [ ] **Phase 4: Desktop Shell (Tauri 2), Polish & PWA Enhancements (Proposed — Not Started)**
  - Desktop packaging with Tauri 2 and native silent `PrintToPdfAsync` command (proposed design; zero desktop code currently implemented).
  - Dark/light theme styling refinements.
  - PWA service worker offline caching and installable manifest.
  - Font choice, paper size (A4 / Letter), and dark/light preview toggles.
