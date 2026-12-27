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

- **Phase**: `Phase 3: Production PDF Export & Local Storage Integration (Web Application)`
- **Implementation Status**: Implemented (`229` test cases across `19` test files covering storage, collections, tags, trash, backup, vector/text-layer PDF export, study notes, normalization, math, mobile views, and App integration)
- **Live Verification**: Vector export, selectable Bengali PDF text layer (`NotoSansBengali-Regular.ttf` embedded via jsPDF VFS), and overflow-free wrapping verified in Chromium/headless CDP. Cross-browser (Firefox, Safari) and physical printer testing remain pending.
- **Platforms**: Web (`vercel.json`) + Capacitor mobile targets (`android/`, `ios/`, `capacitor.config.ts`)
- **Security**: Hardened KaTeX (`trust: false`, `maxExpand: 200`, `maxSize: 12`), strict DOMPurify allowlist with checkbox-only `<input>` gating, CSP-safe external `public/theme.js` preload, direct `html2canvas` & `jspdf` dependencies.

### Current Web Implementation (Phase 3)
- [x] **Primary Vector PDF Export (Web)**: Primary "Save as PDF (Vector)" action utilizing the browser's native HarfBuzz paged-media engine, delivering vector text, properly shaped Bengali conjuncts, and vector KaTeX math output in tested Chromium environments. Cross-browser and physical print verification remain pending.
- [x] **Pre-Export Guidance Modal**: User-friendly pre-export modal providing 1-step destination guidance ("Save as PDF"), live suggested filename preview (`StudyPDF-[Mode]-[Topic]-[Date].pdf`), and dynamic document title injection.
- [x] **Fallback / Searchable Bengali PDF Text Layer**: Dynamic `html2canvas` + `jsPDF` export enhanced with embedded `NotoSansBengali-Regular.ttf` invisible selectable text layer (`src/lib/pdfTextLayer.ts`).
- [x] **Full Local Library & Mobile UI**: Desktop sidebar, document queue, collections, tags, trash recovery, settings & backup export (`src/lib/backupDelivery.ts`), plus Capacitor-ready mobile views (`MobileLibraryView`, `MobileCollectionsView`, `MobileTagsView`, `MobileSettingsView`).
- [x] **Storage Abstraction Layer (`REQ-STO`)**: Decoupled `DocumentStorageAdapter` interface with IndexedDB web adapter, safety diagnostics, and resilient in-memory fallback.
- [x] **229 Automated Test Cases (`19` files)**: Unit and UI integration coverage across storage, library management, export delivery, PDF text layer, study notes, normalization, math, and responsive App views (`npm test`).

### Architecture & Platform Status
- **ADR-001 Architecture Recommendation (Option C — Pending Approval)**: Proposed differentiated export strategy (Web: High-Fidelity Vector Print-to-PDF with interactive guidance UI; Desktop: Native direct-to-file save via custom WebView2 `PrintToPdfAsync` in Phase 4). The web portion is implemented; formal stakeholder approval of Option C and authorization for Phase 4 desktop development remain pending.
- **Desktop Shell (Phase 4 — Proposed / Unimplemented)**: Tauri 2 desktop shell with silent direct-to-file export (`PrintToPdfAsync`) is a future phase proposal. No desktop code or Rust toolchain currently exists in the repository.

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
