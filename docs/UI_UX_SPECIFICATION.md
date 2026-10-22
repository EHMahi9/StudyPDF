# StudyPDF — Mobile & Desktop UI/UX Specification

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Information Architecture & Navigation Models

To optimize usability on both handheld touchscreen devices and multi-monitor desktop workstations, StudyPDF deliberately adopts platform-native navigation paradigms rather than forcing an identical layout across all screen form factors.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       STUDYPDF INFORMATION ARCHITECTURE                     │
├──────────────────────────────────────┬──────────────────────────────────────┤
│          MOBILE / TABLET             │           DESKTOP WORKSPACE          │
│          (Bottom Navigation)         │           (Sidebar Navigation)       │
├──────────────────────────────────────┼──────────────────────────────────────┤
│ 1. 📥 Inbox (Quick Triage Queue)     │ 1. 📥 Inbox (Incoming captures)      │
│ 2. 📚 Library (Collections & Docs)   │ 2. 📚 All Documents & Collections    │
│ 3. ✍️ Editor / Workspace (Active)    │ 3. 🏷️ Tags & Topic Taxonomy          │
│ 4. ⚙️ Settings & Privacy             │ 4. 🗄️ Verbatim Source Archives       │
│                                      │ 5. ⚙️ Settings, Appearance & Backups  │
├──────────────────────────────────────┴──────────────────────────────────────┤
│                          OVERLAY & MODAL EXPERIENCES                        │
│ - Native Share Target / Process Text HUD (Mobile)                           │
│ - Floating Quick Capture Palette (Configurable Hotkey, Desktop)             │
│ - Platform Pre-Export PDF Dialog (Windows COM / macOS WebKit / Web Print)   │
│ - Full-Text Search Drawer & Collection Selector                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

> [!NOTE]
> **Information Architecture & Domain Model Alignment (DEC-006 Option A):**  
> Core navigation strictly mirrors the persistent domain entities: **`Inbox`**, **`Library / All Documents`**, **`Collections`**, **`Tags`**, **`Trash`**, and **`Settings & Appearance`**. Prototype UI navigation concepts (`Templates`, `Favorites` observed in Figma mockups) are separate concepts that require explicit product definition, workflow mapping, and approval before adoption; the system does not infer or establish new persisted database entities based on navigation labels alone.

---

## 2. Mobile User Experience (Android & iOS)

### 2.1 Native Quick Capture Experience

#### Screen ID: `SCR-MOB-CAP-01`: Native Share Target Overlay
- **User Goal:** Rapidly save a ChatGPT, Claude, or browser answer without switching away from the active study session.
- **Trigger:** User taps "Share" inside ChatGPT/browser and selects "StudyPDF".
- **Visual Presentation:** A native modal bottom sheet (Android) or Share Extension view controller (iOS) rendered over the source application.
- **Component Layout:**
  1. **Header Bar:** StudyPDF Logo, source badge (`ChatGPT`, `Chrome`, or generic `Text Share`), and close button.
  2. **Payload Inspection Card:**
     - Title Preview (auto-detected from first line or heading).
     - Text Snippet Preview (first 180 characters with line clamp).
     - Content Metric Pills: Word count, character count, detected language (`English`, `বাংলা`, `Mixed`), and formatting tags (`Markdown`, `LaTeX Math`, `Code`). These are informational only and do not require a pre-save confirmation step.
  3. **Action Bar:**
     - Primary behavior: automatically enqueue after the user chooses StudyPDF; do not require an extra Save tap for ordinary supported payloads. Optional tag/note entry must not delay durable enqueue.
     - Post-save secondary action: **"Add Tag / Note"** (Adds classification metadata to the already-saved capture; it must not delay durable enqueue).
     - Dismiss Action: **"Cancel"**.
- **Automated Rapid Capture Flow:**
  - For any supported payload category, the receiver writes a durable queue item first, then shows confirmation (`Saved to StudyPDF`) and dismisses. A link-only payload is saved as a link reference and is never represented as a full captured answer. A failed write is shown as a failure, never as saved.
  - **iOS Extension Dismissal Lifecycle:** On iOS, completing the save calls `extensionContext?.completeRequest()`, terminating the extension process immediately. The extension UI displays confirmation before dismissal; it cannot display an in-app toast after the extension process has exited.
  - **Duplicate Detection Flow:** If identical text was previously saved, the capture is accepted as a new note or presents a non-destructive choice (prompt or badge: "Identical text captured recently") offering options: "Save Duplicate" or "View Existing Note". Inbound student content is never silently discarded.
- **Accessibility:**
  - **Web / WebView:** `role="dialog"` with `aria-modal="true"`. Screen reader announcement: *"StudyPDF Quick Capture: [Title Preview], [Word Count] words. Saved to StudyPDF."* only after the durable queue write succeeds.
  - **iOS Native Extension:** Uses native Apple accessibility APIs (`accessibilityLabel`, `accessibilityHint`, `accessibilityTraits`), distinct from webview DOM ARIA attributes.

#### Screen ID: `SCR-MOB-CAP-02`: Link-Only Inline Warning (DEC-004 Option A)
- **User Goal:** Prevent false confidence when an AI app shares only a web URL instead of full answer text. The link reference has already been durably saved to the queue; this warning informs the user about the saved item rather than acting as a pre-save gate.
- **Trigger:** System receives a payload consisting solely of a URL (`http://` or `https://`) without markdown body text.
- **Visual Presentation:** Prominent inline amber warning banner (`#D97706` / `#FDE68A`) placed in the capture workspace directly beside the captured URL reference, remaining visible when reviewed.
- **Component Layout:**
  1. **Mandatory Warning Label:** *"Link only — the original answer text was not received."*
  2. **Explanatory Notice:** *"The source application shared a web link rather than the text of your AI response. StudyPDF is an offline-first app and does not scrape login-protected conversation pages."*
  3. **Received Link Display:** Monospace truncated URL container with copy button.
  4. **Available Actions:**
     - **"Paste Full Text from Clipboard"**: Reads the clipboard only after explicit user action, attaches the copied text to the note, and preserves the link reference.
     - **"Save as Bookmark Only"**: Retains the bookmark reference with optional user notes.
     - **"Open Link in Browser"**: Opens the saved URL only after an explicit user tap.
     - **"Dismiss / Cancel"**: Dismisses without saving or closes the warning.

#### Screen ID: `SCR-MOB-CAP-03`: Android Context Selection Activity (`ACTION_PROCESS_TEXT` - Optional / MAY)
- **User Goal:** Capture a specific highlighted definition, code block, or formula directly as a secondary, optional capture route (pending formal ratification of DEC-003).
- **Trigger:** User highlights text $\rightarrow$ system floating context menu appears $\rightarrow$ user selects "StudyPDF".
- **Visual Presentation:** Non-disruptive translucent HUD acknowledgement.
- **Behavior & Activity Architecture:**
  - Because Android dispatches `PROCESS_TEXT` intents to an Activity, the system cannot guarantee that an application process or Activity instance is never initialized.
  - The handling Activity is configured with `Theme.Translucent.NoTitleBar` or `Theme.NoDisplay`.
  - It extracts `Intent.EXTRA_PROCESS_TEXT`, enqueues the snippet as a Category C (`selected_text`) capture with `route: 'mobile_text_selection'` (displayed in UI with badge "Selection"), shows a brief HUD confirmation, and immediately calls `finish()` without rendering the main application workspace or interrupting the user's primary reading flow.
  - *Architectural Status:* Optional secondary capability (`PLAT-AND-002` [MAY]). The standard Share Target (`SCR-MOB-CAP-01`) remains the mandatory, primary capture flow.

---

### 2.2 Mobile Inbox & Triage Experience

#### Screen ID: `SCR-MOB-INB-01`: Inbox Queue View
- **User Goal:** Review captured notes, generate Study Notes, move them to collections, or export them.
- **Layout (Mobile Single-Column):**
  - **Top Bar:** App title, search icon, filter icon, and unread capture badge counter.
  - **Quick Filter Chips (Horizontal Scroll):** `All (14)`, `Unread (5)`, `Study Notes (4)`, `Snippets (3)`, `Links (2)`.
  - **Capture Card List:**
    - Cards display: Capture category icon (`Text`, `Snippet`, `Link`), Auto-Title, Capture Date & Relative Time (`2h ago`), Word Count, and Bengali language badge if Indic glyphs are detected.
    - Right-swipe gesture on card: **"Move to Collection"** (prompts quick folder picker).
    - Left-swipe gesture on card: **"Delete"** (shows a 5-second undo snackbar before applying the pending deletion). For an unmaterialized raw capture, permanent deletion and queue tombstoning occur only after the undo window expires; for a document, delete may move it to `trash` until the user permanently deletes it.
    - Card Tap: Opens document in workspace.
  - **Bottom Floating Action Button (FAB):** `+ New Note` (triggers manual paste workspace).

#### Screen ID: `SCR-MOB-INB-02`: Empty Inbox State
- **Visual Presentation:** Clean illustration with centered academic paper graphic.
- **Text:** *"Your Inbox is Clear"*
- **Subtext:** *"Share responses directly from ChatGPT, Claude, or your browser to capture them here for offline study."*
- **Helper Cards:** 2-step visual walkthrough demonstrating Android/iOS share sheet actions.

---

### 2.3 Mobile Document Workspace & PDF Export

#### Screen ID: `SCR-MOB-DOC-01`: Mobile Document Workspace
- **Layout:**
  - **Header Bar:** Back button (to Inbox/Library), Document Title (editable on tap), Mode Toggle Pill (`Faithful` vs `Study Notes`), and Export Action (`📥 PDF`).
  - **Sub-Header Toolbar:**
    - Active Mode Indicator: *"Mode 1: Faithful Verbatim"* or *"Mode 2: Study Notes (Rule-Based)"*.
    - Tab Switcher (Study Notes mode only): `[Preview]` | `[Edit Review]`.
  - **Document Sheet Scroll Container:**
    - White paper background (`#FFFFFF`) with elevation shadow even when application shell is in dark mode.
    - Responsive padding ($16$ px margins on mobile).
    - Formatted Markdown: Headings, bulleted lists, syntax-highlighted code with horizontal scroll, GFM comparison tables, and vector KaTeX equations.
    - Collapsible Verbatim Archive at bottom (`<details>` block).

#### Screen ID: `SCR-MOB-EXP-01`: Mobile PDF Export Sheet
- **User Goal:** Generate clean, print-ready PDF and share it with local printer, Files app, messaging apps, or classmates.
- **Export Interaction Architecture (DEC-005 Option A):**
  - Mobile PDF export invokes the platform's native share/save sheet (`UIActivityViewController` on iOS) post-compilation.
  - **Android Implementation Feasibility Spike (DEC-005 Open Gap):** On Android, standard web-to-print dispatches to `PrintManager.print()`, opening the system print dialog ("Save as PDF"), which does not yield an in-memory PDF stream for `ACTION_SEND`. Direct share sheet invocation on Android requires an isolated technical spike before handoff/implementation to evaluate headless canvas/PDF compilation or native print adapter capture.
- **Layout:**
  - Sheet Title: *"Export Study PDF"*
  - Suggested Filename Field: Pre-filled with `StudyPDF-[Mode]-[Topic]-[Date].pdf`.
  - Page Options: Paper Size (`A4` [Default] / `US Letter`), Orientation (`Portrait`), Margins (`Standard`).
  - Primary Button: **"Share / Save PDF"** (compiles vector PDF and triggers native platform share sheet / print spooler).
  - Secondary Button: **"Download Image PDF (Fallback)"** (with explicit warning that text is non-searchable).

---

## 3. Desktop User Experience (Windows 10/11 Desktop v1.0)

*Platform Scope:* Windows 10/11 Desktop is the initial desktop target platform for v1.0. macOS and Linux support remain post-v1.0 roadmap targets.

### 3.1 Desktop Floating Quick Capture Palette

#### Screen ID: `SCR-DSK-CAP-01`: Floating Quick Capture Window
- **User Goal:** Capture copied AI responses instantly while coding or writing, without disrupting active window focus.
- **Trigger:** System global shortcut (Proposed Default: `Ctrl+Shift+S` on Windows; fully user-configurable to prevent host OS conflicts).
- **Window Specifications:**
  - Dimensions: $640 \times 400$ px, centered on the primary monitor.
  - Style: Frameless / undecorated (`decorations: false`), rounded corners ($12$ px), deep drop shadow (`elevation: 24dp`), `alwaysOnTop: true`.
- **Component Hierarchy:**
  1. **Top Bar:** StudyPDF Mini Logo, Shortcut Hint (`Esc to close`), and Status Indicator (`Clipboard inspected on hotkey`).
  2. **Auto-Populated Content Preview:**
     - If clipboard contains text: Displays detected title in bold, followed by a truncated 3-line monospace preview with syntax highlighting.
     - Note: Clipboard is accessed strictly in response to the user's shortcut trigger, never via background monitoring.
     - Content Badges: `Markdown detected`, `142 words`, `2 code blocks`.
     - Target Collection Selector: Quick dropdown defaulting to `Inbox` (can be changed via arrow keys).
  3. **Action Footer:**
     - Primary Button: **"Save Note"** (`Enter` key shortcut).
     - Secondary Button: **"Open in Full Workspace"** (`Ctrl+Enter`).
     - Dismiss Button: **"Cancel"** (`Esc`).
- **Keyboard Workflow:**
  $$\text{Copy in ChatGPT} \xrightarrow{\text{Ctrl+C}} \text{Hit Shortcut} \xrightarrow{\text{Configured Hotkey}} \text{Inspect Preview} \xrightarrow{\text{Hit Enter}} \text{Saved \& Palette Closes}$$
  Target interaction duration: proposed budget $< 1.5$ seconds. Zero mouse movement required.

---

### 3.2 Desktop Full Workspace

#### Screen ID: `SCR-DSK-WKS-01`: Adaptive Three-Pane Desktop Workspace (DEC-001 Option B)
- **User Goal:** Search, organize, review, edit, and export publication-grade academic notes in an adaptive workstation layout.
- **Topology & Behavior (DEC-001 Option B):**
  - **Wide Display View ($\ge 1280$ px):** Displays full three-pane layout: Navigation Sidebar (left, $240$ px), Document List (middle, $320$ px), and Document Workspace (right, flexible).
  - **Focused Writing Mode:** On narrower viewports ($< 1280$ px) or upon explicit user toggle (`Ctrl+\` or collapse buttons), the left sidebar and middle list smoothly collapse, presenting a dedicated full-width editor and preview canvas to eliminate visual clutter.
  - *Open Design Detail:* Exact collapse animation curves, breakpoint thresholds ($1280$ px vs $1440$ px), and splitter handle dragging mechanics remain open design specifications to be finalized during the visual handoff pass.
- **Layout Diagram (Screen Width $\ge 1280$ px):**
  ```
  ┌───────────────┬────────────────────────────┬────────────────────────────────────────────────────────┐
  │   SIDEBAR     │       DOCUMENT LIST        │                  DOCUMENT WORKSPACE                    │
  │   (240px)     │          (320px)           │                     (Flexible)                         │
  ├───────────────┼────────────────────────────┼────────────────────────────────────────────────────────┤
  │ 🔍 Search     │ 📥 Inbox (5)               │ Header: Document Title, Mode Pill, Export PDF Button   │
  │               │ ────────────────────────── │ ────────────────────────────────────────────────────── │
  │ 📥 Inbox (5)  │ [Card 1: Bubble Sort]      │ Mode Selector: [Mode 1: Faithful] [Mode 2: Notes]      │
  │ 📚 All Notes  │   CS 301 • 142 words       │ Workspace Tabs: [Source Input] [Review] [Split View]   │
  │               │   "Bubble Sort is an..."   │ ────────────────────────────────────────────────────── │
  │ COLLECTIONS   │                            │ ┌─────────────────────────┬──────────────────────────┐ │
  │ • CS 301      │ [Card 2: Mitochondria]     │ │  RAW INPUT / REVIEW     │  A4 LIVE PREVIEW SHEET   │ │
  │ • Bio 101     │   Biology • 340 words      │ │                         │                          │ │
  │ • Linguistics │   "Mitochondria are..."    │ │  # Title                │  [Academic Title Header] │ │
  │               │                            │ │                         │                          │ │
  │ ⚙️ Settings   │ [Card 3: Bengali Grammar]  │ │  Paragraph text...      │  Crisp Vector Math &     │ │
  │ 🗑️ Trash      │   Bangla • 210 words       │ │                         │  HarfBuzz Bengali Script │ │
  └───────────────┴────────────────────────────┴─┴─────────────────────────┴──────────────────────────┴─┘
  ```

- **Pane 1 (Navigation Sidebar - 240px):**
  - Instant Search trigger with hotkey badge (`/` or `Ctrl+F`).
  - System Views: `Inbox`, `All Documents`, `Verbatim Archives`.
  - Collections List: Displays flat, single-level collections with document counts and color badges (DEC-006 Option A).
  - Storage Diagnostics & Settings footer.
- **Pane 2 (Document List - 320px):**
  - Sort selector (`Newest First`, `Title`, `Word Count`).
  - Active document card highlighting with left accent border.
  - Multi-select capability for batch export or batch deletion.
- **Pane 3 (Active Document Workspace - Flexible):**
  - Supports Split View (Editor on Left, A4 Sheet Preview on Right), Editor Only, or Preview Only.
  - Preserves exact A4 paged simulation view (`210mm` scaled aspect ratio) with isolated white paper background (`#FFFFFF`).

---

## 4. UI States & Exception Handling

### 4.1 State Matrix Across Screens
| State | Visual Indicator | User Feedback | Permitted Actions |
| :--- | :--- | :--- | :--- |
| **Idle / Ready** | Clean input workspace with blinking cursor | None | Paste text, drag file, select mode |
| **Ingesting** | Subtle progress bar under toolbar | "Normalizing content..." | Non-blocking |
| **Durable Save Success** | Green checkmark icon with pulse animation | "Saved to Inbox" (Toast / HUD) | Click to open, Undo |
| **Link-Only Detected** (DEC-004 Option A) | Amber warning banner (`#D97706`) | "Link only — the original answer text was not received." | Save link, Paste text, Cancel |
| **Duplicate Detected** | Yellow badge or prompt | "Identical note in Inbox" | Non-destructive options: Save duplicate note, View existing note (never silently dropped) |
| **Offline Mode** | Quiet gray cloud-with-slash badge | "Offline — saving to local database" | Full local functionality |
| **Storage Warning** | Amber notice in settings | "Local storage exceeds configurable threshold" | Review storage, Clear cache, Export backup |
| **Parse Error (Malformed)**| Gentle fallback banner | "Rendered using safe plain text" | Edit source markdown |
| **Empty Inbox / First Run** (DEC-008 Option A) | Centered illustration with guide card | "Your Inbox is ready for your first study note." | Trigger Quick Capture (`Ctrl+Shift+S`), Paste text, or Create Sample Note |
| **Storage & Diagnostics** (DEC-008 Option A) | Detailed diagnostic panel in Settings | Displays SQLite size, attachment payload size, and pending queue counts | Inspect counts, Trigger manual queue retry, "Clear All Local Data" |
| **Destructive Reset Confirmation** (DEC-008 Option A) | Two-step confirmation modal with red warning badge | "Permanently erase all local SQLite records, attachments, and queued captures?" | Cancel (default focus), Confirm Permanent Erase |
| **Incomplete Cleanup Error** (DEC-008 Option A) | High-contrast error banner (`#DC2626`) | "Partial reset: [N] locked files could not be erased. Check filesystem permissions." | Dismiss, View Diagnostic Log, Retry Cleanup |
| **Quick Capture Empty Clipboard** (DEC-008 Option A) | Info tooltip in Quick Capture palette | "Clipboard is empty or does not contain text." | Type manual title/note, Dismiss (`Esc`) |
| **Quick Capture Hotkey Conflict** (DEC-008 Option A) | Amber badge in Settings / Palette header | "Global shortcut conflict detected. Using fallback shortcut." | Remap shortcut in Settings |
| **Share Ingress Unsupported MIME** (DEC-008 Option A) | Native dialog or dismissible bottom sheet | "Unsupported file type. StudyPDF accepts text, markdown, and links." | Dismiss |
| **Share Ingress Truncated Payload** (DEC-008 Option A) | Warning pill in Share Sheet review | "Shared content exceeds 500 KB and was safely truncated." | Save truncated draft, Cancel |
| **Export Failure / Timeout** (DEC-008 Option A) | Inline error banner in Export Sheet | "PDF compilation timed out or failed. Vector engine error: [Code]." | Retry Compilation, Download Image Fallback, View Diagnostics |
| **Keyboard Focus Ring** (DEC-008 Option A) | High-visibility dual-tone focus outline (3:1 contrast) | Clear focus outline across all interactive controls | Tab / Shift+Tab navigation, Enter / Space activation |

---

## 5. Accessibility & Interaction Specifications

### 5.1 Keyboard Shortcuts Map (Desktop)
| Shortcut | Action | Scope |
| :--- | :--- | :--- |
| `Ctrl+Shift+S` / `Cmd+Shift+S` (Configurable) | Open Quick Capture Window | Global (System-wide) |
| `Enter` | Save Note and Dismiss | Quick Capture Window |
| `Esc` | Cancel / Dismiss Window | Quick Capture Window, Modals |
| `Ctrl+Enter` / `Cmd+Enter` | Save and Open in Full Workspace | Quick Capture Window |
| `Ctrl+P` / `Cmd+P` | Open PDF Export Modal | Document Workspace |
| `Ctrl+1` / `Cmd+1` | Switch to Faithful Mode | Document Workspace |
| `Ctrl+2` / `Cmd+2` | Switch to Study Notes Mode | Document Workspace |
| `Ctrl+\` | Toggle Sidebar/List Collapse (Focused Mode) | Full Workspace |
| `/` or `Ctrl+F` | Focus Search Input | Full Workspace |
| `Tab` / `Shift+Tab` | Navigate Interactive Elements | All Screens |

### 5.2 Screen Reader Announcements
1. **Mode Switch:** When toggling between Faithful and Study Notes, announce:  
   *"Mode changed to [Faithful PDF / Study Notes]. Document re-rendered."*
2. **Export Modal:** When export modal opens, announce:  
   *"Export PDF Dialog. Suggested filename: [Filename]. Press Enter to open Print Window."*
3. **Capture Toast:** When quick capture succeeds, trigger an `aria-live="polite"` region:  
   *"Note successfully saved to StudyPDF Inbox."*
4. **Link-Only Warning:** When ingesting a URL without body text, announce via `aria-live="assertive"`:  
   *"Warning: Link only — the original answer text was not received."*

### 5.3 Theme & Appearance System (DEC-007 Option A)
- **User-Switchable Dual Theme:** StudyPDF v1.0 requires complete user-switchable Light and Dark themes for the application shell and UI controls.
- **Document-Paper Isolation Invariant:** The document preview sheet and exported PDF pages MUST remain strictly isolated as white paper (`#FFFFFF`) with dark academic typography regardless of whether the surrounding UI shell is set to Light or Dark mode. Application shell dark theme styles MUST NEVER invert, tint, or bleed into the simulated paper sheet or PDF export canvas.
- **Open Design Details:**
  1. *System Default Policy:* Whether the initial application appearance strictly follows host OS system preferences (`prefers-color-scheme`) or boots into a deterministic light default remains an open design specification to resolve before UI handoff.
  2. *Preference Persistence:* The exact client-side storage key and cross-session persistence contract (e.g., `theme: "system" | "light" | "dark"`) remain open design specifications to resolve before UI handoff.

---

## 6. Acceptance Criteria for UI/UX Specification

1. **AC-UI-01 (Share Sheet Speed):** Native mobile share sheet saves raw payload and dismisses within proposed internal engineering test budget of $\le 1500$ ms (this is a development test budget, not an official platform limit, open for measurement and revision on supported hardware).
2. **AC-UI-02 (Link Disclaimer Clarity):** Any URL-only share displays the mandatory exact warning: *"Link only — the original answer text was not received."* without claiming conversation text was captured.
3. **AC-UI-03 (Quick Capture Keyboard Operability):** Desktop Quick Capture window allows complete capture cycle (open $\rightarrow$ inspect $\rightarrow$ save) strictly using the configured shortcut and `Enter` without mouse input.
4. **AC-UI-04 (Paper Contrast Independence):** The document sheet in the preview workspace remains visually isolated with dark text on white paper (`#FFFFFF`) in both light and dark application themes.
5. **AC-UI-05 (Touch Target Compliance):** All mobile buttons and touchable rows measure $\ge 48 \times 48$ dp on Android and $\ge 44 \times 44$ pt on iOS.
6. **AC-UI-06 (Desktop Adaptive Three-Pane Behavior):** On viewports $\ge 1280$ px, the desktop shell presents three panes simultaneously; on viewports $< 1280$ px or via `Ctrl+\`, sidebar and list panes collapse into a focused editor canvas (DEC-001 Option B).
7. **AC-UI-07 (Empty & First-Run Visual Guidance):** When Inbox contains zero documents, an empty state card displays quick capture instructions, hotkey badges, and a sample note creation button (DEC-008 Option A).
8. **AC-UI-08 (Diagnostics & Clear Confirmation):** The Storage & Diagnostics screen displays real-time local SQLite and attachment sizes; triggering "Clear All Local Data" presents a two-step confirmation dialog with explicit focus trap on Cancel (DEC-008 Option A).
9. **AC-UI-09 (Export Recovery & Error Presentation):** If PDF compilation times out or fails, an inline error sheet appears with a retry action, fallback image download, and access to error logs (DEC-008 Option A).
10. **AC-UI-10 (Theme Switching Integrity):** Toggling between Light and Dark themes updates all application chrome, panels, and dialogs within $100$ ms while preserving the `#FFFFFF` paper canvas unchanged (DEC-007 Option A).
