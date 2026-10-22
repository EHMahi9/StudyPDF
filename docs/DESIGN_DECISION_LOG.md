# StudyPDF — Design Decision Log

> **STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> Purpose: capture unresolved product/design choices before the StudyPDF implementation plan is approved. Nothing in this log changes the SRS, data model, architecture, or code.

## Product-owner inputs recorded and remaining decisions awaiting input

### DEC-001 — Desktop layout topology

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION B (2026-10-19)  
**Observed design:** the current Figma export shows separate page frames for Library, Capture & Structure, and Review & Export.  
**Product-owner decision:** Use an **adaptive three-pane desktop layout** on wide displays—navigation, document list, and workspace—with a **collapsible/focused editor view** when needed.

**Decision scope:** This records product-owner input in this draft decision log only. It does not amend the SRS, data model, architecture decision document, or Mermaid diagrams, and it does not authorize application implementation. Any required normative-document reconciliation and detailed breakpoint/interaction design remain separate review work.


### DEC-002 — Persisted format modes versus presentation presets

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Observed design:** Desktop displays Faithful, Study notes, Clean document, and Exam revision. Mobile displays Faithful, Study notes, and Exam revision.  
**Normative claim to re-verify:** the current data model reportedly permits only `faithful` and `study-notes`.

- **Option A — Keep two persisted modes:** treat Clean document and Exam revision as presentation presets layered over existing modes, with explicit rules for which base mode each uses.
- **Option B — Add persisted modes:** expand the enum and migration/validation behavior for the additional options. This is a schema change and requires explicit spec approval.

**Product-owner decision:** Keep only `faithful` and `study-notes` as persisted modes. Treat `Clean document` and `Exam revision` as presentation presets layered over those existing modes.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend the SRS, data model, architecture decision document, or diagrams, and it does not authorize application implementation. The specific mapping of each presentation preset to its base mode, including its behavior, remains to be defined and reviewed separately. Do not modify the persisted enum or assume a preset-to-base-mode mapping from this decision alone.


### DEC-003 — UI status labels to persisted lifecycle states

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Observed design labels:** Draft, Ready, Drafts, Ready to export, All items.  
**Normative claim to re-verify:** the data model reportedly includes `inbox`, `active`, `archived`, and `trash`.

**Option A — Keep lifecycle and readiness separate:** retain the four persisted lifecycle states. Treat `Draft` and `Ready` as separate UI-level readiness labels, with their exact rules defined during design review. Do not map readiness labels directly to database lifecycle states.

**Product-owner decision:** Keep lifecycle and readiness separate as described in Option A.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend the SRS, data model, architecture decision document, or diagrams, and it does not authorize application implementation. Define and review readiness rules for newly captured text, edited unsaved content, saved documents, and successfully exported documents separately. Lifecycle behavior for archived and trashed/deleted documents must also be specified without treating `Draft` or `Ready` as persisted lifecycle states by assumption.


### DEC-004 — Category B link-only warning

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Normative warning text to preserve:** “Link only — the original answer text was not received.”

**Product-owner decision:** Use an inline warning in the capture workspace, placed beside the captured link. Keep it visible when the captured item is reviewed so the user can understand that the original answer text was not received.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend the SRS or any other normative specification, change the required warning wording, modify the handoff review or application code, or authorize implementation. Any exact interaction and layout details remain subject to design review.


### DEC-005 — Mobile export handoff

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Observed design:** user reviews a paper preview and taps Export PDF before reaching a confirmation state.

**Product-owner decision:** After the PDF is generated, open the platform's native share/save sheet so the user can choose an available destination or sharing target.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend the SRS, export API requirements, architecture documents, or diagrams, and it does not authorize implementation. Platform-specific API feasibility, save/share behavior, success feedback, and failure/retry handling for Android and iOS remain subject to separate review. A Figma confirmation screen is not proof of native export functionality.


### DEC-006 — Navigation inventory

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Observed desktop labels:** Library, New capture, Templates, Favorites, Trash.  
**Observed mobile tabs:** Library, Capture, Templates, Settings.  
**Other reported requirements:** Inbox, Collections, and Tags appear in the existing product/data-model context but are not represented consistently in these screens.

**Product-owner decision:** Align the core navigation with the existing data-model concepts: Library/Inbox, Collections, Tags, and Trash. Treat Templates and Favorites as separate concepts that require their own explicit product definition if they remain in the product; do not infer new persisted entities from this navigation decision.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend normative specifications, change the data model, or authorize implementation. Desktop/mobile placement and whether each concept is a primary destination, filter, or secondary action remain subject to design review.


### DEC-007 — Theme coverage

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Current token fact:** the Figma collection `StudyPDF / Color Tokens` has one mode, `Base`, and 15 color variables. The screens contain dark app chrome, a warm paper surface, and a light landing page, but this is not the same as a complete Light/Dark theme setup.

**Product-owner decision:** Require a complete user-switchable Light and Dark theme system in v1.0.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend the SRS, design-system specification, or other normative documents, and it does not authorize implementation. Semantic surface, text, border, and status tokens; theme preference behavior; token values; and accessible contrast verification across both themes must be specified and reviewed separately before implementation.


### DEC-008 — Missing states in v1.0 scope

**Status:** PRODUCT-OWNER DECISION RECORDED — OPTION A (2026-10-19)  
**Observed design gap:** the current exports do not visibly show empty library/search/trash states, queue/storage diagnostics, Clear All Local Data confirmation, quick-capture overlay, Android/iOS share ingress, loading/error/retry states, or full keyboard-focus treatment.

**Product-owner decision:** Include the full listed state and workflow scope in v1.0: empty library/search/trash states; storage and queue diagnostics; Clear All Local Data confirmation; quick-capture overlay; Android/iOS share ingress; loading, error, and retry states; and keyboard-focus states.

**Decision scope and remaining detail:** This records product-owner input in this draft decision log only. It does not amend normative requirements, redefine platform capabilities, or authorize implementation. Each item must be reconciled against the applicable normative source, and its detailed behavior and acceptance criteria must be reviewed separately. This selection is a scope decision, not evidence that these features or states are already implemented.


### DEC-009 — Brand identity, creator attribution, launch experience & open-source evaluation

**Status:** PRODUCT-OWNER DECISIONS RECORDED (2026-10-20) — Partially Superseded/Ratified by DEC-010 (2026-10-21)  
**Source of truth:** `docs/implementation/BRANDING_DECISION_REGISTER_UPDATE.md` (historical) & `docs/DESIGN_DECISION_LOG.md` §DEC-010  
**Observed context:** Initial branding specification contained unverified claims, placeholder links, and assumed print header/footer removal. Figma page `03 — Brand, Launch & Attribution` was proposed with eight frames.

**Product-owner decisions recorded (2026-10-20 baseline):**
1. **Creator links (`creatorLinks = provisional`):** `https://www.ebnulhasanmahi.me/` (portfolio) and `https://github.com/EHMahi9` (GitHub) may be used provisionally; LinkedIn profile `https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395` may be used only as a provisional design placeholder. Production confirmation remains pending before any irreversible publication commitment. *(Confirmed and preserved in DEC-010)*.
2. **PDF creator colophon:** Confirmed **DEFAULT OFF** and explicit user opt-in only. No mandatory watermark, footer, header, or margin credit in default exports. *(Confirmed and preserved in DEC-010)*.
3. **Existing print header/footer (`pdfHeaderFooter = review`):** Product Owner selected **review**, not immediate removal. Prepare an editable visual before/after comparison between Option A (neutral product label retained) and Option B (product label removed). *(Resolved in DEC-010: Option A selected; single-page pagination unresolved)*.
4. **Benchmark devices (`benchmarkDevices = proposed`):** HP EliteBook 840 G6 (Windows 11) and OnePlus Nord N30 SE 5G are recorded as **proposed candidate targets**, not confirmed test fixtures. Devices must be reconfirmed before performance testing begins.
5. **Open-source release evaluation (`openSource = plan`):** Proceed with an open-source release evaluation only. No licensing decision or publication action is authorized. Note: a live GitHub check confirmed remote repository `EHMahi9/StudyPDF` is `public` (reconciling with `package.json` `"private": true`, which controls npm publishing). No remote repo changes are made.
6. **Figma page 03 exploration (`authorizeFigmaPage03 = true`):** Exploratory editing of page `03 — Brand, Launch & Attribution` with exactly eight major frames is authorized, preserving existing pages intact. Execution is currently blocked by Starter-plan MCP tool-call limits and account View-only seat permissions; frames remain not created in this run. No flat screenshots or local mocks may be substituted.
7. **Production branding unapproved (2026-10-20):** Final logo, palette, and typography/bundling choices remain **PROPOSED — UNAPPROVED**, explicitly awaiting Product Owner review. *(Resolved in DEC-010: Option D Academic Botanical selected; font bundling approved)*.

**Decision scope and remaining detail:** This records product-owner input in this decision log. It does not amend the SRS, data model, architecture decision documents, or diagrams, and does not authorize application code, native code, package, or export behavior changes.


### DEC-010 — Brand identity selection, print header/footer selection, creator link status, and font bundling approval

**Status:** PRODUCT-OWNER DECISIONS RECORDED (2026-10-21)  
**Source of truth:** `docs/implementation/STUDYPDF_BRAND_AND_IMPLEMENTATION_REVIEW_PACK.md` & v3.0 Product Owner Directive  
**Observed context:** Following visual review of the four candidates (Figma Direction A: Premium Academic, Direction B: Calm Productivity, Direction C: Modern Creator, and Option D: Current React UI Academic Botanical), the Product Owner issued four definitive governance decisions.

**Product-owner decisions recorded:**
1. **Brand Identity (Decision 1 — Option D Academic Botanical):**
   - **Selected Direction:** Option D — Academic Botanical is approved as the selected brand identity baseline.
   - **Palette Specification:**
     - Deep Spruce: `#145c4c` (Light Primary Accent), Seafoam Teal: `#7dc7b5` (Dark Accent)
     - Warm Parchment: `#f3f1ea` (Light Shell Background), `#fbfaf6` (Light Surface)
     - Ochre Gold: `#a9793c` / `#d4af7c` (Secondary Academic Accent)
     - Forest Black: `#0c1210` (Dark Shell Background)
   - **Typography Hierarchy:**
     - UI Chrome: `Plus Jakarta Sans`
     - Document Body & Headings: `Source Serif 4`
     - Monospace Stack: SFMono-Regular, Cascadia Code, Consolas, Liberation Mono, Menlo, monospace
   - **Paper-Isolation Invariant:** Document paper background strictly locks to `#FFFFFF` with dark charcoal text (`#111827`) across both Light and Dark shell themes, preserving WYSIWYG print fidelity.
   - **Status:** Option D is the selected direction. Figma Directions A, B, and C are preserved as evaluated alternatives. No application source code or visual asset changes are authorized during this documentation reconciliation. Specific brand assets (e.g. final production logomark rendering) retain draft status until final production approval.

2. **PDF Header/Footer Selection (Decision 2 — Option A Retained & Resolved):**
   - **Selected Direction:** Option A — Retain the neutral product label and appropriate page numbering for both single-page and multipage documents.
   - **Retained Wording:** `StudyPDF • Client-Side Document` (rendered as `StudyPDF • Client-side document` in active implementation components).
   - **Multipage Pagination:** Standard `Page X of Y` page numbering across all pages 1..N.
   - **Resolved Single-Page Pagination (Phase 3.1):** Single-page documents display `Page 1 of 1` aligned right in the footer baseline, alongside the left-aligned product label `StudyPDF • Client-side document`.
   - **Uniform Print Margins (Phase 3.1):** Browser Print uses uniform `18mm` margins across all four edges via CSS `@page { size: A4 portrait; margin: 18mm; }`.
   - **Creator Colophon Invariant:** The creator colophon remains strictly **DEFAULT OFF** (explicit user opt-in only) and must never become a mandatory watermark.

3. **Creator Links Status (Decision 3 — Approved Portfolio & GitHub Attribution; LinkedIn Provisional):**
   - **Portfolio:** `https://www.ebnulhasanmahi.me/` — **APPROVED** for attribution by the Product Owner (Phase 3.1).
   - **GitHub:** `https://github.com/EHMahi9` — **APPROVED** for attribution by the Product Owner (Phase 3.1).
   - **LinkedIn:** `https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/` — Strictly **PROVISIONAL** design placeholder; production confirmation pending owner determination.
   - **Constraint:** Provisional labels and tooltips are removed from the approved Portfolio and GitHub links, while LinkedIn's provisional status and warnings remain untouched.

4. **Local Font Bundling Approval (Decision 4 — Approved Subject to License Documentation):**
   - **Approved Fonts:** Local bundling of `Plus Jakarta Sans` and `Source Serif 4` is approved.
   - **License Verification & Documentation:** Both font families have been inspected via OpenType metadata and confirmed as licensed under the SIL Open Font License (OFL), Version 1.1.
   - **Documentation Location:** Official license text and metadata records are authored in `public/fonts/LICENSE.txt`.
   - **Attribution & Reserved Names:** Reserved Font Name "Plus Jakarta Sans" (Copyright 2020 The Plus Jakarta Sans Project Authors) and Reserved Font Name "Source" (Copyright 2014-2021 Adobe Systems Incorporated) are documented.
   - **Scope Boundary:** Font bundling approval does NOT authorize replacing font files or modifying CSS styles in this task. Complex script (Bengali) font bundling remains pending candidate evaluation and separate licensing clearance.

**Decision scope and remaining detail:** This records product-owner input in this decision log. It does not amend the SRS, data model, architecture decision documents, or diagrams, and does not authorize application code, native code, package, or export behavior changes.

## Exit criteria for the design gate

- Current local normative files have been re-read and source claims have exact references.
- Product-owner choices for DEC-001 through DEC-010 are recorded above. Remaining operational details and normative reconciliation—including preset-to-base-mode mapping (DEC-002), readiness/lifecycle rules (DEC-003), platform export behavior (DEC-005), navigation placement (DEC-006), theme tokens/contrast (DEC-007), acceptance criteria for v1.0 states (DEC-008), single-page pagination resolution (DEC-010), and final asset approvals (DEC-010)—must be specified and reviewed separately; recording choices does not itself resolve those details.
- Figma exports are updated to reflect only approved decisions.
- Required accessibility, empty, error, capture-ingress and export states have a reviewed design or an approved deferral.
- A final handoff review is presented for explicit approval.

Until those criteria pass, implementation remains unauthorized.
