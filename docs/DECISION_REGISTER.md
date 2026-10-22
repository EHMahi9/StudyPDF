# StudyPDF — Platform & Dependency Architecture Decision Register

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Executive Summary & Governance Model

This Decision Register provides a rigorous, evidence-based comparative evaluation of all major architectural choices for StudyPDF's cross-platform expansion. 

In accordance with project governance:
- **No architectural choice is finalized in this document.**
- All items are categorized as **PROPOSED / PENDING STAKEHOLDER RATIFICATION**.
- Every candidate is evaluated on empirical evidence, plugin maintenance vitality, security surface, licensing risk, and native OS capability boundaries.

---

## 2. Core Architecture Strategy Evaluation (ARCH-DEC-001)

> [!IMPORTANT]
> **Identifier Collision & Governance Disambiguation:**
> - **`ARCH-DEC-001` (This Section):** Addresses the technical **Cross-Platform Application Framework Strategy** (evaluating Tauri 2 Unified vs. Tauri Desktop + Capacitor Mobile vs. PWA-First). Status: **PROPOSED / PENDING STAKEHOLDER RATIFICATION**.
> - **`DES-DEC-001` (in [`docs/DESIGN_DECISION_LOG.md`](file:///d:/Code/Node/study-pdf/docs/DESIGN_DECISION_LOG.md)):** Addresses **Desktop Layout Topology** (Option B: Adaptive Three-Pane Desktop Workspace on wide displays with collapsible editor view). Status: **PRODUCT-OWNER DECISION RECORDED — OPTION B**.
> - **`ADR-001` (in [`ARCHITECTURE_DECISION.md`](file:///d:/Code/Node/study-pdf/ARCHITECTURE_DECISION.md)):** Addresses the **Web PDF Export Engine Strategy** (Client-side `jsPDF` vs. Server-side Puppeteer vs. Native Browser Print-to-PDF). Status: **Pending Approval**.
> - **Strict Governance Rule:** Recording `DES-DEC-001` (Desktop Layout Topology) does **NOT** approve or resolve `ARCH-DEC-001` (Cross-Platform Framework Strategy) or `ADR-001`. The architectural framework strategy remains strictly pending stakeholder review and prototype spike authorization. These decision tracks must not be conflated.

### 2.1 The Three Core Framework Candidates
We evaluate three distinct structural options to take StudyPDF beyond the web browser:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       FRAMEWORK STRATEGY CANDIDATES                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ OPTION A: Unified Tauri 2 (Desktop & Mobile)                                │
│   - Desktop: Tauri 2 (Rust core + Webview2 / WebKit)                        │
│   - Mobile:  Tauri 2 Mobile (Rust core + Android WebView / iOS WKWebView)   │
│   - Shared:  React 19 + TypeScript UI / Domain Layer                        │
├─────────────────────────────────────────────────────────────────────────────┤
│ OPTION B: Differentiated Platform Pairing (Tauri Desktop + Capacitor Mobile)│
│   - Desktop: Tauri 2 (Optimized for Windows/macOS background hotkeys & COM) │
│   - Mobile:  Capacitor (Mature native Share Extensions & Android Intents)   │
│   - Shared:  React 19 + TypeScript UI / Domain Layer                        │
├─────────────────────────────────────────────────────────────────────────────┤
│ OPTION C: PWA-First (Progressive Web Application)                           │
│   - Desktop & Mobile: Standard Browser Service Worker + Web Share Target    │
│   - Deferred: Native background hotkeys, iOS Share Extension, offline COM   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 In-Depth Strategy Comparison Matrix

| Evaluation Dimension | Option A: Unified Tauri 2 (Desktop + Mobile) | Option B: Differentiated (Tauri Desktop + Capacitor Mobile) *(Leading Candidate)* | Option C: PWA-First (Browser / Service Worker) |
| :--- | :--- | :--- | :--- |
| **Desktop Performance & Bundle Size** | **Superior:** ~12–18 MB installer (estimate); ~35 MB RAM; native Rust IPC; zero Chromium bundling. | **Superior:** Same as Option A on desktop (uses Tauri 2). | **Poor / Dependent:** Relies entirely on installed browser (Chrome/Edge); no standalone lightweight executable. |
| **Desktop Global Hotkey Support** | **Verified:** Official `@tauri-apps/plugin-global-shortcut` supports background system-wide capture hotkeys. | **Verified:** Identical to Option A on desktop. | **Impossible:** Standard web browsers do not permit global background shortcut listening when browser is blurred. |
| **Desktop Silent Vector PDF** | **Platform-Specific Native API:** Windows uses WebView2 COM `ICoreWebView2::PrintToPdf`; macOS uses WebKit `WKWebView.createPDF(completionHandler:)`. | **Platform-Specific Native API:** Identical to Option A on desktop. | **Impossible:** Web sandbox strictly blocks silent direct-to-disk PDF generation; requires user print dialog. |
| **Mobile Share Sheet Inbound Ingestion** | **Experimental:** Requires a community plugin candidate and custom native Xcode/Gradle targets; compatibility and maintenance must be reverified before selection. | **Community Plugin + Custom Native:** Uses `capacitor-share-target` (Cap-go community plugin) or custom native Swift/Kotlin targets; requires App Group setup. Both require native platform code. | **Platform-Dependent:** PWA `share_target` is limited-availability and is only considered on installed PWAs in supporting browsers; it is not a substitute for a tested native iOS Share Extension. |
| **iOS Background & App Group Support** | **High Friction:** Rust runtime inside iOS Share Extension adds binary/runtime complexity and requires physical-device profiling under OS-managed, device-dependent memory pressure. | **Low Friction (hypothesis, unverified):** A lightweight Swift Share Extension writes to an App Group container; profile memory on physical devices. A provisional 40–60 MB internal budget may guide experiments but is not a published Apple limit. | **Not relied upon:** PWA `share_target` is limited-availability and is not accepted as a substitute for a tested native iOS Share Extension. |
| **Code Sharing** | **~85% (Rough Conceptual Estimate):** Core React UI, Markdown parsing, Study Notes heuristics, and CSS shared across all platforms. | **~85% (Rough Conceptual Estimate):** Core React UI, Markdown parsing, Study Notes heuristics, and CSS shared; distinct native configs. | **~95% (Rough Conceptual Estimate):** Nearly 100% web code, but misses core native mobile and desktop capabilities. |
| **Toolchain Prerequisites** | Heavy: Rust (`cargo`), Node.js, Android Studio (NDK), Xcode (macOS only). | Moderate: Rust on desktop; standard Node.js + Android Studio + Xcode for mobile. | Minimal: Node.js and modern browser only. |
| **Maintenance & Ecosystem Risk** | Medium: Tauri mobile is a distinct platform surface within the Tauri v2 line; community plugins for mobile share targets are experimental. | Moderate: Tauri is standard on desktop; Capacitor community share plugin requires maintaining native Xcode/Gradle targets and Apple Developer provisioning. | Low development risk, but high product risk (cannot fulfill core quick capture vision). |

### 2.3 Working Recommendation for DEC-001
**Recommendation: Propose Option B (Tauri Desktop + Capacitor Mobile with Shared React Domain).**
*Rationale:*
1. Option C fails the product mission because the limited-availability PWA `share_target` cannot be assumed to meet the native iOS sharing requirement, and desktop browsers cannot listen to global hotkeys as background OS-wide shortcuts.
2. Option A offers an appealing single-framework promise, but running a Rust runtime inside an iOS Share Extension introduces binary/runtime complexity. Its memory and lifecycle behavior must be measured under OS-managed, device-dependent memory pressure before a decision.
3. Option B pairs the best-in-class desktop tool (Tauri 2: tiny installer, low RAM, native Windows WebView2 COM / macOS WebKit PDF APIs) with standard native web-to-mobile tooling (Capacitor: native Swift Share Extensions, App Groups, Android `ACTION_SEND` and `ACTION_PROCESS_TEXT`). Both mobile options require native Xcode and Gradle configuration; Option B provides the most established documentation path.

---

## 3. Subsystem Decision Register

### 3.1 Register Table

> [!NOTE]
> **Subsystem Architecture Decision Identifiers (`ARCH-DEC-002` through `ARCH-DEC-008`):**  
> To prevent confusion with product/design choices (`DES-DEC-001` through `DES-DEC-008` in [`docs/DESIGN_DECISION_LOG.md`](file:///d:/Code/Node/study-pdf/docs/DESIGN_DECISION_LOG.md)), these technical subsystem evaluations are identified with the `ARCH-DEC` prefix.

| Decision ID | Subsystem / Topic | Options Evaluated | Status | Plugin / Maintenance Classification | Recommended Path & Rationale | Validation Experiment Required |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **ARCH-DEC-002** | **Mobile Inbound Share Target** | 1. `capacitor-share-target`<br>2. Custom native Swift/Kotlin Activity<br>3. `tauri-plugin-mobile-sharetarget` | **Pending Approval** | Option 1: Community (Cap-go, requires native target maintenance)<br>Option 2: 100% In-House Native<br>Option 3: Community / Experimental (IT-ess) | **Option 1 is a candidate, not selected.** Evaluate `@capgo/capacitor-share-target` v8.x with Capacitor 8, while retaining a custom Swift/Kotlin fallback. The plugin documents that iOS still needs a Share Extension target and App Group. Prototype tests must establish whether the plugin lifecycle can safely preserve StudyPDF’s stable `queueId` in the App Group JSON queue and support post-crash re-import. No plugin choice is final until the spike passes. | Test cold-start share intent delivery in Android emulator and iOS simulator. |
| **ARCH-DEC-003** | **Selected Text Ingestion (Android)** | 1. Android `ACTION_PROCESS_TEXT`<br>2. Standard Share Sheet only | **Pending Approval (Optional / MAY)** | Native Android API (API 23+) | **Option 1 (ACTION_PROCESS_TEXT) as optional route (PLAT-AND-002 [MAY]).** Adds `<intent-filter>` to `AndroidManifest.xml` enabling "StudyPDF" directly in context selection menus. High student utility, but ordinary Share Target provides full primary coverage. | Test highlighted text capture from Chrome and ChatGPT Android app. |
| **ARCH-DEC-004** | **Desktop Global Capture Shortcut** | 1. `@tauri-apps/plugin-global-shortcut`<br>2. Custom Rust Windows API hook<br>3. In-app hotkeys only | **Pending Approval** | Option 1: Official Tauri Plugin (Tauri Core Team maintained)<br>Option 2: Custom unsafe Rust | **Option 1 (`@tauri-apps/plugin-global-shortcut`).** Official plugin provides cross-platform system-wide hotkeys. Proposed default `Ctrl+Shift+S` must be fully user-configurable to prevent conflicts with browser "Save Page As". | Verify configurable hotkey fires while focused in Chrome, VS Code, and Word on Windows 11. |
| **ARCH-DEC-005** | **Desktop Clipboard Access** | 1. `@tauri-apps/plugin-clipboard-manager`<br>2. Native browser `navigator.clipboard`<br>3. Continuous background clipboard listener | **Pending Approval** | Option 1: Official Tauri Plugin<br>Option 2: Web API (Requires focus)<br>Option 3: Invasive background daemon | **Option 1 triggered explicitly on shortcut.** Read clipboard ONLY when user presses shortcut. Prohibit continuous background polling to enforce privacy. | Test text extraction from clipboard when Quick Capture palette appears. |
| **ARCH-DEC-006** | **Platform PDF Generation Pipeline** | 1. Platform-native vector API (WebView2 COM on Win / WebKit on macOS)<br>2. OS Print Dialog (`window.print`)<br>3. Client-side canvas raster fallback (`html2canvas` + `jsPDF`) | **Pending Approval** | Option 1: Platform-native WebView APIs<br>Option 2: Web Standard<br>Option 3: Bundled JS library | **Option 1 for Desktop; Option 2 for Web.** Option 1 delivers silent vector PDF directly to disk. Option 3 (raster fallback) degrades sharpness and searchability; marked as an open product decision pending stakeholder review. | Run automated script exporting 13-page benchmark and audit vector text streams (`Tj`). |
| **ARCH-DEC-007** | **Cross-Platform Persistence Engine** | 1. Decoupled SQLite (`@capacitor-community/sqlite` + `tauri-plugin-sql`)<br>2. IndexedDB across all platforms<br>3. Plain JSON files on disk | **Pending Approval** | Option 1: Official / Community standard<br>Option 2: Web Standard (Capacitor webview)<br>Option 3: Custom file I/O | **Option 1 with unified storage abstraction.** SQLite provides atomic ACID transactions, indexed full-text search (FTS5), and durability. IndexedDB remains the web adapter. | Benchmark 500-note search and query response times. |
| **ARCH-DEC-008** | **Windows Desktop Packaging** | 1. Standalone NSIS installer + MSI<br>2. Windows Store Package (MSIX) with package identity | **Pending Approval** | Option 1: Standard Tauri target (Zero developer account fee)<br>Option 2: Microsoft Partner Center | **Option 1 (NSIS / MSI) for initial releases.** Avoids Windows Store review overhead and package identity constraints; MSIX can be added later if Store distribution is desired. | Build signed NSIS installer on Windows 11 and test install/uninstall cycle. |

---

## 4. Deep-Dive Subsystem Evaluations

### 4.1 Inbound Share Target & App Group Mechanics (DEC-002)
- **Android Architecture:**
  - Standard Android allows any Activity to register for `android.intent.action.SEND` with MIME type `text/plain` or `*/*`.
  - When invoked, the OS passes an `Intent` containing `Intent.EXTRA_TEXT` (CharSequence) or `Intent.EXTRA_STREAM` (URI).
  - *Risk:* If the activity launches into full UI, it causes a jarring context switch.  
  - *Solution:* An invisible `TranslucentActivity` receives the intent, writes the record to SQLite, displays a lightweight Toast, and calls `finish()`.
- **iOS Share Extension Architecture:**
  - iOS requires an independent application extension target (`com.studypdf.app.share-extension`).
  - The extension is loaded by the host app (e.g. ChatGPT, Safari) in a separate sandbox.
  - It CANNOT access the main app's local sandbox storage directly.
  - *Mandatory Mechanism:* Both targets must join an authorized **App Group** (`group.com.studypdf.app` — illustrative identifier requiring paid Apple Developer Team enrollment and custom provisioning profile configuration).
  - The extension writes incoming payloads as atomic JSON files (`<uuid>.json`) to the shared App Group queue directory via `containerURL(forSecurityApplicationGroupIdentifier:)/queue/`. When the main app is foregrounded, it drains the queue files into its primary SQLite database in an atomic transaction and deletes the JSON files. This eliminates multi-process SQLite lock contention and preserves extension memory limits.

### 4.2 Cross-Platform PDF Generation Mechanics (DEC-006)

#### 4.2.1 Platform Export Comparison Matrix

| Platform | Documented API Capability | Expected Output Format | User-Facing Delivery vs. Silent Save | Custom Native Work Required | Prototype & Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Windows Desktop** | Microsoft WebView2 COM API: `ICoreWebView2::PrintToPdf` | Vector PDF file on disk | **Direct file output supported by API** (can write directly to user-specified path without print UI) | Custom Tauri Rust command / FFI bridge to query `ICoreWebView2_7`, initialize COM, and pass print settings. | **Untested Prototype.** The underlying API exists in WebView2, but the Tauri integration is not implemented or tested in this repository. |
| **macOS Desktop** | WebKit API: `WKWebView.createPDF(completionHandler:)` (macOS 11+) | In-memory `NSData` byte buffer | **In-memory data only** (requires app to write buffer to user-selected file path without print UI) | Custom Tauri Rust / Objective-C bridge to invoke `createPDF` and persist data buffer. | **Untested Prototype.** Untested on macOS; font subsetting, KaTeX math vector fidelity, and HarfBuzz Bengali shaping under macOS WebKit have not been executed. |
| **Android Mobile** | Android Print Framework: `PrintManager.print()` with `WebView.createPrintDocumentAdapter()` | Vector PDF generated via system print spooler | **Invokes System Print UI** (Android system Print Spooler; public Android WebView API requires user to confirm "Save as PDF") | Capacitor plugin or native Java/Kotlin wrapper to configure `PrintAttributes.MediaSize.ISO_A4` and trigger print flow. | **Untested Prototype.** Public Android WebView APIs do not support direct silent headless PDF file saving; print UX and vector output remain untested on Android hardware. |
| **iOS Mobile** | WebKit API: `WKWebView.createPDF(completionHandler:)` (iOS 14+) / `UIPrintInteractionController` | In-memory `NSData` byte buffer (or print UI stream) | **In-memory data only** (creating in-memory PDF data via `createPDF` is distinct from presenting a user-facing save destination; direct user-accessible file saving has **NOT** been validated on iOS) | Custom Capacitor / Swift wrapper to bridge `createPDF` and present a user-facing save destination (`UIActivityViewController` or `UIDocumentPickerViewController`). | **Untested Prototype.** Direct user-accessible file saving is unverified; neither `createPDF` nor `UIPrintInteractionController` has been tested in this repository. |
| **Web Browser** | Standard CSS `@media print` with JavaScript `window.print()` | Vector PDF via browser print destination | **Invokes Browser Print Dialog** (browser sandbox prohibits direct silent disk writes) | None (standard web platform API). | **Verified on Chromium (Win11).** Untracked and unverified on Firefox and Safari. |
| **Fallback Mode (All)**| Canvas rasterization: `html2canvas` + `jsPDF` | Direct client-side PDF blob | **Direct client-side blob download** | Canvas rendering and blob download logic. | **Prohibited by default (Open Product Decision).** Non-searchable bitmap images; degrades print sharpness; evaluate only if a platform strictly prevents vector export. |

---

### 4.3 Symmetric Persistence Engine Comparative Evaluation (DEC-007)

| Evaluation Dimension | Web: IndexedDB (Existing Baseline) | Desktop: Tauri SQLite (`tauri-plugin-sql`) | Mobile: Capacitor SQLite (`@capacitor-community/sqlite`) |
| :--- | :--- | :--- | :--- |
| **ACID Durability** | Transactional per object store; subject to browser storage eviction policies under disk pressure. | Full ACID transactions with WAL (Write-Ahead Logging); persistent OS file; zero eviction risk. | Full ACID transactions with WAL; persistent OS file in app sandbox; zero eviction risk. |
| **Search Speed (FTS)** | In-memory filtering or manual index scanning; sub-optimal for $> 500$ documents. | Native SQLite FTS5 (Full-Text Search) with BM25 ranking; fast sub-millisecond keyword lookup. | Native SQLite FTS5 with BM25 ranking; fast sub-millisecond keyword lookup on mobile devices. |
| **Schema Migrations** | `onupgradeneeded` versioning; schema evolution requires sequential object store migration logic. | Standard SQL migration scripts (`CREATE TABLE`, `ALTER TABLE`) managed via migration runner. | Standard SQL migration scripts managed via plugin migration API. |
| **Attachment Handling** | Stored as Blobs in IndexedDB; large Blobs degrade transaction performance. | Stored as separate files in app data directory; metadata and relative paths stored in SQLite. | Stored as separate files in app data directory; metadata and relative paths stored in SQLite. |
| **Backup & Restore** | Export/import JSON bundle; browser sandbox prevents direct file copy. | Direct copy of `.db` file or export to `.studypdf` container format. | Direct copy of `.db` file or export to `.studypdf` container format. |
| **Platform Portability** | Universal in modern browsers; limited to browser origin sandbox. | Cross-platform desktop (Windows, macOS, Linux). | Cross-platform mobile (Android, iOS). |
| **Maintenance Overhead**| Low; built into web platform, zero native dependency management. | Low; officially maintained Tauri plugin. | Moderate; requires community plugin maintenance and native iOS/Android linking. |

*Container Note:* `.studypdf` is a proposed application-specific container format (a ZIP archive packaging structured JSON metadata, Markdown content, and asset attachments), not an existing file standard.

---

## 5. Stakeholder Review Checklist for DEC-001 through DEC-008

Before any code implementation is authorized, the stakeholder must formally review and sign off on:
- [ ] Approval of Option B (Tauri Desktop + Capacitor Mobile) as the working cross-platform architecture.
- [ ] Approval to introduce Android `ACTION_PROCESS_TEXT` for highlighted text capture.
- [ ] Approval of user-configurable shortcut capture (`Ctrl+Shift+S` proposed default) with explicit-only clipboard access.
- [ ] Ratification of SQLite for mobile/desktop persistence alongside existing web IndexedDB.
- [ ] Ratification of platform-specific vector PDF export pipelines and open decision regarding raster fallback.
- [ ] Acknowledgment of Apple Developer Program prerequisites for iOS App Group provisioning (`group.com.studypdf.app`).
- [ ] Approval to proceed with desktop NSIS packaging before evaluating Windows Store submission.

---

## 6. Master Evidence Classification of All Architectural Claims

To maintain rigorous evidentiary discipline, all architectural claims and requirements across the StudyPDF project are categorized into four mutually exclusive evidentiary tiers:

> [!IMPORTANT]
> **Boundary Notice on Test Results:** The 53 passing automated unit tests and clean lint run in `src/` validate **only** the existing web application baseline (normalization, CommonMark/GFM parsing, DOMPurify sanitization, deterministic Study Notes heuristics, and IndexedDB storage). **They do NOT serve as evidence that the proposed native mobile or desktop integrations function.**

| Evidentiary Tier | Criteria | Project Claims & Capabilities in this Tier |
| :--- | :--- | :--- |
| **Tier 1: Historical Web-Baseline Test Evidence** | Prior test output was reported for the existing repository baseline; it was not re-executed as part of this documentation-only corrective review. | • Core text normalization and copy artifact stripping (53 passing unit tests).<br>• Client-side KaTeX LaTeX parsing and DOMPurify sanitization (automated tests).<br>• Deterministic Study Notes heuristic extraction (automated tests).<br>• Chromium-based paged-media vector PDF export on Windows (tested in live browser).<br>• CSS long-line wrapping in pre/code blocks up to 13 pages without margin clipping (verified in Chromium).<br>• WCAG 2.2 relative luminance and contrast calculations (mathematically verified by Node script). |
| **Tier 2: Verified by Authoritative Documentation** | Grounded in official vendor API documentation (Apple, Google, Microsoft, W3C), but not yet executed in this repository. | • Windows WebView2 COM `ICoreWebView2::PrintToPdf` API exists and supports direct file path output (requires custom native Rust/COM bridge).<br>• macOS WebKit `WKWebView.createPDF(completionHandler:)` produces raw in-memory PDF byte streams without print UI (requires custom native file-saving bridge).<br>• iOS WebKit `WKWebView.createPDF(completionHandler:)` produces in-memory PDF data (presenting a user-facing save destination requires `UIActivityViewController` or `UIDocumentPickerViewController`; direct user-accessible file saving has NOT been validated).<br>• Android `WebView.createPrintDocumentAdapter()` requires routing through the Android Print Spooler (cannot silently write to disk).<br>• Android `ACTION_PROCESS_TEXT` intent filter exists in Android API 23+ for context menu integration.<br>• iOS App Extensions require Apple App Groups (`containerURL(forSecurityApplicationGroupIdentifier:)`) to share storage with host apps.<br>• Neither Android `ACTION_SEND` nor iOS `NSExtensionContext` provides a universal delivery transaction UUID across third-party apps. |
| **Tier 3: Proposed but Not Tested** | Concrete architectural designs and specifications detailed in `docs/`, awaiting proof-of-concept implementation. | • Tauri 2 desktop shell with `@tauri-apps/plugin-global-shortcut` and background window management.<br>• Tauri Rust COM bridge invoking `PrintToPdf` on Windows.<br>• Capacitor mobile shell with `capacitor-share-target` and custom Swift Share Extension target.<br>• Decoupled SQLite storage engine using `@capacitor-community/sqlite` and `tauri-plugin-sql`.<br>• SQLite FTS5 indexed search across 500 documents under 100 ms.<br>• Proposed internal engineering test budgets: $\le 1500$ ms mobile capture dismissal and 40–60 MB iOS Share Extension memory (these are proposed internal development test budgets based on early observations, not official platform limits, and remain open for empirical measurement and revision on target hardware).<br>• Portable `.studypdf` ZIP backup export and restore mechanism. |
| **Tier 4: Still Unknown** | Open architectural, empirical, or product questions requiring target-device profiling or stakeholder ratification. | • Real-world frequency of OS-level intent re-delivery without user intervention on Android 14+ and iOS 17+.<br>• Measured memory and termination behavior of the proposed Share Extension on representative devices; no fixed Apple-published universal extension memory ceiling is assumed.<br>• Re-run Mermaid parsing/rendering for all 13 diagrams from the corrective draft and visually inspect the resulting SVGs/screenshots; a previous author-reported run has not been repeated in this review.<br>• Real-world timing and lifecycle behavior of Android background receiver activities across diverse OEM devices.<br>• Exact font subsetting and PDF file sizes produced by macOS WebKit `createPDF` vs Windows WebView2 `PrintToPdf` on identical multi-page documents.<br>• Whether a non-searchable raster PDF fallback (`html2canvas` + `jsPDF`) should be retained or permanently rejected.<br>• Final product policy on duplicate handling (automatic save with badge vs. interactive prompt). |

### 6.2 Dated Authoritative Evidence & Source Register (As of October 16, 2026)

The following register documents the exact authoritative documentation sources, plugin ecosystem versions, platform support baselines, and empirical grounds for all architectural specifications:

#### 1. Platform Native APIs & System Frameworks
- **SQLite foreign key enforcement:** SQLite documents that foreign-key enforcement is configured per connection and must be enabled at runtime as required. Source: https://www.sqlite.org/foreignkeys.html and https://www.sqlite.org/pragma.html
- **Microsoft WebView2 COM API:**
  - *Interface:* `ICoreWebView2_7::PrintToPdf` (Win32 / C++ COM API).
  - *Source:* Microsoft Learn, WebView2 API Reference (`Microsoft.Web.WebView2.Core`), verified October 2026.
  - *Capability:* Supports direct headless generation of vector PDF files to a specified filesystem path without displaying the Windows Print Dialog. Requires a custom native Tauri Rust/COM FFI bridge.
- **Apple WebKit PDF API:**
  - *Method:* `WKWebView.createPDF(configuration:completionHandler:)` (iOS 14.0+, macOS 11.0+, iPadOS 14.0+).
  - *Source:* Apple Developer Documentation, WebKit Framework, verified October 2026.
  - *Capability:* Generates in-memory `NSData` byte stream of vector PDF content. On macOS, this buffer can be written directly to a designated file path via standard filesystem APIs. On iOS, presenting a user-accessible file destination requires bridging to `UIActivityViewController` or `UIDocumentPickerViewController`; direct silent disk write is restricted to app sandboxes.
- **Android Print Framework:**
  - *Method:* `PrintManager.print()` with `WebView.createPrintDocumentAdapter(String documentName)` (Android API 19+).
  - *Source:* Android Developers API Reference (`android.print.PrintManager`), verified October 2026.
  - *Constraint:* Public Android WebView APIs do not expose silent headless disk export; output must be routed through the Android system Print Spooler dialog, where the user selects "Save as PDF".
- **Android Context Text Selection:**
  - *Action:* `android.intent.action.PROCESS_TEXT` (Android API 23+).
  - *Source:* Android Developers API Reference (`android.content.Intent`), verified October 2026.
  - *Capability:* Allows an Activity with `mimeType="text/plain"` to appear directly in the text selection context menu.
- **Apple App Groups Framework:**
  - *Method:* `FileManager.default.containerURL(forSecurityApplicationGroupIdentifier:)` (iOS 8.0+).
  - *Source:* Apple Developer Documentation, App Extension Programming Guide, verified October 2026.
  - *Requirement:* Mandatory for inter-process data sharing between the host iOS app and its Share Extension. Requires paid Apple Developer Program enrollment and custom provisioning profile entitlements.

#### 2. Framework & Plugin Ecosystem (Evidence checked October 17, 2026)

**Version policy:** These are evidence snapshots, not a final dependency lockfile. The exact mutually compatible versions, license obligations, maintenance status, native build requirements, and security advisories MUST be rechecked in a disposable prototype before ratifying DEC-001/DEC-002. Do not add or upgrade dependencies in the current documentation-only review.

| Component | Evidence-backed baseline for prototype evaluation | Compatibility / limitation | Official source |
|---|---|---|---|
| Tauri core | Current v2 line; official release page reports `tauri` 2.12.3 and `@tauri-apps/api` 2.12.3 (Oct 10, 2026); CLI 2.12.2 | Evaluate the matching v2 plugin versions as a compatible set; exact pins belong in the prototype lockfile. | https://tauri.app/release/ and https://tauri.app/release/tauri/v2.12.3/ |
| Capacitor core | Current documented v8 line; use the latest mutually compatible stable v8 patch verified at the prototype gate (do not pin from this research note alone) | Capacitor 8 needs the current v8 native toolchain; the official environment guide notes Node.js 22+ and the supported Android Studio baseline. Confirm iOS/macOS/Xcode toolchain on a real build host. | https://github.com/ionic-team/capacitor/releases and https://capacitorjs.com/docs/getting-started/environment-setup |
| Inbound share target | `@capgo/capacitor-share-target` v8.x is listed as compatible with Capacitor v8 and actively maintained on its repository page | iOS still requires a native Share Extension target and App Group configuration; Android intent filters and cold-start paths require device/emulator testing. Plugin docs do not validate StudyPDF’s queue semantics by themselves. | https://github.com/Cap-go/capacitor-share-target |
| SQLite adapter | `@capacitor-community/sqlite` 8.1.1 is listed on npm as current and is intended for native/Electron SQLite | Uses SQLCipher even for unencrypted DBs, which may entail encryption export/self-classification obligations. Verify FTS5 availability, migration behavior, `PRAGMA foreign_keys`, and actual runtime support before selection. | https://www.npmjs.com/package/@capacitor-community/sqlite and https://github.com/capacitor-community/sqlite |
| Tauri global shortcut and SQL plugins | Tauri v2 plugin family | Verify exact compatible plugin release, permission/capability configuration, supported platforms, and current security advisories at prototype gate; no exact plugin patch is claimed here. | https://v2.tauri.app/plugin/global-shortcut/ and https://v2.tauri.app/plugin/sql/ |

**Important:** The previous v2.0/v6.0 version references are removed as current-version evidence. A stakeholder may still approve an older major only if there is a documented compatibility or support rationale and the selected plugin versions are demonstrably compatible; the register itself does not silently assume that rationale.

#### 3. Web Standards & Browser Share Target Support

- **MDN support boundary:** `share_target` is documented as Limited Availability and works for installed PWAs on supporting platforms; it must not be represented as a cross-browser/native-share-sheet guarantee. Source: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target
- **W3C Web Share Target API:**
  - *Source:* W3C Web Share Target API Specification (Editor's Draft / W3C Working Draft), MDN Web Docs, verified October 2026.
  - *Platform Support:* Supported in Chromium-based mobile browsers (Google Chrome for Android, Microsoft Edge for Android) when installed as a PWA via Web App Manifest `share_target`.
  - *Strict Platform Boundary:* **Not a v1.0-supported assumption on iOS Safari** based on the currently cited support evidence. Desktop browser share-target registration also varies by browser/platform; StudyPDF MUST NOT rely on it as a cross-platform native-share-target guarantee.

#### 4. Numerical Performance & Resource Estimates (Provisional Test Budgets)
- **Mobile Capture Dismissal Budget ($\le 1500$ ms):**
  - *Grounds:* Native Android Activity intent extraction and iOS Share Extension memory writes typically execute within 200–600 ms on modern hardware. The 1500 ms ceiling is a proposed internal development test budget to ensure non-blocking background dismissal across low-tier flash storage without ANR (Application Not Responding) risks.
- **iOS Share Extension Memory Budget (Provisional Only):**
  - Use 40–60 MB solely as an initial internal engineering budget if useful. It is not an Apple-published hard limit or guarantee. Record peak resident memory, device model, OS version, cold/warm path, attachment size, and termination outcomes from physical-device tests; revise the budget from evidence.

- **SQLite FTS5 Query Response Budget ($\le 100$ ms for 500 documents):**
  - *Grounds:* Standard SQLite FTS5 inverted index lookups using BM25 ranking on sub-1,000 document corpora execute in $< 5$ ms on modern NVMe and UFS storage. The 100 ms budget accommodates mobile CPU throttling and complex multilingual unicode61 tokenization.

---

## 7. Baseline Document Boundaries & Conflict Reconciliation

The repository contains two distinct architectural layers:

1. **Approved Web Application Baseline:**
   - Documented in root repository documents (`README.md`, `PROJECT_SPEC.md`, `SRS.md`, `ARCHITECTURE_DECISION.md`).
   - Defines a single-document web application that runs in the browser, processes pasted or typed text in memory with optional `localStorage` persistence, and exports via the browser print dialog (`window.print()`).
2. **Draft Cross-Platform Architecture Specifications:**
   - Documented in `docs/` (`CROSS_PLATFORM_SRS.md`, `DATA_MODEL_AND_PERSISTENCE.md`, `DECISION_REGISTER.md`, etc.).
   - Proposes a multi-document library, inbox triage system, SQLite/IndexedDB persistence engine, and native OS integrations across Windows 10/11 desktop, Android 14+, and iOS 17+.
3. **Normative Governance:**
   - The specifications in `docs/` do not modify, supersede, or invalidate the approved root baseline.
   - All proposals in `docs/` remain non-normative drafts subject to explicit stakeholder review and approval prior to any code implementation.
