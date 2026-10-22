# StudyPDF — Cross-Platform Expansion: Software Requirements Specification (SRS)

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **System Name:** StudyPDF Cross-Platform Expansion (Mobile & Desktop)  
> **Initial v1.0 Target Platforms:** Windows 10/11 (Desktop), Android 14+ (Mobile), iOS 17+ (Mobile), Modern Chromium Browsers (Web)  
> **Post-v1.0 Roadmap Platforms:** macOS Desktop, Linux Desktop  
> **Working Repository Root:** `D:\Code\Node\study-pdf`  
> **Referenced Baseline Commit:** `152b56d`  

---

## 1. Document Overview & Executive Governance

### 1.1 Document Purpose & Boundary
This document defines the functional, non-functional, platform-specific, and structural software requirements for extending **StudyPDF** from its current local-first web application baseline into a unified cross-platform product. For the initial v1.0 release, supported target platforms are **Windows 10/11 (Desktop)**, **Android 14+ (Mobile)**, **iOS 17+ (Mobile)**, and **Web**. Support for **macOS** and **Linux** is explicitly scoped as a post-v1.0 roadmap goal; no requirements or acceptance criteria are claimed as supported for macOS or Linux in v1.0.

This specification is an **exploratory research draft**. It introduces the product requirements for native quick capture, inbox triage, local library management, and cross-platform PDF export. **It does not authorize implementation or code modification until formally reviewed and ratified by project stakeholders.**

### 1.2 Relationship to Existing Approved Baseline
1. **Core Web Baseline Preserved:** The existing project requirements specified in `SRS.md` (Approved Baseline `v1.2.1`; any later working draft remains non-authoritative unless separately approved) remain the authoritative foundation for core Markdown parsing, conservative text normalization, deterministic Study Notes generation, client-side KaTeX rendering, and web paged-media PDF export.
2. **Additive Specification:** This cross-platform SRS acts as an additive volume. It details the system boundaries, native shell adapters, background capture mechanics, storage migrations, and UX models necessary for mobile and desktop without regressing any approved web capabilities.
3. **No Overwrite Policy:** The existing `SRS.md` is preserved intact. Any future merge of cross-platform requirements into the primary SRS will require formal stakeholder sign-off.

### 1.3 Document Revision History
| Version | Date | Status | Description |
| :--- | :--- | :--- | :--- |
| **v0.1.0-DRAFT** | Oct 16, 2026 | Draft for Review | Initial cross-platform expansion specification detailing mobile (Android Intent, Process Text, iOS Share Extension) and desktop (Global Shortcut, Quick Capture Window) capture workflows, Inbox triage, decoupled SQLite persistence, WCAG 2.2 AA accessibility, and platform decision options. |
| **v0.1.1-DRAFT** | Oct 17, 2026 | Corrective Review Draft | Unified storage contract, transaction-safe queue/idempotency semantics, deletion tombstones, per-connection foreign-key enforcement, cleanup-gate behavior, and cross-document terminology alignment. |

---

## 2. Product Scope, Stakeholders & Personas

### 2.1 Product Vision & Opportunity
Modern students, researchers, and technical professionals increasingly interact with conversational AI systems (ChatGPT, Claude, Gemini, DeepSeek) while multitasking on smartphones, tablets, and desktop workstations. The traditional flow of studying from AI responses is plagued by high friction:
```
Copy Text → Leave Source App → Switch App → Open StudyPDF → Paste → Format → Return to Source
```
This multi-step context switch causes cognitive disruption, encourages messy unformatted screenshots, and frequently results in lost study material.

**StudyPDF Cross-Platform** solves this by establishing a frictionless capture-to-study workflow:
$$\text{Capture Source} \xrightarrow{\text{Native Sheet / Shortcut}} \text{Durable Local Save} \xrightarrow{\text{Background Toast}} \text{Return to Task} \xrightarrow{\text{Later}} \text{Triage, Edit \& Export PDF}$$

### 2.2 Core Product Principles
1. **Local-First & Zero Mandatory Cloud:** All captures, documents, heuristics, and exports run entirely on the user's physical device. No account creation, login, or central server is required.
2. **Zero Passive Surveillance:** The application shall **never** run silent clipboard polling or background daemon listeners. Capture occurs solely in response to an intentional, explicit user action (e.g., clicking "Share", selecting text context menu, pressing a configured shortcut, or clicking "Paste").
3. **Raw Source Inviolability:** Captured text is persisted verbatim before any normalization or heuristic transformation. The original prompt and answer remain accessible at all times.
4. **Honest Content Categorization:** Full-text captures, link-only references, and partial selections are strictly distinguished. A shared URL is never represented as a captured full answer.
5. **Durable Save Before Success:** The application confirms capture to the user only after data is committed to non-volatile local storage.
6. **Separation of Quick Capture & Full Editing:** Capturing content must not force the user into the main editing workspace.

### 2.3 User Personas & Use Case Journeys
- **Persona 1: Undergraduate Mobile Learner (Amina)**
  - *Context:* Reviews biology exam questions on an Android phone using the ChatGPT app.
  - *Workflow:* Taps "Share" on an AI response $\rightarrow$ selects "StudyPDF" $\rightarrow$ receives a 1.5-second confirmation toast $\rightarrow$ resumes conversation. Later, opens StudyPDF, reviews the captured answer in Study Notes mode, and exports an A4 PDF for revision.
- **Persona 2: Desktop STEM Student & Programmer (Rohan)**
  - *Context:* Debugging data structures on Windows 11 with Claude and VS Code side-by-side.
  - *Workflow:* Copies an algorithmic explanation $\rightarrow$ hits global shortcut `Ctrl+Shift+S` $\rightarrow$ compact capture palette appears with pasted text preview $\rightarrow$ hits `Enter` to save $\rightarrow$ palette hides instantly.
- **Persona 3: Bilingual Bengali-English Researcher (Tanvir)**
  - *Context:* Studying linguistic models with mixed English and Bengali script explanations.
  - *Workflow:* Ingests mixed-language text containing complex conjuncts (যুক্তবর্ণ), code blocks, and KaTeX mathematical notation. Requires 100% vector typography, baseline alignment, and zero character clipping in PDF output.

---

## 3. Requirement Taxonomy & Conventions
Requirements are identified by permanent, unique identifiers:
- `FR-CAP-xxx`: Functional Requirements — Quick Capture & Ingestion
- `FR-INB-xxx`: Functional Requirements — Inbox, Library, Collections & Search
- `FR-DOC-xxx`: Functional Requirements — Document Processing, Modes & Editing
- `FR-EXP-xxx`: Functional Requirements — PDF Generation & Export
- `FR-STO-xxx`: Functional Requirements — Persistence, Schema & Storage Adapters
- `PLAT-AND-xxx`: Platform Requirements — Android Native Integration
- `PLAT-IOS-xxx`: Platform Requirements — iOS / iPadOS Native Integration
- `PLAT-WIN-xxx`: Platform Requirements — Windows Desktop Integration
- `NFR-SEC-xxx`: Non-Functional Requirements — Security & Privacy
- `NFR-ACC-xxx`: Non-Functional Requirements — Accessibility (WCAG 2.2 AA)
- `NFR-PERF-xxx`: Non-Functional Requirements — Performance & Resource Budgets
- `NFR-REL-xxx`: Non-Functional Requirements — Reliability, Idempotency & Recovery

Priorities are designated using RFC 2119 keywords: **MUST** (Mandatory for MVP), **SHOULD** (Recommended, high priority), **COULD** (Optional enhancement), **WON'T** (Explicitly deferred from MVP).

---

## 4. Functional Requirements

### 4.1 Ingestion & Quick Capture (`FR-CAP`)

#### `FR-CAP-001` [MUST]: Multi-Route Inbound Capture Ingestion
The system MUST support four distinct capture ingestion routes:
1. **System Share Target (Mobile):** Inbound payload received from OS share sheet (`ACTION_SEND` on Android; `UIActivityViewController` on iOS). This is the primary mobile capture pathway.
2. **Context Menu Selection (Android — Optional Secondary Route):** Secondary inbound payload received via `ACTION_PROCESS_TEXT` when user highlights text in any application. The ordinary Share Target MUST remain fully functional and independent of this optional feature.
3. **Desktop Shortcut Capture (Windows v1.0):** User-triggered hotkey (default `Ctrl+Shift+S` on Windows) reading explicit clipboard text upon invocation.
4. **Direct Workspace Ingestion (All Platforms):** In-app manual paste, drag-and-drop, or file import (`.md`, `.txt`).

#### `FR-CAP-002` [MUST]: Raw Content Preservation & Payload Categorization
Every captured item MUST be categorized and persisted with its raw, unmodified payload before normalization:
- **Category A (Full Text):** Plain text or Markdown containing $> 20$ characters without standalone URL semantics.
- **Category B (Link Only):** Payload consisting solely of a URL (`http://` or `https://`).
- **Category C (Selected Text):** Partial snippet captured via selection context menu.
- **Category D (File / Attachment):** Supported local file payload (`.md`, `.txt`, `.pdf`, `.png`, `.jpg`). File-only captures MUST be supported in the queue before a full `StudyDocument` exists.

#### `FR-CAP-003` [MUST]: Transparent Link-Only Disclaimer & Handling
If a capture payload consists solely of a URL (e.g. sharing a ChatGPT conversation link from a browser toolbar), the system:
1. MUST NOT claim that the conversation text was captured.
2. MUST explicitly display the warning label: *"Link only — the original answer text was not received."*
3. MUST render this warning as an inline alert in the capture workspace directly beside the captured URL reference, keeping it visible when reviewed so the user clearly understands that answer text was not received (DEC-004 Option A).
4. MUST offer options to:
   - Save the bookmark reference with user-entered notes.
   - Dismiss or cancel without saving.
   - Manually paste the copied text from the clipboard to complete the item.
5. MUST NOT attempt silent, unauthenticated web scraping of login-walled AI platforms.

#### `FR-CAP-004` [MUST]: Cold-Start Queuing & Resilient Inbound Ingestion
If incoming content is received while the application process is cold (not running in memory):
1. The native receiver (Android Activity or iOS App Group container) MUST immediately persist the incoming payload to durable local storage (FIFO queue file or SQLite table) before initializing the web runtime.
2. The user interface MUST drain this queue immediately upon webview mount.
3. The native receiver and ingestion pipeline MUST use durable local queueing to mitigate data loss risks caused by unmounted or delayed JavaScript event listeners.

#### `FR-CAP-005` [MUST]: Inbound Deduplication & Non-Destructive Ingestion Discipline
*Operating System Fact:* Neither Android (`ACTION_SEND`) nor iOS (`NSExtensionContext`) provides a universal, unique transaction identifier across third-party sharing applications (e.g. Chrome, ChatGPT, Claude). System share intents deliver raw content without a persistent transaction UUID.

To maintain strict idempotency while preventing accidental data loss, the ingestion pipeline MUST adhere to the following principles:

1. **Internal Queue Processing Retries:**
   - When an inbound payload is initially accepted by the native receiver (Activity or Share Extension), StudyPDF generates an internal `queueId` (UUIDv4) with status `pending` in the local `capture_queue`.
   - If processing fails, crashes, or is suspended mid-drain, subsequent retries within the application reference this internal `queueId`. The system MUST update the existing queue item idempotently and MUST NOT insert duplicate database records on retry.
2. **External Capture Ingestion & Non-Destructive Ingestion Rule:**
   - Because external sharing applications do not provide a reliable delivery transaction identifier, the system MUST NEVER discard or silently drop a new external capture solely because its payload hash matches a recent capture. Time-window or hash-based content dropping is strictly prohibited.
   - When an external capture is received without a reliable delivery identifier:
     - The system MUST accept the external capture as a new item, or
     - If identical content matches an existing record in the local library, provide a clear, non-destructive duplicate choice (e.g., auto-saving with an `"Identical note in Inbox"` indicator, or displaying a non-blocking prompt offering `"Save Duplicate"` vs `"View Existing Note"`).
   - Under no circumstances shall inbound student content be silently discarded.

#### `FR-CAP-006` [MUST]: Immediate Background Confirmation & Return to Source
Upon completing durable save from an inbound share:
1. On Mobile: The native capture overlay MUST display a non-blocking confirmation toast (`"Saved to StudyPDF Inbox"`) and dismiss within a proposed internal engineering test budget of $\le 1500$ ms (this is a proposed development target, not an official platform limit, and remains open for measurement and revision on physical hardware), returning the user immediately to the source application.
2. The capture flow MUST NOT force the user to open the full editor or organize the document before completing the save.

#### `FR-CAP-007` [SHOULD]: Attachment & Media Ingestion Limits
1. When receiving files via share target or drag-and-drop, the system MUST accept `.md`, `.txt`, `.png`, `.jpg`, `.webp`, and `.pdf` files.
2. Individual attachment size MUST NOT exceed 25 MB. The accepted MIME-type allowlist is `text/plain`, `text/markdown`, `application/pdf`, `image/png`, `image/jpeg`, and `image/webp`; filename extension alone is not trusted and actual file content must be checked where platform APIs allow.
3. Incoming media files and temporary system URIs (`content://` or temporary cache files) MUST be copied completely into app-private sandbox storage (`/attachments/<uuid>.<ext>`) before capture success is acknowledged or presented to the user.
4. The system MUST support file-only captures (Category D) directly in the raw captures and queue layer before a full `StudyDocument` is created.
5. Deletion of a document or capture item MUST safely clean up associated sandboxed attachment files to prevent orphan storage leaks.

---

### 4.2 Inbox, Library, Collections & Search (`FR-INB`)

#### `FR-INB-001` [MUST]: Inbox Triage Workspace
The application MUST provide a dedicated "Inbox" view serving as the holding area for newly captured, unorganized items. The Inbox is a combined view of (a) raw captures that do not yet have an associated `StudyDocument`, and (b) `StudyDocument` records whose lifecycle status is `inbox`. A raw capture has no document lifecycle status until a document is materialized.
1. Newly accepted captures appear in the Inbox as untriaged capture records; newly materialized documents start with status `inbox`.
2. Items in the Inbox display: auto-generated title, capture timestamp, word count, route badge (`Share`, `Shortcut`, `Selection`, `Manual`), and snippet preview.
3. One-tap quick actions: **"Open in Editor"**, **"Generate Study Notes"**, **"Move to Collection"**, and **"Delete"**. Opening a raw capture or generating Study Notes MUST create at most one `StudyDocument` linked to that capture; moving a raw capture to a collection first materializes a document and then moves it to lifecycle status `active`. The underlying capture remains the immutable original source.
4. **Lifecycle and Readiness Separation (DEC-003 Option A):** Persisted document lifecycle states remain strictly constrained to `inbox`, `active`, `archived`, and `trash`. UI readiness indicators (such as `Draft`, `Ready`, or `Ready to export`) are separate presentation states and MUST NOT be mapped directly to database lifecycle states. Operational readiness transition rules for newly captured, edited unsaved, saved, and successfully exported notes remain open design details to be finalized during design review.

#### `FR-INB-002` [MUST]: Library & Flat Collection Organization
1. Triage transitions a materialized `StudyDocument` from lifecycle status `inbox` to `active`; “Library” is the destination view, not a separate lifecycle enum value. Raw capture records remain distinct and do not acquire a document status until materialized.
2. Users MUST be able to organize documents into user-defined flat **Collections** (e.g., "Computer Science", "Biology 101", "Midterm Prep"). In v1.0, Collections are a single-level categorization model rather than a nested folder hierarchy.
3. Documents MUST support user-defined tags for multi-dimensional filtering.
4. **Information Architecture Alignment (DEC-006 Option A):** Core navigation and library organization MUST align directly with the domain entities: `Library/Inbox`, `Collections`, `Tags`, and `Trash`. Prototype UI navigation concepts (`Templates`, `Favorites`) are separate concepts that require explicit product definition and validation before inclusion; the system MUST NOT infer or add new persisted entities from navigation labels alone.

#### `FR-INB-003` [MUST]: Local Full-Text Search (FTS)
1. The system MUST provide an instant search input across all saved documents.
2. Search queries MUST match against document title, raw source text, processed markdown, and user tags.
3. On desktop and mobile, full-text search indexing across title, body, and tags uses an indexed local query engine (e.g., SQLite FTS5 on native, IndexedDB key index on web). Default SQLite `unicode61` tokenization is treated as a candidate requiring validation on Bengali and mixed Bengali-English script tokenization.
4. Sub-100 ms search response across 500 documents is a provisional design benchmark target requiring empirical hardware profiling.

#### `FR-INB-004` [MUST]: Granular Document Deletion & Scoped Local Storage Purge
1. Users MUST be able to delete any single document or capture item with a single action. Document deletion may first move a document to `trash` for an undo/recovery path; permanent deletion cleans up owned records and unreferenced attachment files. Capture deletion is permanent after any explicitly specified UI undo window, redacts the associated completed queue row into a replay-prevention tombstone, and prevents stale external handoff files from resurrecting the content.
2. The application MUST provide a permanently accessible **"Clear All Local Data"** action in Settings.
3. On Web, data deletion MUST be strictly scoped to StudyPDF-owned storage (the `StudyPDF_DB` IndexedDB database and `studypdf_*` storage keys), without blindly clearing unrelated origin keys.
4. On Desktop and Mobile, it clears StudyPDF-owned SQLite records, attachments, caches, staging data, and platform handoff queue files. The operation MUST coordinate with the native ingress handler using a durable cleanup intent and shared ingress gate; it MUST NOT report success if any owned queue file remains or a stale queue item could replay deleted content. If cleanup is incomplete, preserve tombstones/data needed for replay prevention and report failure.
5. The system performs standard application-level data deletion and unlinking; forensic or cryptographic hardware data sanitization is not claimed.

#### `FR-INB-005` [MUST]: Empty and First-Run Informational States (DEC-008 Option A)
The application MUST provide clear, accessible empty states across all core views:
1. **Empty Library:** When zero documents exist, display an informative academic illustration, brief explanation of StudyPDF's local-first study workflow, and quick-action buttons to paste text or view sample study notes.
2. **Empty Search Results:** When a search query yields no matches, display *"No notes found matching '[query]'"* with suggestions to check spelling or clear active tag filters.
3. **Empty Trash:** Display a neutral confirmation notice stating *"Trash is empty. Soft-deleted documents will appear here before permanent purge."*

---

### 4.3 Document Processing & Dual-Mode Integration (`FR-DOC`)

#### `FR-DOC-001` [MUST]: Universal Ingestion of Faithful & Study Notes Engines
The cross-platform application MUST integrate the core processing libraries proven in the web baseline:
1. `normalizeCopiedText`: Conservative strip of ChatGPT copy buttons, conversational timestamps, and anomalous whitespace.
2. `parseMarkdownToHtml`: CommonMark + GFM parsing (tables, lists, blockquotes, code blocks) with DOMPurify sanitization.
3. `extractStudyNotes` & `transformToStudyNotesMarkdown`: Deterministic, rule-based extraction of executive takeaways, definitions glossary, callouts, and exam checklists.
4. Client-side KaTeX LaTeX mathematical formula rendering (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`).
5. **Persisted Mode Boundary & Presentation Presets (DEC-002 Option A):** Persisted document modes are strictly constrained to `faithful` and `study-notes`. Additional options observed in prototype UI designs (`Clean document`, `Exam revision`) are client-side presentation presets layered over these base modes and are NOT added to the database enum or schema. The specific preset-to-base-mode mapping and heuristic extraction behavior remain unresolved open items requiring separate review.

#### `FR-DOC-002` [MUST]: Verbatim Source Archive Details Block
In Study Notes mode, the system MUST append a collapsible `<details>` block titled *"Original AI Response Source"* containing the 100% verbatim, unedited source text. Under no circumstances shall heuristic extraction cause unrecoverable loss of the original answer.

#### `FR-DOC-003` [MUST]: Pre-Export Editable Review
Before PDF export, the user MUST be provided with an editable markdown editor to modify, prune, or augment generated study notes, with a one-click **"Reset to Generated"** action.

---

### 4.4 Cross-Platform PDF Generation & Export (`FR-EXP`)

#### `FR-EXP-001` [MUST]: Platform-Specific High-Fidelity Export Architecture
PDF export MUST conform to the differentiated platform model established in ADR-001, distinguishing documented API capabilities, expected output formats, custom native work required, and untested prototype behavior:

1. **Web Platform:**
   - *Documented API Capability:* Native browser paged-media vector export (`window.print()` with `@media print`) accompanied by an interactive pre-export guidance modal ("Save as PDF").
   - *Expected Output Format:* Vector PDF via browser print dialog.
   - *Custom Native Work Required:* None.
   - *Verification Status:* Verified in Chromium on Windows 11; cross-browser verification on Firefox and Safari remains pending.
2. **Windows Desktop (Tauri 2):**
   - *Documented API Capability:* Microsoft WebView2 COM API `ICoreWebView2::PrintToPdf` provides a method to render web content to a specified PDF file path.
   - *Expected Output Format:* Vector PDF file on disk.
   - *Custom Native Work Required:* Custom Tauri Rust command / FFI bridge to access the low-level WebView2 COM pointer (`ICoreWebView2_7`), initialize COM, and pass print settings.
   - *Verification Status:* Proposed architectural design; untested in this repository. The underlying API exists in WebView2, but the Tauri integration is not yet built or verified.
3. **macOS Desktop (Tauri 2):**
   - *Documented API Capability:* WebKit API `WKWebView.createPDF(completionHandler:)` (macOS 11+) provides an asynchronous method returning in-memory PDF `NSData`.
   - *Expected Output Format:* Vector PDF data.
   - *Custom Native Work Required:* Custom Tauri Rust / Objective-C bridge to invoke `createPDF` and write the data buffer to a user-selected file destination.
   - *Verification Status:* Proposed architectural design; untested in this repository.
4. **Android Mobile (Capacitor) & Implementation Feasibility Gap (DEC-005 Option A):**
   - *Intended User Experience:* After the vector PDF is compiled, open the Android platform's native share/save sheet (`Intent.ACTION_SEND` with `content://` URI) so the user can choose an available destination or sharing target (DEC-005 Option A).
   - *Documented API Baseline:* Android Print Framework `PrintManager.print()` using `WebView.createPrintDocumentAdapter()` routes through the system print spooler dialog ("Save as PDF"). Public Android WebView APIs do not support direct silent headless PDF file compilation.
   - *Implementation Feasibility Blocker:* The existing PrintManager pipeline does NOT provide a direct post-compilation PDF file stream to pass to `ACTION_SEND`. Supporting the chosen post-compilation native share/save sheet workflow represents an **explicit technical blocker requiring an isolated technical spike and empirical evidence** (e.g. headless webview rendering or native PDF adapter). The system MUST NOT claim that Android already supports this flow or claim an untested export adapter works.
   - *Expected Output Format:* Vector PDF delivered via native share/save sheet once technical spike confirms feasibility.
   - *Verification Status:* Untested Prototype; blocked on Android export spike.
5. **iOS Mobile (Capacitor) (DEC-005 Option A):**
   - *Intended User Experience:* Generate in-memory vector PDF data and immediately present the native iOS share sheet (`UIActivityViewController`), allowing the student to save to Files, AirDrop, or share with classmates (DEC-005 Option A).
   - *Documented API Capability:* WebKit API `WKWebView.createPDF(configuration:completionHandler:)` (iOS 14+) generates in-memory PDF `NSData`.
   - *Custom Native Work Required:* Custom Capacitor / Swift wrapper to bridge `createPDF` and present `UIActivityViewController` with the generated temporary file URL.
   - *Verification Status:* Proposed architectural design; unverified on physical hardware.
6. **Fallback Mode (Open Product Decision — All Platforms):** Secondary on-demand image-based raster PDF download (`html2canvas` + `jsPDF`) with prominent user disclosure that text is non-searchable. *Status:* Marked as an open product decision pending stakeholder review and approval.

#### `FR-EXP-004` [MUST]: Export Lifecycle, Error Recovery & Retry Behavior (DEC-008 Option A)
1. **Compilation Progress & Timeout:** When compiling a multi-page vector PDF, the UI MUST display a non-blocking modal progress indicator. If compilation exceeds 10 seconds, provide an explicit retry or abort option with no memory leakage.
2. **Cancellation Resilience:** Dismissing the native print dialog or OS share sheet MUST restore the document workspace cleanly with zero loss of edits or document corruption.
3. **Failed Export Notification:** If vector PDF generation fails due to memory exhaustion, font shaping failure, or unhandled exceptions, the application MUST display an informative error modal with diagnostic details and an option to retry or export via fallback mode.

#### `FR-EXP-002` [MUST]: Academic Paged-Media Layout & Page-Break Discipline
Exported PDFs MUST conform to standard academic formatting:
1. Standard paper sizing: Default A4 ($210 \times 297$ mm) with user toggle for US Letter ($8.5 \times 11$ in).
2. Margins: Uniform 18 mm across all four edges via CSS `@page { size: A4 portrait; margin: 18mm; }` (DEC-002 / DEC-010).
3. Page break controls: Print CSS MUST enforce `break-after: avoid` on `h1`–`h4` headings, and `break-inside: avoid` on code blocks, tables, and display math blocks to reduce awkward splits.
4. Header/Footer: Neutral product label (`StudyPDF • Client-side document`), standard `Page X of Y` running footer for multipage documents, and `Page 1 of 1` for single-page documents (DEC-010). Creator colophon is strictly default off and opt-in only.

#### `FR-EXP-003` [MUST]: Multilingual & Bengali Typography Requirements
The export rendering pipeline MUST correctly shape complex Indic scripts:
1. HarfBuzz ligature assembly for Bengali conjuncts (যুক্তবর্ণ: ক্ষ, জ্ঞ, ঙ্ক, ঙ্গ, ত্ত, ক্ত, ইত্যাদি).
2. Proper pre-base vowel sign reordering (ই-কার, এ-কার, ঐ-কার).
3. Elimination of missing glyph boxes, untranslated question marks, or broken dotted circle (◌) rendering.

---

### 4.5 Persistence, Schemas & Storage Adapters (`FR-STO`)

#### `FR-STO-001` [MUST]: Decoupled Universal Storage Abstraction
All storage interactions MUST use the **canonical `CrossPlatformStorageAdapter` contract** defined as the sole authoritative contract in `DATA_MODEL_AND_PERSISTENCE.md`, Section 3. That contract is normative for queue ingress/recovery, raw capture access, document CRUD, Study Notes persistence, collections/tags, attachments, search, and backup/restore. This SRS intentionally does not maintain a second, independently editable copy of the interface; changes to the contract require updating the normative data-model specification and its cross-document validation checklist.

#### `FR-STO-002` [MUST]: Platform Persistence Implementations
1. **Web:** Native IndexedDB adapter with Memory fallback (satisfying existing `REQ-STO-01` through `REQ-STO-05`).
2. **Desktop (Tauri 2):** SQLite database managed via `tauri-plugin-sql` or embedded SQLite file in app-data directory.
3. **Mobile (Capacitor):** SQLite database managed via `@capacitor-community/sqlite` or native filesystem SQLite store.

#### `FR-STO-003` [MUST]: Backup, Import & Schema Migration
1. The system MUST allow exporting all committed captures, documents, Study Notes, collections, tags, and referenced attachments into a portable `.studypdf` archive; incomplete/pending capture queue entries and temporary staging files MUST NOT be exported (standard ZIP containing `database.json` and `/attachments` directory).
2. The system MUST support restoring from a `.studypdf` backup file with conflict resolution (merge or replace).
3. Schema upgrades MUST be executed sequentially using versioned migration scripts ($v1 \rightarrow v2 \rightarrow v3$) with automatic transaction rollback upon failure.

#### `FR-STO-004` [MUST]: Storage & Queue Diagnostics (DEC-008 Option A)
1. The application Settings view MUST provide an accessible storage diagnostics panel displaying: total database size, count of stored notes, sandboxed attachment storage usage, and pending/processing queue size.
2. If storage usage exceeds a configurable warning threshold (default: 80% quota on web / 500 MB on native), or if the queue contains failed retryable items, the UI MUST display a clear warning indicator with options to review storage or export a backup.

---

## 5. Platform-Specific Requirements

### 5.1 Android Native Integration (`PLAT-AND`)

#### `PLAT-AND-001` [MUST]: Inbound Share Target (`ACTION_SEND`)
The Android application MUST declare an `<intent-filter>` in `AndroidManifest.xml` targeting `android.intent.action.SEND` for the supported MIME types and shared URI payloads. Do not use a broad `*/*` filter without checking the actual MIME type, size, and file content against the explicit allowlist. When triggered, the receiving Activity MUST parse the intent extras (`Intent.EXTRA_TEXT`, `Intent.EXTRA_STREAM`), persist the payload to the queue, display a quick confirmation toast, and finish without leaving an orphan task window.

#### `PLAT-AND-002` [MAY]: Context Menu Text Selection Activity (`ACTION_PROCESS_TEXT`)
The Android application MAY declare an `<intent-filter>` for `android.intent.action.PROCESS_TEXT` with `android:mimeType="text/plain"` as an optional secondary capture mechanism (subject to formal stakeholder ratification of DEC-003):
1. When text is highlighted in any supporting browser or native application, "StudyPDF" appears in the system text context menu.
2. Because Android dispatches `PROCESS_TEXT` intents to an Activity component, the system cannot guarantee that the application process or an Activity instance is never created; rather, the processing Activity MUST be configured as a lightweight, no-display, or translucent Activity (`android:theme="@android:style/Theme.NoDisplay"` or `Theme.Translucent.NoTitleBar`).
3. The Activity MUST immediately extract the highlighted snippet from `Intent.EXTRA_PROCESS_TEXT`, write the entry to the local persistence queue with `route: 'mobile_text_selection'` (displayed with UI badge "Selection"), show a brief confirmation toast or visual acknowledgement, and call `finish()` immediately without rendering the main application workspace or distracting the user.
4. *Architectural Status:* Optional capability pending approval of DEC-003. Standard Share Sheet capture (`FR-CAP-001` / `PLAT-AND-001`) remains the complete, primary capture mechanism if this optional feature is unapproved or unsupported.

#### `PLAT-AND-003` [MUST]: Android Back Navigation & Edge-to-Edge Display
The application MUST support Android 14+ predictive back gestures and edge-to-edge drawing, properly observing system window insets for status bars and navigation gestures (`WindowInsetsCompat`).

---

### 5.2 iOS / iPadOS Native Integration (`PLAT-IOS`)

#### `PLAT-IOS-001` [MUST]: Native iOS Share Extension Architecture & Accessibility
The iOS product MUST include a native **Share Extension** target (`com.studypdf.app.share-extension`):
1. The extension MUST declare activation rules in its `Info.plist` supporting `public.plain-text`, `public.url`, and `public.file-url`.
2. The extension UI MUST be implemented using native iOS view technologies (a compact `UIViewController` or SwiftUI view), rather than embedding a heavy webview instance.
3. Extension accessibility MUST be implemented using native iOS accessibility APIs (`accessibilityLabel`, `accessibilityHint`, `accessibilityTraits`), distinct from webview ARIA attributes.
4. Extension memory use MUST be measured on representative physical devices. A provisional 40–60 MB working budget MAY guide early engineering experiments only; it is not an Apple-published hard limit or guarantee and MUST be adjusted based on measured memory and termination evidence.

#### `PLAT-IOS-002` [MUST]: Durable App Group Data Handoff & Background Queuing
1. The Share Extension and the main application container MUST share an authorized App Group identifier (illustrative: `group.com.studypdf.app`, requiring paid Apple Developer Program enrollment and custom provisioning profile entitlements).
2. The Share Extension MUST write incoming payloads as atomic JSON files (`<uuid>.json`) directly into the App Group's shared container queue directory (`containerURL(forSecurityApplicationGroupIdentifier:)/queue/`) for persistent handoff to the primary SQLite database.
3. Upon completing the write, the extension calls `extensionContext?.completeRequest(returningItems: nil)` to immediately dismiss the system share sheet. Because dismissing the extension terminates its process, the extension cannot display a post-dismissal in-app toast from the dismissed extension process; confirmation is provided by the native extension UI before dismissal.
4. Each App Group JSON file MUST retain the same stable `queueId` generated by the extension. When the main application is foregrounded, it imports pending items into primary SQLite using the same queue-idempotency transaction specified in `DATA_MODEL_AND_PERSISTENCE.md`; the JSON file is unlinked only after commit. A crash after commit but before unlink MUST be safe to retry without a duplicate capture.

---

### 5.3 Windows Desktop Native Integration (`PLAT-WIN`)

#### `PLAT-WIN-001` [MUST]: Global Background Shortcut
The Windows 10/11 desktop application MUST support a user-configurable system-wide keyboard shortcut (Default: `Ctrl+Shift+S`) registered via `@tauri-apps/plugin-global-shortcut`. When pressed while any external application has focus, StudyPDF MUST display the Quick Capture palette.

#### `PLAT-WIN-002` [MUST]: Compact Floating Capture Window & Explicit Clipboard Ingestion
1. The Quick Capture palette MUST be a dedicated lightweight window with `decorations: false`, `alwaysOnTop: true`, centered on the active display.
2. In response to the explicit user shortcut trigger, the window inspects the system clipboard (via `@tauri-apps/plugin-clipboard-manager`). Passive or continuous background clipboard polling without an explicit user trigger is strictly prohibited.
3. If valid text is detected, the window displays a truncated preview with a single "Save Note" action (`Enter`) and "Cancel" (`Esc`).
4. Pressing `Enter` saves the document into the local database and immediately hides the window.

#### `PLAT-WIN-003` [SHOULD]: System Tray Integration
The Windows desktop application SHOULD support running in the background with an accessible system tray icon, providing quick access to: "Quick Capture", "Open Full Workspace", "Recent Notes", and "Quit".

#### `PLAT-WIN-004` [MUST]: Adaptive Three-Pane Desktop Workspace (DEC-001 Option B)
1. On wide displays (viewport width $\ge 1280$ px), the desktop application MUST provide an adaptive three-pane workspace comprising:
   - **Pane 1 (Navigation Sidebar - 240px):** Instant search trigger (`/`), Inbox triage queue, Collections, Tags, and Settings.
   - **Pane 2 (Document List - 320px):** Active collection/tag document cards, selection state, multi-select actions, and sort controls.
   - **Pane 3 (Document Workspace - Flexible):** Live editable Markdown editor, A4 sheet preview, mode switcher, and export controls.
2. The interface MUST support a collapsible/focused editor view that hides the middle document list (Pane 2) to provide a distraction-free writing environment when desired by the user.
3. Detailed breakpoint thresholds, animation transitions, and responsive reflow behavior below 1280 px remain open design items to be finalized during visual design review.

---

## 6. Non-Functional Requirements

### 6.1 Security & Privacy (`NFR-SEC`)

#### `NFR-SEC-001` [MUST]: Offline-First Operation
1. **Desktop & Mobile Native:** Core capture, normalization, study note heuristic extraction, preview rendering, and PDF generation MUST operate with 100% functionality on an air-gapped device with all network interfaces disabled, as all application bundles, rendering styles, and fonts are distributed locally within the installation package.
2. **Web Application:** Initial delivery requires an active HTTP/HTTPS connection to load application assets, or an installed Progressive Web App (PWA) service worker cache. Once loaded or cached, all document processing, note generation, preview rendering, and browser print-to-PDF MUST operate entirely offline without network access.

#### `NFR-SEC-002` [MUST]: Zero Automatic Telemetry & Privacy-by-Design Diagnostic Logging
1. Zero analytics SDKs, telemetry, crash-reporting daemons, or tracking pixels shall be bundled in the application.
2. In-app diagnostic logging MUST implement privacy by design: loggers MUST ONLY accept structured diagnostic event objects from an immutable allowlist (event name, platform, route, category, numerical metrics, structured error code). Raw captured text, conversation prompts, user notes, URLs, or file paths MUST NEVER be accepted or logged by any diagnostic function.

#### `NFR-SEC-003` [MUST]: Strict HTML, MathML & Style Hook Sanitization
1. All parsed Markdown and imported HTML MUST pass through strict DOMPurify sanitization.
2. The sanitizer MUST explicitly permit safe MathML elements required by KaTeX formula rendering (`math`, `semantics`, `annotation`, `mrow`, `mi`, `mo`, `mn`, `msup`, `msub`, `msubsup`, `mfrac`, `msqrt`, `mroot`, `mtable`, `mtr`, `mtd`, `mtext`, `mspace`, `mpadded`, `mover`, `munder`, `munderover`) via `USE_PROFILES: { html: true, mathMl: true, svg: true }`.
3. Inline `style` attributes MUST be validated using DOMPurify's official `uponSanitizeAttribute` hook to enforce a strict allowlist of safe CSS layout properties (`vertical-align`, `width`, `height`, `min-width`, `max-width`, `margin-left`, `margin-right`, `border-top-width`, `border-bottom-width`, `display`). CSS properties `position`, `top`, `bottom`, `left`, `right`, and `z-index` are strictly excluded, preventing full-screen overlay attacks. Values containing `url(`, `expression(`, `@import`, `-moz-binding`, or invalid characters are stripped.
4. Script execution (`<script>`), active frame embedding (`<iframe>`, `<object>`, `<embed>`), inline executable event handlers (`onload`, `onerror`, `onclick`), and unsafe URI protocols (anything other than `http:`, `https:`, `mailto:`, and relative anchors) MUST be stripped.
5. *Verification Boundary:* The 53 passing automated unit tests validate the existing web baseline sanitizer. This revised hook, strict CSS property restriction, and profile configuration represents an unverified prototype.

---

### 6.2 Accessibility (`NFR-ACC`)

#### `NFR-ACC-001` [MUST]: WCAG 2.2 AA Color Contrast Compliance
1. Normal text ($< 18$pt / $< 14$pt bold) MUST maintain a minimum contrast ratio of **4.5:1** against its backing surface. In Dark Mode, the muted text token is `#94A3B8` (achieving 6.92:1 on `#111827` and 7.48:1 on `#0B0F17`).
2. Large text ($\ge 18$pt / $\ge 14$pt bold) and user interface components (borders, active tabs, buttons) MUST maintain a minimum contrast ratio of **3.0:1** (WCAG 2.2 SC 1.4.11).
3. All interactive states (focus, hover, active) MUST be distinguishable by means other than color alone (WCAG 2.2 SC 1.4.1).

#### `NFR-ACC-002` [MUST]: Touch Target Sizing
1. On Android: Interactive touch targets MUST be at least $48 \times 48$ dp.
2. On iOS: Interactive touch targets MUST be at least $44 \times 44$ pt.
3. On Web/Desktop: Interactive targets MUST satisfy WCAG 2.2 Success Criterion 2.5.8 (Target Size Minimum: $24 \times 24$ CSS px).

#### `NFR-ACC-003` [MUST]: Keyboard Navigation & Focus Appearance
1. Every interactive element MUST be focusable and operable via standard keyboard (`Tab`, `Shift+Tab`, `Enter`, `Space`, arrow keys) satisfying WCAG 2.2 SC 2.1.1.
2. Focus indicators MUST display a prominent 2px solid ring with a minimum 2px offset, satisfying WCAG 2.2 SC 2.4.7 (Focus Visible) and SC 2.4.13 (Focus Appearance).
3. Modal dialogs MUST trap focus and ensure focus is not obscured (WCAG 2.2 SC 2.4.11, SC 2.4.12).

#### `NFR-ACC-004` [MUST]: Screen Reader Semantics & Platform-Specific Accessibility APIs
1. On Web and WebViews: Custom controls MUST provide appropriate ARIA roles (`role="tab"`, `aria-selected`, `aria-expanded`, `aria-modal="true"`) and meaningful `aria-label` descriptions for icon-only buttons (WCAG 2.2 SC 4.1.2).
2. On Native Mobile Views (e.g. iOS Share Extension): Native views MUST declare accessibility properties via platform-native APIs (`UIAccessibility`, `accessibilityLabel`), distinct from webview DOM ARIA attributes.

#### `NFR-ACC-005` [MUST]: User-Switchable Dual Theme System & Paper Isolation (DEC-007 Option A)
1. The application MUST provide a complete user-switchable theme system supporting both **Light** and **Dark** modes across Web, Desktop, and Mobile in v1.0.
2. **Document-Paper Isolation:** The application chrome/shell (navigation, toolbars, sidebars, settings) MUST follow the active user-selected theme, while the academic document canvas (`.document-sheet`) strictly remains standard white paper (`#FFFFFF`) with dark academic typography (`#0F172A` / `#1E293B`) in both themes.
3. Both theme modes MUST satisfy WCAG 2.2 Level AA contrast requirements (normal text $\ge 4.5:1$, non-text UI components $\ge 3.0:1$) as mathematically specified in `DESIGN_SYSTEM.md`.
4. The user interface MUST provide an accessible appearance selector in Settings. Default theme selection behavior (system auto-detection vs default theme) and preference persistence mechanisms remain open design details to be finalized before handoff.

---

### 6.3 Performance & Reliability (`NFR-PERF`, `NFR-REL`)

#### `NFR-PERF-001` [MUST]: Provisional Performance Engineering Budgets
The following targets represent provisional internal engineering benchmarks subject to empirical verification on physical target hardware:

| Metric | Platform | Provisional Budget Target | Verification Method |
| :--- | :--- | :--- | :--- |
| **Share Sheet Dismissal** | Android / iOS | $\le 1500$ ms | System timer from share trigger to dismissal |
| **Quick Capture Window Open** | Windows Desktop | $\le 250$ ms | Shortcut press to window display |
| **Cold Start to Interactive** | Mobile | $\le 1800$ ms | App launch to interactive Inbox |
| **Markdown Parse & Render** | All (50KB doc) | $\le 150$ ms | Benchmark script execution time |
| **Full-Text Search Response** | All (500 docs) | $\le 100$ ms | FTS query completion time |
| **Vector PDF Export Generation**| Desktop / Web | $\le 2000$ ms | Export click to print dialog / file save |

#### `NFR-REL-001` [MUST]: Interrupted Save Resilience
If the application process is terminated mid-capture or during an active write:
1. SQLite transactions MUST automatically rollback incomplete writes, maintaining database ACID integrity.
2. Draft edits in the workspace MUST be auto-saved periodically to local storage, preventing data loss on abrupt process termination.

---

## 7. Requirement Traceability Matrix

The following matrix maps all 42 cross-platform requirements to their corresponding acceptance test cases:

| Requirement ID | Category | Priority | Acceptance Test Reference | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| `FR-CAP-001` | Ingestion | **MUST** | `TC-CAP-01`: Multi-Route Inbound Capture | Manual & Automated Intent / Shortcut Tests |
| `FR-CAP-002` | Ingestion | **MUST** | `TC-CAP-02`: Raw Content & Categorization | Unit Test on Ingestion Pipeline |
| `FR-CAP-003` | Ingestion | **MUST** | `TC-CAP-03`: Link-Only Handling & Inline Warning | Live Test sharing URL from Chrome/Safari |
| `FR-CAP-004` | Ingestion | **MUST** | `TC-CAP-04`: Cold-Start Queuing Delivery | Simulated Cold Process Launch with Intent |
| `FR-CAP-005` | Ingestion | **MUST** | `TC-CAP-05`: Deduplication & Idempotency | Queue ID deduplication test fixture |
| `FR-CAP-006` | Ingestion | **MUST** | `TC-CAP-06`: Background Toast & Dismissal | Timing check from share tap to dismissal |
| `FR-CAP-007` | Ingestion | **SHOULD** | `TC-CAP-07`: File & Image Attachment Handling | File sandbox copying & cleanup test |
| `FR-INB-001` | Inbox | **MUST** | `TC-INB-01`: Inbox Triage Lifecycle | UI Integration Test on status transitions |
| `FR-INB-002` | Inbox | **MUST** | `TC-INB-02`: Library & Flat Collection Organization | Collection & tag management test suite |
| `FR-INB-003` | Inbox | **MUST** | `TC-INB-03`: Local Full-Text Search (FTS) | Benchmark search on 500 notes with Bengali |
| `FR-INB-004` | Inbox | **MUST** | `TC-INB-04`: Granular Deletion & Scoped Purge | Storage inspection after scoped purge |
| `FR-INB-005` | Inbox | **MUST** | `TC-INB-05`: Empty and First-Run Informational States | UI audit of empty library, search, and trash |
| `FR-DOC-001` | Processing | **MUST** | `TC-DOC-01`: Dual-Mode Markdown & Math | Existing 53 Automated Tests (`npm test`) |
| `FR-DOC-002` | Processing | **MUST** | `TC-DOC-02`: Verbatim Source Preservation | Character-by-character archive diff test |
| `FR-DOC-003` | Processing | **MUST** | `TC-DOC-03`: Pre-Export Editable Review | Editor interaction & reset test |
| `FR-EXP-001` | PDF Export | **MUST** | `TC-EXP-01`: Differentiated PDF Export | Vector PDF audit across platforms |
| `FR-EXP-002` | PDF Export | **MUST** | `TC-EXP-02`: Academic Paged-Media Layout | Print CSS margin & page-break test |
| `FR-EXP-003` | PDF Export | **MUST** | `TC-EXP-03`: Multilingual & Bengali Typography | Font shaping & conjunct rendering audit |
| `FR-EXP-004` | PDF Export | **MUST** | `TC-EXP-04`: Export Lifecycle, Error Recovery & Retry | Progress spinner, timeout & retry test |
| `FR-STO-001` | Storage | **MUST** | `TC-STO-01`: Universal Storage Abstraction | Storage adapter interface contract suite |
| `FR-STO-002` | Storage | **MUST** | `TC-STO-02`: Platform Persistence Implementations | Platform SQLite/IndexedDB test suite |
| `FR-STO-003` | Storage | **MUST** | `TC-STO-03`: Backup, Import & Schema Migration | ZIP archive validation & restore test |
| `FR-STO-004` | Storage | **MUST** | `TC-STO-04`: Storage & Queue Diagnostics Panel | Settings storage metrics & threshold audit |
| `PLAT-AND-001`| Android | **MUST** | `TC-AND-01`: Android ACTION_SEND Test | Android emulator share sheet intent |
| `PLAT-AND-002`| Android | **MAY** | `TC-AND-02`: Android ACTION_PROCESS_TEXT Test | Context menu text selection fixture |
| `PLAT-AND-003`| Android | **MUST** | `TC-AND-03`: Android Predictive Back & Insets | System gesture & insets verification |
| `PLAT-IOS-001` | iOS | **MUST** | `TC-IOS-01`: iOS Share Extension & Accessibility| Xcode Simulator share sheet & UIAccessibility |
| `PLAT-IOS-002` | iOS | **MUST** | `TC-IOS-02`: App Group Durable Handoff | Container file write and import test |
| `PLAT-WIN-001` | Windows | **MUST** | `TC-WIN-01`: Global Shortcut Capture | Tauri desktop shortcut trigger fixture |
| `PLAT-WIN-002` | Windows | **MUST** | `TC-WIN-02`: Quick Capture Window Flow | Floating window display and clipboard save |
| `PLAT-WIN-003` | Windows | **SHOULD** | `TC-WIN-03`: System Tray Integration | Tray icon interaction & menu tests |
| `PLAT-WIN-004` | Windows | **MUST** | `TC-WIN-04`: Adaptive Three-Pane Desktop Workspace | 1280px+ layout and focused view collapse test |
| `NFR-SEC-001` | Security | **MUST** | `TC-SEC-01`: Offline Air-Gapped Operation | Network-disabled conversion & export |
| `NFR-SEC-002` | Security | **MUST** | `TC-SEC-02`: Zero Telemetry & Privacy Redaction | Log inspection & network packet capture |
| `NFR-SEC-003` | Security | **MUST** | `TC-SEC-03`: HTML & MathML Sanitization | XSS injection & KaTeX MathML test suite |
| `NFR-ACC-001` | Accessibility | **MUST** | `TC-ACC-01`: WCAG Contrast Verification | Automated color contrast audit script |
| `NFR-ACC-002` | Accessibility | **MUST** | `TC-ACC-02`: Touch Target Size Verification | Mobile UI inspection across screen densities|
| `NFR-ACC-003` | Accessibility | **MUST** | `TC-ACC-03`: Keyboard Navigation & Focus Appearance | Tab navigation & 2px focus ring audit |
| `NFR-ACC-004` | Accessibility | **MUST** | `TC-ACC-04`: Screen Reader Semantics & ARIA | Screen reader audit & ARIA/native check |
| `NFR-ACC-005` | Accessibility | **MUST** | `TC-ACC-05`: User-Switchable Dual Theme & Paper Isolation | Theme toggle & white paper WYSIWYG audit |
| `NFR-PERF-001` | Performance | **MUST** | `TC-PERF-01`: Performance Benchmark Verification | Automated benchmark timer test suite |
| `NFR-REL-001` | Reliability | **MUST** | `TC-REL-01`: Interrupted Save & ACID Resilience | Crash simulation & transaction rollback |

---

## 8. Open Decisions & Baseline Boundaries

### 8.1 Cross-Document Normative Invariants

The following constraints apply throughout all draft documents and acceptance tests: (1) `CaptureRoute` includes `file_import`; (2) accepted attachments consistently include `.webp` / `image/webp`; (3) iOS App Group JSON preserves the same stable `queueId` until SQLite commit and is unlinked only after commit; (4) the sole canonical storage contract is defined in `DATA_MODEL_AND_PERSISTENCE.md` Section 3; (5) every SQLite connection enables and verifies foreign-key enforcement; (6) extension memory values are provisional internal budgets, never fixed Apple limits; and (7) the Inbox combines unmaterialized captures and documents with status `inbox`, with at most one materialized document per capture; and (8) native share, queue, SQLite, and native PDF behaviors remain unverified until their acceptance tests are executed.

### 8.2 Open Architecture Decisions (ARCH-DEC)

> [!IMPORTANT]
> **Identifier Disambiguation Notice:**  
> The decisions below represent technical **Architecture Decisions (`ARCH-DEC-001` through `ARCH-DEC-008`)**, distinct from the **Product/Design Decisions (`DES-DEC-001` through `DES-DEC-008`)** recorded in [`docs/DESIGN_DECISION_LOG.md`](file:///d:/Code/Node/study-pdf/docs/DESIGN_DECISION_LOG.md). Recording a product/design decision (e.g. `DES-DEC-001` desktop three-pane layout) does **NOT** resolve or approve the technical architecture framework strategy (`ARCH-DEC-001`), which remains open and pending separate technical evaluation and stakeholder approval.

The following critical architecture decisions remain **OPEN** and require explicit stakeholder review before implementation is authorized:

1. **Framework Strategy Decision (ARCH-DEC-001):**
   - *Option A:* Tauri v2 for Desktop + Tauri v2 Mobile.
   - *Option B:* Tauri v2 for Desktop + Capacitor for Mobile with shared React domain. *(Leading Candidate)*
   - *Option C:* Progressive Web App (PWA) First.
2. **Mobile Inbound Share Target (ARCH-DEC-002):**
   - Evaluation of `capacitor-share-target` vs. custom native Swift/Kotlin targets vs. `tauri-plugin-mobile-sharetarget`, with App Group provisioning prerequisites.
3. **Android Selected Text Ingestion (ARCH-DEC-003):**
   - Authorization of `ACTION_PROCESS_TEXT` intent filter for direct text menu capture without launching full UI.
4. **Desktop Global Capture Shortcut (ARCH-DEC-004):**
   - Configurable global shortcut (`Ctrl+Shift+S` proposed default) vs. in-app-only hotkey listeners.
5. **Desktop Clipboard Access (ARCH-DEC-005):**
   - Authorization of explicit user-triggered shortcut clipboard reading vs. prohibition of passive background clipboard polling.
6. **Cross-Platform PDF Export Pipeline & Raster Fallback (ARCH-DEC-006):**
   - Ratification of platform-specific vector PDF pipelines (WebView2 COM on Windows, WebKit on macOS, PrintDocumentAdapter on Android, UIPrintInteractionController on iOS) and decision on whether to support raster fallback (`html2canvas` + `jsPDF`).
7. **Database Technology Selection & Persistence Engine (ARCH-DEC-007):**
   - Evaluation of SQLite (`@capacitor-community/sqlite` and `tauri-plugin-sql`) vs. maintaining IndexedDB across all platforms with a native storage bridge.
8. **Windows Desktop Packaging Model (ARCH-DEC-008):**
   - Decision on standalone NSIS/MSI installer vs. Windows Store packaging (MSIX) identity requirements.

### 8.3 Baseline Document Boundaries & Conflict Reconciliation
The existing approved repository documents (`PROJECT_SPEC.md`, `SRS.md`, `ARCHITECTURE_DECISION.md`, and `README.md`) define the approved StudyPDF v1.0 web application baseline:
1. **Single-Document Web Scope:** The approved baseline is a single-document web application that holds one document in memory with optional `localStorage` persistence and relies on browser print-to-PDF (`window.print()`).
2. **Multi-Document Draft Scope:** The specifications in `docs/` propose a multi-document library, inbox triage system, SQLite/IndexedDB multi-entity storage model, and cross-platform native integrations.
3. **Draft Status:** These draft specifications in `docs/` do not supersede, overwrite, or invalidate the approved baseline documents. Until formally ratified and authorized by stakeholders, they remain strictly non-normative drafts for evaluation and review.
