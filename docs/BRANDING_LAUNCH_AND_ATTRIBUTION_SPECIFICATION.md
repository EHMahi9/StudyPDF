# StudyPDF — Brand Identity, Launch Experience & Creator Attribution Specification

> **DOCUMENT STATUS: DRAFT — PRODUCT OWNER DECISION RECONCILIATION**
> **Document Reference:** SPEC-BRAND-LAUNCH-001
> **Revision:** 2.2.0-DRAFT (v3.0 Product Owner Decision Reconciliation)
> **Authoring Date:** October 21, 2026 (incorporating October 21, 2026 Product Owner decisions DEC-010)
> **Supersedes:** Revision 2.1.0-DRAFT (October 21, 2026). Content retained where still valid; records authoritative Product Owner selections from `docs/DESIGN_DECISION_LOG.md` §DEC-010 and the Visual Review Pack.
> **Project Root:** `D:\Code\Node\study-pdf`
> **Figma Target:** Page `03 — Brand, Launch & Attribution` in [StudyPDF UX/UI Design System & Prototype](https://www.figma.com/design/VVmVqYNkXZadvrhzni8p6A/StudyPDF-%E2%80%94-UX-UI-Design-System---Prototype) — **exploratory design authorized (`authorizeFigmaPage03 = true`); live execution currently blocked by Starter-plan MCP tool-call limit and account View seat**
> **Companion documents:**
> - Reconciliation pre-edit note: `docs/implementation/PRODUCT_OWNER_DECISION_RECONCILIATION_PRE_EDIT_NOTE.md`
> - Visual review pack: `docs/implementation/STUDYPDF_BRAND_AND_IMPLEMENTATION_REVIEW_PACK.md`
> - Design decision log: `docs/DESIGN_DECISION_LOG.md` (§DEC-009, §DEC-010)
> - Font licensing documentation: `public/fonts/LICENSE.txt`
> - Decision register update: `docs/implementation/BRANDING_DECISION_REGISTER_UPDATE.md`
> - Claim register: `docs/implementation/STUDYPDF_MARKETING_CLAIM_REGISTER.md`
> - Change summary: `docs/implementation/PRODUCT_OWNER_DECISION_RECONCILIATION_CHANGE_SUMMARY.md`

---

## 0. How to Read This Document

### 0.1 Approval-status labels

| Label | Meaning |
| :--- | :--- |
| **RECORDED DECISION** | A Product Owner choice already recorded in `docs/DESIGN_DECISION_LOG.md` (DEC-001…DEC-008). This document preserves it; it does not amend it. |
| **APPROVED (PENDING RECONCILIATION)** | A direction recorded by the Product Owner that still requires detailed specification/review before implementation (e.g., DEC-007 dual themes). |
| **PROPOSED — UNAPPROVED** | A design, copy, asset, or behavior suggested by this document. Nothing in this class may be implemented, published, or drawn into Figma as final without explicit Product Owner approval. |
| **EVIDENCE NOTE** | A fact observed in the repository or via a dated check. Evidence is separated from recommendations throughout. |

### 0.2 Claim-status labels used in copy

Marketing and in-app copy must map to the claim register. The register uses four statuses:

| Status | Publication rule |
| :--- | :--- |
| **Verified** | Evidence exists and is recorded; the claim's exact wording is approved for publication. |
| **Unverified** | A plausible statement with no adequate evidence; must not be published as fact. |
| **Planned** | Intended behavior with a defined verification path; may only be published with an explicit qualifier until verification passes. |
| **Rejected** | Must not be published at all, including as an aspiration, until the Product Owner overturns the rejection with new evidence. |

### 0.3 Scope boundary of this revision

This document is a design/marketing specification. It does **not** modify application source code, dependencies, native code, environment settings, or the Figma document. It does not create the eight Figma frames. It does not authorize implementation of any kind.

---

## 1. Executive Purpose & Strategic Framing (Corrected)

StudyPDF's product goal remains: transform fragmented AI outputs, research snippets, and lecture notes into structured, print-oriented study documents. This specification proposes the brand, attribution, launch, and marketing expression of that goal.

```mermaid
flowchart TD
    subgraph BrandCore["Core Brand Identity (all items PROPOSED — UNAPPROVED)"]
        Name["StudyPDF"]
        Tagline["From raw AI and lecture prompts to structured, print-oriented study notes"]
        CoreVal["Frictionless capture • Precise mathematics rendering • Bengali complex-script support • Local-first architecture"]
    end

    subgraph VisualSystem["Visual Expression (PROPOSED — UNAPPROVED)"]
        Mark["Document and coordinate logomark proposal"]
        Type["Typography proposals under licensing and shaping review"]
        Theme["Dual-shell Light/Dark appearance (DEC-007), white document paper invariant"]
    end

    subgraph Experience["Touchpoints (mixed status)"]
        AppUI["Desktop and mobile app shells — native builds not yet produced"]
        Landing["Marketing landing page — not yet built"]
        ExportPDF["Exported PDF documents — Windows vector path evidenced; Android unresolved (DEC-005)"]
    end

    BrandCore --> VisualSystem
    VisualSystem --> Experience
```

**Corrected framing rules:**

1. Brand language must not assert capabilities that the repository cannot evidence. The previous draft's core-value line ("Flawless Bengali", "100% Local Privacy") is replaced above with neutral descriptions tied to claim IDs.
2. Every public claim must reference a claim ID from `docs/implementation/STUDYPDF_MARKETING_CLAIM_REGISTER.md` before publication.
3. Attribution, logos, palettes, and marketing copy in this document are **proposals**, not commitments.

---

## 2. Brand Architecture & Visual Language

> **RECORDED PRODUCT OWNER DECISION (2026-10-21, DEC-010): Option D — Academic Botanical Selected Baseline**
> 
> Following visual review of the four candidates in `docs/implementation/STUDYPDF_BRAND_AND_IMPLEMENTATION_REVIEW_PACK.md`, the Product Owner formally selected **Option D (Academic Botanical)** as the brand identity baseline:
> 
> | System | Primary Accent | Secondary Accent | Shell Surfaces (Light / Dark) | Paper Canvas & Ink | Status |
> | :--- | :--- | :--- | :--- | :--- | :--- |
> | **Option D: Academic Botanical (Selected Baseline)** | Deep Spruce `#145c4c` (Light) / Seafoam `#7dc7b5` (Dark) | Academic Ochre Gold `#a9793c` / `#d4af7c` | Warm Parchment `#f3f1ea` / `#fbfaf6` (Light) • Forest Black `#0c1210` (Dark) | Paper: `#FFFFFF`<br>Ink: `#111827` | **SELECTED BASELINE** (DEC-010) |
> | *Direction A: Premium Academic (Evaluated Alternative)* | Oxford Navy `#0F172A` / Indigo `#4338CA` | Classic Blue `#2563EB` | Slate Grey `#F8FAFC` (Light) • Midnight `#0B0F19` (Dark) | Paper: `#FFFFFF`<br>Ink: `#0F172A` | Evaluated alternative; archived in Review Pack |
> | *Direction B: Calm Productivity (Evaluated Alternative)* | Balanced Teal `#0F766E` / Mint `#14B8A6` | Cyan `#06B6D4` | Cool Grey `#F1F5F9` (Light) • Charcoal `#0F172A` (Dark) | Paper: `#FFFFFF`<br>Ink: `#1E293B` | Evaluated alternative; archived in Review Pack |
> | *Direction C: Modern Creator Brand (Evaluated Alternative)* | Creator Indigo `#6D5DFB` | Bright Mint `#10B981` / `#13BB87` | Pure Light `#FFFFFF` (Light) • Indigo Eclipse `#131B2F` (Dark) | Paper: `#FFFFFF`<br>Ink: `#0F172A` | Evaluated alternative; contrast defect noted |
> 
> Option D is the authoritative brand identity baseline. Figma Directions A, B, and C are preserved as evaluated alternatives. No application source code or visual asset changes are authorized during this documentation reconciliation.

### 2.1 The Logomark & Application Icon

- **Selected Motif Baseline:** A foliated academic manuscript leaf with folded corner, measured baseline coordinate binder, and gold accent dot (`src/components/BrandMark.tsx`).
- **Production Asset Approval Status:** The SVG component implementation in `BrandMark.tsx` provides the in-app brand identity. Formal standalone icon deliverables (multi-resolution `.ico`, Android adaptive icon XML layers, production PNGs) remain **DRAFT — AWAITING FINAL ASSET PRODUCTION APPROVAL**.
- **Icon Deliverables (to be produced upon asset release gate):**
  - Windows Desktop: `app.ico` with 16, 24, 32, 48, 64, 128, and 256 px layers.
  - Android adaptive icon: separate foreground glyph and background layers, themed per resolved app theme.
  - Web: `favicon.ico`, `favicon.svg`, `apple-touch-icon.png` (180×180).
- **Acceptance preconditions for production asset signoff:** 16 px legibility test; monochrome variants; non-text contrast ≥ 3:1 on all approved surfaces; zero document-paper usage of the brand mark.

### 2.2 Typography Hierarchy & Local Font Bundling

**Corrected premise:** no font may be assumed suitable for a script it has not been tested with. An English academic serif does **not** cover Bengali; Bengali text requires a dedicated complex-script font with OpenType shaping verified in the actual rendering contexts (screen preview, print/PDF, Windows WebView2, Android WebView, iOS WebKit).

#### 2.2.1 Typography roles and bundling status

| Functional Role | Family | Current repository state | Status |
| :--- | :--- | :--- | :--- |
| **Application UI & Navigation** | **Plus Jakarta Sans** (Regular / SemiBold / Bold) | Bundled locally in `public/fonts/plus-jakarta-sans-latin.woff2` (27,348 bytes) | **BUNDLED & APPROVED** (DEC-010; SIL OFL 1.1 verified in `public/fonts/LICENSE.txt`) |
| **Academic Document Body & Headings** | **Source Serif 4** (Regular / Italic / Bold) | Bundled locally in `public/fonts/source-serif-4-latin.woff2` (122,360 bytes) and `source-serif-4-italic-latin.woff2` (130,188 bytes) | **BUNDLED & APPROVED** (DEC-010; SIL OFL 1.1 verified in `public/fonts/LICENSE.txt`) |
| **Code & Monospace** | SFMono / Cascadia Code / Consolas / Liberation Mono / Menlo | System fallback stack (`src/index.css`) | **VERIFIED BASELINE** (zero bundle weight) |
| **Mathematical Notation** | KaTeX font family (bundled via `katex` package) | `node_modules/katex` present; package LICENSE locally verified as MIT; fonts licensed separately under OFL | **PARTIALLY EVIDENCED** |
| **Bengali Complex Script** | **Noto Sans Bengali** (recommended candidate) | Local benchmark samples exist (`benchmark/fonts/`); not bundled in app; no production shaping test recorded | **PROPOSED CANDIDATE** (unbundled; license & shaping verification required before bundling) |

#### 2.2.2 Bengali font audit (evidence vs estimates)

Measured local sample sizes (`benchmark/fonts/`) versus the estimates recorded in `docs/DESIGN_SYSTEM.md` §4.2:

| Font (local sample) | Measured bytes | DESIGN_SYSTEM estimate | Discrepancy handling |
| :--- | ---: | :--- | :--- |
| `NotoSansBengali-Regular.ttf` | 200,048 (≈195 KB) | ~128 KB | **Re-measure**; the estimate must not be quoted in marketing or spec copy until reconciled (subset vs full font differences suspected). |
| `NotoSansBengali-Bold.ttf` | 209,084 (≈204 KB) | not listed | Record as measured. |
| `NotoSansBengali-Variable.ttf` | 463,668 (≈453 KB) | not listed | Record as measured; variable-font subsetting strategy TBD. |
| `Kalpurush.ttf` | 264,982 (≈259 KB) | ~98 KB | **Re-measure**; licensing additionally uncertain (see below). |
| `SolaimanLipi.ttf` | 265,168 (≈259 KB) | ~110 KB | **Re-measure**; licensing additionally uncertain. |
| `AnekBangla.ttf` | 1,344,456 (≈1.28 MB) | ~142 KB (variable) | Used by the benchmark runner only; size discrepancy requires verification. |

Required audit dimensions before any font is approved for bundling:

1. **Shaping:** OpenType GSUB/GPOS conjunct formation and pre-base vowel reordering for at least: ক্ষ, জ্ঞ, ঙ্ক, ঙ্গ, ষ্ণ, ষ্ঠ, ত্ত, ণ্ড, হ্ম; vowel signs কি, কে, কৈ, কৃ, কো; tested in every target rendering context.
2. **Math & code fit:** Latin/math coverage is handled by KaTeX fonts; code by a monospace stack. Bengali fonts are not expected to cover math or code, and mixing rules must be defined.
3. **Licensing:** commercial redistribution and embedding/bundling rights must be verified from the actual font license text. **Kalpurush and SolaimanLipi are recorded as GPL/freeware-class in `DESIGN_SYSTEM.md`; GPL-class fonts must not be bundled into the application unless the licensing review explicitly permits it.** Noto Sans Bengali and Anek Bangla are recorded there as SIL OFL 1.1; that record must still be confirmed against the license files shipped with the chosen download.
4. **Download size vs offline operation:** any bundled font increases installer/bundle size; web delivery must decide between bundled fonts and system fallbacks without breaking offline operation after first load.
5. **Fallback behavior:** define per-platform fallback chains and verify that fallback still renders conjuncts or clearly indicates degraded rendering; no silent tofu.
6. **Evidence to produce:** a shaping test report (fonts × contexts × conjunct list), license verification notes, measured file sizes, and a subsetting plan.

#### 2.2.3 Corrected typographic claims

The previous draft's claims that Bengali conjuncts render "flawlessly" and KaTeX output is always "crisp vector" are removed from specification language and moved to the claim register (CLM-02, CLM-03) with their actual evidence status.

### 2.3 Color Palette & Paper-Isolation Invariant

**RECORDED PRODUCT OWNER DECISION (2026-10-21, DEC-010): Option D Selected Baseline**
The Product Owner selected Option D (Academic Botanical) as the visual palette baseline:

- **Light Shell Appearance:**
  - Background: Warm Parchment (`#f3f1ea`), Deep Surface (`#ece9e0`), Elevated Surface (`#fbfaf6`)
  - Primary Accent: Deep Spruce Teal (`#145c4c`), Hover (`#0f483c`)
  - Secondary / Status Accent: Academic Ochre Gold (`#a9793c`), Warm Muted Text (`#5c574e`)
  - Borders & Dividers: Parchment Border (`#ded9cb`), Subtle Border (`#e8e4d8`)
- **Dark Shell Appearance:**
  - Background: Forest Black / Pitch Pine (`#0c1210`), Elevated Shell Surface (`#141c19`)
  - Primary Accent: Seafoam Teal (`#7dc7b5`), Accent Background (`#162923`)
  - Secondary Accent: Soft Ochre Gold (`#d4af7c`)
  - Borders & Dividers: Dark Spruce Border (`#1e2d27`), Deep Border (`#2d4037`)
- **Document Paper-Isolation Invariant (Strictly Preserved):**
  - Document Paper Background: `#FFFFFF` (pure white across all themes)
  - Document Ink: `#111827` (dark readable charcoal across all themes)
  - The document paper is strictly isolated from app shell theming in both Light and Dark modes to ensure exact WYSIWYG parity with the generated PDF.

---

## 3. Creator Attribution Architecture: "Developed by Ebnul Hasan Mahi"

Creator attribution is designed as a tasteful hallmark of craftsmanship: visible, proud, and respectful of the student's focused environment. It must never be an unskippable barrier, a compulsory PDF watermark, or intrusive advertising.

```mermaid
flowchart LR
    Attribution["Creator attribution:\n'Developed by Ebnul Hasan Mahi'"]
    Attribution --> P1["1. About modal\n(bio + provisional links tagged)"]
    Attribution --> P2["2. First-run welcome footer\n(understated tag)"]
    Attribution --> P3["3. Empty-state workspace footer\n(discreet caption)"]
    Attribution --> P4["4. Optional PDF colophon\n(DEFAULT OFF — explicit opt-in only)"]
```

### 3.1 Creator Link Audit & Status (Strictly Provisional)

**EVIDENCE NOTE & STATUS RECORD (DEC-010):**

| Proposed Link | Check Result | Current Governance Status |
| :--- | :--- | :--- |
| `https://www.ebnulhasanmahi.me/` | Reachable; page title `Ebnul Hasan Mahi \| Full-Stack Developer` | **APPROVED** (Phase 3.1) — Confirmed for production attribution by Product Owner. |
| `https://github.com/EHMahi9` | Reachable; profile `Ebnul Hasan Mahi`, location Bangladesh | **APPROVED** (Phase 3.1) — Confirmed for production attribution by Product Owner. |
| `https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/` | Discovered on GitHub profile | **PROVISIONAL DESIGN PLACEHOLDER** — Retained as provisional pending Product Owner determination. |
| `https://ebnulmahi.com` (historical) | Transport error; not reachable | **REMOVED** — Prohibited from use. |
| `https://github.com/ebnulmahi` (historical) | HTTP 404 | **REMOVED** — Prohibited from use. |

**AUTHORITATIVE GOVERNANCE RULE (Phase 3.1):**
Portfolio and GitHub links are confirmed for attribution. LinkedIn remains strictly **PROVISIONAL** until explicitly decided by the Product Owner. Visible provisional labeling for LinkedIn in the application is preserved.

### 3.2 Attribution Placements & Print Header/Footer

#### 3.2.1 "About StudyPDF" modal (all platforms)
- Accessible from Settings and an explicit Help/About trigger.
- Contents: Foliated logomark, app name/version, byline `Developed with craft and care by Ebnul Hasan Mahi`, a short narrative bio, and the **provisional** links from §3.1 visibly tagged as provisional.
- Bio copy must adhere to claim status: `Local-first architecture; independent privacy verification pending (see CLM-01).`

#### 3.2.2 First-run welcome footer
- Understated single line under the onboarding action: `Crafted for students • Developed by Ebnul Hasan Mahi`.
- Styling: small type, muted secondary text token, verified AA contrast on both shell themes. The phrase "Crafted for students worldwide" is **not approved** (CLM-14).

#### 3.2.3 Empty-state workspace caption (Desktop & Web)
- Micro-caption: `StudyPDF • Developed by Ebnul Hasan Mahi`, displayed unobtrusively when no document is loaded.
- Must not displace required empty-state capture guidance or animate distractingly.

#### 3.2.4 Product-identification print header/footer (RECORDED DECISION: Option A Selected)
- **RECORDED DECISION (2026-10-21, DEC-010): Option A Selected.**
  The Product Owner formally selected **Option A — Retain the neutral product label**:
  - **Retain Product Label:** `StudyPDF • Client-Side Document` (noted as `StudyPDF • Client-side document` in current application components).
  - **Retain Multipage Numbering:** Appropriate page numbering (e.g. `Page X of Y`) for multipage documents.
  - **RESOLVED IMPLEMENTATION DETAIL (Single-Page Pagination - Phase 3.1):** The Product Owner formally resolved single-page pagination under Option A: single-page documents display `Page 1 of 1` aligned right in the footer baseline, alongside the left-aligned product label `StudyPDF • Client-side document`.
  - **RESOLVED PRINT MARGINS (Phase 3.1):** Browser Print uses uniform `18mm` margins across all four edges via CSS `@page { size: A4 portrait; margin: 18mm; }`.
  - **Creator Colophon Invariant:** The creator colophon remains strictly **DEFAULT OFF** and opt-in only. The product label is product identification, not creator credit.

### 3.3 Optional PDF Colophon — DEFAULT OFF (corrected)

**CORRECTED BEHAVIOR (this revision's core change):**

1. The creator colophon is an **explicit opt-in**. Its export preference defaults to **OFF (unchecked)** for every user, on every platform.
2. The default export must **not** add any creator watermark, footer, header, or margin credit. Consent is required before the creator credit appears in a generated PDF.
3. Export preference (proposed): a checkbox in Export Settings labeled `Include StudyPDF typesetting credit in document colophon (optional)`, default off, persisted per user. Persistence mechanism and key are **TBD** (the application currently stores history locally; no preference key is approved).
4. When enabled, proposed output on the final page only, in 8 pt muted grey: `Typeset with StudyPDF • Developed by Ebnul Hasan Mahi • [Date]`.
5. When disabled, no creator credit is added anywhere in the PDF. The existing product-identification sheet header/footer (if retained) must not be modified into a creator credit without consent.
6. The preference is independent for each export path (vector print flow and raster fallback) and must be honored by both.

**Acceptance criteria for the colophon feature:** default-off verified in the export dialog; enabling adds the credit exactly once on the final page; disabling produces a PDF with no creator credit (verified by text extraction); no creator credit in any automated/default path; preference does not leak between users on shared devices beyond documented storage.

---

## 4. Friction-Free Launch & Startup Experience (Corrected)

A core brand pillar is **instant utility**: students capture material seconds before a class or deadline, so artificial branding delays are unacceptable. This section defines what may be promised, and what must be measured first.

### 4.1 Zero-Artificial-Delay Policy (retained; testable)

- **Rule:** no `setTimeout`, fake progress animations, minimum-display splash timers, or synthetic holds may delay startup or any loading transition.
- Loading indicators may animate only while real work is pending and must stop when the real work completes.
- This rule is verifiable by code inspection and timing traces during implementation review; it is a policy, not a performance claim.

### 4.2 Readiness-Driven Loading Contract (replaces guaranteed timings)

- Every transition from a loading state to a ready state must be driven by an actual readiness signal (for example: document parsed, bundle evaluated, first meaningful paint, native activity/window ready, data store opened). Exact signals are implementation decisions to be reviewed.
- No state may be timed to a fixed duration. Where an OS splash mechanism requires dismissal behavior, dismissal must follow the real readiness event, not a timer.
- No fake progress percentages; if progress is shown, it must reflect real, measurable work.
- If readiness is delayed, the UI must show an honest, accessible waiting state rather than a stalled animation.

### 4.3 Startup Performance Measurement & Budgets (process, not promises)

- **Removed in this revision:** the previous draft's guarantees "Android cold launch ≤ 350 ms" and "Windows cold launch ≤ 250 ms." No such measurement exists in the repository, and `docs/CROSS_PLATFORM_SRS.md` `NFR-PERF-001` explicitly labels its targets as *provisional engineering benchmarks subject to empirical verification on physical target hardware*.
- **RECORDED DECISION (2026-10-20, `benchmarkDevices = proposed`):**
  The HP EliteBook 840 G6 (Windows 11) and OnePlus Nord N30 SE 5G are recorded as **proposed candidate targets**, not confirmed test fixtures. Devices must be explicitly reconfirmed before performance benchmarking begins. iOS requires a separately confirmed device/environment.
- **Proposed process:**
  1. The Product Owner reconfirms the target device classes (the proposed candidates above, plus named browser versions and iOS target).
  2. Benchmark protocol: cold-start defined as a first launch after process kill/cache-cold state; minimum 10 runs per device; report median and p95; record device, OS, build identifier, and date.
  3. Budgets are **ratified only after** benchmarking, using measured results. `NFR-PERF-001` provisional values (mobile cold start ≤ 1800 ms; quick-capture window ≤ 250 ms; share-sheet dismissal ≤ 1500 ms; markdown parse ≤ 150 ms; full-text search ≤ 100 ms; vector PDF export ≤ 2000 ms) are reference points for discussion, **not guarantees**.
  4. Until ratification, no public or in-app copy may state a startup performance number.

### 4.4 Dark-Theme Initialization: No White Flash (requirement, currently unmet)

- **Requirement:** when the resolved appearance is Dark, the first painted frame of the application must already use the dark shell background; no white flash may be visible during startup.
- **EVIDENCE NOTE — current state:** the shipped entry (`index.html`) contains no theme bootstrap; the app follows `prefers-color-scheme` via CSS only, and there is no user-switchable theme control yet (DEC-007 remains to be implemented). No cold-start recording exists. Therefore "no white flash" is **not demonstrated** in the current build.
- **Proposed mechanism (for implementation review):** resolve the stored/system theme before first paint (for example, an inline pre-hydration theme resolver) and paint skeleton surfaces with the resolved theme. Mechanism choice is an implementation decision.
- **Verification:** cold-start screen recording on dark-configured devices; frame-by-frame check for non-dark first paint.

### 4.5 Layout Stability (replaces `CLS = 0`)

- **Removed:** the claim `Zero layout shift (CLS = 0)`.
- **Replaced with:** layout stability is a measurable target to be set after benchmarking; the web skeleton approach (static, CSS-only preview of the final layout) is a **proposal** to reduce shift, not an implemented fact.
- If a numeric CLS target is later approved, it must be tied to measured runs on the named device/browser set, and the promise must include its measurement conditions.

### 4.6 Platform Startup Patterns (PROPOSED — UNAPPROVED implementation patterns)

| Platform | Proposed pattern | Status caveat |
| :--- | :--- | :--- |
| Android | Use the platform splash-screen mechanism with the decided mark on a theme-matched background; dismiss on real activity readiness; first-run onboarding only after readiness. | Native app does not exist yet; DEC-005 export blocker unresolved. No timing guaranteed. |
| Windows Desktop | Create the window hidden while local assets load; show the window when the document is actually ready; restore last document or the empty workstation. | Spike-level proof only (`DEC-005B`); production shell not built. No timing guaranteed. |
| Web | Static HTML entry with a CSS-only skeleton; hydrate into the app; offline support via service-worker caching is a proposal. | No skeleton or service worker exists in the shipped entry today. Offline-after-first-load requires verification (CLM-04). |

---

## 5. Marketing Blueprint & Product Landing Page (PROPOSED — UNAPPROVED)

A landing page is proposed to introduce StudyPDF. Nothing in this section is approved for publication, and every claim must reference the claim register before it goes live.

```mermaid
flowchart TD
    Hero["Hero: the transformation promise (qualified copy)"]
    LiveDemo["Before/after comparison using real captures only"]
    Features["Differentiators with claim qualifiers"]
    Platform["Platform hub — only genuinely available platforms"]
    Story["Maker's story — pending asset and consent"]
    CTA["Share prompt — no fabricated links"]

    Hero --> LiveDemo
    LiveDemo --> Features
    Features --> Platform
    Platform --> Story
    Story --> CTA
```

### 5.1 Corrected Section Guidance

#### Section 1: Hero
- Headline direction (proposed): `Turn messy AI answers and lecture drafts into structured, print-oriented study notes.` ("Publication-grade" removed as unverified — CLM-08.)
- Subheadline guidance: describe transformation and modes; do not assert privacy, offline, Bengali, or math claims as facts. Use register-qualified phrasing.
- CTAs: only link to platforms that actually exist. Today that is the **web application**; Windows and Android entries must be labeled as unavailable/coming soon until shipping artifacts exist (CLM-09).
- Hero visual: a split comparison must use **real** screenshots of real output, not mocked idealizations. Any mocked image must be labeled as a design reference, not product output.

#### Section 2: Differentiators (claim-bound copy)
| Proposed differentiator | Claim ID | Allowed publication state |
| :--- | :--- | :--- |
| Mathematics rendering with KaTeX | CLM-02 | Qualified only; vector-PDF output unverified |
| Bengali complex-script support | CLM-03 | Qualified only; mobile/PDF font embedding unverified |
| Dual study modes (DEC-002) | — | Recorded decision; UI preset naming per DEC-002 and reconciliation work |
| Local-first privacy | CLM-01 | Qualified only; device-level verification pending |
| Offline operation | CLM-04 | Absolute wording rejected; scoped claim planned |

#### Section 3: Maker's Story
- Proposed section `Why I Built StudyPDF` with a portrait and a personal letter from Ebnul Hasan Mahi.
- **Asset status: none exists in the repository.** Portrait, biography text, and written consent are required from the creator before design or publication (CLM-17). No invented biography details.

#### Section 4: Social Proof & Sharing
- The proposed "1-Click Share" must generate share links only to confirmed URLs (§3.1) and must not fabricate social handles.
- The proposed "Open-Source & GitHub Star Counter" is **not currently supportable**: the project is not formally open source (no LICENSE file in repository).
  - **EVIDENCE NOTE & RECONCILIATION:** A live GitHub metadata check on 2026-10-20 reported `EHMahi9/StudyPDF` as **public**. Note the distinction between `"private": true` in `package.json` (which prevents accidental npm registry publishing) and remote GitHub repository visibility.
  - **RECORDED DECISION (2026-10-20, `openSource = plan`):** The Product Owner approved proceeding with an **open-source release evaluation only**, not immediate publication or licensing changes. Before making public release claims, confirm the intended repository visibility with the Product Owner and evaluate licensing, bundled third-party assets, documentation, security, and release readiness. No GitHub repository changes or licensing commitments are made by this specification. Display of GitHub stars remains rejected/planned until an explicit licensing decision is made (CLM-10).
- No adoption/usage statistics may be displayed without verifiable data (CLM-14).

### 5.2 Claim Discipline for All Marketing Copy

1. Every headline, subheadline, feature bullet, share card, and app-store description must carry a claim ID mapping reviewed against the register.
2. Allowed statuses for copy: Verified (as written), Planned (only with an explicit qualifier such as "verification pending"), and Rejected (not published).
3. No comparative claims about competitors without evidence.
4. No numbers (speed, counts, percentages) unless measured and reproducible.
5. Marketing screenshots must be real captures or clearly labeled design references.

---

## 6. Figma Design Handoff Blueprint: Page `03 — Brand, Launch & Attribution`

The eight proposed frames are retained.

**RECORDED DECISION & EXECUTION STATUS (2026-10-20, `authorizeFigmaPage03 = true`):**
Exploratory editing of page `03 — Brand, Launch & Attribution` with exactly eight major frames has been **authorized** by the Product Owner. However, live execution was blocked by the Starter-plan MCP tool-call quota limit and account View-only seat permissions. Therefore, all eight frames remain **not created** in this run. Exploration remains authorized to execute as soon as an edit-capable Figma session/seat and tool-call quota are available. No flat screenshots or local mocks may be substituted for live editable Figma frames. All frames depict proposals and must visually mark items awaiting approval (for example, an `UNAPPROVED PROPOSAL` corner tag in the frame chrome, outside deliverable components).

### 6.1 Global Frame Rules

1. **No unverified claims in frames.** Any caption or mock copy must use the qualified wording from the claim register; no invented timings, no "100%", no "air-gapped", no "flawless".
2. **Attribution is visible but tasteful** in every applicable frame; no frame may depict a compulsory PDF watermark, an unskippable splash timer, or a full-screen branding gate.
3. **Light/Dark parity** is required for all app-shell surfaces. The document paper remains white in both themes.
4. **Accessibility is a frame deliverable**, not a post-step: contrast annotations, focus-order notes, target sizes, and reduced-motion notes belong in each frame.
5. **Proposed canvas dimensions** (below) are layout suggestions; they are not approved specifications.
6. Frames must reference the claim register IDs wherever marketing copy appears.

### 6.2 Frame Specifications

#### Brand-01 — Logo & Icon Master Suite (proposed 1440 × 1024)
- **Purpose:** present the logomark candidates and the icon-export system so the Product Owner can resolve the three-way mark conflict (§2.1).
- **Component inventory:** master vector mark (teal proposal), monochrome variants (dark surface / light surface), construction grid with clear-space and minimum-size rules, wordmark lockups (horizontal, stacked), app-icon export matrix (16–512 px, `.ico` layers, Android adaptive fg/bg, favicon set), misuse examples (stretch, recolor, shadow, low-contrast), side-by-side comparison against the shipped purple favicon and the Figma indigo mark.
- **Light/Dark behavior:** icon variants shown on both shell surfaces; never on document paper.
- **Responsive rules:** legibility validated at 16 px and 24 px; safe area ≥ 12.5% of icon dimension; no text inside small icons.
- **Accessibility:** non-text contrast ≥ 3:1 on each shown surface; do not rely on color alone (shape/monochrome variants shown); alt-text guidance included.
- **Acceptance criteria:** (1) Product Owner selects a mark or explicitly defers; (2) construction and safe-area rules documented and matched; (3) full export list with pixel dimensions; (4) 16 px legibility evidence; (5) contrast values annotated; (6) frame marked `PROPOSAL` until selection.

#### Brand-02 — Typography & Color Swatches (proposed 1440 × 1024)
- **Purpose:** an auditable specimen and swatch record supporting the typography and palette decisions.
- **Component inventory:** specimen blocks per proposed family (Latin paragraph, Bengali conjunct string, Bengali vowel-sign string, math sample, code sample); fallback-chain diagrams; size/line-height table from `DESIGN_SYSTEM.md` marked as draft; color swatch cards for shell light/dark, status colors, and the white document paper; contrast-ratio badges per pairing; license/attribution row per font (with `UNVERIFIED` tags where applicable); measured file-size column using the §2.2.2 table.
- **Light/Dark behavior:** swatches rendered on both app shells; paper swatch constant `#FFFFFF` with dark typography in both modes.
- **Responsive rules:** type scale for desktop (1440) and mobile (390); minimum readable body size annotated; recommended line length 60–75 characters for reading surfaces.
- **Accessibility:** every text pairing annotated with measured contrast and AA pass/fail; large-text thresholds noted; focus-indicator rows evaluated as non-text contrast, not AAA text.
- **Acceptance criteria:** (1) every swatch shows a measured ratio, replacing the Figma mint failure; (2) every font row shows license status, measured bytes, and shaping-evidence status or `SHAPING VERIFICATION PENDING`; (3) paper-isolation invariant shown in both themes; (4) no absolute "flawless" labels anywhere; (5) Product Owner decisions recorded against the palette and font rows.

#### Brand-03 — Creator Attribution Component Kit (proposed 1440 × 1200)
- **Purpose:** specify the tasteful attribution components from §3, including the default-off colophon.
- **Component inventory:** About modal (confirmed-links states, placeholder state with `AWAITING PO CONFIRMATION`), welcome footer tag, empty-state caption, PDF colophon component shown twice — **OFF state (default; no credit)** and ON state (final-page credit) — plus the separate product-identification print header/footer shown as its own decision item, and do/don't examples.
- **Light/Dark behavior:** app components in both themes; colophon only on white paper; no attribution element inherits shell colors onto paper.
- **Responsive rules:** modal max-width and mobile 360 px behavior; text truncation and wrapping rules; minimum attribution type sizes annotated with contrast checks.
- **Accessibility:** links are focusable with visible focus rings; modal traps focus and returns it; attribution text meets AA contrast; screen-reader labels for the logo and links; no attribution control is keyboard-unreachable.
- **Acceptance criteria:** (1) default-off colophon demonstrated (OFF rendering is the visually primary state); (2) enabling/disabling semantics documented; (3) all links marked as proposals pending confirmation; (4) product-identification item flagged as a separate decision; (5) contrast verified on both themes; (6) no compulsory branding depicted.

#### Launch-01 — Mobile Startup & Onboarding (proposed 1600 × 960)
- **Purpose:** define readiness-driven mobile startup and first-run onboarding.
- **Component inventory:** Android splash state (mark on resolved-theme background, dismissal on readiness), readiness state variants (launching → ready), three onboarding cards (capture, bilingual/math handling under claim qualifiers, native sharing marked `PLATFORM-RESTRICTED`), permission requests presented only when needed, welcome footer attribution, skip/next/back controls, loading/error honesty states.
- **Light/Dark behavior:** both themes; splash background follows resolved theme with no white flash; onboarding surfaces use shell tokens only.
- **Responsive rules:** base 390 × 844 (proposal); safe-area insets; 200% font scaling; landscape behavior noted as TBD.
- **Accessibility:** 48 dp minimum touch targets; logical focus order; screen-reader labels for cards and controls; reduced-motion for card transitions; AA contrast.
- **Acceptance criteria:** (1) every transition annotated with its real readiness signal — no timer annotations; (2) no milliseconds promises; (3) onboarding skippable in one action; (4) attribution non-blocking and AA contrast; (5) Light/Dark parity; (6) sharing copy shows Android `DEC-005 UNRESOLVED` constraint, not a promise.

#### Launch-02 — Desktop Startup & Welcome (proposed 1440 × 960)
- **Purpose:** define desktop instant-launch states, first-run welcome, empty workstation, and the shortcut overlay.
- **Component inventory:** hidden-window load → ready flow diagram; first-run welcome modal; empty workstation state with attribution caption and required empty-state guidance; quick-capture hotkey overlay (proposed `Ctrl+Shift+S`); readiness/loading/error variants; keyboard-focus states.
- **Light/Dark behavior:** both themes; dark-theme first paint must be dark (no white flash requirement illustrated as a testable frame note).
- **Responsive rules:** ≥ 1280 px reference layout follows the recorded DEC-001 three-pane direction; narrower-width collapse behavior remains TBD; minimum window size annotated.
- **Accessibility:** WCAG 2.5.8 target minimums for pointer targets; visible 2 px focus rings; overlay content readable by screen readers and dismissible via Escape; reduced-motion respected; no keyboard trap outside modals.
- **Acceptance criteria:** (1) readiness-driven transitions only; (2) no timing guarantees; (3) attribution caption contrast verified; (4) shortcut overlay dismissible and non-blocking; (5) focus states designed for every interactive element; (6) welcome content approved by Product Owner before implementation.

#### Marketing-01 — Desktop Landing Page (proposed 1440 × 4200)
- **Purpose:** the desktop marketing structure from §5, built claim-safe.
- **Component inventory:** hero (headline, qualified subheadline, CTAs limited to real platforms), before/after comparison slider using real captures, differentiator cards with CLM-ID annotations, platform hub with availability states (`Available` / `Coming soon` / `Blocked`), maker's story placeholder marked `ASSET PENDING`, share block, footer with confirmed or flagged links, claim-qualifier footnotes.
- **Light/Dark behavior:** landing theme policy TBD (single-theme or dual); must not imply app-shell theme parity; document-paper visuals stay white.
- **Responsive rules:** 1440 base; 1024 and 768 stacking; no horizontal scrolling; comparison slider operable by keyboard on desktop.
- **Accessibility:** landmark structure and heading order; AA contrast; visible focus; accessible slider (keyboard + pointer); meaningful alt text for every screenshot; reduced-motion for scroll effects; no autoplay media.
- **Acceptance criteria:** (1) every claim mapped to a CLM ID with allowed status; (2) unavailable platforms visibly labeled; (3) no fabricated metrics or handles; (4) screenshots real or labeled; (5) qualifiers preserved at all breakpoints; (6) accessibility annotations complete.

#### Marketing-02 — Mobile Landing Page (proposed 390 × 4800)
- **Purpose:** mobile adaptation of Marketing-01.
- **Component inventory:** stacked hero, touch comparison slider, feature cards, platform availability cards, story placeholder, share block, footer, sticky CTA behavior (proposal), claim footnotes.
- **Light/Dark behavior:** follows the Marketing-01 theme decision.
- **Responsive rules:** 390 base, 320 px minimum; 44 pt / 48 dp touch targets; no truncated qualifiers; sticky elements must not cover content at 200% zoom.
- **Accessibility:** text reflow at 200% zoom; AA contrast; focus visible for keyboard/switch users; slider operable without drag; reduced motion.
- **Acceptance criteria:** (1) claim discipline identical to desktop; (2) qualifiers never visually truncated; (3) all targets sized; (4) no motion that cannot be disabled; (5) parity checklist against Marketing-01.

#### Marketing-03 — Social Preview Cards (proposed 1200 × 630)
- **Purpose:** share-card system for link previews (Open Graph/Twitter/WhatsApp).
- **Component inventory:** master card; dark and light variants; mark + tagline lockup; attribution line; platform safe-zone template; crop derivations (1:1, 4:5) as TBD proposals; mark-only variant for text-free use.
- **Light/Dark behavior:** both variants provided; platform background assumptions annotated.
- **Responsive rules:** card text legible at thumbnail scale (annotated minimum sizes); safe zones respect platform crops.
- **Accessibility:** contrast on card text verified; alt-text templates supplied for each card when used in HTML contexts.
- **Acceptance criteria:** (1) dependent on approved Brand-01/02 identity — must not finalize before selection; (2) no unverified claims in card copy; (3) attribution present tastefully; (4) legibility at 25% zoom; (5) export presets documented.

### 6.3 Proposed Canvas Layout

| Frame ID | Frame Title | Proposed Canvas | Primary dependency |
| :--- | :--- | :--- | :--- |
| `Brand-01` | Logo & Icon Master Suite | 1440 × 1024 | Product Owner mark selection |
| `Brand-02` | Typography & Color Swatches | 1440 × 1024 | Palette + font licensing decisions |
| `Brand-03` | Creator Attribution Component Kit | 1440 × 1200 | Link confirmation; colophon approval |
| `Launch-01` | Mobile Startup & Onboarding | 1600 × 960 | Target-device list; DEC-005 status |
| `Launch-02` | Desktop Startup & Welcome | 1440 × 960 | DEC-007 implementation direction |
| `Marketing-01` | Landing Page (Desktop 1440) | 1440 × 4200 | Claim approvals; platform availability |
| `Marketing-02` | Landing Page (Mobile 390) | 390 × 4800 | Marketing-01 decisions |
| `Marketing-03` | Social Preview Cards | 1200 × 630 | Brand-01/02 selections |

---

## 7. Product Owner Approval Checklist (Reconciled Status)

No implementation or final brand commitment may begin until the relevant items below are decided. Statuses reflect latest decisions recorded on October 21, 2026 (DEC-010).

### A. Creator attribution and links
- [x] **A1.** Confirm the portfolio URL `https://www.ebnulhasanmahi.me/` for production use (APPROVED: Phase 3.1).
- [x] **A2.** Confirm the GitHub URL `https://github.com/EHMahi9` for production use (APPROVED: Phase 3.1).
- [ ] **A3.** Confirm the provisional LinkedIn design placeholder `https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/` before production (REMAINS PROVISIONAL; awaiting PO determination).
- [x] **A4.** Keep LinkedIn provisional during exploration; no unverified accounts displayed (RECORDED DECISION: DEC-009, confirmed in DEC-010 / Phase 3.1).
- [ ] **A5.** Approve or reject each proposed attribution placement (§3.2): About modal, welcome footer, empty-state caption.
- [x] **A6.** PDF creator colophon confirmed **DEFAULT OFF** and explicit opt-in only; no mandatory watermark/footer (RECORDED DECISION: DEC-009, confirmed in DEC-010).
- [x] **A7.** Option A selected for print header/footer: retain neutral product label and multipage numbering (RECORDED DECISION: DEC-010).
- [x] **A8.** Resolve single-page pagination behavior under Option A: single-page exports display `Page 1 of 1` (RESOLVED: Phase 3.1).

### B. Brand identity
- [ ] **B1.** Production asset approval for standalone icon files (`app.ico`, adaptive icons, store art; draft status maintained).
- [x] **B2.** Brand identity palette selected: **Option D — Academic Botanical** (Deep Spruce `#145c4c`, Warm Parchment `#f3f1ea`, Ochre Gold `#a9793c`, Forest Black `#0c1210`) approved as baseline (RECORDED DECISION: DEC-010).
- [x] **B3.** Local font bundling approved for `Plus Jakarta Sans` and `Source Serif 4` under SIL OFL 1.1 with verified licensing in `public/fonts/LICENSE.txt` (RECORDED DECISION: DEC-010). Bengali font bundling remains candidate evaluation.
- [x] **B4.** Confirm no application code or style changes during documentation reconciliation (RECORDED DECISION: DEC-010).

### C. Launch and performance
- [ ] **C1.** Reconfirm candidate benchmark devices (HP EliteBook 840 G6 / Windows 11 and OnePlus Nord N30 SE 5G recorded as proposed candidates) before testing.
- [ ] **C2.** Approve the benchmarking protocol and the ratification process for performance budgets.
- [ ] **C3.** Confirm that no startup timing numbers are published before ratification.
- [ ] **C4.** Approve the dark-theme no-white-flash requirement and its verification method.
- [ ] **C5.** Approve layout-stability measurement replacing any `CLS = 0` promise.

### D. Marketing and claims
- [ ] **D1.** Review and acknowledge the claim register; decide which Planned claims may be published with qualifiers.
- [ ] **D2.** Conduct open-source release evaluation (evaluation/planning authorized; remote GitHub repository detected as public; publication/licensing decision pending).
- [ ] **D3.** Supply authentic Maker's Story assets and written consent (structure only authorized).
- [ ] **D4.** Approve the landing page structure and the claim-qualifier policy.
- [ ] **D5.** Decide the landing page theme policy (single theme vs dual).

### E. Figma authorization
- [x] **E1.** Exploratory editing of page `03` with eight major frames authorized (`authorizeFigmaPage03 = true`; execution currently blocked by Starter-plan tool limit and account View seat).
- [x] **E2.** Keep all Figma exploration explicitly labelled PROPOSED — UNAPPROVED.

---

## 8. Revision History & Evidence Notes

| Revision | Date | Summary |
| :--- | :--- | :--- |
| Initial unversioned draft | October 20, 2026 | Original brand/launch/attribution proposal; contained unverified claims and placeholder links. |
| 2.0.0-DRAFT | October 20, 2026 | Audit corrections: verified-link audit; colophon default OFF; readiness-driven launch replacing timing guarantees and `CLS = 0`; typography/licensing audit; claim discipline; eight-frame handoff detail with acceptance criteria; approval checklist; all proposals relabeled. |
| 2.1.0-DRAFT | October 21, 2026 | Decision register integration: registered Product Owner selections from `BRANDING_DECISION_REGISTER_UPDATE.md` (provisional creator links, colophon confirmed default OFF, print header/footer review & A/B test requirement, proposed benchmark devices, open-source evaluation with public GitHub repo reconciliation, Figma page 03 exploratory authorization with tool-limit/View-seat blocker disclosure). |
| 2.2.0-DRAFT (this revision) | October 21, 2026 | Reconciled latest Product Owner decisions (DEC-010): Option D (Academic Botanical) selected as brand identity baseline; Option A selected for print header/footer (neutral product label retained, multipage pagination); single-page `Page 1 of 1` pagination explicitly documented as unresolved; creator links confirmed provisional; local bundling approved for `Plus Jakarta Sans` and `Source Serif 4` subject to SIL OFL 1.1 verification and documentation (`public/fonts/LICENSE.txt`). |

**Evidence notes:** External link checks performed October 20, 2026. A live GitHub metadata check on October 20, 2026 confirmed remote repository visibility as public. Font metadata verified October 21, 2026 via `fontkit` inspection of `public/fonts/*.woff2`. Latest Product Owner decisions are recorded in `docs/DESIGN_DECISION_LOG.md` (§DEC-010). Claim statuses and required evidence are maintained in `docs/implementation/STUDYPDF_MARKETING_CLAIM_REGISTER.md`.

**End of specification.**
