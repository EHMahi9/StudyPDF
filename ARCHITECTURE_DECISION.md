# StudyPDF — Phase 3 Architecture Decision Checkpoint
**Document Reference:** ADR-001  
**Project:** StudyPDF (`D:\Code\Node\study-pdf`)  
**Status:** Pending Approval  
**Date:** 2026-10-16  

---

## 1. Executive Objective

The objective of this checkpoint is to present a final, evidence-based architectural decision for production PDF export before beginning Phase 3 implementation. This document evaluates the empirical findings from the Phase 3 feasibility spike, analyzes web and desktop capabilities, defines measurable acceptance criteria for all 7 specification dimensions, and contrasts 3 clear decision options.

---

## 2. Web Export Analysis

### 2.1 Direct Standalone Download vs. Browser Print-to-PDF
The original specification envisioned a direct standalone download: a single user click generates a `.pdf` file that downloads directly via the browser's download manager, without presenting a print preview dialog.

* **Does Candidate 1 (`html2canvas` + `jsPDF`) satisfy the original intent?**
  * **Mechanically:** Yes. It generates a PDF blob and triggers `<a download="study-notes.pdf">` directly in 574 ms.
  * **Qualitatively & Educationally:** **No.** As proven in `benchmark/feasibility/FEASIBILITY_REPORT.md`, the resulting PDF contains **0 selectable text characters** (`Tj`/`TJ` text streams = 0). It is a pure bitmap snapshot. Students cannot copy definitions, search terms, or highlight formulas. Furthermore, naive pixel-height canvas slicing cuts text lines, math expressions, and table rows horizontally in half across page margins.
  * **Verdict:** Rasterized PDF **must not** be the default export engine for StudyPDF.

### 2.2 Investigation of Client-Side Vector PDF Alternatives
We evaluated whether a pure client-side vector library can produce direct vector PDF downloads in the browser:

1. **`@react-pdf/renderer` & `pdfmake` (Tested & Verified):**
   * Both rely on `fontkit` for font loading and OpenType shaping.
   * **Verified Failure:** `fontkit` crashes with null pointer / unhandled exceptions when processing complex Bengali conjuncts and reordering (e.g. `AnekBangla.ttf`, `NotoSansBengali.ttf`).
   * **Verified Limitation:** Neither library parses KaTeX HTML/MathML trees or CSS paged tables out of the box; they require a custom, fragile AST layout engine.
2. **`jsPDF` Pure Vector Text (Verified):**
   * Lacks an OpenType / HarfBuzz shaping engine. It cannot perform Indic glyph substitution (Hasants, Kar vowel reordering) or complex ligature assembly.
   * Cannot render KaTeX formulas as vector paths without an external MathML vector renderer.
3. **WASM HarfBuzz / Typst Ports (Technical Assessment):**
   * While compiling HarfBuzz to WASM is theoretically possible, no production-ready, lightweight browser package exists that marries WASM HarfBuzz with complete KaTeX SVG/MathML rendering and CSS paged-media pagination within acceptable bundle boundaries.
4. **Browser Paged-Media Pipeline (`@media print` / Print-to-PDF):**
   * **Verified Capability:** The browser's native print engine utilizes the browser's HarfBuzz shaping engine, rendering properly shaped Bengali ligatures, crisp vector KaTeX equations, selectable text, and row-intact tables (`break-inside: avoid`), while print CSS applies page-break controls (`break-after: avoid`) to reduce orphaned headings (though exact pagination can vary across browser engines and document structures), achieving an optimal file size (~384 KB for a 3-page test document in Chromium).
   * **Browser Sandbox Boundary:** For web security reasons, no standard web browser allows a web page to invoke this native engine silently to write directly to disk without displaying the browser's native print dialog.

---

## 3. Desktop Export Analysis (Tauri 2 + WebView2)

### 3.1 Verified Findings vs. Proposed Architecture
* **Verified Current Host State:**
  * The repository does not currently contain `src-tauri`.
  * `cargo`, `rustc`, and `tauri` CLI are not currently installed on the host machine.
  * In the official Tauri 2 JavaScript API (`@tauri-apps/api/webviewWindow`), `webviewWindow.print()` simply triggers the OS print dialog (identical to `window.print()`). There is no built-in JavaScript `printToPdf` method.
* **Proposed Technical Architecture for Windows Desktop:**
  * To achieve **silent, 1-click direct-to-file PDF saving** on Windows without displaying any print dialog, the desktop app must implement a custom Rust command (`#[tauri::command]`) that invokes Microsoft WebView2's COM API: `CoreWebView2.PrintToPdfAsync(outputPath, printSettings)`.
  * File selection must use `@tauri-apps/plugin-dialog` (`save()` picker).
  * File writing requires explicit capability ACL grants in `src-tauri/capabilities/default.json` (`core:default`, `dialog:default`, `fs:allow-write-file`).
* **Required Testing Upon Desktop Initialization:**
  1. Verify Rust/Cargo toolchain compilation with Tauri 2.
  2. Implement and test the custom `PrintToPdfAsync` command against a physical file path.
  3. Verify that the output PDF from `PrintToPdfAsync` maintains identical vector quality, HarfBuzz Bengali shaping, and selectable text to the browser engine.
  4. Test cancellation when the user aborts the save dialog.

---

## 4. Proposed Measurable Acceptance Criteria for Next Milestone

The following 8 criteria provide unambiguous, automated and manual verification gates for the PDF export milestone:

| # | Dimension | Measurable Acceptance Criteria | Verification Method |
| :--- | :--- | :--- | :--- |
| **AC-1** | **Bengali Conjuncts & Vowels** | Correct ligature assembly and vowel sign reordering (e.g. কি, কে, কৈ, কৃ, ক্ষমা, বিজ্ঞান, সত্ত্ব, ব্রাহ্মণ). No displaced vowels, broken dotted circles (◌), or untranslated Unicode glyphs. | Visual inspection against reference render in `A4 Sheet View`. |
| **AC-2** | **Mixed Bengali & English** | Inline mixed sentences (e.g. "Bubble Sort (বাবল সর্ট) $O(n)$") maintain correct baseline alignment, font-family fallbacks, and word spacing without clipping. | Automated visual regression test with sample documents. |
| **AC-3** | **KaTeX Equations** | Both inline (`$...$`) and display (`$$...$$`, `\[...\]`) formulas render crisp vector glyphs, square root bars, and fraction lines. Zooming to 400% in Adobe Acrobat / Chrome reveals zero bitmap pixelation. | Inspection of output PDF at 400% zoom. |
| **AC-4** | **Searchable & Selectable Text** | The output PDF must contain decompressed text streams (`Tj`/`TJ` operators). All English and Bengali text can be highlighted, copied, and found using Ctrl+F search in standard PDF readers. | Node stream audit script (`pdf.includes('Tj')` or `pdf-parse`) and manual Ctrl+F test. |
| **AC-5** | **GFM Tables & Code Blocks** | Tables maintain borders, cell padding, and header contrast. Code blocks wrap long lines (>150 chars) without horizontal clipping or overflow off the page margins. | Export verification of CS 301 benchmark document containing 160-char lines. |
| **AC-6** | **Page Break & Heading Discipline** | Print CSS applies page-break controls (`break-after: avoid` on headings, `break-inside: avoid` on tables and equations) to reduce heading orphans and split elements across margins where layout geometry permits (exact pagination may vary across browser print engines). Margins conform to A4 standard (18mm top/bottom, 16mm sides). | Multi-page boundary inspection in PDF viewer. |
| **AC-7** | **Cancellation & Error Handling** | If user cancels the save/print dialog, the UI restores cleanly with no unhandled promise rejections, frozen loading spinners, or lost draft text. | Manual verification of dialog dismiss / cancel flow. |
| **AC-8** | **File Validity & Reasonable Size** | Output file is a valid PDF 1.4+ document conforming to ISO 32000-1. File size for a 3-page document with fonts must remain under 600 KB (target: 300–450 KB). | `fs.statSync().size < 614400` bytes and PDF reader integrity check. |

---

## 5. Comparison of Decision Options

### Option A: Preserve Strict Direct-Download Requirement & Continue Web Vector Research
* **Description:** Refuse to use the browser print dialog for Web. Continue researching or attempting to build a pure client-side vector generator that runs in the browser sandbox.
* **User Experience:** If eventually solved, single-click `.pdf` download directly to the Downloads folder.
* **Known Limitations:**
  * Currently, no production-ready JavaScript engine can do HarfBuzz Bengali shaping + KaTeX vector + CSS paged tables without browser engine support.
  * High risk of project stagnation or having to build a massive, custom WebAssembly layout engine.
* **Implementation Cost:** Very High (weeks of speculative research and heavy WASM toolchains).
* **Requirements Requiring Explicit Approval:** None (maintains original SRS literal wording, but delays delivery indefinitely).

### Option B: Approve Vector Browser Print-to-PDF for Web Export
* **Description:** Formally approve the browser Paged-Media pipeline (`window.print()` / `@media print`) as the primary export mechanism for Web, accompanied by clear, user-friendly UI guidance.
* **User Experience:**
  * User clicks **"Export PDF"**.
  * A lightweight, polite modal/tooltip provides 1-step guidance: *"Select 'Save as PDF' in the destination dropdown to generate crisp, searchable vector notes."*
  * The system print preview opens promptly with A4 paged layout, headers, and pagination.
* **Known Limitations:** Requires the user to confirm/click "Save" in the browser print preview rather than silently downloading to the browser bar.
* **Implementation Cost:** Low to Medium (the CSS paged-media foundations are already built and verified in Phase 2).
* **Requirements Requiring Explicit Approval:** Requires updating SRS Requirement `REQ-OUT-001` and `REQ-OUT-004` to recognize the native browser print engine as the approved web export path.

### Option C: Differentiated Platform Architecture (Recommended)
* **Description:** Adopt platform-optimized export strategies:
  1. **Web App:** Option B (High-fidelity vector browser print-to-PDF with guided UI).
  2. **Desktop App (Tauri 2):** Native direct-to-file save via custom WebView2 `PrintToPdfAsync` command and `@tauri-apps/plugin-dialog` save picker, giving desktop users single-click silent vector PDF generation.
* **User Experience:**
  * **On Web:** Flawless vector PDF via standard "Save as PDF" workflow.
  * **On Desktop:** 1-click silent save to any chosen file path without any print dialog.
* **Known Limitations:** Desktop silent export cannot be demonstrated until the Tauri 2 environment and Rust toolchain are introduced.
* **Implementation Cost:** Medium (Low for Web Phase 3; standard Tauri 2 integration in Phase 4).
* **Requirements Requiring Explicit Approval:** Formal approval to distinguish Web export (browser vector save) from Desktop export (native silent file save).

---

## 6. Recommended Architecture & Current Status

**Recommendation: Adopt Option C (Differentiated Platform Architecture), executing Web Phase 3 under Option B.**

1. **Phase 3 Status (Web Export Implemented & Automated-Test Verified):**
   * The web application implementation of Option B has been built and verified via 53 automated tests and Chromium live-browser inspection:
     * Primary **"Save as PDF (Vector)"** action using the CSS Paged Media pipeline, which produced vector text, properly shaped Bengali conjuncts, and vector KaTeX formulas in the tested Chromium print pipeline.
     * Pre-export modal providing 1-step visual guidance: *"Select 'Save as PDF' in the destination dropdown"*, suggested filename formatting, and dynamic document title injection.
     * Secondary fallback action: *"Download Image PDF (Fallback)"* using dynamically imported `html2canvas` + `jsPDF` with explicit non-searchable disclaimer (implemented as fallback; awaiting final product acceptance).
     * Decoupled `DocumentStorageAdapter` with IndexedDB implementation and local history drawer.
   * Full cross-browser verification (Firefox, Safari, mobile) and physical printer testing remain pending.
2. **Phase 4 Status (Desktop Architecture Proposed — Unimplemented):**
   * Tauri 2 native silent export via `PrintToPdfAsync` is a proposed architectural design.
   * Zero desktop code or Rust toolchain currently exists in the repository.
   * Implementation remains pending formal stakeholder authorization to initialize `src-tauri` and install the desktop toolchain.

---

## 7. Outstanding Decision Items for Stakeholder Ratification

1. **Formal Ratification of Option C / Option B for Web:**
   * Does the stakeholder formally approve Option C (or Option B for the web platform) as the official permanent architecture for `REQ-OUT-001`? (Status: **Pending Approval**; web implementation is currently built as a working baseline).
2. **Secondary Fallback Image PDF Retention:**
   * Is the secondary `html2canvas` + `jsPDF` direct download acceptable as an emergency fallback with its non-searchability disclaimer, or should it be removed in production to avoid user confusion?
3. **Authorization for Phase 4 Desktop Toolchain:**
   * Is authorization granted to introduce the Rust toolchain, Tauri 2 CLI, and `src-tauri` structure when Phase 4 begins?
