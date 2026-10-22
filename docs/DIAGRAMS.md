# StudyPDF — Architectural & Visual Diagram Package

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Document Overview

This document contains the complete visual and architectural diagram package for StudyPDF's cross-platform expansion. Every diagram is provided in editable, standard GitHub-Flavored **Mermaid** syntax, accompanied by a brief technical explanation of the architectural question it answers.

> [!NOTE]
> **Mermaid Verification Status (Corrective Review):** This documentation revision has not independently re-run the original Mermaid v10.9.8 parser/render job. The earlier author-reported result is not treated as re-verified in this review. Before approval, run the current diagram blocks through the declared Mermaid version, store the command/version/output as evidence, and visually inspect rendered SVGs/screenshots for label overlap, legibility, and architectural correctness.

---

## 1.1 Cross-Document Diagram Invariants

Diagrams must reflect the same normative rules as the SRS and Data Model: (a) a stable `queueId` survives iOS App Group JSON import and retries; (b) SQLite capture insertion and queue completion share one transaction with foreign keys enabled per connection; (c) database commit and filesystem operations are not one atomic resource and therefore use staging/recovery; (d) Study Notes are persisted in `study_notes`; and (e) the 40–60 MB figure is only a provisional internal measurement budget, not an Apple hard limit. Diagrams are explanatory drafts; they do not establish that a prototype has been implemented or tested.

---

## 2. Diagram 1: System Context Diagram (C4 Level 1)

### Purpose & Architectural Question
*What external systems, user personas, and local boundary conditions interact with StudyPDF?*  
This diagram illustrates how students interact with external AI providers, operating systems, and StudyPDF, emphasizing the strict local-first privacy boundary where no conversation text ever leaves the user's personal hardware.

```mermaid
flowchart TD
    User["Student / Learner (User)"]
    
    subgraph ExternalEcosystem["External Ecosystem (Untrusted / Cloud)"]
        AIApps["Conversational AI Platforms\n(ChatGPT, Claude, Gemini, DeepSeek)"]
        WebBrowsers["Standard Web Browsers\n(Chrome, Safari, Firefox, Edge)"]
    end

    subgraph UserDevice["Physical User Device (Local Hardware Boundary)"]
        OS["Operating System\n(Windows 10/11 Desktop, Android 14+, iOS 17+, Web;\nmacOS & Linux post-v1.0 roadmap)"]
        LocalFileSys["Device Local Storage\n(Sandboxed SQLite & Attachments)"]
        LocalPrinters["Local Printer / PDF Spooler\n(Native OS Paged-Media Engine)"]
        
        subgraph StudyPDFApp["StudyPDF Application (Air-Gapped Local-First Core)"]
            CaptureLayer["Inbound Quick Capture Layer\n(Share Sheet / Hotkey)"]
            CoreEngine["Processing & Normalization Engine\n(Markdown, Study Notes Heuristics, KaTeX)"]
            StorageAdapter["Decoupled Storage Adapter\n(ACID SQLite / IndexedDB)"]
            ExportPipeline["High-Fidelity PDF Export Pipeline\n(Chromium/WebKit HarfBuzz Paged-Media)"]
        end
    end

    User -->|"Interacts with & asks questions"| AIApps
    User -->|"Researches academic topics"| WebBrowsers
    AIApps -->|"Shares response via native OS intent"| OS
    WebBrowsers -->|"Copies text / shares link"| OS
    
    OS -->|"Dispatches intent / hotkey trigger"| CaptureLayer
    CaptureLayer -->|"Raw text stream"| CoreEngine
    CoreEngine -->|"Persists structured notes"| StorageAdapter
    StorageAdapter <-->|"Read/Write sandboxed records"| LocalFileSys
    
    User -->|"Reviews, edits & triggers export"| ExportPipeline
    ExportPipeline -->|"Dispatches print spool / vector file"| LocalPrinters

    classDef boundary fill:#f8fafc,stroke:#0f766e,stroke-width:2px;
    classDef external fill:#f1f5f9,stroke:#64748b,stroke-dasharray: 5 5;
    class ExternalEcosystem external;
    class UserDevice boundary;
```

---

## 3. Diagram 2: Cross-Platform Container & Component Architecture

### Purpose & Architectural Question
*How do native platform shells encapsulate the shared React/TypeScript application core, and where do platform adapters decouple native OS I/O?*

```mermaid
flowchart TD
    subgraph NativeShells["Native Platform Shells (Platform-Specific Layer)"]
        AndroidShell["Android Native Shell (Capacitor)\n- IntentReceiver Activity\n- ProcessText Activity"]
        iOSShell["iOS Native Shell (Capacitor)\n- Native Share Extension Target\n- App Group Bridge"]
        DesktopShell["Windows Desktop Shell (Tauri 2)\n- Configurable Global Shortcut Hook\n- Windows WebView2 COM (macOS/Linux roadmap)"]
        WebShell["Web Browser Shell\n- PWA Service Worker\n- window.print() Engine"]
    end

    subgraph AdapterLayer["Unified Platform Adapter Layer (TypeScript Interfaces)"]
        CaptureAdapter["Inbound Capture Adapter\n(Queue Drainer, Intent Parser)"]
        StorageAdapter["Decoupled Storage Adapter\n(SQLite / IndexedDB / Memory)"]
        PrintAdapter["Print & PDF Export Adapter\n(Windows COM / macOS WebKit / Web Print)"]
        ClipboardAdapter["Explicit Clipboard Adapter\n(Tauri Plugin / Web Clipboard)"]
    end

    subgraph SharedCore["Shared Application Core (React 19 + TypeScript)"]
        Normalizer["Markdown Normalizer\n(stripCopyArtifacts, cleanWhitespace)"]
        Parser["CommonMark + GFM Parser\n(DOMPurify Sanitization, KaTeX Math)"]
        Heuristics["Study Notes Heuristic Engine\n(Takeaways, Glossary, Checklists)"]
        UIComponents["Design System & UI Components\n(Inbox, Workspace, History, A4 Sheet)"]
    end

    AndroidShell --> CaptureAdapter
    iOSShell --> CaptureAdapter
    DesktopShell --> CaptureAdapter
    DesktopShell --> ClipboardAdapter
    DesktopShell --> PrintAdapter
    WebShell --> PrintAdapter

    CaptureAdapter --> Normalizer
    Normalizer --> Parser
    Parser --> Heuristics
    Heuristics --> UIComponents

    UIComponents <--> StorageAdapter
    StorageAdapter --> AndroidShell
    StorageAdapter --> iOSShell
    StorageAdapter --> DesktopShell
    StorageAdapter --> WebShell

    classDef shared fill:#ecfdf5,stroke:#0f766e,stroke-width:2px;
    classDef native fill:#eff6ff,stroke:#2563eb,stroke-width:1px;
    classDef adapter fill:#fffbeb,stroke:#d97706,stroke-width:1px;
    class SharedCore shared;
    class NativeShells native;
    class AdapterLayer adapter;
```

---

## 4. Diagram 3: Native Mobile Capture Sequence (End-to-End)

### Purpose & Architectural Question
*What is the exact call sequence from the user sharing an AI answer to the quick dismissal returning them to their source app?*

```mermaid
sequenceDiagram
    autonumber
    actor Student as Student (User)
    participant AIApp as ChatGPT / Claude Mobile App
    participant OS as Mobile OS (Android / iOS)
    participant Ext as Native Capture Target / Extension
    participant Storage as Durable Queue (SQLite / App Group JSON)
    participant Toast as Native HUD / Toast Overlay

    Student->>AIApp: Taps "Share" on AI response
    AIApp->>OS: Dispatches system share sheet (ACTION_SEND / UIActivity)
    OS->>Student: Displays system share targets
    Student->>OS: Selects "StudyPDF"
    OS->>Ext: Invokes target with text payload
    
    activate Ext
    Ext->>Ext: Categorize payload (Full Text vs Link Only)
    Ext->>Ext: Generate internal queue_id (UUIDv4) and SHA-256 integrity hash
    Ext->>Storage: Execute atomic durable write (SQLite capture_queue / App Group JSON)
    Storage-->>Ext: Commit acknowledged
    Ext->>Toast: Render non-blocking HUD ("Saved to Inbox")
    Ext->>OS: Complete request (dismiss share sheet)
    deactivate Ext

    OS->>AIApp: Restores active window focus
    Student->>AIApp: Continues studying without interruption
```

---

## 5. Diagram 4: Android Shared-Content & Selected-Text Ingestion

### Purpose & Architectural Question
*How does Android distinguish between whole-answer sharing via `ACTION_SEND` and partial snippet capture via `ACTION_PROCESS_TEXT`?*

```mermaid
flowchart TD
    Start["User selects action on Android Device"] --> Decision{"Capture Action Type"}
    
    Decision -->|"Full Answer Share"| ShareSheet["User taps 'Share' button in ChatGPT"]
    Decision -->|"Highlighted Snippet"| TextSelect["User highlights text passage in any app"]

    ShareSheet --> TriggerSend["OS fires Intent: android.intent.action.SEND\n(MIME: text/plain)"]
    TextSelect --> TriggerProcess["OS fires Intent: android.intent.action.PROCESS_TEXT\n(Extra: EXTRA_PROCESS_TEXT)"]

    TriggerSend --> ReceiverActivity["StudyPDF Translucent Capture Activity"]
    TriggerProcess --> ReceiverActivity

    ReceiverActivity --> InspectPayload{"Inspect Inbound Payload"}

    InspectPayload -->|"Only contains http:// or https://"| FlagLink["Mark as Category B: Link-Only\nDisplay Warning: 'Link only — answer text not received'"]
    InspectPayload -->|"Selection: route: 'mobile_text_selection'"| FlagSnippet["Mark as Category C: Selected Snippet\nGenerate auto-title from first 40 chars"]
    InspectPayload -->|"Full Markdown Text Body"| FlagFull["Mark as Category A: Full Text\nPreserve raw text verbatim"]

    FlagLink --> SaveQueue["Commit record to local SQLite inbox queue (capture_queue)"]
    FlagSnippet --> SaveQueue
    FlagFull --> SaveQueue

    SaveQueue --> ToastHUD["Display HUD Toast: 'Saved to StudyPDF'\n(Proposed budget <= 1500 ms)"]
    ToastHUD --> FinishActivity["Call finish() -> Return focus to source app"]
```

---

## 6. Diagram 5: iOS Share Extension & Durable App Group Handoff

### Purpose & Architectural Question
*How does StudyPDF safely transfer data between the isolated iOS Share Extension process and the main application container without hitting memory limits?*

```mermaid
sequenceDiagram
    autonumber
    actor User as User in Safari / ChatGPT
    participant Host as Host App (Safari / ChatGPT)
    participant Ext as iOS Share Extension (Process A: provisional internal memory budget — measure on devices)
    participant Container as Shared App Group Container (group.com.studypdf.app)
    participant MainApp as StudyPDF Main App (Process B)

    User->>Host: Taps Share -> Selects StudyPDF
    Host->>Ext: Launches extension process via NSExtensionContext
    activate Ext
    Ext->>Ext: Extract NSItemProvider (kUTTypePlainText / kUTTypeURL)
    Ext->>Ext: Generate stable queueId once and compute SHA-256
    Ext->>Container: Atomically write JSON containing the stable queueId to Shared App Group queue
    Container-->>Ext: Atomic queue file durable — queueId preserved for retry
    Ext->>Host: completeRequest(returningItems: nil)
    deactivate Ext
    Host->>User: Dismisses sheet, resumes host app

    Note over User,MainApp: Later... User opens StudyPDF
    User->>MainApp: Launches StudyPDF
    activate MainApp
    MainApp->>MainApp: onResume / onMount check
    MainApp->>Container: Scan Shared App Group Directory for *.json
    Container-->>MainApp: Returns pending capture files
    MainApp->>MainApp: Parse, deduplicate, and INSERT INTO local SQLite
    MainApp->>Container: Unlink & delete processed queue files
    MainApp->>User: Displays updated Inbox with new capture badge
    deactivate MainApp
```

---

## 7. Diagram 6: Desktop Global Shortcut & Clipboard Capture Sequence

### Purpose & Architectural Question
*How does the desktop Quick Capture palette read clipboard text explicitly upon shortcut trigger without background surveillance?*

```mermaid
sequenceDiagram
    autonumber
    actor User as Student in VS Code / Browser
    participant OS as Windows / macOS OS
    participant ShortcutPlugin as Tauri Global Shortcut Plugin
    participant CaptureWindow as Frameless Quick Capture Palette
    participant Clipboard as Tauri Clipboard Plugin
    participant Database as Local SQLite Database

    User->>User: Selects & copies AI text (Ctrl+C)
    User->>OS: Presses Global Hotkey (Ctrl+Shift+S)
    OS->>ShortcutPlugin: Hotkey event detected
    ShortcutPlugin->>CaptureWindow: Show window (alwaysOnTop: true, centered)
    
    activate CaptureWindow
    CaptureWindow->>Clipboard: read_text() (Explicit, on-demand read)
    Clipboard-->>CaptureWindow: Returns copied string
    CaptureWindow->>CaptureWindow: Parse title, word count, detect Markdown
    CaptureWindow->>User: Displays preview card with "Save" highlighted

    alt User confirms save (Presses Enter)
        CaptureWindow->>Database: INSERT INTO documents (status: 'inbox')
        Database-->>CaptureWindow: Acknowledged
        CaptureWindow->>CaptureWindow: Clear memory clipboard buffer
        CaptureWindow->>OS: Hide window & restore previous focus
    else User cancels (Presses Esc)
        CaptureWindow->>CaptureWindow: Discard buffer
        CaptureWindow->>OS: Hide window immediately
    end
    deactivate CaptureWindow
```

---

## 8. Diagram 7: Entity-Relationship (ER) Diagram / Data Model

### Purpose & Architectural Question
*What are the database entities, tables, fields, and relational foreign keys governing local persistence?*

```mermaid
erDiagram
    CAPTURE_QUEUE ||--o| CAPTURES : "completed queue creates at most one capture"
    CAPTURES ||--o| DOCUMENTS : "normalized into"
    CAPTURES ||--o{ ATTACHMENTS : "owns raw attachments before transfer"
    COLLECTIONS ||--o{ DOCUMENTS : "organizes (flat v1)"
    DOCUMENTS ||--o{ ATTACHMENTS : "contains"
    DOCUMENTS ||--o{ DOCUMENT_TAGS : "tagged with"
    TAGS ||--o{ DOCUMENT_TAGS : "categorizes"
    DOCUMENTS ||--o| STUDY_NOTES : "heuristics extracted"

    CAPTURE_QUEUE {
        string queue_id PK "Stable across retries and App Group handoff"
        string client_retry_id "Optional internal retry key"
        string os_delivery_id "Optional; not supplied universally"
        string payload_hash "Nullable only after deletion tombstone"
        string status "pending | processing | completed | failed"
        string created_capture_id FK "Unique nullable capture reference"
        integer is_tombstone "1 means redacted replay-prevention tombstone"
        integer retry_count "Retry counter"
    }

    CAPTURES {
        string id PK "UUID"
        string raw_text "Verbatim text received"
        string source_url "Optional original URL"
        string source_app_hint "e.g. ChatGPT, Chrome"
        string route "mobile_share_target, mobile_text_selection, desktop_global_shortcut, manual_paste, file_import"
        string category "full_text, link_only, selected_text, attachment_only"
        string payload_hash "SHA-256 deduplication"
        integer received_at "Unix timestamp ms"
    }

    COLLECTIONS {
        string id PK "UUID"
        string name "Flat collection title"
        string color_hex "Badge color"
        string icon_name "Icon identifier"
        integer sort_order "Display order"
        integer created_at "Unix timestamp ms"
        integer updated_at "Unix timestamp ms"
    }

    DOCUMENTS {
        string id PK "UUID"
        string capture_id FK "References captures.id"
        string collection_id FK "References collections.id"
        string title "Extracted or edited title"
        string source_text "100% verbatim source"
        string processed_markdown "Active Markdown body"
        string custom_notes_markdown "User modified review text"
        string mode "faithful | study-notes"
        string status "inbox | active | archived | trash"
        integer word_count "Calculated words"
        integer created_at "Unix timestamp ms"
        integer updated_at "Unix timestamp ms"
        integer last_exported_at "Export timestamp"
    }

    STUDY_NOTES {
        string document_id PK,FK "References documents.id"
        string takeaways_json "Array of key summary points"
        string glossary_json "Array of term-definition pairs"
        string checklist_json "Array of revision items"
        integer code_block_count "Count of code snippets"
        integer math_formula_count "Count of KaTeX blocks"
        string heuristic_version "e.g. v1.2.0-deterministic"
        integer extracted_at "Unix timestamp ms"
    }

    ATTACHMENTS {
        string id PK "UUID"
        string document_id FK "References documents.id; exactly one owner required"
        string capture_id FK "References captures.id; exactly one owner required"
        string original_filename "e.g. diagram.png"
        string local_relative_path "Relative sandbox path"
        string mime_type "image/png, application/pdf"
        integer byte_size "File size in bytes"
        string sha256 "Integrity hash"
        integer created_at "Unix timestamp ms"
    }

    TAGS {
        string id PK "UUID"
        string name "Unique tag label (e.g. #exam)"
    }

    DOCUMENT_TAGS {
        string document_id PK,FK "References documents.id"
        string tag_id PK,FK "References tags.id"
    }
```

---

## 9. Diagram 8: Capture Item Lifecycle State Machine

### Purpose & Architectural Question
*What lifecycle states does a captured AI note transition through from ingestion to deletion?*

```mermaid
stateDiagram-v2
    [*] --> Ingested: Received via Share / Shortcut

    state Ingested {
        [*] --> InboundCheck
        InboundCheck --> QueueRetry: Internal stable queueId match
        QueueRetry --> RawPersisted: Idempotent update
        InboundCheck --> DuplicateCheck: External inbound capture
        DuplicateCheck --> DuplicatePrompt: Identical text detected
        DuplicateCheck --> RawPersisted: New content accepted
        DuplicatePrompt --> RawPersisted: Save duplicate note
        DuplicatePrompt --> ViewExisting: View existing note
        ViewExisting --> [*]
    }

    RawPersisted --> Inbox: Assigned status = 'inbox'

    state Inbox {
        [*] --> Untriaged
        Untriaged --> LinkWarning: Payload is link-only
        Untriaged --> ReadyToReview: Full text / snippet
        LinkWarning --> AddTextFallback: User pastes copied text
        LinkWarning --> BookmarkSaved: User saves reference
    }

    Inbox --> ActiveLibrary: Triaged / Moved to Collection
    Inbox --> Trash: Quick Delete from Inbox

    state ActiveLibrary {
        [*] --> ViewingFaithful
        ViewingFaithful --> GeneratingNotes: User toggles Study Notes
        GeneratingNotes --> EditableReview: Rule-based extraction complete
        EditableReview --> PreviewRendered: User edits notes
        PreviewRendered --> ExportingPDF: Dispatches print engine
        ExportingPDF --> PreviewRendered: Export completed
    }

    ActiveLibrary --> Archived: Completed study / archived
    Archived --> ActiveLibrary: Restored to active
    ActiveLibrary --> Trash: Soft delete

    state Trash {
        [*] --> SoftDeleted
        SoftDeleted --> ActiveLibrary: Undo / Restore
        SoftDeleted --> PermanentPurge: Clear All Local Data or manual purge
    }

    PermanentPurge --> [*]
```

---

## 10. Diagram 9: Mobile Navigation & Capture User Flow

### Purpose & Architectural Question
*How do mobile learners navigate between quick captures, the inbox queue, document review, and PDF export on touchscreen devices?*

```mermaid
flowchart TD
    ExternalShare["External App (ChatGPT/Browser)\nUser taps 'Share'"] --> ShareSheet["System Share Sheet"]
    ShareSheet --> FastSave["StudyPDF Share Overlay\nAuto-saves raw payload to Inbox"]
    FastSave --> QuickToast["Toast: 'Saved to Inbox'\n(Proposed budget <= 1500 ms)"]
    QuickToast --> ReturnToSource["User resumes conversation in ChatGPT"]

    AppLaunch["User launches StudyPDF App Icon"] --> BottomNav{"Bottom Navigation Bar"}

    BottomNav -->|"Tab 1"| InboxView["📥 Inbox View\nUnorganized capture queue"]
    BottomNav -->|"Tab 2"| LibraryView["📚 Library View\nCollections, Tags, All Notes"]
    BottomNav -->|"Tab 3"| WorkspaceView["✍️ Document Workspace\nActive Editor & Live Preview"]
    BottomNav -->|"Tab 4"| SettingsView["⚙️ Settings & Privacy\nStorage, Theme, Purge Data"]

    InboxView --> SelectCard["User taps captured note card"]
    LibraryView --> SelectCard
    SelectCard --> WorkspaceView

    WorkspaceView --> ModeToggle{"Mode Toggle"}
    ModeToggle -->|"Mode 1"| FaithfulMode["Faithful PDF Mode\nVerbatim 1:1 view with A4 paper simulation"]
    ModeToggle -->|"Mode 2"| NotesMode["Study Notes Mode\nTakeaways, Glossary, Checklists, Archive"]

    NotesMode --> ReviewTab["Editable Review Tab\nStudent edits extracted text"]
    FaithfulMode --> ExportTrigger["Tap '📥 Export PDF'"]
    NotesMode --> ExportTrigger

    ExportTrigger --> MobileExportSheet["Mobile Export Bottom Sheet\nSuggested filename, A4/Letter selection"]
    MobileExportSheet --> NativePrint["OS Print Spooler / PDF Save"]
```

---

## 11. Diagram 10: Desktop Workspace & Quick Capture Flow

### Purpose & Architectural Question
*How do desktop power students multitask between other applications, the Quick Capture palette, and the full multi-pane workspace?*

```mermaid
flowchart TD
    Multitasking["Student working in VS Code, Word, or Chrome"] --> TriggerShortcut["Presses Configured Hotkey\n(Proposed Default: Ctrl+Shift+S)"]
    TriggerShortcut --> ShowPalette["Quick Capture Palette Appears\n(Centered, frameless, alwaysOnTop)"]
    
    ShowPalette --> ClipboardRead["Reads active clipboard text upon shortcut invocation"]
    ClipboardRead --> PreviewState["Displays detected title, word count, markdown snippet"]

    PreviewState --> ActionKey{"User Action"}
    ActionKey -->|"Presses Enter"| FastSaveDesktop["Saves note to Inbox & closes palette (< 200ms)"]
    ActionKey -->|"Presses Ctrl+Enter"| OpenFull["Saves note & opens full Desktop Workspace"]
    ActionKey -->|"Presses Esc"| CancelPalette["Closes palette with zero changes"]

    FastSaveDesktop --> ResumeWork["Student resumes coding/writing"]
    CancelPalette --> ResumeWork

    OpenFull --> TriPane["Desktop Three-Pane Workspace"]
    LaunchIcon["User clicks Desktop App Icon"] --> TriPane

    subgraph TriPaneLayout["Three-Pane Desktop Workspace"]
        Pane1["Pane 1: Navigation Sidebar\n- Instant Search (/)\n- Inbox Queue\n- Collections List"]
        Pane2["Pane 2: Document Cards\n- Active selection\n- Multi-select batch export\n- Tag filtering"]
        Pane3["Pane 3: Document Workspace\n- Split Editor & A4 Sheet View\n- Mode Switcher\n- Silent Vector PDF Export"]
    end

    TriPane --> TriPaneLayout
    Pane3 --> VectorExport["Click 'Save as PDF' -> Platform Export Bridge -> Vector PDF Export"]
```

---

## 12. Diagram 11: Storage, Local Persistence & Backup/Restore Flow

### Purpose & Architectural Question
*How does StudyPDF handle offline persistence, full-storage warnings, and portable `.studypdf` archive backup and restoration?*

```mermaid
flowchart TD
    Action{"User or System Action"}
    
    Action -->|"Save / Update"| WriteTx["Storage Adapter executes transactional write"]
    WriteTx --> PlatformDB{"Active Runtime"}
    PlatformDB -->|"Mobile / Desktop"| SQLite["studypdf.db (SQLite + FTS5)"]
    PlatformDB -->|"Web"| IndexedDB["IndexedDB (StudyPDF_DB)"]

    SQLite --> QuotaCheck{"Check Storage Usage"}
    IndexedDB --> QuotaCheck
    QuotaCheck -->|"Usage > Threshold (e.g. 80%)"| WarningNotice["Display Storage Notice in Settings\n'Consider exporting backup or purging old notes'"]
    QuotaCheck -->|"Normal"| SuccessWrite["Write committed successfully"]

    Action -->|"Export Backup"| CreateBackup["User triggers 'Export Local Backup'"]
    CreateBackup --> GatherTables["Query all records from database"]
    GatherTables --> PackAttachments["Collect sandboxed /attachments directory"]
    PackAttachments --> ZipBundle["Generate .studypdf ZIP archive\n(manifest.json + database.json + attachments/)"]
    ZipBundle --> DownloadFile["Prompt user save dialog for backup file"]

    Action -->|"Restore Backup"| SelectBackup["User selects .studypdf backup file"]
    SelectBackup --> ValidateManifest["Verify manifest schema, integrity & versions"]
    ValidateManifest -->|"Corrupted"| ErrorReport["Show error: Invalid backup archive"]
    ValidateManifest -->|"Valid"| RestoreTx["Stage attachment files; transactionally apply DB changes with restore journal"]
    RestoreTx --> UnpackFiles["Promote staged attachments with recoverable journal"]
    UnpackFiles --> RefreshUI["Reload local library and notify user"]
```

---

## 13. Diagram 12: Platform Packaging & Deployment Architecture

### Purpose & Architectural Question
*How are the various cross-platform distributions packaged, signed, and deployed without introducing third-party runtime dependencies?*

```mermaid
flowchart TD
    SourceRepo["StudyPDF Source Code Repository\n(React 19 + TypeScript + Vite)"]

    SourceRepo --> BuildCore["npm run build (Vite)\nOutputs clean dist/ web bundle\n(HTML, JS, CSS, KaTeX, Fonts)"]

    BuildCore --> BranchPlatform{"Target Platform Packaging"}

    BranchPlatform -->|"Web Platform"| WebDeploy["Static Web Distribution\n- Hosted on static HTTPS CDN / GitHub Pages\n- Zero backend servers or databases required"]
    
    BranchPlatform -->|"Windows Desktop"| TauriWin["Tauri 2 Windows CLI\n(cargo tauri build)"]
    TauriWin --> NSISPackage["NSIS Standalone Installer (.exe)\n& MSI Package (.msi)\n- Bundles lightweight Rust core + dist/\n- Uses system Microsoft WebView2 runtime"]

    BranchPlatform -->|"macOS Desktop"| TauriMac["Tauri 2 macOS CLI\n(cargo tauri build)"]
    TauriMac --> DMGBundle["Universal macOS App Bundle (.dmg)\n- Native WebKit webview\n- Hardened runtime & notarization"]

    BranchPlatform -->|"Android Mobile"| CapAndroid["Capacitor Android CLI\n(npx cap sync android)"]
    CapAndroid --> APKPackage["Android Studio / Gradle Build\n- Generates signed APK / AAB\n- Declares ACTION_SEND & PROCESS_TEXT"]

    BranchPlatform -->|"iOS Mobile"| CapiOS["Capacitor iOS CLI\n(npx cap sync ios)"]
    CapiOS --> IPAPackage["Xcode / iOS Archive\n- Generates signed IPA bundle\n- Integrates Share Extension & App Group"]

    classDef source fill:#f8fafc,stroke:#0f766e,stroke-width:2px;
    classDef pkg fill:#ecfdf5,stroke:#2563eb,stroke-width:1px;
    class SourceRepo source;
    class NSISPackage,DMGBundle,APKPackage,IPAPackage,WebDeploy pkg;
```

---

## 14. Diagram 13: Architectural Strategy Trade-Off Comparison

### Purpose & Architectural Question
*What are the specific trade-off vectors contrasting Option A (Tauri Mobile), Option B (Capacitor Mobile), and Option C (PWA-First)?*

```mermaid
flowchart LR
    subgraph StrategyA["Option A: Unified Tauri 2"]
        A_Pros["+ Single framework\n+ Rust performance on desktop"]
        A_Cons["- Experimental mobile share plugins\n- High iOS extension memory overhead\n- Heavier mobile toolchain"]
    end

    subgraph StrategyB["Option B: Differentiated Pairing (Recommended)"]
        B_Pros["+ Native WebView2 COM print on desktop\n+ Mature iOS Share Extension & App Groups\n+ Native Android PROCESS_TEXT support\n+ Low memory footprint in extensions"]
        B_Cons["- Requires two shell configurations\n(Tauri for desktop, Capacitor for mobile)"]
    end

    subgraph StrategyC["Option C: PWA-First"]
        C_Pros["+ Minimal toolchain\n+ Fast initial web deployment"]
        C_Cons["- No iOS native share sheet registration\n- No desktop global background hotkeys\n- No silent direct vector PDF generation\n- Browser storage eviction risks"]
    end

    StrategyB -->|"Leading Architecture"| Recommendation["Selected for Initial Proof-of-Concept Validation\n(Pending Stakeholder Approval)"]

    classDef rec fill:#ecfdf5,stroke:#0f766e,stroke-width:2px;
    classDef alt fill:#f8fafc,stroke:#64748b,stroke-width:1px;
    class StrategyB,Recommendation rec;
    class StrategyA,StrategyC alt;
```
