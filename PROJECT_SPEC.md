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
  - **Document Layout**: Standard academic margins (A4 or US Letter), standard typography (e.g., 11pt/1.4 line height), page numbers (`Page X of Y`), and intelligent page break avoidance (no orphaned headings or split code blocks).

### Mode 2: Study Notes

- **Core Principle**: **Reorganize content for efficient study and revision without destroying or hallucinating the original information.**
- **Target Use Case**: Exam revision, active recall, flashcard preparation, and high-density review.
- **Behavior & Rules**:
  - **Deterministic Extraction**: Extracts structural elements directly from the source markdown without generative hallucinations.
  - **Core Takeaways Box**: Elevates initial definitions, conclusions, or bolded key concepts into an executive summary block at the top.
  - **Definitions & Glossary**: Detects `**Term**: Definition` and list patterns to render distinct flashcard-style definition callouts.
  - **Visual Hierarchy & Callouts**: Converts tips, warnings, and notes into distinct visual badges and callout containers.
  - **High-Density Print Layout**: Optimized compact margins, two-column layouts where appropriate (e.g., terms and definitions), and checklist-ready bullet items for exam prep.
  - **Factual Integrity**: Never invents facts; all sections trace directly to source text blocks.

---

## 4. Input & Processing Pipeline

1. **Input Stage**: Multi-line paste area supporting raw text, formatted text, and Markdown (common ChatGPT output format).
2. **Normalization Stage**: Cleans raw web copy artifacts (e.g., "Copy code" buttons, extraneous whitespace, chat bubbles).
3. **AST / Block Analysis**: Parses markdown into an Abstract Syntax Tree (headings, paragraphs, lists, code fences, blockquotes, tables).
4. **Layout Mapping**:
   - For *Faithful PDF*: Passes AST directly to the linear document renderer.
   - For *Study Notes*: Groups AST nodes into summary cards, key term grids, and structured body blocks.
5. **Print & PDF Generation**: Generates clean printable layouts using CSS print styles and client-side PDF export libraries in subsequent phases.

---

## 5. Phased Implementation Roadmap

- [x] **Phase 0: Project Foundation** (Current)
  - Vite + React 19 + TypeScript scaffold.
  - Clean responsive UI shell and mode selector.
  - Documented specification and development commands.
  - Build and lint checks passing.
- [ ] **Phase 1: Input & Markdown Normalization**
  - Parsing ChatGPT markdown output.
  - Sanitization and clipboard handling.
  - Live preview component.
- [ ] **Phase 2: Dual Mode Layout Engine**
  - Faithful PDF DOM renderer.
  - Study Notes structural transformation engine.
- [ ] **Phase 3: Client-Side PDF Generation**
  - Print style optimization and client-side PDF engine integration.
  - Page margin, header/footer, and page break controls.
- [ ] **Phase 4: Polish, Theme & Export Customization**
  - Font choice, paper size (A4 / Letter), and dark/light preview toggles.
