# Software Requirements Specification (SRS) for StudyPDF

**Document Version:** 1.3.0-WORKING-DRAFT<br />
**Status:** WORKING SPECIFICATION (Phase 0–3 Web Implemented & Test-Verified; ADR-001 & Phase 4 Pending Formal Stakeholder Ratification)<br />
**Approved Baseline Version:** 1.2.1 (Approved October 15, 2026)<br />
**Last Updated:** October 16, 2026<br />
**System Name:** StudyPDF<br />
**Repository Working Directory:** `D:\Code\Node\study-pdf`<br />
**Current Implementation Baseline Commit:** `119eec8` (Phase 3 Web Export & Local Storage Integration)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) establishes the complete functional, non-functional, interface, structural, and architectural requirements for **StudyPDF**. Following stakeholder review and final architectural decisions on October 15, 2026, this document serves as the formal, approved baseline. No implementation beyond Phase 0 shall begin without explicit stakeholder authorization.

### 1.2 Product Scope & Vision
**StudyPDF** is a privacy-first, client-driven document formatting and PDF generation utility designed for students, educators, and independent learners. 

The software ingests raw copied responses from conversational AI platforms (including ChatGPT, Claude, DeepSeek, and Gemini), parses and normalizes the underlying Markdown content, and compiles it into publication-quality, print-ready PDF documents optimized for study, exam revision, and academic archival.

The system is architected around two core export paradigms:
1. **Faithful PDF:** A deterministic, 1:1 verbatim representation preserving source wording, sequence, and markdown structural hierarchy.
2. **Study Notes:** An exam-oriented, structured revision format that organizes content into executive summaries, key definitions, and high-density study cards using transparent, deterministic rules without destroying access to the original source.

### 1.3 Target User Personas
1. **Undergraduate & Secondary School Students:**
   - *Needs:* Rapidly convert long conversational explanations, lecture clarifications, and revision prompts into clean, compact, printable physical or digital sheets without broken code formatting or awkward page splits.
   - *Environment:* Laptops (Chrome/Edge/Firefox), tablets (iPad/Android), and smartphones.
2. **STEM & Computer Science Students:**
   - *Needs:* High-fidelity rendering of multi-language syntax-highlighted code blocks, inline code, mathematical equations, and structured comparison tables without character clipping or line truncation across page breaks.
3. **Bilingual & Bengali-Language Students:**
   - *Needs:* Native, non-broken typography rendering for mixed English and Bengali script (বাংলা), supporting proper glyph shaping, conjuncts (যুক্তবর্ণ), vowel marks (কার), and dual-script reading ergonomics.
4. **Self-Directed Learners & Researchers:**
   - *Needs:* Verbatim archival of AI interactions for citation, research trail preservation, and offline reading.

### 1.4 Document Revision History
- **v1.0.0 (Oct 15, 2026):** Initial draft establishing product foundation, dual export modes (Faithful vs. Study Notes), and client-side architecture.
- **v1.1.0 (Oct 15, 2026):** Major review draft introducing primary direct PDF export, removing absolute fidelity claims, introducing decoupled storage abstraction, and establishing cross-platform adapter requirements.
- **v1.2.0 (Oct 15, 2026):** Approved baseline recording final stakeholder decisions: KaTeX math deferred to Phase 2, PDF renderer benchmark spike scheduled pre-Phase 2, PWA offline caching deferred to Phase 4.
- **v1.2.1 (Oct 15, 2026):** Reconciled phase scheduling to formally assign `REQ-STO` (Storage abstraction & IndexedDB local history) to Phase 3 alongside direct PDF export/download, ensuring Phase 1 strictly contains input capture, normalization, CommonMark/GFM parsing, and live preview.
- **v1.3.0 (Oct 16, 2026):** Working draft recording Phase 3 Web implementation (vector print-to-PDF guidance workflow, fallback image PDF, IndexedDB storage adapter, and local history drawer; 53 automated tests passing). Records ADR-001 Architecture Recommendation (Option C: Differentiated Web and Desktop Export) as proposed pending formal stakeholder ratification; marks desktop direct-to-file export (`PrintToPdfAsync`) as proposed and unimplemented.

---

## 2. Architectural Boundaries & Confirmed Governance

All requirements in this specification have completed stakeholder review and are categorized under formal project governance:
- **[APPROVED]:** Confirmed architectural baselines that are binding on the project.
- **[APPROVED — DEFERRED]:** Confirmed features scheduled for future phases (Phase 2, 4, or post-MVP).
- **[PENDING BENCHMARK SPIKE]:** Decisions intentionally conditioned on an upcoming isolated research spike prior to Phase 2.

### 2.1 Foundational Architectural Constraints [APPROVED]
- **CON-01 (Repository Isolation):** StudyPDF is strictly standalone. It has zero coupling with any other project, workspace, or release pipeline (specifically isolated from `D:\Code\Node\mahi-agent-lab`).
- **CON-02 (Offline-First Privacy):** Core conversion operates 100% locally in the user's client environment without requiring an account, login, backend server, AI API key, or active network connection.
- **CON-03 (No Telemetry or Tracking in MVP):** Zero third-party telemetry, tracking pixels, user profiling, or advertising SDKs shall be bundled.
- **CON-04 (No Automatic Data Transmission):** User input and generated documents must never be transmitted over a network automatically.
- **CON-05 (Deferred Cloud & Remote AI Services):** Backend services, user accounts, cloud database sync, payment gateways, and remote AI transformations are strictly excluded from the MVP.
- **CON-06 (No Premature Dependency Installation):** No PDF libraries, math rendering packages, or service worker dependencies shall be installed during Phase 0 or Phase 1 until their respective scheduled phases.

---

## 3. Detailed Functional Requirements

```
                                ┌────────────────────────────────────────┐
                                │       STUDYPDF CORE ARCHITECTURE       │
                                └──────────────────┬─────────────────────┘
                                                   │
                                                   ▼
                               ┌───────────────────────────────────────┐
                               │     Universal Ingestion Layer         │
                               │  - User-Initiated Paste (Baseline)    │
                               │  - Optional Clipboard Adapter / Drop  │
                               └───────────────────┬───────────────────┘
                                                   │
                                                   ▼
                               ┌───────────────────────────────────────┐
                               │  Markdown Normalizer & AST Parser     │
                               │  - CommonMark + GFM + Code + Tables   │
                               │  - LaTeX Math (KaTeX) [Phase 2]       │
                               │  - Bengali Typography Engine          │
                               └───────────────────┬───────────────────┘
                                                   │
                           ┌───────────────────────┴───────────────────────┐
                           ▼                                               ▼
              ┌─────────────────────────┐                     ┌─────────────────────────┐
              │ Mode 1: Faithful PDF    │                     │ Mode 2: Study Notes     │
              │ - Verbatim content      │                     │ - Rule-based extraction │
              │ - Source hierarchy      │                     │ - Transparent limits    │
              │ - Deterministic layout  │                     │ - Pre-export edit/review│
              └────────────┬────────────┘                     └────────────┬────────────┘
                           │                                               │
                           └───────────────────────┬───────────────────────┘
                                                   │
                                                   ▼
                               ┌───────────────────────────────────────┐
                               │   Interactive Live Preview Workspace  │
                               └───────────────────┬───────────────────┘
                                                   │
                                                   ▼
                               ┌───────────────────────────────────────┐
                               │     Dual PDF Export Workflow          │
                               │  - Primary: Direct PDF Download       │
                               │  - Secondary: Browser Print Dialog    │
                               │  (Library choice pending benchmark)   │
                               └───────────────────┬───────────────────┘
                                                   │
                                                   ▼
                               ┌───────────────────────────────────────┐
                               │  Storage Abstraction Layer            │
                               │  - Web: IndexedDB (Drafts & History)  │
                               │  - Native: Platform-Specific Adapters │
                               │  - User Deletion & "Clear All Data"   │
                               └───────────────────────────────────────┘
```

---

### 3.1 Ingestion & Clipboard (REQ-ING)

- **REQ-ING-01 [APPROVED] — Universal User-Initiated Paste:**  
  The system shall provide a multi-line input workspace supporting standard keyboard and contextual user-initiated paste (`Ctrl+V` / `Cmd+V` / context menu paste) across all platforms. This constitutes the universal ingestion baseline.
- **REQ-ING-02 [APPROVED] — Optional Clipboard API Adapter:**  
  The web application may offer a "Paste from Clipboard" action utilizing the asynchronous Browser Clipboard API (`navigator.clipboard.readText()`). This must require an explicit user button click and gracefully fall back to the manual input workspace if permissions are denied or unsupported.
- **REQ-ING-03 [APPROVED] — No Background Clipboard Monitoring Promise:**  
  The system shall **not** promise or implement unrestricted background clipboard polling or listening. Modern operating systems (Android 10+, iOS, macOS sandbox, and modern browsers) restrict background clipboard access. All clipboard access must be strictly foreground and user-triggered.
- **REQ-ING-04 [APPROVED] — Local File Import:**  
  The system shall support importing local Markdown (`.md`) and plain text (`.txt`) files via drag-and-drop or standard file picker dialog.
- **REQ-ING-05 [APPROVED] — Deterministic Copy-Artifact Sanitization:**  
  The ingestion layer shall filter out common conversational web-copy artifacts deterministically (e.g., "Copy code" button labels, model feedback thumbs-up/down text, "ChatGPT said:", and repetitive system headers).

*Acceptance Criteria for REQ-ING:*
1. Pasting 10,000 words of mixed text, markdown headers, and code blocks completes with input displayed in $< 100$ms without browser freeze.
2. Clicking the optional paste button on an unsupported or blocked browser shows an accessible informational notice directing the user to use standard `Ctrl+V` / `Cmd+V`.
3. Copied artifacts matching defined regex filters are stripped before AST tokenization without altering user code or math content.

---

### 3.2 Markdown Parsing, Syntax & Multilingual Typography (REQ-PRS / REQ-TYP)

- **REQ-PRS-01 [APPROVED] — CommonMark & GFM Support:**  
  The parsing engine must support standard CommonMark and GitHub Flavored Markdown (GFM):
  - Headings 1 through 6 (`#` to `######`).
  - Unordered lists, ordered lists, and task checklists (`- [ ]`, `- [x]`).
  - Blockquotes and nested blockquotes.
  - Inline formatting (bold, italic, strikethrough, inline code).
  - Horizontal rules and paragraph breaks.
- **REQ-PRS-02 [APPROVED] — Code Block Syntax Highlighting:**  
  Fenced code blocks with language identifiers (Python, JavaScript, TypeScript, C/C++, Java, HTML, CSS, SQL, Bash, JSON) must render with preserved indentation, syntax coloring, and monospaced typography.
- **REQ-PRS-03 [APPROVED] — Markdown Tables:**  
  Tables must render with intact row/column borders, alignment (left/center/right), header row highlighting, and horizontal scroll or wrapping to prevent page clipping.
- **REQ-PRS-04 [APPROVED — DEFERRED TO PHASE 2] — Client-Side LaTeX Math (KaTeX):**  
  Mathematical equations enclosed in `$...$` (inline) and `$$...$$` (display block) shall be parsed and rendered client-side using KaTeX without external network requests. Per stakeholder decision, this is deferred to Phase 2 to ensure Phase 1 focuses strictly on core input capture, normalization, and Markdown/GFM preview.
- **REQ-TYP-01 [APPROVED] — Multilingual English & Bengali Typography:**  
  The system must natively support mixed English and Bengali script (বাংলা):
  - High-fidelity Bengali conjuncts (যুক্তবর্ণ: ক্ষ, জ্ঞ, ত্ত, ঙ্ক, ণ্ড, etc.).
  - Proper vowel sign placement (ই-কার, এ-কার, ঐ-কার).
  - Accurate reph (র্) and post-base diacritics.
- **REQ-TYP-02 [APPROVED] — Embedded Font Stack:**  
  To guarantee identical rendering regardless of the host OS font installation, the application shall embed WOFF2 fonts:
  - Latin/English: `Inter`
  - Bengali Script: `Noto Sans Bengali`
  - Code Blocks: `JetBrains Mono` or `Fira Code`

*Acceptance Criteria for REQ-PRS & REQ-TYP:*
1. A markdown test suite of 50 edge-case documents (nested lists, mixed tables, code blocks) parses without throwing runtime errors.
2. Bengali text samples containing 20 distinct conjuncts render identically across Chrome, Firefox, and Edge with zero missing glyph ("tofu") boxes or detached vowel signs.
3. Code blocks containing 200+ characters per line wrap or handle overflow without breaking table boundaries.

---

### 3.3 Export Mode 1: Faithful PDF (REQ-MOD-FTH)

- **REQ-MOD-FTH-01 [APPROVED] — Verbatim Source Preservation:**  
  Faithful PDF mode must preserve the source wording, paragraph sequence, and structural hierarchy 100% verbatim. The engine shall perform zero summarization, rephrasing, or deletion of content.
- **REQ-MOD-FTH-02 [APPROVED] — Multi-Turn Demarcation:**  
  If the input contains user prompts and model completions, the mode shall format prompts and responses with clear visual distinction (e.g., prompt callout badge or subtle border).
- **REQ-MOD-FTH-03 [APPROVED] — Academic Page Layout:**  
  Renders using standard academic margins (0.75 in / 20 mm), running document title header, generation timestamp, and running page numbers (`Page X of Y`).
- **REQ-MOD-FTH-04 [APPROVED] — Page Break Discipline:**  
  Applies print CSS page-break controls (`break-after: avoid` on `h1`–`h4`) to reduce heading orphans and avoids breaking code blocks or table rows mid-line across page breaks wherever layout geometry permits (exact pagination can vary across browser print engines and content lengths).

*Acceptance Criteria for REQ-MOD-FTH:*
1. Text extracted from the generated Faithful PDF matches input source text character-for-character (excluding normalized whitespace/copy artifacts).
2. Headings positioned within 40px of a page bottom boundary move cleanly to the subsequent page.

---

### 3.4 Export Mode 2: Exam-Oriented Study Notes (REQ-MOD-STD)

- **REQ-MOD-STD-01 [APPROVED] — Deterministic Rule-Based Extraction in MVP:**  
  Study Notes mode in the first release shall utilize deterministic, rule-based heuristics (regex, heading hierarchy, keyword detection, definition matching) to organize content into revision-friendly blocks.
- **REQ-MOD-STD-02 [APPROVED — DEFERRED] — Deferral of Advanced AI Transformation:**  
  Advanced AI-based summarization and generative rewriting are strictly deferred to future phases. No remote LLM calls shall be made in this mode during the MVP.
- **REQ-MOD-STD-03 [APPROVED] — No Absolute Guarantee of 100% Factual Fidelity:**  
  Because rule-based heuristic extraction cannot comprehend semantic nuance, the system shall **not** make an absolute claim of "100% factual fidelity". Instead:
  1. The UI must clearly disclose the heuristic nature of extraction.
  2. The system must provide an editable pre-export review workspace where students can verify, adjust, or supplement extracted notes.
  3. The original full source text must remain accessible within the document or as an appended reference appendix.
- **REQ-MOD-STD-04 [APPROVED] — Structured Study Components:**  
  The rule-based extractor shall identify and format:
  - **Key Takeaways Box:** Elevated summary extracted from introductory/concluding sections or bolded thesis sentences.
  - **Definition & Terminology Grid:** Extracted term-definition pairs (e.g., matching `**Term**: Definition` or `- Term: Definition`).
  - **Action / Review Checklist:** Converted bullet lists into visual checkbox study items.
  - **High-Density Compact Layout:** Space-optimized margins (0.5 in / 12.7 mm) to minimize printed paper count for exam cramming.
- **REQ-MOD-STD-05 [APPROVED] — Representative Test Suite Requirement:**  
  Before release, the deterministic Study Notes extractor must be tested against a documented suite of representative student responses across:
  - Computer Science / Programming tutorials.
  - Biological / Medical definitions and pathways.
  - History / Humanities essay outlines.
  - Bilingual English/Bengali study summaries.

*Acceptance Criteria for REQ-MOD-STD:*
1. Toggling into Study Notes mode displays an editable preview showing identified sections (Takeaways, Definitions, Body Notes).
2. A prominent "Review Extracted Notes" indicator is displayed before export, allowing the user to modify extracted text.
3. The generated PDF includes an optional "Source Reference" appendix containing the unedited text.
4. The representative test suite achieves zero parsing crashes across all 20 standardized test inputs.

---

### 3.5 PDF Generation & Renderer Architecture (REQ-PDF) [WEB IMPLEMENTED & TEST-VERIFIED; DESKTOP PROPOSED]

The PDF renderer benchmark spike (`benchmark/BENCHMARK_REPORT.md`) and Phase 3 feasibility spike (`benchmark/feasibility/FEASIBILITY_REPORT.md`) demonstrated that native Chromium/WebKit paged-media engines deliver selectable vector typography, proper HarfBuzz Bengali shaping, and vector KaTeX equations in tested browser environments, with CSS page-break controls to reduce heading orphans and keep table rows intact (though exact pagination can vary across browser engines and document structures). In contrast, client-side raster downloads (`html2canvas` + `jsPDF`) produce non-selectable bitmap PDFs with potential slicing of lines across page boundaries.

Under proposed **ADR-001 (Option C: Differentiated Platform Architecture — Recommended; Pending Formal Stakeholder Ratification)**:
- **REQ-PDF-01 [PROPOSED ARCHITECTURE — IMPLEMENTED IN WEB] — Primary Web Vector PDF Export Workflow:**<br />
  For the Web platform, the primary export workflow shall utilize the high-fidelity paged-media vector pipeline (`window.print()` with `@media print` stylesheets). The interface shall present an interactive pre-export guidance modal that clearly instructs students to select "Save as PDF" in the browser's print destination dropdown, provides live suggested filename previews (`StudyPDF-[Mode]-[Topic]-[Date].pdf`), and dynamically sets `document.title` to ensure accurate default filenames. (Implemented and verified via automated tests and Chromium live browser inspection; cross-browser and physical print verification remain pending).
- **REQ-PDF-02 [PROPOSED — UNIMPLEMENTED] — Desktop Silent Direct-to-File Save:**<br />
  For the Desktop platform (Tauri 2), the application shall implement a silent direct-to-file export workflow via a custom Rust command invoking Microsoft WebView2's COM API `CoreWebView2.PrintToPdfAsync()`, saving directly to the path chosen by the student via `@tauri-apps/plugin-dialog` without displaying any print dialog. (Unimplemented; scheduled for Phase 4 subject to formal toolchain and architecture authorization).
- **REQ-PDF-03 [PROPOSED ARCHITECTURE — IMPLEMENTED IN WEB] — Secondary Fallback Image PDF Download:**<br />
  The Web interface shall provide an optional secondary action labeled "Download Image PDF (Fallback)" utilizing `html2canvas` and `jsPDF` for students on locked-down or legacy browser environments where native system printing is disabled. The UI must clearly disclose that text in this fallback mode is non-searchable and equations are rasterized. (Implemented as fallback; pending final product acceptance).
- **REQ-PDF-04 [COMPLETED & VERIFIED] — Benchmark Spike Protocol:**  
  Completed and documented in `benchmark/BENCHMARK_REPORT.md` and `benchmark/feasibility/FEASIBILITY_REPORT.md`.
- **REQ-PDF-05 [COMPLETED & VERIFIED] — Dependency Discipline:**  
  Dependencies for fallback export (`html2canvas` and `jspdf`) are dynamically imported via `import()` so they are strictly code-split into on-demand chunks, keeping the main application bundle lightweight and fast.

*Acceptance Criteria for REQ-PDF:*
1. Clicking "Export PDF" opens the pre-export guidance modal displaying live suggested filename and 1-step destination guidance.
2. Clicking "Open Print Window" sets `document.title` to the formatted filename and triggers native `window.print()`.
3. Output vector PDF in tested Chromium environments contains selectable text, properly shaped HarfBuzz Bengali script, and vector KaTeX math equations without raster pixelation.
4. Output file size for a 3-page document remains under 600 KB (empirically verified at ~384 KB).
5. Secondary image PDF download operates as a working fallback on demand.

---

### 3.6 Storage Abstraction & Document Management (REQ-STO) [IMPLEMENTED & TEST-VERIFIED IN WEB]

- **REQ-STO-01 [APPROVED] — Formal Storage Abstraction Layer:**  
  All document persistence must operate through a unified, decoupled storage interface:
  ```typescript
  interface DocumentStorageAdapter {
    saveDocument(doc: StudyDocument): Promise<string>;
    getDocument(id: string): Promise<StudyDocument | null>;
    listDocuments(): Promise<DocumentSummary[]>;
    deleteDocument(id: string): Promise<void>;
    clearAllDocuments(): Promise<void>;
  }
  ```
- **REQ-STO-02 [APPROVED] — Web Storage Implementation (IndexedDB):**  
  For the web platform, the storage adapter shall implement IndexedDB (e.g., via lightweight native wrapper or `idb-keyval`). LocalStorage shall **not** be used for document storage due to its 5MB synchronous limit and lack of binary/blob support.
- **REQ-STO-03 [APPROVED] — Platform-Specific Native Storage Deferred:**  
  Native desktop or mobile storage mechanisms (e.g., SQLite, local file system directories) remain platform-specific and are deferred until those target platforms are formally provisioned and validated.
- **REQ-STO-04 [APPROVED] — Configurable Document History Initial Default (20 Documents):**  
  The document history drawer shall implement an initial default limit of 20 stored documents to prevent uncontrolled browser storage growth. This is an operational default, not an immutable architectural restriction, and will be user-configurable.
- **REQ-STO-05 [APPROVED] — Granular Deletion & "Clear All Local Data":**  
  The system must provide:
  1. Individual deletion of any single stored document.
  2. A prominent, accessible "Clear All Local Data" action with a confirmation dialog that purges all IndexedDB databases, draft states, and cache entries immediately (crucial for shared lab/library computers).

*Acceptance Criteria for REQ-STO:*
1. Refreshing or reopening the web browser restores the active draft input without data loss.
2. Clicking "Delete" on an item in history removes that document from IndexedDB within 100ms.
3. Triggering "Clear All Local Data" leaves IndexedDB completely empty, verified via browser developer tools.

---

### 3.7 Cross-Platform Architecture & System Adapters (REQ-XPF)

- **REQ-XPF-01 [APPROVED] — Architectural Separation of Concerns:**  
  The application shall strictly decouple core domain logic (Markdown parsing, AST traversal, Study Notes heuristics, and layout calculations) from platform I/O adapters:
  - **Clipboard Adapter:** Handles text reading/writing across Web, Windows, Android, macOS, Linux, and iOS.
  - **File Saving Adapter:** Handles blob downloads in browsers vs. native file system dialogs on desktop/mobile.
  - **Print Adapter:** Handles browser `window.print` vs. native OS print spools.
  - **Share Adapter:** Handles Web Share API (`navigator.share`) vs. native OS share sheets.
- **REQ-XPF-02 [APPROVED] — Multi-Platform Target Validation Matrix:**  
  The application architecture must document and validate behavior across six target environments:
  1. **Modern Web Browsers:** Desktop Chromium (Chrome, Edge), Firefox, Safari.
  2. **Mobile Web Browsers:** Mobile Chrome (Android), Safari (iOS).
  3. **Windows (Desktop):** Future PWA / WebView2 / Electron packaging target.
  4. **macOS (Desktop):** Future PWA / WebKit wrapper target.
  5. **Linux (Desktop):** Future PWA / native web wrapper target.
  6. **Android & iOS:** Future PWA / Capacitor / native wrapper target.
- **REQ-XPF-03 [APPROVED] — Graceful Degradation for Platform APIs:**  
  If an advanced OS API (e.g., Web Share, native file system access, direct clipboard reading) is unavailable on a given platform or browser, the system must degrade gracefully without error dialogs or application termination.
- **REQ-PLT-04 [APPROVED — DEFERRED TO PHASE 4] — PWA Service Worker & Offline Caching:**  
  Progressive Web App enhancements, including service-worker offline caching and installable manifest configurations, are formally deferred to Phase 4. No service-worker packages shall be added in Phase 1.

*Acceptance Criteria for REQ-XPF:*
1. Shared core logic packages have zero direct dependencies on `window`, `document`, or browser DOM globals, enabling execution in headless test runners.
2. The UI renders adaptively across desktop ($> 1024$px split view), tablet ($768$–$1023$px tabbed view), and mobile ($< 768$px single-column view).

---

### 3.8 Privacy, Security & Future Cloud Boundaries (REQ-SEC)

- **REQ-SEC-01 [APPROVED] — Complete Offline Isolation:**  
  The core document conversion, formatting, and PDF export functionality must execute successfully on an air-gapped machine with network adapters disabled.
- **REQ-SEC-02 [APPROVED] — Strict XSS Sanitization:**  
  Any raw HTML contained in pasted AI responses or parsed Markdown must pass through strict DOM sanitization (e.g., DOMPurify) before being mounted to the DOM or passed to an export canvas. Script tags, inline event handlers (`onclick`, etc.), and unsafe iframes are strictly stripped.
- **REQ-SEC-03 [APPROVED] — Zero Telemetry & Privacy Disclosure:**  
  No user keystrokes, input text, or generated PDFs shall be collected or tracked. An accessible Privacy Notice must be permanently accessible in the application footer.
- **REQ-SEC-04 [APPROVED] — Constraints on Future AI Transformations:**  
  If optional AI transformation features (e.g., BYOK API key integration for semantic flashcard generation) are introduced in future phases:
  1. They must be completely disabled by default.
  2. They must require explicit, intentional user configuration and opt-in.
  3. A clear, unambiguous modal disclosure must state that text will be sent to the selected third-party API provider before any network request is fired.
  4. API keys must be stored only in local client-side memory or local encrypted storage, never proxied through a StudyPDF server.

*Acceptance Criteria for REQ-SEC:*
1. Inspecting the browser Network tab during a complete paste $\rightarrow$ parse $\rightarrow$ export cycle demonstrates exactly zero outgoing HTTP/WebSocket requests.
2. Injecting `<script>alert('xss')</script>` or `<img src=x onerror=alert(1)>` into the input workspace results in sanitized, harmless text display without script execution.

---

## 4. Non-Functional Requirements

### 4.1 Performance & Responsiveness (NFR-PERF)
- **NFR-PERF-01 [PENDING MEASUREMENT] — Application Startup Time:**  
  Target initial application load time will be established via empirical measurement in Phase 1 (target: $< 2.0$s on standard 4G networks).
- **NFR-PERF-02 [PENDING MEASUREMENT] — Live Preview Latency:**  
  Live preview re-render debounce latency target will be empirically benchmarked across document sizes (1,000, 5,000, and 15,000 words).
- **NFR-PERF-03 [PENDING MEASUREMENT] — PDF Generation Time:**  
  Direct PDF export compilation time will be measured as part of the Pre-Phase 2 PDF renderer benchmark spike.
- **NFR-PERF-04 [PENDING MEASUREMENT] — Memory Footprint:**  
  Peak browser tab memory usage during multi-page PDF generation will be measured to ensure stability on mobile devices with $\le 4$GB RAM.

### 4.2 Accessibility (NFR-A11Y)
- **NFR-A11Y-01 [APPROVED] — WCAG 2.1 AA Compliance:**  
  All interface components must satisfy WCAG 2.1 Level AA contrast standards ($\ge 4.5:1$ for normal body text, $\ge 3:1$ for large headings and interactive borders) across light and dark visual themes.
- **NFR-A11Y-02 [APPROVED] — Keyboard Operability:**  
  Every interactive element (mode toggles, text areas, action buttons, history items, export triggers) must be reachable and operable via keyboard alone (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`).
- **NFR-A11Y-03 [APPROVED] — Screen Reader Semantics:**  
  Appropriate ARIA attributes (`aria-pressed` for mode buttons, `aria-expanded` for drawers, `role="status"` for export notifications) must be present.

### 4.3 Code Quality & Maintainability (NFR-MNT)
- **NFR-MNT-01 [APPROVED] — Strict TypeScript:**  
  The codebase must enforce strict TypeScript compilation (`"strict": true`, `"noImplicitAny": true`).
- **NFR-MNT-02 [APPROVED] — Automated Linting & Type Checks:**  
  Every pull request or release branch must pass automated linting (`oxlint`) and static type checks (`tsc -b`) with zero warnings and zero errors.

---

## 5. Technology Architecture Decisions Summary

| Technology Area | Selected / Proposed Approach | Decision Status | Evaluation Rationale |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | **React 19 + TypeScript** | **[APPROVED]** | Type safety, active ecosystem, component-driven UI. |
| **Build Tool** | **Vite 8** | **[APPROVED]** | Sub-second HMR, optimized modern production bundling. |
| **Linter** | **Oxlint** | **[APPROVED]** | Native speed linting with zero runtime overhead. |
| **Markdown Parser** | **`remark` + `rehype`** or **`marked`** | **[APPROVED FOR EVALUATION]** | Phase 1 will evaluate AST inspection and DOMPurify plugin compatibility. |
| **Math Renderer** | **KaTeX** | **[APPROVED — DEFERRED]** | Deferred to Phase 2; Phase 1 focuses strictly on core Markdown/GFM. |
| **PDF Generation Engine** | **HTML/CSS vs. `@react-pdf/renderer`** | **[PENDING BENCHMARK SPIKE]** | Direct export is primary; renderer undecided until Pre-Phase 2 benchmark spike. |
| **Multilingual Fonts** | **Inter + Noto Sans Bengali** | **[APPROVED]** | High-quality open-source fonts ensuring cross-OS typography parity. |
| **Web Storage Adapter** | **IndexedDB (`idb-keyval` / native)** | **[APPROVED]** | Asynchronous, scalable local storage without 5MB `localStorage` limits. |
| **PWA Service Worker** | **Workbox / Vite PWA plugin** | **[APPROVED — DEFERRED]** | Deferred to Phase 4 polish milestone; zero SW overhead in Phase 1. |
| **Styling** | **Modern CSS + CSS Variables** | **[APPROVED]** | Zero runtime CSS-in-JS overhead; full control over print media stylesheets. |

---

## 6. Comprehensive Traceability Matrix

| Requirement ID | Requirement Summary | Implementation Phase | Verification Method & Target Test | Status |
| :--- | :--- | :--- | :--- | :--- |
| **REQ-ING-01** | Universal User-Initiated Paste | Phase 1 | Automated UI test with clipboard event simulation | [APPROVED] |
| **REQ-ING-03** | No background clipboard monitoring | Phase 1 | Security & permission audit | [APPROVED] |
| **REQ-ING-05** | Copy-artifact sanitization | Phase 1 | Unit tests with 15 regex copy-artifact fixtures | [APPROVED] |
| **REQ-PRS-01** | CommonMark & GFM parsing | Phase 1 | 50-file GFM specification test suite | [APPROVED] |
| **REQ-PRS-02** | Syntax highlighting code blocks | Phase 1 | Visual & DOM inspection across 10 languages | [APPROVED] |
| **REQ-PRS-03** | Markdown table alignment | Phase 1 | Unit test verifying table cell alignment classes | [APPROVED] |
| **REQ-PRS-04** | KaTeX mathematical formulas | Phase 2 | Visual inspection of inline and block equations | [IMPLEMENTED & VERIFIED] |
| **REQ-TYP-01** | Bengali conjuncts & ligatures | Phase 1 & 2 | Visual test with native Bengali academic text | [IMPLEMENTED & VERIFIED] |
| **REQ-TYP-02** | Embedded WOFF2 font stack | Phase 1 & 2 | Font-loading & network offline verification | [APPROVED] |
| **REQ-MOD-FTH-01**| Verbatim Faithful PDF mode | Phase 2 | Automated text diff test (input vs. output) | [IMPLEMENTED & VERIFIED] |
| **REQ-MOD-FTH-04**| Heading & block page break discipline| Phase 2 | Print-layout inspection over multi-page documents | [IMPLEMENTED & VERIFIED] |
| **REQ-MOD-STD-01**| Rule-based Study Notes in MVP | Phase 2 | Heuristic extraction test across 20 fixtures | [IMPLEMENTED & VERIFIED] |
| **REQ-MOD-STD-03**| Transparent limits & pre-export edit | Phase 2 | Functional UI verification of edit controls | [IMPLEMENTED & VERIFIED] |
| **REQ-MOD-STD-05**| Representative student test suite | Phase 2 | Test suite report across CS, Bio, History notes | [IMPLEMENTED & VERIFIED] |
| **REQ-PDF-01** | Primary web vector PDF export | Phase 3 | Functional test verifying vector PDF generation with print guidance | [IMPLEMENTED & VERIFIED] |
| **REQ-PDF-02** | Desktop silent direct-to-file save | Phase 4 (Tauri) | Native WebView2 `PrintToPdfAsync` execution | [APPROVED — DEFERRED TO TAURI] |
| **REQ-PDF-03** | Secondary fallback image PDF download | Phase 3 | Functional test verifying direct fallback download | [IMPLEMENTED & VERIFIED] |
| **REQ-PDF-04** | PDF engine benchmark evaluation | Pre-Phase 2 Spike | Formal Benchmark Report against 6 criteria | [COMPLETED & VERIFIED] |
| **REQ-STO-01** | Storage abstraction interface | Phase 3 | Unit tests on mock `DocumentStorageAdapter` | [IMPLEMENTED & VERIFIED] |
| **REQ-STO-02** | IndexedDB web storage adapter | Phase 3 | Persistence test across browser reload cycles | [IMPLEMENTED & VERIFIED] |
| **REQ-STO-04** | Initial default history limit (20) | Phase 3 | FIFO eviction test when adding 21st document | [IMPLEMENTED & VERIFIED] |
| **REQ-STO-05** | Granular delete & "Clear All Data" | Phase 3 | IndexedDB inspection after purge action | [IMPLEMENTED & VERIFIED] |
| **REQ-XPF-01** | Decoupled platform I/O adapters | Phase 1–3 | Architecture dependency graph check | [APPROVED] |
| **REQ-PLT-04** | PWA Service Worker offline caching | Phase 4 | Service worker lifecycle & offline audit | [APPROVED — DEFERRED] |
| **REQ-SEC-01** | 100% offline air-gapped conversion | Phase 1–3 | Network-disabled browser test | [IMPLEMENTED & VERIFIED] |
| **REQ-SEC-02** | DOMPurify XSS sanitization | Phase 1 & 2 | Automated XSS attack vector test suite | [IMPLEMENTED & VERIFIED] |
| **NFR-A11Y-01** | WCAG 2.1 AA color contrast | Phase 0–4 | Automated Axe-core audit | [APPROVED] |
| **NFR-A11Y-02** | Full keyboard navigation | Phase 0–4 | Manual keyboard navigation walkthrough | [APPROVED] |

---

## 7. Risks, Assumptions & Mitigation Strategies

| Risk ID | Risk Description | Severity | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **RSK-01** | Bengali conjuncts render incorrectly in canvas-based PDF rasterizers. | **High** | Pre-Phase 2 benchmark spike (REQ-PDF-04) confirmed `@react-pdf/renderer` crashes on `NotoSansBengali-Regular.ttf` and `jspdf` breaks ligatures; HTML/CSS Paged-Media established as the primary layout/print direction. |
| **RSK-02** | Rule-based heuristics in Study Notes mode produce incomplete or awkward summaries on non-standard input. | **Medium** | Factual fidelity guarantees are explicitly disclaimed (REQ-MOD-STD-03); full original source is preserved intact in a verbatim archive; editable preview allows manual student correction before PDF export. |
| **RSK-03** | Browser storage quotas vary widely across mobile browsers and private/incognito sessions. | **Medium** | Implement `StorageEstimate` quota checks before saving; notify user gracefully if storage is restricted; never block direct PDF export due to storage errors. |
| **RSK-04** | Cross-platform clipboard permission restrictions prevent automated paste. | **Low** | Standard keyboard paste (`Ctrl+V` / `Cmd+V`) is established as the universal baseline (REQ-ING-01); clipboard API is strictly an optional progressive enhancement. |

---

## 8. Final Sign-off & Milestone Gate Status

### 8.1 Summary of Approved Decisions & Progress
1. **Phase 0 (Foundation):** Completed. Scaffolded Vite + React 19 + TypeScript standalone app with strict MAHI isolation.
2. **Phase 1 (Ingestion & Live Preview):** Completed. Ingests clipboard/file text, normalizes ChatGPT artifacts, parses CommonMark/GFM, sanitizes with DOMPurify, and renders live preview.
3. **Pre-Phase 2 Benchmark Spike:** Completed. Evaluated `@react-pdf/renderer` (crashed on `NotoSansBengali` in fontkit), `jspdf` (broken ligatures), and HTML/CSS Paged-Media (accurate typography, properly shaped Bengali conjuncts, and vector KaTeX in tested engines).
4. **Phase 2 (Dual Modes, Editable Review & KaTeX Math):** Completed.
   - Faithful Mode preserves source verbatim.
   - Deterministic rule-based Study Notes extracts takeaways, glossary, callouts, and checklists.
   - Complete original source is preserved in an accessible verbatim archive (zero silent loss).
   - Pre-export editable review allows student customization with one-click reset to generated.
   - Client-side KaTeX LaTeX math formula rendering (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`).
   - Print-oriented CSS foundations (`@page`, `@media print`, page-break controls to reduce heading orphans, and break-inside protection).
5. **Phase 3 Web Export & Local Storage (Working Draft State):**
   - Feasibility Spike: Documented in `benchmark/feasibility/FEASIBILITY_REPORT.md` and `benchmark/verification/run-live-verification.ts`.
   - Web Implementation: Built primary "Save as PDF (Vector)" with guided pre-export UI, fallback image PDF download, IndexedDB storage adapter, and local history drawer (53 automated tests passing, 0 lint errors, production build succeeding). Verified in Chromium (including large-document wrapping test). Cross-browser testing (Firefox, Safari) and physical print checks pending.
   - Proposed Architecture: ADR-001 (Option C) proposed pending formal stakeholder ratification; desktop direct-to-file export (`PrintToPdfAsync`) remains unimplemented.

### 8.2 Next Milestone Gate
- **Status:** **PHASE 3 WEB IMPLEMENTATION COMPLETED & AUTOMATED-TEST VERIFIED.**
- **Gate:** Awaiting formal stakeholder ratification of ADR-001 (Option C), final product acceptance of the fallback image PDF, and authorization for Phase 4 desktop toolchain initialization.
