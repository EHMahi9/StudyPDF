# StudyPDF

> A lightweight, client-side web application for students that converts copied ChatGPT responses into clean, professionally formatted PDFs.

---

## Product Goal

Students frequently turn to ChatGPT for academic explanations, study guides, code explanations, and exam preparation. However, copying responses directly into word processors or taking screenshots produces messy formatting, broken code blocks, and inefficient page usage.

**StudyPDF** solves this by providing a dedicated, distraction-free student utility that processes raw ChatGPT responses and exports them into publication-quality PDFs with two distinct student-focused modes:
1. **Faithful PDF**: Exact 1:1 fidelity preserving the original response's wording, sequence, and markdown hierarchy.
2. **Study Notes**: A structured revision format that uses deterministic rule-based heuristics to organize summaries, definitions, and key takeaways for active recall while preserving full access to the source text.

---

## Current Status

- **Phase**: `Phase 3: Production PDF Export & Local Storage Integration`
- **Milestone Status**: Completed & Verified (All 53 tests passing, 0 linter errors)
- **Next Milestone**: `Phase 4: Desktop Shell (Tauri 2), Polish & PWA Enhancements`

### Phase 3 Accomplishments
- [x] **ADR-001 Architecture Decision (Option C)**: Approved differentiated export strategy (Web: High-Fidelity Vector Print-to-PDF with interactive guidance UI; Desktop: Native direct-to-file save via custom WebView2 `PrintToPdfAsync` in Phase 4).
- [x] **Primary Vector PDF Export**: Integrated primary "Save as PDF (Vector)" action utilizing the verified Chromium/WebKit native HarfBuzz paged-media engine, delivering 100% vector typography, Bengali conjuncts, and KaTeX math.
- [x] **Pre-Export Guidance Modal**: Integrated user-friendly pre-export modal providing 1-step destination guidance ("Save as PDF"), live suggested filename preview (`StudyPDF-[Mode]-[Topic]-[Date].pdf`), and dynamic document title injection.
- [x] **Fallback Direct Image Export**: Secondary "Download Image PDF" action using dynamic-imported `html2canvas` + `jsPDF` with explicit non-searchable disclaimer for restricted environments.
- [x] **Storage Abstraction Layer (`REQ-STO`)**: Decoupled `DocumentStorageAdapter` interface with IndexedDB web adapter and resilient in-memory fallback.
- [x] **Local History & Privacy Drawer**: Slide-over history drawer with configurable 20-document FIFO limit, granular document deletion, and immediate "Clear All Local Data" purge action.
- [x] **53 Automated Unit and Integration Tests**: 100% passing test suite across storage, export, study notes, normalization, math, and App integration (`npm test`).

---

## Local Development Commands

Prerequisites: Node.js (v18+) and npm.

```bash
# 1. Install project dependencies
npm install

# 2. Start the local development server (with HMR)
npm run dev

# 3. Run static type checking and production build
npm run build

# 4. Run the code linter (Oxlint)
npm run lint

# 5. Preview production build locally
npm run preview
```

---

## Architecture & Constraints

- **Client-Side Only**: All parsing, formatting, and future PDF generation occur entirely inside the user's browser.
- **Privacy First**: Student prompts and ChatGPT responses never leave the browser.
- **No Heavy Backends or External AI**: Zero server dependencies, no database credentials, and no external AI tokens required.
- **Clean Dependency Footprint**: Dependencies are kept strictly minimal and purpose-driven.
