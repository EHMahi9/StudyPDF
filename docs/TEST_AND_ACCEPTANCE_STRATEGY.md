# StudyPDF — Cross-Platform Test & Acceptance Strategy

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Test Strategy & Acceptance Principles

This document defines the comprehensive verification protocol, synthetic test fixtures, test cases, and requirement traceability matrix for validating StudyPDF's cross-platform expansion across Windows 10/11 (Desktop), Android 14+ (Mobile), iOS 17+ (Mobile), and Web (macOS and Linux remain post-v1.0 roadmap targets).

### 1.1 Core Verification Principles
1. **Evidence-Based Verification Only:** No requirement, test case, or platform capability shall be marked as "PASSED" or "VERIFIED" unless the test has been executed on physical hardware, verified in an active browser session, or executed via validated test runners, and the actual output confirmed.
2. **Synthetic Test Fixtures (Privacy Discipline):** All test fixtures MUST use synthetic, reproducible academic prompts and answers (computer science, biology, mathematics, Bengali linguistics). Real personal conversations or proprietary text MUST NEVER be checked into the repository, embedded in test runners, or printed to diagnostic logs.
3. **Statistical Repetition Gate:** For the initial cross-platform prototype, every core capture and persistence test case MUST be executed for **at least 10 consecutive repetitions** without failure or memory leak before being submitted for review. Note: 10 repetitions serve as an initial development gate and do not constitute sufficient proof of enterprise production reliability.

### 1.2 Boundary Notice: Web Application Baseline vs. Proposed Native Integrations
> [!IMPORTANT]
> **Strict Evidentiary Boundary:**
> - The previously reported **53 passing automated unit tests** (`npm test -- --run`) in `src/`—not re-run during this documentation-only corrective review—validate **only** the single-document web application baseline: text normalization, copy artifact stripping, CommonMark/GFM parsing, DOMPurify HTML/KaTeX sanitization, deterministic Study Notes rule-based heuristics, and Web storage adapters.
> - **They do NOT validate or prove native Android Intents (`ACTION_SEND`, `ACTION_PROCESS_TEXT`), native iOS Share Extensions, Apple App Groups, Tauri desktop global shortcuts, embedded SQLite database engines, or native direct-to-file PDF export (WebView2 COM / WebKit createPDF).**
> - All native platform export pathways, background Share Extension behaviors, provisional performance targets, and provisional memory budgets remain **UNVERIFIED PROTOTYPES** until physically compiled, executed, and benchmarked on target hardware.

---

## 2. Master Requirement Traceability Matrix

Every requirement from the Cross-Platform SRS (`docs/CROSS_PLATFORM_SRS.md`) is mapped to an unambiguous test specification below (42 total requirements). Current verification status distinguishes verified web baseline capabilities from unverified native prototypes:

| Requirement ID | Requirement Description | Priority | Test Case ID | Test Methodology | Verification Tool / Environment | Baseline / Prototype Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`FR-CAP-001`** | Multi-Route Inbound Capture | **MUST** | `TC-CAP-01` | Integration / Manual | Android Emulator, iOS Simulator, Windows 11 Desktop | **Unverified Prototype** |
| **`FR-CAP-002`** | Raw Content & Categorization | **MUST** | `TC-CAP-02` | Split unit + native integration | Web normalizer tests; native capture-category/queue tests | **Web normalization verified in baseline; Category D queue behavior unverified** |
| **`FR-CAP-003`** | Link-Only Warning & Handling | **MUST** | `TC-CAP-03` | Integration | Mobile Share Sheet with URL payload | **Unverified Prototype** |
| **`FR-CAP-004`** | Cold-Start Queuing & Resilient Ingestion | **MUST** | `TC-CAP-04` | Native Simulation | Android adb kill + share intent launch | **Unverified Prototype** |
| **`FR-CAP-005`** | Inbound Deduplication & Idempotency | **MUST** | `TC-CAP-05` | Automated Unit | Internal queue retry idempotency & non-destructive duplicate test | **Unverified Prototype** |
| **`FR-CAP-006`** | Background Toast & Dismissal | **MUST** | `TC-CAP-06` | Timing Audit | Native system timing (provisional test budget $\le 1500$ ms) | **Unverified Prototype** |
| **`FR-CAP-007`** | File & Image Attachment Handling | **SHOULD** | `TC-CAP-07` | Storage Test | Temporary URI sandbox copying & unlinking verification | **Unverified Prototype** |
| **`FR-INB-001`** | Inbox Triage Workspace | **MUST** | `TC-INB-01` | Component Test | Vitest + React Testing Library | **Unverified Prototype** |
| **`FR-INB-002`** | Library & Flat Collection Organization | **MUST** | `TC-INB-02` | Integration | SQLite / IndexedDB flat collection & tag filtering test | **Unverified Prototype** |
| **`FR-INB-003`** | Local Full-Text Search (FTS) | **MUST** | `TC-INB-03` | Benchmark Script | 500-doc synthetic FTS benchmark with Bengali script validation | **Unverified Prototype** |
| **`FR-INB-004`** | Granular Deletion & Scoped Purge | **MUST** | `TC-INB-04` | Storage Audit | Scoped IndexedDB (`StudyPDF_DB`), `studypdf_*` keys & SQLite purge | **Unverified Prototype** |
| **`FR-INB-005`** | Empty & First-Run States (DEC-008) | **MUST** | `TC-INB-05` | GUI / Component Test | Mount Inbox with zero records; inspect guidance card | **Unverified Prototype** |
| **`FR-DOC-001`** | Universal Engine Integration | **MUST** | `TC-DOC-01` | Automated Unit | Prior `npm test -- --run` baseline result; rerun required for current checkout | **Previously reported Web Baseline; not re-run in corrective review** |
| **`FR-DOC-002`** | Verbatim Source Details Block | **MUST** | `TC-DOC-02` | Automated Unit | Character-by-character archive diff test | **Previously reported Web Baseline; not re-run in corrective review** |
| **`FR-DOC-003`** | Pre-Export Editable Review | **MUST** | `TC-DOC-03` | Component Test | State transition & reset to generated verification | **Previously reported Web Baseline; not re-run in corrective review** |
| **`FR-EXP-001`** | Platform-Specific PDF Export (DEC-005) | **MUST** | `TC-EXP-01` | Platform Integration / File Audit | Prior Chromium Web Print report; Windows WebView2 and iOS WebKit unverified; Android share sheet gap | **Historical web baseline report only; native export unverified; Android spike required** |
| **`FR-EXP-002`** | Academic Paged-Media Layout | **MUST** | `TC-EXP-02` | Visual Regression | Multi-page boundary inspection in PDF viewer | **Previously reported Chromium/Win11 baseline; not re-run in corrective review** |
| **`FR-EXP-003`** | Bengali Typography Requirements | **MUST** | `TC-EXP-03` | Visual & Font Test | HarfBuzz ligature check in Adobe Acrobat / Chrome | **Unverified Prototype** |
| **`FR-EXP-004`** | Export Lifecycle, Error Recovery & Retry (DEC-008) | **MUST** | `TC-EXP-04` | Fault Injection | Timeout & vector engine failure simulation; retry sheet verification | **Unverified Prototype** |
| **`FR-STO-001`** | Universal Storage Abstraction | **MUST** | `TC-STO-01` | Contract Test | Universal Storage Interface mock suite | **Unverified Prototype** |
| **`FR-STO-002`** | Platform Persistence Implementations | **MUST** | `TC-STO-02` | Integration | Platform SQLite and IndexedDB CRUD test suites | **IndexedDB Baseline Verified; SQLite Unverified** |
| **`FR-STO-003`** | Backup Export & Restore | **MUST** | `TC-STO-03` | Archive Audit | ZIP archive extraction, validation, & conflict resolution test | **Unverified Prototype** |
| **`FR-STO-004`** | Storage & Queue Diagnostics Panel (DEC-008) | **MUST** | `TC-STO-04` | Storage Audit / UI Test | Diagnostic count inspection; destructive reset confirmation | **Unverified Prototype** |
| **`PLAT-AND-001`**| Android `ACTION_SEND` | **MUST** | `TC-AND-01` | Intent Test | `adb shell am start -a android.intent.action.SEND` | **Unverified Prototype** |
| **`PLAT-AND-002`**| Android `ACTION_PROCESS_TEXT` Activity | **MAY** | `TC-AND-02` | Context Menu Test | Text selection menu trigger in mobile browser | **Unverified Prototype (Optional Pending DEC-003)** |
| **`PLAT-AND-003`**| Android Predictive Back & Insets | **MUST** | `TC-AND-03` | System Gesture | Android 14+ predictive back & `WindowInsetsCompat` audit | **Unverified Prototype** |
| **`PLAT-IOS-001`**| iOS Share Extension & Native Accessibility | **MUST** | `TC-IOS-01` | Xcode Test | iOS Simulator Share Sheet (measure resident memory against provisional 40–60 MB internal budget; not an OS limit) | **Unverified Prototype** |
| **`PLAT-IOS-002`**| iOS App Group Durable Handoff | **MUST** | `TC-IOS-02` | Container Audit | App Group directory write & completeRequest dismissal | **Unverified Prototype** |
| **`PLAT-WIN-001`**| Windows Desktop Global Shortcut | **MUST** | `TC-WIN-01` | Native Event Test | Configurable hotkey (default `Ctrl+Shift+S`) external focus | **Unverified Prototype** |
| **`PLAT-WIN-002`**| Floating Quick Capture Window | **MUST** | `TC-WIN-02` | GUI Test | Frameless window display, explicit clipboard read, Enter/Esc | **Unverified Prototype** |
| **`PLAT-WIN-003`**| Windows System Tray Integration | **SHOULD** | `TC-WIN-03` | GUI Test | Tray icon click, context menu items, and background minimize | **Unverified Prototype** |
| **`PLAT-WIN-004`**| Adaptive Three-Pane Desktop Workspace (DEC-001) | **MUST** | `TC-WIN-04` | Viewport Audit | Multi-pane display ($\ge 1280$ px) & focused collapse ($< 1280$ px / `Ctrl+\`) | **Unverified Prototype** |
| **`NFR-SEC-001`**| Complete Offline Air-Gap | **MUST** | `TC-SEC-01` | Network Audit | Full lifecycle test with airplane mode / network disabled | **Verified for Web Asset Cache; Native Unverified** |
| **`NFR-SEC-002`**| Zero Telemetry & Privacy Redaction | **MUST** | `TC-SEC-02` | Network / Log Audit | Packet capture inspection & diagnostic log string search | **Unverified Prototype (Canary Suite Planned)** |
| **`NFR-SEC-003`**| Strict HTML & MathML Sanitization | **MUST** | `TC-SEC-03` | Automated Unit | XSS injection vector test + KaTeX MathML preservation | **Web Baseline Verified; Hook & Layout CSS Prototype** |
| **`NFR-ACC-001`**| WCAG 2.2 AA Color Contrast | **MUST** | `TC-ACC-01` | Automated Script | Relative luminance contrast evaluation script | **Calculations Verified; Live Theme Audit Pending** |
| **`NFR-ACC-002`**| Mobile Touch Target Sizing | **MUST** | `TC-ACC-02` | Layout Audit | Android $48 \times 48$ dp / iOS $44 \times 44$ pt / Desktop 24px | **Unverified Prototype** |
| **`NFR-ACC-003`**| Keyboard Navigation & Focus Appearance | **MUST** | `TC-ACC-03` | Keyboard Audit | Tab cycle navigation & 2px focus ring indicator check | **Web Baseline Verified; Native Unverified** |
| **`NFR-ACC-004`**| Screen Reader Semantics & ARIA | **MUST** | `TC-ACC-04` | Screen Reader Audit | TalkBack / VoiceOver / NVDA & web ARIA semantic check | **Web ARIA Baseline Verified; Native Unverified** |
| **`NFR-ACC-005`**| User-Switchable Dual Theme & Paper Isolation (DEC-007) | **MUST** | `TC-ACC-05` | Visual / Theme Audit | Light/Dark switch across controls; strict `#FFFFFF` paper isolation | **Unverified Prototype** |
| **`NFR-PERF-001`**| Provisional Performance Budgets | **MUST** | `TC-PERF-01` | Benchmark Suite | Automated timer benchmarks across all target platforms | **Unverified Prototype (Provisional Targets)** |
| **`NFR-REL-001`**| Interrupted Save & ACID Resilience | **MUST** | `TC-REL-01` | Crash Simulation | Mid-write SIGKILL & SQLite transaction rollback verification | **Unverified Prototype** |

---

## 3. Synthetic Test Fixtures

All testing utilizes standardized synthetic fixtures stored in the test suite:

### Fixture 1: Computer Science & Algorithmic Explanation (`CS-ALGO-01`)
- **Characteristics:** Contains H1, H2, multi-turn prompts, complex C++/Python code blocks with $> 120$-character lines, GFM comparison table (Time/Space Complexity), and inline Big-O notation ($\mathcal{O}(n \log n)$).
- **Purpose:** Verifies line wrapping without margin clipping, code block styling, and table row break-inside protection.

### Fixture 2: Multilingual Bengali-English Linguistics (`BN-LING-02`)
- **Characteristics:** Mixed English and Bengali script explaining phonetics. Contains complex conjuncts (`ক্ষ`, `জ্ঞ`, `ব্রাহ্মণ`, `বিজ্ঞান`, `আবির্ভাব`), vowel markers (`কি`, `কে`, `কৈ`), and inline formulas.
- **Purpose:** Verifies HarfBuzz OpenType shaping, baseline vertical alignment, and zero missing glyph rendering in PDF export and search indexing.

### Fixture 3: STEM Physics & LaTeX Mathematics (`PHY-MATH-03`)
- **Characteristics:** Extensive display and inline equations: Maxwell's equations, Schrödinger wave equation, square root radicals ($\sqrt{x^2+y^2}$), fraction bars, and integral limits.
- **Purpose:** Verifies KaTeX MathML / SVG DOMPurify sanitization, layout styling preservation, and 400% zoom vector sharpness in PDF.

### Fixture 4: Link-Only Inbound Share (`LINK-ONLY-04`)
- **Characteristics:** Standalone URL string: `https://chatgpt.com/share/670d-fake-test-id`.
- **Purpose:** Verifies `FR-CAP-003` exact mandatory link-only warning banner: *"Link only — the original answer text was not received."* (DEC-004 Option A).

### Fixture 5: Image & Markdown Mixed Document (`IMG-MD-05`)
- **Characteristics:** Markdown notes referencing local synthetic diagram attachments (`attachment://diagram-01.png`), accompanied by raw image file payloads.
- **Purpose:** Verifies `FR-CAP-007` sandboxed attachment copying, rendering, and deletion cleanup.

---

## 4. Detailed Test Specifications

### 4.1 Ingestion & Capture (`TC-CAP`)

#### `TC-CAP-01`: Multi-Route Inbound Capture Ingestion
- **Target:** Android Share Sheet, iOS Share Extension, Windows Global Shortcut, Web Manual Input.
- **Procedure:**
  1. Trigger inbound capture on each target platform using Fixture `CS-ALGO-01`.
  2. Inspect Inbox view.
- **Pass Criteria:** Item appears in Inbox with title derived from H1, accurate word count, and correct route badge (`Share Target`, `Global Shortcut`, `Selection`, or `Manual`).

#### `TC-CAP-02`: Raw Content & Categorization Pipeline
- **Target:** Shared categorization/normalization logic plus native queue payload serialization.
- **Procedure:**
  1. Run the existing web baseline normalizer tests using synthetic text, link-only, selected-text, and mixed Bengali/English fixtures.
  2. Separately run native adapter tests for `full_text`, `link_only`, `selected_text`, and `attachment_only` payloads, including an attachment-only payload with an empty raw-text string and a valid staged attachment.
  3. Verify the source payload is retained verbatim before normalization; classification does not silently drop input.
- **Pass Criteria:** The baseline tests pass for the behaviors they actually exercise. Native queue categories and file-only capture pass only when the native adapter test has been executed. Do not label Category D persistence “Web Baseline Verified” solely from normalizer tests.

#### `TC-CAP-03`: Link-Only Handling & Warning
- **Target:** Inbound share handler on mobile and web.
- **Procedure:**
  1. Share Fixture `LINK-ONLY-04` (bare URL) into StudyPDF.
  2. Open the captured item in Inbox.
- **Pass Criteria:** The system displays an explicit warning banner with exact mandatory wording: *"Link only — the original answer text was not received."* (DEC-004 Option A). The system does not claim the conversation text was captured.

#### `TC-CAP-04`: Cold-Start Queuing & Resilient Inbound Ingestion
- **Target:** Android and iOS native mobile shells.
- **Procedure:**
  1. Ensure StudyPDF is completely stopped (process killed: `adb shell am force-stop com.studypdf.app`).
  2. Dispatch a share intent from an external app.
  3. Verify the native receiver writes payload to durable local storage and dismisses.
  4. Launch StudyPDF from the home screen.
- **Pass Criteria:** The captured item is present in the Inbox upon startup; queue is cleanly drained into application state.

#### `TC-CAP-05`: Queue Idempotency, Transaction Boundaries & Non-Destructive Ingestion
- **Target:** `capture_queue`, `captures`, SQLite transaction handling, and iOS App Group JSON import.
- **Procedure:**
  1. Enqueue a synthetic payload under `queue_id = Q1`; call `enqueueCapture` again with the same ID and same payload hash. Assert one queue row exists and the original item is returned.
  2. Try reusing `Q1` with a different payload hash. Assert a typed conflict, no overwrite, and no additional capture.
  3. **Crash before commit:** begin the queue processing transaction, perform the capture insert and queue update, then deliberately roll back to simulate termination before commit. Assert no partial capture exists and the prior queue state remains retryable.
  4. **Crash after commit before acknowledgement:** commit the raw capture insert, `created_capture_id`, and `status = 'completed'` in one transaction; suppress the UI/system acknowledgement and retry `Q1`. Assert the exact same capture ID is returned and no second capture/document is created.
  5. **Concurrent processing:** start two processors for `Q1`. Assert `BEGIN IMMEDIATE` / transaction status re-check allows only one capture to be inserted.
  6. **iOS handoff:** import JSON item `Q2` from App Group; commit DB transaction; simulate failed file unlink and relaunch. Assert JSON still carries `Q2`, the completed queue row is reused, and no duplicate capture is created.
  7. **Deleted capture with stale iOS queue file:** delete a capture while a test copy of its App Group JSON remains. Assert the database retains a redacted completed tombstone, raw text/hash are no longer retained in that queue row, re-import returns no capture and never recreates the deleted content, then remove the stale JSON only after tombstone recognition.
  8. **Distinct external share:** send identical text twice with distinct queue IDs `Q3` and `Q4` and no OS delivery token. Assert both user-initiated share actions are retained unless the user explicitly chooses to view the existing item; payload-hash equality alone must not discard the second.
- **Pass Criteria:** One durable capture per stable non-deleted queue ID; transaction rollback leaves no partial commit; post-commit retries return the same capture; a redacted completed tombstone never resurrects deleted content; same ID/different hash is rejected; identical content under a distinct queue ID is not silently discarded. Repeat core recovery cases at least 10 consecutive times.

#### `TC-CAP-06`: Background Toast & Dismissal Timing
- **Target:** Android `ACTION_SEND` receiver and iOS Share Extension.
- **Procedure:**
  1. Trigger share action on mobile platform with 50 KB text fixture.
  2. Measure time from share sheet tap to receiver dismissal.
- **Pass Criteria:** Share sheet dismisses in $\le 1500$ ms (provisional test budget) with visible confirmation toast/UI; host application returns to responsive foreground.

#### `TC-CAP-07`: File & Image Attachment Handling
- **Target:** Attachment ingestion pipeline on mobile and desktop.
- **Procedure:**
  1. Ingest synthetic fixtures for `.png` (`image/png`), `.jpg`/`.jpeg` (`image/jpeg`), `.webp` (`image/webp`), `.pdf` (`application/pdf`), `.md` (`text/markdown`), and `.txt` (`text/plain`), including one external temporary file URI (`content://` or temporary file path). Include a mismatched extension/MIME pair and verify it is rejected when content inspection or platform metadata reveals the mismatch.
  2. Inspect sandboxed storage directory (`/attachments`).
  3. Delete the parent capture item.
- **Pass Criteria:** Attachment file is copied into app-owned sandbox storage before capture confirmation. Upon deletion of the parent capture, unreferenced attachment files are unlinked from disk.

---

### 4.2 Inbox, Library & Storage (`TC-INB`, `TC-STO`)

#### `TC-INB-01`: Inbox Triage Workspace Lifecycle
- **Target:** Inbox view and document state machine.
- **Procedure:**
  1. Accept 3 synthetic raw captures. Verify all three appear in the Inbox as unmaterialized capture items with no `DocumentLifecycle` status.
  2. Execute "Open in Editor" for Item 1; assert exactly one linked `StudyDocument` is created with status `inbox`, and the original `RawCapturePayload` remains byte/code-point faithful.
  3. Execute "Move to Collection" for Item 2; assert exactly one linked `StudyDocument` is materialized, assigned to the selected collection, and moved to status `active`.
  4. Trigger "Delete" for Item 3, invoke Undo before the 5-second window expires, and verify its capture and queue row remain intact.
  5. Repeat the delete and allow the undo window to expire; verify permanent content deletion, a redacted completed queue tombstone, and no resurrection if a stale test App Group JSON is replayed.
- **Pass Criteria:** Inbox projection contains unmaterialized captures plus documents with status `inbox`; at most one document is created per capture; `active` is the lifecycle status for a document placed in Library; undo prevents deletion, and permanent capture deletion leaves a replay-prevention tombstone.

#### `TC-INB-02`: Library & Flat Collection Organization
- **Target:** Library view, collections manager, and tag index.
- **Procedure:**
  1. Create 3 flat collections ("Computer Science", "Biology 101", "Midterm Prep").
  2. Assign documents to collections and apply multiple tags (`#exam`, `#algorithms`).
  3. Filter library by collection and tag.
- **Pass Criteria:** Collections operate as a single-level categorization model without nested folders. Tag filtering correctly narrows the document list.

#### `TC-INB-03`: Local Full-Text Search (FTS) with Bengali Script
- **Target:** SQLite FTS5 engine and IndexedDB text index.
- **Procedure:**
  1. Populate database with 500 synthetic academic notes, including Fixture `BN-LING-02` (Bengali phonetics).
  2. Execute 20 search queries (English keywords, code terms, Bengali terms: `বিজ্ঞান`, `ব্রাহ্মণ`, `ধ্বনিতত্ত্ব`).
  3. Query by user-applied tags.
  4. Measure query execution time.
- **Pass Criteria:** Search queries return matching documents across titles, raw text, processed markdown, and tags in $\le 100$ ms (provisional target). Bengali conjuncts and queries match expected records accurately.

#### `TC-INB-04`: Granular Deletion & Scoped Local Storage Purge
- **Target:** Settings data management and storage purge routine.
- **Procedure:**
  1. Populate library with captures, queue rows, attachments, settings, and a synthetic iOS App Group queue JSON file.
  2. Trigger "Clear All Local Data" action in Settings; verify a durable cleanup intent is stored outside the database/cache/attachment subtree being removed.
  3. On Web: Inspect IndexedDB databases and `localStorage`/`sessionStorage` keys.
  4. On Native: Inspect StudyPDF-owned SQLite rows/files, `/attachments`, app-private staging content, and StudyPDF-owned App Group queue files.
  5. Inject a queue-file deletion failure and separately terminate the process after queue-file deletion but before database clearing; relaunch and verify the same cleanup intent resumes before accepting a new queue payload.
  6. Attempt a new native share while the cleanup gate is active; verify the receiver does not enqueue/write it and does not claim it was saved. Verify the gate is removed only after final cleanup verification.
- **Pass Criteria:** On Web, `StudyPDF_DB` database is deleted and only `studypdf_*` keys are removed (unrelated origin keys remain untouched). On Native, success is reported only after all StudyPDF-owned queue files and staging items are confirmed absent and owned data is deleted. If any queue file cannot be removed, the operation reports incomplete cleanup, leaves the ingress gate active, and retains the database/tombstones needed to prevent stale JSON from resurrecting content. New shares are not accepted while cleanup is active. Recovery resumes after a crash. No forensic deletion is claimed.

#### `TC-INB-05`: Empty & First-Run Ingestion Guidance (DEC-008 Option A)
- **Target:** Inbox view and Library components on fresh install or zero-document state.
- **Procedure:**
  1. Launch StudyPDF on clean database fixture (zero captures, zero documents).
  2. Inspect Inbox view.
- **Pass Criteria:** Display an informative empty-state card with quick capture instructions (desktop shortcut badge `Ctrl+Shift+S`, mobile share instructions), and a "Create Sample Note" CTA. Zero blank screens, unhandled exceptions, or dead clicks.

#### `TC-STO-01`: Universal Storage Abstraction Contract
- **Target:** TypeScript storage adapter contract tests.
- **Procedure:**
  1. Run interface test suite against mock adapter, SQLite adapter, and IndexedDB adapter.
- **Pass Criteria:** All adapters adhere to `CrossPlatformStorageAdapter` contract methods (`enqueueCapture`, `processQueueItem`, `listCaptures`, `createDocument`, `getStudyNotes`, `setDocumentTags`, attachment ownership methods, and backup methods from the canonical interface in `DATA_MODEL_AND_PERSISTENCE.md` Section 3.) with identical promise semantics.

#### `TC-STO-02`: Platform Persistence Implementations
- **Target:** Web IndexedDB adapter and native SQLite adapter.
- **Procedure:**
  0. On every newly opened SQLite connection, execute `PRAGMA foreign_keys = ON` before starting a transaction, then assert `PRAGMA foreign_keys` returns `1`. Treat any other result as initialization failure.
  1. Execute CRUD operations across 100 documents and captures on Web (Chromium/Firefox) and Native (Tauri/Capacitor).
  2. Execute the exact complete schema DDL and triggers against the minimum supported SQLite runtime.
  3. Verify invalid foreign-key inserts fail; capture/document/collection delete actions are correct; attachments with both/neither parent are rejected; Study Notes persist and cascade with a document; tag add/rename/remove updates `documents_fts`; and a connection reporting `foreign_keys = 0` is a failed test.
  4. Verify ACID transactions roll back on forced error.
- **Pass Criteria:** All records persist across application restarts; failed batch transactions leave database state consistent; foreign-key enforcement and all schema constraints/triggers behave as specified.

#### `TC-STO-03`: Backup Validation, Staged Restore & Crash Recovery
- **Target:** `.studypdf` ZIP import/export, SQLite records, and attachment filesystem.
- **Procedure:**
  1. Export a fixture containing documents, Study Notes, collections, tags, captures, and attachments; verify archive manifest, content hashes, schema version, and total/declared uncompressed-size limits.
  2. Test malformed metadata, duplicate IDs, path traversal (`../`, absolute paths, drive-letter paths), symlinks if the extractor exposes them, oversized entries/ZIP bombs, unsupported MIME types, and corrupt hashes; reject unsafe archives before touching active data.
  3. Restore in `merge` mode with ID conflict fixtures; verify deterministic conflict behavior and accurate `ImportReport` counts.
  4. Restore in `replace` mode only after explicit confirmation. Extract files into an isolated staging directory, verify content hashes and paths, and apply database changes in a transaction with a recoverable restore journal/state marker.
  5. Simulate process termination before DB commit, after DB commit but before attachment promotion, and during cleanup. Restart and verify the recovery process either completes the staged restore or retains/returns to a valid prior state; active rows must not silently point to missing files.
- **Pass Criteria:** Invalid archives are rejected without modifying active data; file paths remain within the designated StudyPDF storage root; database and file-state recovery succeeds in all tested crash windows; every error is reported without logging user content. SQLite atomicity MUST NOT be described as making filesystem operations atomic.

#### `TC-STO-04`: Storage & Queue Diagnostics & Destructive Reset Verification (DEC-008 Option A)
- **Target:** Storage diagnostics panel in Settings.
- **Procedure:**
  1. Seed database with known count of documents, attachments, and pending queue items.
  2. Open Storage & Diagnostics panel in Settings.
  3. Verify displayed SQLite database byte count, attachment folder byte count, and queue count match physical disk reality.
  4. Trigger manual queue retry; verify pending items are processed.
  5. Trigger "Clear All Local Data"; verify two-step confirmation modal with keyboard focus trapped on Cancel by default. Confirm deletion.
- **Pass Criteria:** Diagnostics report accurate metrics; retry drains queue; confirmation modal prevents accidental triggering; incomplete cleanup flags errors cleanly without silent data loss.

#### `TC-AND-01`: Android `ACTION_SEND` Inbound Share Target
- **Target:** Android Share Target Activity.
- **Procedure:**
  1. Dispatch intent: `adb shell am start -a android.intent.action.SEND -t "text/plain" --es android.intent.extra.TEXT "Sample academic text"`.
  2. Observe system UI behavior and background database.
- **Pass Criteria:** Receiver accepts payload, writes to persistence queue, displays brief confirmation toast, and finishes cleanly without an orphan task card.

#### `TC-AND-02` [MAY]: Android `ACTION_PROCESS_TEXT` Secondary Selection Activity
- **Target:** Android text selection context menu Activity (optional route pending ratification of DEC-003).
- **Procedure:**
  1. Highlight text snippet in Chrome for Android; tap "StudyPDF" in the floating context menu.
  2. Observe system behavior.
- **Pass Criteria:** Lightweight translucent Activity extracts `EXTRA_PROCESS_TEXT`, writes to queue with `route: 'mobile_text_selection'` (displayed with UI badge "Selection"), displays brief acknowledgement, and finishes without launching the full main workspace UI. If DEC-003 is unapproved or feature disabled, standard Share Sheet (`TC-AND-01`) remains 100% operational.

#### `TC-AND-03`: Android Predictive Back & Window Insets
- **Target:** Android 14+ navigation gestures and edge-to-edge layout.
- **Procedure:**
  1. Navigate into document detail view.
  2. Perform predictive back gesture.
  3. Inspect top/bottom screen boundaries around status and navigation bars.
- **Pass Criteria:** Predictive back animates smoothly to Inbox; UI content avoids overlap with system bars using `WindowInsetsCompat`.

#### `TC-IOS-01`: iOS Share Extension & Native Accessibility
- **Target:** iOS Share Extension target (`com.studypdf.app.share-extension`).
- **Procedure:**
  1. Trigger iOS Share Sheet from Safari with text payload.
  2. Inspect extension UI and measure memory usage under Xcode Instruments.
  3. Inspect accessibility tree using Xcode Accessibility Inspector.
- **Pass Criteria:** Native UI loads in $< 200$ ms; recorded peak resident memory is compared with the provisional 40–60 MB internal budget and any overruns are investigated; this is not an Apple OS limit or universal pass/fail ceiling; native accessibility properties (`accessibilityLabel`, `accessibilityTraits`) are present on all interactive controls.

#### `TC-IOS-02`: iOS App Group Durable Handoff & Dismissal
- **Target:** iOS App Group container (`group.com.studypdf.app`).
- **Procedure:**
  1. Complete capture action in iOS Share Extension.
  2. Verify extension writes an atomic JSON file (`<uuid>.json`) to the App Group `/queue/` directory and calls `extensionContext?.completeRequest()`.
  3. Launch main StudyPDF application.
- **Pass Criteria:** Share sheet dismisses immediately; main app discovers pending `.json` capture in App Group queue directory, imports it into the primary SQLite database within an atomic transaction, and unlinks the processed JSON file cleanly.

#### `TC-WIN-01`: Windows Desktop Global Shortcut Capture
- **Target:** Windows 10/11 desktop background listener.
- **Procedure:**
  1. Focus external application (e.g. Notepad or Chrome).
  2. Press global shortcut (default `Ctrl+Shift+S`).
- **Pass Criteria:** Quick Capture palette appears centered on screen within 250 ms.

#### `TC-WIN-02`: Windows Floating Capture Window & Explicit Clipboard Ingestion
- **Target:** Windows Quick Capture palette window.
- **Procedure:**
  1. Copy synthetic notes to clipboard.
  2. Press `Ctrl+Shift+S`.
  3. Verify clipboard preview; press `Enter`.
- **Pass Criteria:** Window reads clipboard only upon explicit user shortcut trigger (zero passive background polling); note is saved to local SQLite database; window immediately hides.

#### `TC-WIN-03`: Windows System Tray Integration
- **Target:** Windows system tray icon and menu.
- **Procedure:**
  1. Launch desktop app with system tray enabled.
  2. Right-click tray icon; click "Quick Capture"; click "Open Full Workspace"; click "Quit".
- **Pass Criteria:** Tray icon displays correctly; menu items trigger respective actions; closing main window minimizes to tray when configured.

#### `TC-WIN-04`: Adaptive Three-Pane Desktop Layout & Focused Collapse (DEC-001 Option B)
- **Target:** Desktop main workspace on Windows 10/11.
- **Procedure:**
  1. Launch desktop workspace on a monitor width $\ge 1280$ px. Verify all three panes (Sidebar, Document List, Document Workspace) are visible simultaneously.
  2. Resize window to width $< 1280$ px. Verify Sidebar and Document List automatically collapse into off-canvas or slim rails, leaving full width for editor and preview sheet.
  3. Expand window back to $\ge 1280$ px and press `Ctrl+\` (toggle focused writing mode).
  4. Verify panes collapse smoothly; press `Ctrl+\` again to restore three panes.
- **Pass Criteria:** Viewport thresholds trigger adaptive layout; hotkey toggle collapses/restores navigation without layout breakage or text clipping.

---


### 4.4 Document Processing & PDF Export (`TC-DOC`, `TC-EXP`)

#### `TC-DOC-01`: Universal Processing Engine Integration
- **Status:** Historical web-baseline test report exists; not re-executed during this corrective documentation review. Native adapter integration is unverified.
- **Target:** Normalization, Markdown/GFM parsing, DOMPurify sanitization, KaTeX rendering, deterministic Study Notes generation, and storage-independent domain services.
- **Procedure:**
  1. Run the current checkout's complete web test suite; retain the command, versions, and actual output as evidence rather than copying an earlier result.
  2. Feed identical synthetic Markdown/MathML/LaTeX fixtures to the shared domain engine through each implemented adapter boundary.
  3. Compare normalized text, generated Study Notes fields, errors, and resulting Markdown across implementations.
- **Pass Criteria:** Current web tests pass and are archived with evidence; shared domain outputs are deterministic for identical input. Native status remains unverified until a real native adapter is built and tested.

#### `TC-DOC-02`: Verbatim Original Source Archive
- **Status:** Historical web-baseline result previously reported; native persistence/export unverified.
- **Target:** Original source archive shown in Faithful and Study Notes modes.
- **Procedure:**
  1. Use synthetic fixtures containing Bengali conjuncts, emoji, CRLF/LF line endings, Markdown punctuation, code blocks, and formulas.
  2. Capture the original source as UTF-8 and compare the stored/archive block with the original using a character/code-point exact diff; do not normalize the archived source.
  3. Repeat after mode switching, editing review notes, saving, restoring, and exporting the document.
- **Pass Criteria:** The stored original source remains byte-equivalent after UTF-8 encoding or character/code-point-equivalent under the explicitly chosen newline storage policy; edits to processed Markdown never overwrite the original source. Any newline canonicalization must be explicitly specified and tested rather than silently assumed.

#### `TC-DOC-03`: Pre-Export Editable Review and Reset
- **Status:** Historical web-baseline result previously reported; cross-platform persistence unverified.
- **Target:** Study Notes editor/review state machine.
- **Procedure:**
  1. Generate Study Notes from a synthetic source with takeaways, glossary terms, checklist items, code and formulas.
  2. Edit the review Markdown, save, switch to Faithful mode, and switch back to Study Notes.
  3. Invoke “Reset to Generated” and compare the result with the deterministic output for the recorded heuristic version.
- **Pass Criteria:** User-reviewed edits persist as defined by the storage contract; reset restores the generated version without altering the verbatim source; mode changes do not silently discard changes. Native adapters remain unverified until executed.

#### `TC-EXP-01`: Platform-Specific PDF Export (DEC-005 Option A)
- **Status:** Prior Chromium web export is historical baseline evidence; native export pathways are unverified.
- **Target:** Browser print/export, Windows WebView2 COM bridge, iOS/WebKit export bridge, and Android print/share bridge.
- **Procedure:**
  1. Export the same synthetic multi-page document with Bengali text, selectable code, tables, KaTeX, links, and page-break boundaries on each implemented platform.
  2. Record the platform, OS, WebView/browser version, export route, whether a print dialog appears, and output file hash/size.
  3. Verify page count, embedded/subset fonts when expected, searchable/selectable text, vector math/text where promised, and absence of network calls.
  4. On iOS, verify the user-accessible save/share destination (`UIActivityViewController`) post-compilation; creation of an in-memory PDF buffer does not prove direct user-accessible file saving.
  5. **Android Feasibility Gap Spike (DEC-005):** Evaluate Android native export behavior. Since `PrintManager.print()` triggers the system print spooler ("Save as PDF") rather than exposing an in-memory stream for `ACTION_SEND`, execute an isolated technical spike to determine feasibility of direct share sheet invocation before handoff/implementation.
- **Pass Criteria:** The behavior matches each platform's declared export contract and no path is marked passed without a produced file and evidence. Any path that requires system print UI must not be described as silent direct-to-file export.

#### `TC-EXP-02`: Academic Paged-Media Layout
- **Status:** Previously reported on Chromium/Windows 11; not re-run in this corrective review.
- **Target:** A4 page layout, print CSS, pagination and page-boundary handling.
- **Procedure:**
  1. Export short, multi-page, and 13-page-or-longer synthetic fixtures containing long code lines, tables, headings, equations, images, and Bengali conjuncts.
  2. Inspect page edges and page breaks in the PDF viewer; verify no clipped text, split glyphs, orphaned headings, or content outside printable margins.
  3. Repeat in each platform export adapter when implemented and retain PDF hashes/screenshots as evidence.
- **Pass Criteria:** The supported export route meets the specified A4 margins and wrapping rules with no clipped content in the tested fixtures. Historic Chromium evidence does not establish native parity.

#### `TC-EXP-03`: Bengali Typography and Font Fidelity
- **Status:** Unverified prototype until fixtures are executed against the final export engines.
- **Target:** Bengali font loading, conjunct shaping, line wrapping and PDF output.
- **Procedure:**
  1. Use a fixed synthetic fixture containing Bengali conjuncts (including `ক্ষ`, `জ্ঞ`, `ত্র`), combining marks, mixed Bengali-English paragraphs, punctuation, inline code and math.
  2. Render and export with every supported browser/native engine on its target device.
  3. Inspect output visually in a PDF viewer, inspect font embedding/subsetting where applicable, and test text selection/copy for Bengali strings.
- **Pass Criteria:** No clipped or detached combining marks, broken conjunct shaping, overlap, or unexpected missing-glyph boxes occur in the approved fixtures. Text-extraction and visual checks must both pass; engine parity is not assumed from one platform's result.

#### `TC-EXP-04`: Export Lifecycle, Error Recovery & Retry Diagnostics (DEC-008 Option A)
- **Target:** PDF compilation error handling and timeout recovery.
- **Procedure:**
  1. Inject simulated compilation failure (e.g. invalid vector syntax or worker process crash).
  2. Inject timeout simulation ($> 15$ seconds execution).
  3. Verify UI state transitions into an inline error presentation sheet within the Export Modal.
  4. Inspect user options: "Retry PDF Compilation", "Download Image PDF (Fallback)", and "View Diagnostics Log".
  5. Tap "Retry PDF Compilation" with error condition resolved.
- **Pass Criteria:** UI gracefully displays error details without application crash; retry successfully completes export; error log adheres to privacy schema with zero document text leaked.

---

### 4.5 Security, Accessibility & Reliability (`TC-SEC`, `TC-ACC`, `TC-PERF`, `TC-REL`)

#### `TC-SEC-01`: Offline Air-Gapped Operation
- **Target:** Entire application lifecycle across all platforms.
- **Procedure:**
  1. Disable all network interfaces (Ethernet, Wi-Fi, Cellular / Airplane Mode).
  2. Ingest notes, generate study notes, edit markdown, render math preview, and export PDF.
- **Pass Criteria:** 100% of operations execute successfully without network timeouts, errors, or missing external font/script assets.

#### `TC-SEC-02`: Privacy-by-Design Diagnostic Logging & Synthetic Canary Secret Verification
- **Status:** **Planned Test Specification — Unverified Prototype** (Will be executed once native mobile and desktop test harnesses are compiled).
- **Target:** Diagnostic logging subsystem, in-memory log event buffers, console output streams, and network interfaces.
- **Procedure:**
  1. **Canary Payload Injection:** Prepare synthetic test payloads containing distinctive canary secret strings:
     - `CANARY_SECRET_USER_PROMPT_998877`
     - `CANARY_SECRET_API_KEY_AABBCC`
     - `CANARY_PRIVATE_RESEARCH_NOTE_XYZ`
  2. **Multi-Route Ingestion & Lifecycle Exercise:** Ingest the canary payloads through all available capture pathways (Share Target, text selection, desktop global shortcut, and manual paste). Execute a complete user journey: triage from Inbox, generate Study Notes, open in editor, trigger PDF export, and execute storage purge.
  3. **Log Stream & Buffer Inspection:**
     - Intercept and collect all emitted diagnostic events from `SafeDiagnosticLogger.getEvents()`.
     - Capture standard stdout, stderr, and browser console output streams.
     - Inspect any generated crash dumps or diagnostic trace files.
  4. **Schema Allowlist Audit:** Verify that 100% of emitted log events strictly conform to the `DiagnosticLogEvent` TypeScript schema allowlist (`timestamp`, `level`, `event`, `platform`, `route`, `category`, `metrics`, `errorDetails`).
  5. **Canary String Search:** Perform exhaustive substring and regular expression searches across all collected log streams and buffers for each canary token.
  6. **Network Audit:** Capture all outgoing packets via Wireshark / network inspector during the entire session.
- **Pass Criteria:**
  - Zero occurrences of any canary string (`CANARY_SECRET_USER_PROMPT_998877`, `CANARY_SECRET_API_KEY_AABBCC`, `CANARY_PRIVATE_RESEARCH_NOTE_XYZ`) appear in any log stream, console output, crash dump, or memory buffer.
  - All log entries strictly adhere to the `DiagnosticLogEvent` allowlist schema; zero unstructured text strings or user conversation content is emitted.
  - Zero outbound telemetry, tracking, or network calls occur during the session.

#### `TC-SEC-03`: Strict HTML, MathML & Style Hook DOMPurify Sanitization
- **Status:** **Web Baseline Verified; Revised Hook & CSS Restrictions Unverified Prototype**. (The 53 passing automated tests validate web baseline sanitization; the revised `uponSanitizeAttribute` hook, strict CSS property restriction, and MathML/SVG preservation test suite represents a planned test specification).
- **Target:** Markdown parsing pipeline, KaTeX math integration, and DOMPurify sanitization with `uponSanitizeAttribute` hook.
- **Procedure:**
  1. **Malicious HTML & Unsafe CSS Vector Test Suite:**
     Feed input strings containing aggressive XSS attack vectors and unsafe CSS declarations:
     - Script execution: `<script>alert('XSS')</script>`, `<script src="https://evil.com/xss.js"></script>`
     - Inline event handlers: `<img src=x onerror="alert('XSS')">`, `<svg onload="alert('XSS')">`, `<body onload="alert('XSS')">`
     - Active framing: `<iframe src="https://evil.com"></iframe>`, `<object data="...">`, `<embed src="...">`
     - Malicious URI schemes: `<a href="javascript:alert('XSS')">Link</a>`, `<a href="data:text/html,...">Data</a>`, `<a href="vbscript:...">VBS</a>`
     - Unsafe CSS in `style` attributes:
       - `style="background: url('javascript:alert(1)')"`
       - `style="width: expression(alert(1))"`
       - `style="@import 'https://evil.com/leak.css'"`
       - `style="behavior: url(evil.htc)"`
       - `style="-moz-binding: url('evil.xml#xss')"`
     - Non-whitelisted CSS properties:
       - `style="position: fixed; z-index: 999999; top: 0; left: 0; width: 100vw; height: 100vh;"`
  2. **Legitimate KaTeX Mathematical Formula Test Suite:**
     Feed input strings containing complex academic LaTeX mathematics:
     - Integral and fraction: `$$\int_{0}^{\infty} \frac{\sqrt{x}}{1 + x^2} \, dx = \frac{\pi}{2\sqrt{2}}$$`
     - Matrix equation: `$$\begin{pmatrix} a & b \\ c & d \end{pmatrix}$$`
     - Display formula with radicals and accents: `$$\sqrt[3]{x^3 + y^3} \quad \vec{F} = m\vec{a}$$`
     - Inline equations with superscripts/subscripts: `$E = mc^2$`, `$\sum_{i=1}^n x_i$`
  3. **Execution & Inspection:** Parse each suite through `parseMarkdownToHtml()` and inspect the resulting DOM output.
- **Pass Criteria:**
  - **Malicious Suite:**
    - 100% of `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>` tags are stripped.
    - 100% of inline event handlers (`onerror`, `onload`, `onclick`, etc.) are removed.
    - All `javascript:`, `data:`, and `vbscript:` URLs in `<a>` tags are stripped or sanitized.
    - In `style` attributes, all instances of `url(...)`, `expression(...)`, `@import`, `-moz-binding`, and non-whitelisted layout properties (`position`, `top`, `bottom`, `left`, `right`, `z-index`) are completely eliminated, demonstrably rejecting full-screen overlay attempts.
  - **Legitimate Math Suite:**
    - 100% of KaTeX MathML tags (`math`, `semantics`, `annotation`, `mrow`, `mi`, `mo`, `mn`, `msup`, `msub`, `mfrac`, `msqrt`, `mtable`, `mtr`, `mtd`, `mtext`) and SVG delimiter elements (`svg`, `path`, `line`) are preserved.
    - Essential KaTeX layout styles (`vertical-align`, `width`, `height`, `min-width`, `max-width`, `margin-left`, `margin-right`, `border-top-width`, `border-bottom-width`, `display`) remain intact with correct numerical and unit values.
    - Visual inspection and automated snapshot tests confirm zero mathematical formatting corruption.

#### `TC-ACC-01`: Mathematical Color Contrast Verification
- **Target:** Light and Dark application palettes.
- **Procedure:**
  1. Execute automated luminance script across all token pairs defined in `docs/DESIGN_SYSTEM.md`.
- **Pass Criteria:** All normal text pairs achieve contrast $\ge 4.5:1$ (including Dark Mode muted `#94A3B8` achieving 6.92:1 on `#111827` and 7.48:1 on `#0B0F17`); UI controls achieve $\ge 3.0:1$; `#5EEAD4` filled buttons enforce dark text (`#0F172A`).

#### `TC-ACC-02`: Mobile Touch Target Sizing
- **Target:** Mobile and Desktop UI components.
- **Procedure:**
  1. Inspect bounding client rects for all interactive buttons, tabs, and icons.
- **Pass Criteria:** Touch targets satisfy $\ge 48 \times 48$ dp on Android, $\ge 44 \times 44$ pt on iOS, and $\ge 24 \times 24$ CSS px on Web/Desktop (WCAG 2.2 SC 2.5.8).

#### `TC-ACC-03`: Keyboard Navigation & Focus Appearance
- **Target:** Full application keyboard navigation.
- **Procedure:**
  1. Navigate entire app using only `Tab`, `Shift+Tab`, `Enter`, `Space`, and arrow keys.
  2. Inspect focus rings across light and dark modes.
- **Pass Criteria:** All interactive elements are reachable; focus ring displays 2px solid line with $\ge 2$px offset; modal dialogs trap focus cleanly (WCAG 2.2 SC 2.1.1, SC 2.4.7, SC 2.4.13).

#### `TC-ACC-04`: Screen Reader Semantics & Platform Accessibility
- **Target:** Screen reader output on Web, Android, and iOS.
- **Procedure:**
  1. Test Web UI with NVDA / ChromeVox; test Android with TalkBack; test iOS Share Extension with VoiceOver.
- **Pass Criteria:** Web controls declare proper ARIA roles and labels (`role="tab"`, `aria-label`). Mobile native views declare native accessibility properties (`accessibilityLabel`).

#### `TC-ACC-05`: User-Switchable Dual Theme & Paper Canvas Isolation (DEC-007 Option A)
- **Target:** Light/Dark appearance switching across application shell and document canvas.
- **Procedure:**
  1. Toggle application shell appearance between Light and Dark mode using the UI theme switcher.
  2. Inspect UI components, toolbars, sidebars, and modal dialogs across both modes.
  3. Inspect the document workspace canvas (`.document-sheet`) and PDF export preview in both modes.
  4. Verify automated UI component test suite executes successfully across both Light and Dark theme configurations.
- **Pass Criteria:** Shell controls and background surfaces correctly transition between Light and Dark palettes meeting contrast requirements; the document preview sheet strictly remains isolated with `#FFFFFF` background and dark academic typography across all modes without color inversion or bleed.

#### `TC-PERF-01`: Provisional Performance Benchmark Verification
- **Target:** Automated benchmark timer suite.
- **Procedure:**
  1. Measure Share Sheet dismissal timer, Quick Capture window launch timer, cold start duration, 50KB markdown render time, 500-doc FTS query time, and vector PDF export time.
- **Pass Criteria:** Operations complete within provisional benchmark targets (e.g. share dismissal $\le 1500$ ms, search $\le 100$ ms, render $\le 150$ ms).

#### `TC-REL-01`: Interrupted Save & Transaction ACID Resilience
- **Target:** Persistence layer crash simulation.
- **Procedure:**
  1. Issue a batch database write.
  2. Send `SIGKILL` mid-transaction.
  3. Restart application and inspect SQLite / IndexedDB database.
- **Pass Criteria:** Database integrity check passes (`PRAGMA integrity_check`); `PRAGMA foreign_keys` returns `1` on every connection; invalid foreign references are rejected; partially written records are rolled back; queue retry returns the same capture ID after post-commit acknowledgement loss; and workspace auto-save recovers latest periodic draft.

---

## 5. Prototype Validation Protocol (10-Repetition Gate)

**Execution status:** The cases in this specification are planned acceptance tests, not claims that native Android/iOS/Tauri/SQLite pathways have already passed. Results must be recorded with date, exact runtime/version, device/emulator, command, output, and pass/fail evidence after execution.

Prior to presenting any functional prototype for stakeholder review:
1. The developer must execute a test run consisting of **10 consecutive repetitions** of:
   - Share / Shortcut Capture $\rightarrow$ Background Toast $\rightarrow$ Inbox Triage $\rightarrow$ View $\rightarrow$ PDF Export $\rightarrow$ Delete.
2. The run must report:
   - Success rate: 10 / 10 ($100\%$).
   - Average capture-to-toast time: targets provisional internal engineering test budget of $\le 1500$ ms.
   - Memory leak check: Native process memory remains stable before and after the 10 cycles.
3. This gate serves as an initial qualification test before wider testing across diverse real-world devices.
