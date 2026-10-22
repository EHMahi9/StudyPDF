# StudyPDF — Data Model, Schemas & Persistence Specification

> **DOCUMENT STATUS: DRAFT — FOR REVIEW — NOT APPROVED FOR IMPLEMENTATION**  
> **Document Version:** 0.1.1-DRAFT (Corrective Review)  
> **Authoring Date:** October 17, 2026  
> **Project Root:** `D:\Code\Node\study-pdf`  

---

## 1. Domain Entities & Type Definitions

The StudyPDF cross-platform data architecture cleanly decouples the **raw capture event** (what was received from the OS), the **structured study document** (the normalized, editable note), and **heuristic metadata** (extracted active recall cards, definitions, checklists).

```
┌─────────────────────────┐         ┌─────────────────────────┐         ┌─────────────────────────┐
│    RawCapturePayload    │ ──────> │      StudyDocument      │ ──────> │     StudyNotesData      │
│ - Raw received text/URL │ 1     1 │ - Processed Markdown    │ 1     1 │ - Executive Takeaways   │
│ - Ingestion route       │         │ - Verified Title        │         │ - Glossary Definitions  │
│ - Category (A/B/C/D)    │         │ - Mode (Faithful/Notes) │         │ - Exam Checklists       │
│ - Source metadata       │         │ - Lifecycle Status      │         │ - Verbatim Archive Block│
└─────────────────────────┘         └─────────────────────────┘         └─────────────────────────┘
             │                                   │
             │ 1                                 │ 1
             ▼ *                                 ▼ *
┌─────────────────────────┐         ┌─────────────────────────┐
│       Attachment        │         │   Collection / Tags     │
│ - Local file path       │         │ - Folder organization   │
│ - MIME type & byte size │         │ - Multi-tag filtering   │
│ - SHA-256 integrity     │         │                         │
└─────────────────────────┘         └─────────────────────────┘
```

### 1.1 Complete TypeScript Interfaces

```typescript
/**
 * Ingestion route through which content entered StudyPDF.
 */
export type CaptureRoute = 
  | 'mobile_share_target'     // Android ACTION_SEND / iOS Share Extension
  | 'mobile_text_selection'   // Android ACTION_PROCESS_TEXT
  | 'desktop_global_shortcut' // Tauri global hotkey (Ctrl+Shift+S)
  | 'manual_paste'            // User pasted into workspace
  | 'file_import';            // File import / drag-and-drop of an allowed type

/**
 * Strict category describing the payload structure.
 */
export type CaptureCategory = 
  | 'full_text'       // Body text > 20 chars
  | 'link_only'       // URL only (http:// or https://)
  | 'selected_text'   // Partial snippet
  | 'attachment_only';// File/Image without text body

/**
 * Lifecycle state of a captured note in the student's workflow.
 */
export type DocumentLifecycle = 
  | 'inbox'       // Newly captured, untriaged
  | 'active'      // Triaged into library
  | 'archived'    // Completed, stored for historical reference
  | 'trash';      // Soft-deleted, eligible for permanent purge

/**
 * Immutable record of the exact inbound capture event.
 */
export interface RawCapturePayload {
  id: string;                     // UUIDv4 (e.g. "cap_7f9a1b...")
  rawText: string;                // Verbatim text exactly as received
  sourceUrl?: string;             // URL if provided by OS
  sourceAppHint?: string;         // e.g. "ChatGPT", "Chrome" (if supplied by OS)
  route: CaptureRoute;            // How it entered
  category: CaptureCategory;      // Categorization
  payloadHash: string;            // SHA-256 hash for deduplication
  receivedAt: number;             // Unix timestamp in ms
}

/**
 * Primary study document entity used by workspace, editor, and PDF export.
 */
export interface StudyDocument {
  id: string;                     // UUIDv4 (e.g. "doc_2c8b4e...")
  captureId?: string;             // Reference to underlying raw capture
  collectionId?: string;          // Parent collection/folder ID
  title: string;                  // Clean document title (derived or user-edited)
  sourceText: string;             // Verbatim original source text
  processedMarkdown: string;      // Current active Markdown (Faithful or Notes)
  customNotesMarkdown?: string;   // User's custom manual edits (if modified)
  // DEC-002 [Option A]: Persisted mode is strictly constrained to 'faithful' | 'study-notes'.
  // Presentation presets ('Clean document', 'Exam revision') are client-side UI presets layered over these base modes and are NOT stored as enum values.
  mode: 'faithful' | 'study-notes';
  // DEC-003 [Option A]: Persisted lifecycle is strictly 'inbox' | 'active' | 'archived' | 'trash'.
  // UI readiness indicators ('Draft', 'Ready', 'Ready to export') are separate presentation states and are NOT mapped directly to database lifecycle states.
  status: DocumentLifecycle;
  wordCount: number;
  tags: string[];                 // User-assigned tags (e.g. ["#exam", "#biology"])
  createdAt: number;
  updatedAt: number;
  lastExportedAt?: number;
}

/**
 * Heuristic active-recall metadata extracted in Study Notes mode.
 */
export interface StudyNotesData {
  documentId: string;
  takeaways: string[];            // High-density summary points
  glossary: Array<{
    term: string;
    definition: string;
  }>;
  checklist: string[];            // High-yield revision checklist
  codeBlockCount: number;
  mathFormulaCount: number;
  heuristicVersion: string;       // e.g. "v1.2.0-deterministic"
  extractedAt: number;
}

/**
 * Sandboxed local file attachment.
 * Supports both standalone capture attachments (before document creation)
 * and attachments linked to a StudyDocument.
 */
export interface Attachment {
  id: string;
  documentId?: string;           // Optional link to StudyDocument
  captureId?: string;            // Optional link to RawCapturePayload (for Category D file captures)
  originalFilename: string;
  localRelativePath: string;      // e.g. "attachments/doc_123/diagram.png"
  mimeType: string;               // e.g. "image/png", "application/pdf"
  byteSize: number;
  sha256: string;
  createdAt: number;
}

/**
 * User-defined organizing collection.
 * In v1.0, Collections represent a single-level flat categorization model.
 */
export type InboxItem =
  | { kind: 'capture'; capture: RawCapturePayload; attachments: Attachment[] }
  | { kind: 'document'; document: StudyDocument };

export interface Collection {
  id: string;
  name: string;                   // e.g. "CS 301 Algorithms"
  colorHex?: string;              // e.g. "#0F766E"
  iconName?: string;              // e.g. "folder-code"
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}
```

---

## 2. Relational SQLite Schema Specification

For native mobile (Capacitor) and desktop (Tauri 2), data is persisted in a local embedded SQLite database (`studypdf.db`) using transactions and SQLite FTS5. These properties are implementation goals until native adapters are built and tested.

**Connection bootstrap requirement (normative):** Every new SQLite connection MUST execute `PRAGMA foreign_keys = ON;` before beginning any transaction, then verify `PRAGMA foreign_keys` returns `1`. This setting is per connection and MUST NOT be assumed from the schema or migration alone. If the check fails, initialization MUST fail closed and MUST NOT write data. The following snippet shows connection bootstrap followed by schema DDL.

```sql
-- Run on EVERY new connection, outside any active transaction.
PRAGMA foreign_keys = ON;
-- Adapter initialization MUST inspect this result and require exactly 1:
PRAGMA foreign_keys;

-- SQLite Database Schema: StudyPDF Cross-Platform (v1.1 draft)

-- 0. Capture Queue Table: Inbound Ingestion Queue & Crash Recovery Buffer
CREATE TABLE IF NOT EXISTS capture_queue (
    queue_id TEXT PRIMARY KEY,               -- Internal unique queue identifier (UUID v4)
    client_retry_id TEXT,                    -- Internal retry identifier generated by client/caller
    os_delivery_id TEXT,                     -- External OS delivery tag if provided by platform (nullable; not guaranteed by OS)
    payload_hash TEXT,                        -- SHA-256 of payload; NULL only for a redacted tombstone
    raw_payload TEXT NOT NULL,                -- Full JSON payload; tombstone marker after explicit deletion
    status TEXT NOT NULL CHECK(status IN ('pending', 'processing', 'completed', 'failed')),
    retry_count INTEGER NOT NULL DEFAULT 0,
    created_capture_id TEXT UNIQUE REFERENCES captures(id) ON DELETE SET NULL, -- A capture cannot be linked to multiple queue rows; NULL before processing
    is_tombstone INTEGER NOT NULL DEFAULT 0 CHECK(is_tombstone IN (0, 1)),
    last_error TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    CHECK (
      (is_tombstone = 0 AND payload_hash IS NOT NULL
       AND (status <> 'completed' OR created_capture_id IS NOT NULL)) OR
      (is_tombstone = 1 AND payload_hash IS NULL AND status = 'completed'
       AND created_capture_id IS NULL AND raw_payload = '{"redacted":true}')
    )
);
CREATE INDEX IF NOT EXISTS idx_capture_queue_status ON capture_queue(status);
CREATE INDEX IF NOT EXISTS idx_capture_queue_retry_id ON capture_queue(client_retry_id);
CREATE INDEX IF NOT EXISTS idx_capture_queue_capture_id ON capture_queue(created_capture_id);

-- 1. Captures Table: Raw Inbound Payloads
CREATE TABLE IF NOT EXISTS captures (
    id TEXT PRIMARY KEY,
    raw_text TEXT NOT NULL,
    source_url TEXT,
    source_app_hint TEXT,
    route TEXT NOT NULL,
    category TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    received_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_captures_hash ON captures(payload_hash);
CREATE INDEX IF NOT EXISTS idx_captures_received_at ON captures(received_at DESC);

-- 2. Collections Table: Flat Collection Categorization (Single-Level in v1.0)
CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color_hex TEXT DEFAULT '#0F766E',
    icon_name TEXT DEFAULT 'folder',
    sort_order INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

-- 3. Documents Table: Primary Study Notes
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    capture_id TEXT UNIQUE REFERENCES captures(id) ON DELETE SET NULL, -- At most one materialized StudyDocument per raw capture
    collection_id TEXT REFERENCES collections(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    source_text TEXT NOT NULL,
    processed_markdown TEXT NOT NULL,
    custom_notes_markdown TEXT,
    -- DEC-002 [Option A]: Persisted mode is strictly constrained to 'faithful' or 'study-notes'.
    -- Presentation presets ('Clean document', 'Exam revision') are client-side UI presets layered over existing base modes; exact behavior remains unresolved.
    mode TEXT NOT NULL CHECK(mode IN ('faithful', 'study-notes')),
    -- DEC-003 [Option A]: Persisted lifecycle is strictly 'inbox', 'active', 'archived', 'trash'.
    -- UI readiness indicators ('Draft', 'Ready', 'Ready to export') are separate presentation states and are not mapped directly to DB lifecycle.
    status TEXT NOT NULL CHECK(status IN ('inbox', 'active', 'archived', 'trash')),
    word_count INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    last_exported_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_collection ON documents(collection_id);
CREATE INDEX IF NOT EXISTS idx_documents_updated_at ON documents(updated_at DESC);

-- 4. Persisted deterministic Study Notes, linked one-to-one with a document.
-- Arrays/objects are JSON text encoded by the adapter and validated when decoded.
CREATE TABLE IF NOT EXISTS study_notes (
    document_id TEXT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
    takeaways_json TEXT NOT NULL,
    glossary_json TEXT NOT NULL,
    checklist_json TEXT NOT NULL,
    code_block_count INTEGER NOT NULL DEFAULT 0 CHECK(code_block_count >= 0),
    math_formula_count INTEGER NOT NULL DEFAULT 0 CHECK(math_formula_count >= 0),
    heuristic_version TEXT NOT NULL,
    extracted_at INTEGER NOT NULL
);

-- 5. Tags Table
CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS document_tags (
    document_id TEXT REFERENCES documents(id) ON DELETE CASCADE,
    tag_id TEXT REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (document_id, tag_id)
);
CREATE INDEX IF NOT EXISTS idx_document_tags_tag ON document_tags(tag_id);

-- 6. Attachments Table (Linked to documents or raw captures)
CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    document_id TEXT REFERENCES documents(id) ON DELETE CASCADE,
    capture_id TEXT REFERENCES captures(id) ON DELETE CASCADE,
    original_filename TEXT NOT NULL,
    local_relative_path TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    byte_size INTEGER NOT NULL CHECK(byte_size >= 0),
    sha256 TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    -- Exactly one owner; transfer is an atomic UPDATE from capture to document.
    CHECK ((document_id IS NOT NULL AND capture_id IS NULL)
        OR (document_id IS NULL AND capture_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_attachments_document ON attachments(document_id);
CREATE INDEX IF NOT EXISTS idx_attachments_capture ON attachments(capture_id);

-- 7. Full-Text Search Virtual Table (FTS5)
-- Note: Default unicode61 tokenizer is a candidate requiring validation on Bengali script.
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
    document_id UNINDEXED,
    title,
    processed_markdown,
    source_text,
    tags,
    tokenize = 'unicode61 remove_diacritics 0'
);

-- Triggers to synchronize FTS5 index automatically on document changes
CREATE TRIGGER IF NOT EXISTS trg_documents_ai AFTER INSERT ON documents BEGIN
    INSERT INTO documents_fts(document_id, title, processed_markdown, source_text, tags)
    VALUES (
        new.id, 
        new.title, 
        new.processed_markdown, 
        new.source_text,
        (SELECT COALESCE(GROUP_CONCAT(t.name, ' '), '') FROM document_tags dt JOIN tags t ON dt.tag_id = t.id WHERE dt.document_id = new.id)
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_documents_au AFTER UPDATE ON documents BEGIN
    DELETE FROM documents_fts WHERE document_id = old.id;
    INSERT INTO documents_fts(document_id, title, processed_markdown, source_text, tags)
    VALUES (
        new.id, 
        new.title, 
        new.processed_markdown, 
        new.source_text,
        (SELECT COALESCE(GROUP_CONCAT(t.name, ' '), '') FROM document_tags dt JOIN tags t ON dt.tag_id = t.id WHERE dt.document_id = new.id)
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_documents_ad AFTER DELETE ON documents BEGIN
    DELETE FROM documents_fts WHERE document_id = old.id;
END;

-- Triggers to keep FTS5 index synchronized when tags are added, changed, or removed
CREATE TRIGGER IF NOT EXISTS trg_doc_tags_ai AFTER INSERT ON document_tags BEGIN
    DELETE FROM documents_fts WHERE document_id = new.document_id;
    INSERT INTO documents_fts(document_id, title, processed_markdown, source_text, tags)
    SELECT d.id, d.title, d.processed_markdown, d.source_text,
           (SELECT COALESCE(GROUP_CONCAT(t.name, ' '), '') FROM document_tags dt JOIN tags t ON dt.tag_id = t.id WHERE dt.document_id = d.id)
    FROM documents d WHERE d.id = new.document_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_doc_tags_ad AFTER DELETE ON document_tags BEGIN
    DELETE FROM documents_fts WHERE document_id = old.document_id;
    INSERT INTO documents_fts(document_id, title, processed_markdown, source_text, tags)
    SELECT d.id, d.title, d.processed_markdown, d.source_text,
           (SELECT COALESCE(GROUP_CONCAT(t.name, ' '), '') FROM document_tags dt JOIN tags t ON dt.tag_id = t.id WHERE dt.document_id = d.id)
    FROM documents d WHERE d.id = old.document_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_tags_au AFTER UPDATE OF name ON tags BEGIN
    DELETE FROM documents_fts WHERE document_id IN (SELECT document_id FROM document_tags WHERE tag_id = new.id);
    INSERT INTO documents_fts(document_id, title, processed_markdown, source_text, tags)
    SELECT d.id, d.title, d.processed_markdown, d.source_text,
           (SELECT COALESCE(GROUP_CONCAT(t.name, ' '), '') FROM document_tags dt JOIN tags t ON dt.tag_id = t.id WHERE dt.document_id = d.id)
    FROM documents d 
    WHERE d.id IN (SELECT document_id FROM document_tags WHERE tag_id = new.id);
END;
```

---

## 3. Storage Abstraction & Multi-Platform Adapters

The application core consumes one **canonical** `CrossPlatformStorageAdapter` contract. The same contract is referenced by the Cross-Platform SRS; do not maintain a second, drifting interface. It is the required shape for the proposed adapters, not evidence that any native implementation already exists. The contract below is authoritative for this draft.

```typescript
export type CaptureQueueStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type BackupRestoreMode = 'merge' | 'replace';
export type DocumentDeleteMode = 'soft' | 'permanent';

export interface CaptureQueueInput {
  /** Generate once at ingress and preserve unchanged for every retry/handoff. */
  queueId: string;
  clientRetryId?: string;
  osDeliveryId?: string;
  payloadHash: string;
  payload: Pick<RawCapturePayload, 'rawText' | 'sourceUrl' | 'sourceAppHint' | 'route' | 'category'>;
  attachments?: NewAttachmentInput[];
  receivedAt?: number;
}

export interface CaptureQueueItem {
  queueId: string;
  clientRetryId?: string;
  osDeliveryId?: string;
  payloadHash: string | null;
  status: CaptureQueueStatus;
  isTombstone: boolean;
  retryCount: number;
  createdCaptureId?: string;
  lastError?: string;
  createdAt: number;
  updatedAt: number;
}

export type NewAttachmentInput = Pick<Attachment,
  'originalFilename' | 'localRelativePath' | 'mimeType' | 'byteSize' | 'sha256'>;

export type NewStudyDocumentInput = Pick<StudyDocument,
  'title' | 'sourceText' | 'processedMarkdown' | 'mode'> &
  Partial<Pick<StudyDocument,
    'captureId' | 'collectionId' | 'customNotesMarkdown' | 'status' | 'tags'>>;

export interface CaptureFilter {
  category?: CaptureCategory;
  route?: CaptureRoute;
  receivedAfter?: number;
  receivedBefore?: number;
}

export interface DocumentFilter {
  status?: DocumentLifecycle;
  collectionId?: string | null;
  tag?: string;
}

export interface SearchResult {
  documentId: string;
  title: string;
  snippet: string;
  matchedFields: Array<'title' | 'processedMarkdown' | 'sourceText' | 'tags'>;
}

export interface ImportReport {
  importedCount: number;
  skippedCount: number;
  errors: string[];
}

export interface CrossPlatformStorageAdapter {
  initialize(): Promise<void>;

  // Queue ingress/recovery: reusing queueId MUST return/recover the same queued event.
  enqueueCapture(input: CaptureQueueInput): Promise<CaptureQueueItem>;
  getQueueItem(queueId: string): Promise<CaptureQueueItem | null>;
  listQueueItems(status?: CaptureQueueStatus): Promise<CaptureQueueItem[]>;
  /** Returns null for a completed, redacted tombstone; must never resurrect it. */
  processQueueItem(queueId: string): Promise<RawCapturePayload | null>;
  drainPendingCaptureQueue(limit?: number): Promise<RawCapturePayload[]>;

  // Immutable raw capture records and combined Inbox projection.
  getCapture(id: string): Promise<RawCapturePayload | null>;
  listCaptures(filter?: CaptureFilter): Promise<RawCapturePayload[]>;
  /** Unmaterialized captures plus documents whose lifecycle status is inbox. */
  listInboxItems(): Promise<InboxItem[]>;
  /** Permanently deletes capture content/files and redacts its completed queue row while retaining a replay-prevention tombstone. */
  deleteCapture(id: string): Promise<void>;

  // Study document CRUD and derived Study Notes persistence.
  createDocument(input: NewStudyDocumentInput): Promise<StudyDocument>;
  getDocument(id: string): Promise<StudyDocument | null>;
  listDocuments(filter?: DocumentFilter): Promise<StudyDocument[]>;
  updateDocument(id: string, updates: Partial<Omit<StudyDocument, 'id' | 'createdAt'>>): Promise<StudyDocument>;
  deleteDocument(id: string, mode?: DocumentDeleteMode): Promise<void>;
  getStudyNotes(documentId: string): Promise<StudyNotesData | null>;
  saveStudyNotes(notes: StudyNotesData): Promise<void>;

  // Flat collections and tags.
  createCollection(name: string, colorHex?: string, iconName?: string): Promise<Collection>;
  getCollection(id: string): Promise<Collection | null>;
  listCollections(): Promise<Collection[]>;
  updateCollection(id: string, updates: Partial<Omit<Collection, 'id' | 'createdAt'>>): Promise<Collection>;
  deleteCollection(id: string): Promise<void>;
  listDocumentTags(documentId: string): Promise<string[]>;
  setDocumentTags(documentId: string, tags: string[]): Promise<void>;

  // Attachments: each record belongs to exactly one capture OR one document.
  addCaptureAttachment(captureId: string, attachment: NewAttachmentInput): Promise<Attachment>;
  addDocumentAttachment(documentId: string, attachment: NewAttachmentInput): Promise<Attachment>;
  moveAttachmentToDocument(attachmentId: string, documentId: string): Promise<void>;
  listAttachments(filter: { captureId?: string; documentId?: string }): Promise<Attachment[]>;
  deleteAttachment(id: string): Promise<void>;

  // Search and local data lifecycle.
  search(query: string): Promise<SearchResult[]>;
  clearAllData(): Promise<void>;
  exportBackup(): Promise<Blob>;
  importBackup(backup: Blob, mode: BackupRestoreMode): Promise<ImportReport>;
}
```

**Contract semantics (normative):**
- `queueId` is generated once at first receipt and preserved unchanged in every internal retry and iOS App Group JSON handoff. Repeating `enqueueCapture` with the same `queueId` and identical payload returns the existing item; reusing that ID with a different payload hash MUST fail with a typed conflict and MUST NOT overwrite the original payload. If the existing row is a redacted tombstone, the tombstone takes precedence over payload-hash comparison: return the tombstone/no-content result and never restore payload bytes, regardless of the stale external payload hash. A completed queue item is never reprocessed. If its capture was explicitly deleted, retain a redacted tombstone (`is_tombstone = 1`, `status = completed`, `created_capture_id = NULL`, `raw_payload = '{"redacted":true}'`, and `payload_hash = NULL`) while any App Group queue file could still be retried; `processQueueItem` returns `null` for this tombstone and never resurrects deleted content.
- `processQueueItem` MUST use one `BEGIN IMMEDIATE` transaction to re-read queue status, insert the raw capture and capture-owned attachment metadata, set `created_capture_id`, and set `status = 'completed'`. A completed queue item returns its linked capture rather than inserting another. Concurrent workers must serialize and re-check status after acquiring the write transaction.
- The app must not report durable capture success until the SQLite transaction or atomic App Group queue-file write has completed. A user-initiated capture deletion must set the queue row to `is_tombstone = 1`, replace content with `raw_payload = '{"redacted":true}'`, clear `payload_hash` to `NULL`, set `created_capture_id = NULL`, and keep `status = 'completed'` in the same transaction while retaining enough non-content state to prevent a stale iOS JSON item from resurrecting the capture. For iOS JSON items, retain `queueId` in the JSON and unlink the file only after the SQLite transaction commits. A failed unlink is safe to retry because the same ID resolves to the already-completed DB queue row.
- File/database work is not one atomic transaction. Copy incoming files to deterministic app-owned staging paths, record/finalize them with an explicit recovery state, and run a startup orphan/staging sweeper. Backup restore uses the same staging-and-recovery principle; never claim a SQLite transaction makes filesystem operations atomic.
- `clearAllData()` may delete only StudyPDF-owned stores, rows, queue files, caches, and attachments. It MUST NOT clear unrelated browser `localStorage`, databases, or user files. Its cleanup intent MUST be stored outside the databases/cache/attachment subtree being cleared and MUST survive a crash until cleanup completes.

### 3.1 Schema & Transaction Invariants

1. Every native SQLite connection: execute `PRAGMA foreign_keys = ON` outside a transaction and assert `PRAGMA foreign_keys = 1`; test invalid references and cascade/SET NULL actions.
2. `capture_queue.created_capture_id` references a `captures.id`; `UNIQUE(created_capture_id)` prevents multiple queue rows from linking to the same capture (SQLite allows multiple `NULL` values). The queue row's single column naturally permits at most one linked capture; a completed non-tombstone row MUST have a non-NULL linked capture, enforced by the table `CHECK`. `documents.capture_id` is also `UNIQUE`, enforcing at most one materialized `StudyDocument` per raw capture. The Inbox adapter projection returns unmaterialized captures plus documents with status `inbox`; raw captures do not have a `DocumentLifecycle` status.
3. `attachments` must reference exactly one owner. To move a capture attachment onto its new document, perform one update setting `document_id = ?` and `capture_id = NULL`; the database `CHECK` constraint prevents zero-owner or two-owner records. Filesystem finalization remains a separately recoverable step.
4. `study_notes` persists the takeaways, glossary, checklist, counts, and heuristic version represented by `StudyNotesData`; delete cascades with the parent document. The adapter validates serialized JSON when reading and writing.
5. User deletion of a committed capture sets `is_tombstone = 1`, clears both `payload_hash` and content from `raw_payload`, and preserves the completed queue row until stale platform queue files cannot replay it; tombstone retry returns null and cannot recreate the capture. Queue pruning is allowed only after the corresponding durable external handoff file is confirmed removed.
6. Run the complete DDL and trigger set against the minimum supported native SQLite library in CI; static inspection alone is not schema validation. Verify insert/update/delete and tag add/rename/remove FTS synchronization.

### 3.2 Adapter Implementations
1. **`IndexedDBStorageAdapter` (Web):**
   - Preserves and expands the proven implementation in `src/lib/storage.ts`.
   - Stores documents and collections in separate object stores.
   - Operates in all standard modern browsers (Chrome, Edge, Firefox, Safari).
2. **`TauriSqlStorageAdapter` (Desktop):**
   - Implemented in Rust/TypeScript via `@tauri-apps/plugin-sql`.
   - Manages local SQLite file at `AppData/Local/com.studypdf.app/studypdf.db`.
3. **`CapacitorSqlStorageAdapter` (Mobile):**
   - On Android: Manages the local SQLite database in app-private storage (`context.filesDir/studypdf.db`).
   - On iOS: Manages the primary SQLite database in the application's private sandbox (`Library/Application Support/studypdf.db`). To eliminate SQLite concurrency locks and extension memory limits, the native iOS Share Extension writes incoming captures as atomic JSON files (`<uuid>.json`) into the shared App Group directory (`/queue/<uuid>.json`). When the main application is foregrounded, `CapacitorSqlStorageAdapter` drains the App Group JSON queue into the primary SQLite database within an atomic transaction and unlinks the processed JSON files.

---

## 4. Ingestion Idempotency & Crash Recovery

### 4.1 Operating System Delivery Token Reality
Authoritative investigation of the Android Intent framework (`ACTION_SEND`) and iOS Extension framework (`NSExtensionContext`) confirms that **neither mobile operating system provides a persistent, unique delivery transaction UUID** for shares originating from third-party applications (ChatGPT, Claude, Chrome, Safari). Intent payloads deliver text and URIs without a stable transaction identifier. Internal queue identifiers must not be conflated with external OS delivery IDs.

#### 4.2 Ingestion Model: Internal Retries vs. External Captures
To provide robust idempotency while upholding the non-destructive principle (never discard student study notes), StudyPDF implements the following discipline:

1. **Internal Processing Retries & Persistent Queue Idempotency:**
   - When the native receiver (Android Activity or iOS Share Extension) accepts an inbound intent, it generates a unique internal `queue_id` (UUIDv4) and records it in `capture_queue`.
   - The persistent relationship between `capture_queue` and `captures` is governed by `capture_queue.created_capture_id REFERENCES captures(id)`.
   - **Crash Recovery after Capture Insertion but before Queue Acknowledgement:**
     - The insertion of a raw capture into `captures` and the update of `capture_queue.created_capture_id` with `status = 'completed'` are wrapped in an atomic SQLite transaction (`BEGIN IMMEDIATE ... COMMIT`).
     - The queue worker MUST execute a single write transaction: `BEGIN IMMEDIATE`; re-read the queue row; return the existing capture if status is `completed` and `created_capture_id` resolves; if status is `completed` but the reference is null (redacted deletion tombstone), return `null` and never recreate it; only a non-completed eligible queue row may insert the raw capture, insert metadata for staged capture attachments, update `created_capture_id` and `status = 'completed'`, then `COMMIT`. The transaction MUST NOT report success before commit.
     - If the process crashes before `COMMIT`, recovery must observe the prior committed queue state and no partial capture/queue acknowledgement. If it crashes after `COMMIT` but before UI/system acknowledgement, retrying the same `queue_id` must return the existing capture without another insert.
     - `UNIQUE(created_capture_id)` is a defensive schema constraint; the stable `queue_id`, transaction, status re-check, and returned existing record together provide idempotency. Payload-hash matching alone MUST NOT be used to merge or drop distinct external share actions.
2. **External Captures Without Delivery Identifier (Non-Destructive Ingestion Rule):**
   - External sharing applications do not provide a reliable delivery transaction identifier.
   - **Prohibition on Time-Window / Hash Dropping:** The system shall **never** discard or silently drop a new external capture solely because its payload hash matches a recent capture. Time-window content dropping can confuse an intentional repeated capture with an operating system retry and causes unacceptable data loss.
   - **Handling External Captures:** When an external capture is received without a reliable delivery identifier:
     - The system accepts the external capture as a new item, or
     - If the text matches an existing note, provides a clear, non-destructive duplicate choice:
       - *Policy A (Auto-save with Duplicate Indicator):* Save as a new distinct document with status `inbox` and `#duplicate` tag, displaying an `"Identical note in Inbox"` indicator.
       - *Policy B (Interactive Non-Destructive Prompt):* Display a non-blocking prompt: `"Identical text captured — Save duplicate or view existing?"`
     - *Status:* Policy choice is an open product decision pending stakeholder ratification. Student content is never discarded.

---

### 4.3 Deletion-Safe Queue Tombstones

When a user permanently deletes a capture that has a completed `capture_queue` row, the same SQLite transaction MUST first update that queue row to a redacted tombstone (`is_tombstone = 1`, `raw_payload = '{"redacted":true}'`, `payload_hash = NULL`, `created_capture_id = NULL`, and `status = 'completed'`) and then delete the capture and its attachment metadata. This prevents a stale iOS App Group JSON file from recreating deleted content. An importer MUST check for a completed tombstone before trying to enqueue/process a JSON item; it returns no capture and removes the stale JSON only after it has verified the tombstone. It MUST NOT treat a completed row with a NULL reference as an unprocessed row.

A redacted queue tombstone may be pruned only after the corresponding platform handoff artifact (the App Group JSON file on iOS) has been confirmed removed and the retry/recovery retention policy permits pruning. `clearAllData()` MUST use a retryable cleanup protocol with a durable intent in app-private metadata storage outside the database/cache/attachment subtree being cleared and an ingress gate in the platform's shared queue boundary (the iOS App Group queue directory for iOS). Every native receiver MUST check a gate stored in a durable location readable by that receiver before accepting/writing a new queue item. On iOS this is a marker in the shared App Group queue boundary; on Android/desktop the marker must live outside the database/cache/attachment subtree being cleared and be available to the receiver. While the gate is active, the receiver MUST report/defer the share as not saved rather than write a new item during purge. After setting the gate and intent, (1) enumerate/delete StudyPDF-owned shared queue files and app-private staging content; (2) only after those owned external handoff files are confirmed absent, clear queue rows, captures, documents, attachments, database, and caches; (3) verify all owned stores/files are absent; then remove the intent and gate. If any queue file cannot be removed, preserve the database tombstones and do not delete the primary queue/database; report cleanup as incomplete and leave the ingress gate active until cleanup resumes. On next launch, resume the cleanup intent before accepting new external queue files. If a crash occurs after queue-file deletion but before database clearing, resume the same intent; do not claim completion until the final verification succeeds. The application must never claim successful full cleanup while a stale shared queue file can be replayed.

---

## 5. Schema Migration & Backup Strategy

### 5.1 Sequential Schema Migrations
Database versions are tracked via SQLite `PRAGMA user_version`:
- `v1`: Initial cross-platform schema (`captures`, `capture_queue`, `collections`, `documents`, `study_notes`, `tags`, `document_tags`, `attachments`, `documents_fts`).
- Future schema adjustments execute in discrete, forward-only transactional migration blocks:
  ```typescript
  const MIGRATIONS = [
    { version: 1, sql: SCHEMA_V1_SQL },
    { version: 2, sql: 'ALTER TABLE documents ADD COLUMN read_time_minutes INTEGER DEFAULT 1;' },
  ];
  ```

### 5.2 Backup Archive Format (`.studypdf`) & Security Validation
*Note:* `.studypdf` is a proposed application-specific container format (a standard ZIP archive bundling structured JSON metadata, Markdown content, and asset attachments), not an existing open file standard.

1. **Archive Structure & Unencrypted Storage Warning:**
   - Standard unencrypted ZIP archive containing:
     - `manifest.json`: Application version, export timestamp, document count, and payload SHA-256 hashes.
     - `database.json`: Complete dump of all tables in JSON format.
     - `attachments/`: Folder containing all referenced media files organized by UUID.
   - **Privacy Notice:** The `.studypdf` archive is stored unencrypted on disk. Users must be explicitly cautioned in the UI to store exported archives in secure, trusted locations (e.g., encrypted cloud storage or encrypted USB drives).
2. **Archive Security Validation on Import:**
   - **Path Traversal Protection (Zip Slip):** The unpacker MUST validate every entry path before extraction. Any archive entry containing `..`, absolute paths, leading slashes, or characters that resolve outside the designated temporary extraction directory MUST trigger immediate rejection with a security error.
   - **Zip Bomb Defense:** The unpacker MUST calculate cumulative uncompressed size and entry counts during decompression. If the uncompressed size exceeds a 10:1 compression ratio or an absolute threshold of 500 MB, extraction MUST terminate immediately.
   - **Manifest & Integrity Check:** The `manifest.json` schema must be validated and SHA-256 checksums verified for extracted attachment files before database insertion.
3. **Restore Mechanism & Conflict Options:**
   - The user selects a `.studypdf` archive via the system file picker.
   - The user chooses between two conflict resolution policies:
     - **Merge (Default):** Retains existing documents; assigns new UUIDs to colliding imported documents or appends non-conflicting items.
     - **Replace:** Prompts the user with a confirmation warning. The database portion is applied in a SQLite transaction, while attachment files are extracted into a unique staging directory and promoted using a recoverable journal/state marker. Database transactions do not make filesystem operations atomic. If the process crashes during restore, startup recovery MUST either finish promotion or restore/retain the prior valid state; it MUST NOT leave database rows pointing to missing files without a visible recovery error. User confirmation and backup validation occur before either the active database or active attachment directory is changed.
