# StudyPDF

> A lightweight, client-side web application for students that converts copied ChatGPT responses into clean, professionally formatted PDFs.

---

## Product Goal

Students frequently turn to ChatGPT for academic explanations, study guides, code explanations, and exam preparation. However, copying responses directly into word processors or taking screenshots produces messy formatting, broken code blocks, and inefficient page usage.

**StudyPDF** solves this by providing a dedicated, distraction-free student utility that processes raw ChatGPT responses and exports them into publication-quality PDFs with two distinct student-focused modes:
1. **Faithful PDF**: Exact 1:1 fidelity preserving the original response's wording, sequence, and markdown hierarchy.
2. **Study Notes**: A restructured revision format that extracts summaries, definitions, and key takeaways for active recall without destroying or altering the underlying factual content.

---

## Current Status

- **Phase**: `Phase 0: Project Foundation`
- **Milestone Status**: Complete
- **Ready For**: `Phase 1: Markdown Parsing & Normalization Engine`

### Phase 0 Accomplishments
- [x] Initialized standalone Vite + React 19 + TypeScript project.
- [x] Implemented responsive UI foundation with dual-mode selectors and workspace preview.
- [x] Verified zero backend, zero authentication, zero external database, and zero AI API requirements (100% client-side execution).
- [x] Ensured complete decoupling and exclusion from existing repositories (e.g., `mahi-agent-lab`).
- [x] Documented architecture, roadmap, and specification in `PROJECT_SPEC.md`.
- [x] Verified build (`tsc -b && vite build`), linting (`oxlint`), and local dev server execution.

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
