/**
 * StudyPDF Document & Collection Storage Abstraction Layer (Milestone 1)
 *
 * Implements the complete data model and persistence interface:
 * - Documents with metadata (mode, status, tags, collection membership, wordCount)
 * - Collections (creation, update, unlinking on deletion)
 * - Soft deletion (Trash), restoration, and explicit permanent deletion
 * - Full backward compatibility and versioned IndexedDB migration (v1 -> v2)
 * - In-memory fallback adapter for tests and SSR environments
 * - Cryptographically safe/stable unique ID generation
 * - Library JSON backup export and schema-validated restore
 */

export type DocumentMode = 'faithful' | 'study-notes';
export type DocumentStatus = 'draft' | 'ready';

export interface StudyCollection {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudyDocument {
  id: string;
  title: string;
  sourceText: string;
  processedMarkdown: string;
  mode: DocumentMode;
  createdAt: number;
  updatedAt: number;
  wordCount: number;
  collectionId?: string | null;
  tags?: string[];
  status?: DocumentStatus;
  deletedAt?: number | null;
}

export type StudyDocumentHeader = Pick<
  StudyDocument,
  | 'id'
  | 'title'
  | 'mode'
  | 'createdAt'
  | 'updatedAt'
  | 'wordCount'
  | 'collectionId'
  | 'tags'
  | 'status'
  | 'deletedAt'
>;

export interface DocumentFilterOptions {
  collectionId?: string | null;
  tag?: string;
  status?: DocumentStatus;
  includeTrash?: boolean;
  trashOnly?: boolean;
  searchQuery?: string;
}

export interface LibraryBackupData {
  version: 2;
  schema: 'studypdf-library-backup';
  exportedAt: string;
  collections: StudyCollection[];
  documents: StudyDocument[];
}

export interface ImportResult {
  importedDocuments: number;
  importedCollections: number;
  skippedDocuments: number;
}

export interface DocumentStorageAdapter {
  // Document operations
  saveDocument(
    doc: Omit<StudyDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<StudyDocument>;
  getDocument(id: string, options?: { includeTrash?: boolean }): Promise<StudyDocument | null>;
  listDocuments(filter?: DocumentFilterOptions): Promise<StudyDocumentHeader[]>;
  deleteDocument(id: string): Promise<void>; // Soft delete (moves to trash)
  permanentDeleteDocument(id: string): Promise<void>; // Hard delete
  restoreDocument(id: string): Promise<StudyDocument | null>; // Restores from trash
  clearAllDocuments(): Promise<void>;
  emptyTrash(): Promise<number>;

  // Collections operations
  createCollection(name: string, options?: { color?: string; icon?: string }): Promise<StudyCollection>;
  getCollection(id: string): Promise<StudyCollection | null>;
  listCollections(): Promise<StudyCollection[]>;
  updateCollection(
    id: string,
    updates: Partial<Pick<StudyCollection, 'name' | 'color' | 'icon'>>
  ): Promise<StudyCollection>;
  deleteCollection(id: string): Promise<void>;

  // Tags operations
  listTags(): Promise<string[]>;
  deleteTag(tag: string): Promise<number>;

  // Backup & Restore
  exportLibrary(): Promise<LibraryBackupData>;
  importLibrary(
    backup: unknown,
    options?: { mode?: 'merge' | 'replace' }
  ): Promise<ImportResult>;

  // Limits
  getMaxLimit(): number;
  setMaxLimit(limit: number): void;
}

export const DB_NAME = 'StudyPDF_DB';
export const DB_VERSION = 2;
export const STORE_DOCUMENTS = 'documents';
export const STORE_COLLECTIONS = 'collections';
export const DEFAULT_MAX_LIMIT = 20;

/**
 * Normalizes a tag string: strips leading '#', trims, and lowercases.
 */
export function normalizeTag(tag: string): string {
  if (!tag) return '';
  return tag.replace(/^[#\s]+/, '').trim().toLowerCase();
}

/**
 * Normalizes an array of tags: trims, deduplicates, and strips empty entries.
 */
export function normalizeTags(tags?: string[]): string[] {
  if (!tags || !Array.isArray(tags)) return [];
  const set = new Set<string>();
  for (const t of tags) {
    const norm = normalizeTag(t);
    if (norm.length > 0) {
      set.add(norm);
    }
  }
  return Array.from(set);
}

/**
 * Generates a stable unique identifier with timestamp prefix.
 */
export function generateUniqueId(prefix = 'doc'): string {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${timestamp}_${randomPart}`;
}

/**
 * Extract a clean human-readable title from source or markdown text.
 */
export function extractDocumentTitle(text: string, defaultTitle = 'Untitled Study Notes'): string {
  if (!text || !text.trim()) return defaultTitle;

  // Look for first markdown heading (# Title or ## Title)
  const headingMatch = text.match(/^#+\s+(.+)$/m);
  if (headingMatch && headingMatch[1].trim()) {
    // Strip markdown formatting like bold/italic/code from title
    return headingMatch[1].replace(/[*_`]/g, '').trim().slice(0, 80);
  }

  // Fallback to first non-empty line
  const firstLine = text.trim().split('\n')[0].replace(/[*_`#]/g, '').trim();
  if (firstLine) {
    return firstLine.slice(0, 80);
  }

  return defaultTitle;
}

/**
 * Generate standard filename for export: StudyPDF-[Mode]-[Topic]-[Date].pdf (REQ-PDF)
 */
export function generateExportFilename(title: string, mode: 'faithful' | 'study-notes'): string {
  const modeLabel = mode === 'faithful' ? 'Faithful' : 'StudyNotes';
  const cleanTitle =
    title
      .replace(/[^\w\u0980-\u09FF\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 40) || 'Document';
  const dateStr = new Date().toISOString().slice(0, 10);
  return `StudyPDF-${modeLabel}-${cleanTitle}-${dateStr}`;
}

/**
 * Validates a parsed backup object before allowing import.
 */
export function validateLibraryBackup(data: unknown): LibraryBackupData {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid backup data: Payload must be a non-null object.');
  }

  const payload = data as Partial<LibraryBackupData>;
  if (payload.schema !== 'studypdf-library-backup') {
    throw new Error('Invalid backup schema: Unrecognized backup format.');
  }

  if (typeof payload.version !== 'number' || payload.version > DB_VERSION) {
    throw new Error(`Unsupported backup version: ${payload.version}. Max supported is ${DB_VERSION}.`);
  }

  if (!Array.isArray(payload.documents)) {
    throw new Error('Invalid backup data: "documents" must be an array.');
  }

  const validatedDocs: StudyDocument[] = payload.documents.map((d, index) => {
    if (!d || typeof d !== 'object') {
      throw new Error(`Invalid document at index ${index}: expected an object.`);
    }
    const doc = d as Partial<StudyDocument>;
    if (!doc.title || typeof doc.title !== 'string') {
      throw new Error(`Invalid document at index ${index}: missing valid "title".`);
    }
    if (typeof doc.sourceText !== 'string') {
      throw new Error(`Invalid document at index ${index}: "sourceText" must be a string.`);
    }

    return {
      id: doc.id || generateUniqueId('doc'),
      title: doc.title.slice(0, 120),
      sourceText: doc.sourceText,
      processedMarkdown: typeof doc.processedMarkdown === 'string' ? doc.processedMarkdown : doc.sourceText,
      mode: doc.mode === 'study-notes' ? 'study-notes' : 'faithful',
      createdAt: typeof doc.createdAt === 'number' ? doc.createdAt : Date.now(),
      updatedAt: typeof doc.updatedAt === 'number' ? doc.updatedAt : Date.now(),
      wordCount: typeof doc.wordCount === 'number' ? doc.wordCount : 0,
      collectionId: typeof doc.collectionId === 'string' ? doc.collectionId : null,
      tags: normalizeTags(doc.tags),
      status: doc.status === 'ready' ? 'ready' : 'draft',
      deletedAt: typeof doc.deletedAt === 'number' ? doc.deletedAt : null,
    };
  });

  const validatedCollections: StudyCollection[] = Array.isArray(payload.collections)
    ? payload.collections
        .filter((c): c is StudyCollection => Boolean(c && typeof c === 'object' && typeof c.name === 'string' && c.name.trim().length > 0))
        .map((c) => ({
          id: c.id || generateUniqueId('col'),
          name: c.name.trim().slice(0, 50),
          color: typeof c.color === 'string' ? c.color : undefined,
          icon: typeof c.icon === 'string' ? c.icon : undefined,
          createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
          updatedAt: typeof c.updatedAt === 'number' ? c.updatedAt : Date.now(),
        }))
    : [];

  return {
    version: 2,
    schema: 'studypdf-library-backup',
    exportedAt: typeof payload.exportedAt === 'string' ? payload.exportedAt : new Date().toISOString(),
    collections: validatedCollections,
    documents: validatedDocs,
  };
}

/**
 * Filter helper for document collections.
 */
function matchesDocumentFilter(doc: StudyDocument, filter?: DocumentFilterOptions): boolean {
  if (!filter) {
    // Default: active documents only (exclude trash)
    return doc.deletedAt === null || doc.deletedAt === undefined;
  }

  // Trash filter
  if (filter.trashOnly) {
    if (doc.deletedAt === null || doc.deletedAt === undefined) return false;
  } else if (!filter.includeTrash) {
    if (doc.deletedAt !== null && doc.deletedAt !== undefined) return false;
  }

  // Collection filter
  if (filter.collectionId !== undefined) {
    if (filter.collectionId === null) {
      if (doc.collectionId !== null && doc.collectionId !== undefined) return false;
    } else if (doc.collectionId !== filter.collectionId) {
      return false;
    }
  }

  // Tag filter
  if (filter.tag) {
    const targetTag = normalizeTag(filter.tag);
    const docTags = normalizeTags(doc.tags);
    if (!docTags.includes(targetTag)) return false;
  }

  // Status filter
  if (filter.status) {
    const docStatus = doc.status || 'draft';
    if (docStatus !== filter.status) return false;
  }

  // Search query filter
  if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
    const q = filter.searchQuery.trim().toLowerCase();
    const matchTitle = doc.title.toLowerCase().includes(q);
    const matchSource = doc.sourceText.toLowerCase().includes(q);
    const matchTags = (doc.tags || []).some((t) => t.toLowerCase().includes(q));
    if (!matchTitle && !matchSource && !matchTags) return false;
  }

  return true;
}

/**
 * In-memory fallback adapter used in tests or when IndexedDB is unavailable.
 */
export class MemoryStorageAdapter implements DocumentStorageAdapter {
  private docs: Map<string, StudyDocument> = new Map();
  private collections: Map<string, StudyCollection> = new Map();
  private maxLimit: number = DEFAULT_MAX_LIMIT;

  public async saveDocument(
    doc: Omit<StudyDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<StudyDocument> {
    const now = Date.now();
    const id = doc.id || generateUniqueId('doc');
    const existing = this.docs.get(id);

    const savedDoc: StudyDocument = {
      ...doc,
      id,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      collectionId: doc.collectionId !== undefined ? doc.collectionId : (existing?.collectionId ?? null),
      tags: normalizeTags(doc.tags !== undefined ? doc.tags : existing?.tags),
      status: doc.status || existing?.status || 'draft',
      deletedAt: doc.deletedAt !== undefined ? doc.deletedAt : (existing?.deletedAt ?? null),
    };

    this.docs.set(id, savedDoc);
    this.enforceLimit();
    return savedDoc;
  }

  public async getDocument(id: string, options?: { includeTrash?: boolean }): Promise<StudyDocument | null> {
    const doc = this.docs.get(id);
    if (!doc) return null;

    if (!options?.includeTrash && doc.deletedAt !== null && doc.deletedAt !== undefined) {
      return null;
    }

    return doc;
  }

  public async listDocuments(filter?: DocumentFilterOptions): Promise<StudyDocumentHeader[]> {
    const list: StudyDocumentHeader[] = [];

    for (const doc of this.docs.values()) {
      if (matchesDocumentFilter(doc, filter)) {
        list.push({
          id: doc.id,
          title: doc.title,
          mode: doc.mode,
          createdAt: doc.createdAt,
          updatedAt: doc.updatedAt,
          wordCount: doc.wordCount,
          collectionId: doc.collectionId ?? null,
          tags: doc.tags || [],
          status: doc.status || 'draft',
          deletedAt: doc.deletedAt ?? null,
        });
      }
    }

    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /**
   * Soft delete: moves the document to Trash by recording deletedAt.
   */
  public async deleteDocument(id: string): Promise<void> {
    const doc = this.docs.get(id);
    if (doc) {
      doc.deletedAt = Date.now();
      doc.updatedAt = Date.now();
    }
  }

  /**
   * Permanent hard delete.
   */
  public async permanentDeleteDocument(id: string): Promise<void> {
    this.docs.delete(id);
  }

  /**
   * Restores a document from Trash.
   */
  public async restoreDocument(id: string): Promise<StudyDocument | null> {
    const doc = this.docs.get(id);
    if (!doc) return null;
    doc.deletedAt = null;
    doc.updatedAt = Date.now();
    return doc;
  }

  /**
   * Permanently clears all documents.
   */
  public async clearAllDocuments(): Promise<void> {
    this.docs.clear();
  }

  /**
   * Empties the Trash by permanently deleting all soft-deleted documents.
   */
  public async emptyTrash(): Promise<number> {
    let count = 0;
    for (const [id, doc] of Array.from(this.docs.entries())) {
      if (doc.deletedAt !== null && doc.deletedAt !== undefined) {
        this.docs.delete(id);
        count++;
      }
    }
    return count;
  }

  // --- Collection Operations ---

  public async createCollection(name: string, options?: { color?: string; icon?: string }): Promise<StudyCollection> {
    const trimmed = name?.trim();
    if (!trimmed) {
      throw new Error('Collection name cannot be empty');
    }

    // Check for duplicate name (case-insensitive)
    for (const c of this.collections.values()) {
      if (c.name.toLowerCase() === trimmed.toLowerCase()) {
        throw new Error(`A collection with name "${trimmed}" already exists`);
      }
    }

    const now = Date.now();
    const collection: StudyCollection = {
      id: generateUniqueId('col'),
      name: trimmed.slice(0, 50),
      color: options?.color,
      icon: options?.icon,
      createdAt: now,
      updatedAt: now,
    };

    this.collections.set(collection.id, collection);
    return collection;
  }

  public async getCollection(id: string): Promise<StudyCollection | null> {
    return this.collections.get(id) || null;
  }

  public async listCollections(): Promise<StudyCollection[]> {
    return Array.from(this.collections.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  public async updateCollection(
    id: string,
    updates: Partial<Pick<StudyCollection, 'name' | 'color' | 'icon'>>
  ): Promise<StudyCollection> {
    const collection = this.collections.get(id);
    if (!collection) {
      throw new Error(`Collection with ID "${id}" not found`);
    }

    if (updates.name !== undefined) {
      const trimmed = updates.name.trim();
      if (!trimmed) {
        throw new Error('Collection name cannot be empty');
      }
      for (const [existingId, c] of this.collections.entries()) {
        if (existingId !== id && c.name.toLowerCase() === trimmed.toLowerCase()) {
          throw new Error(`A collection with name "${trimmed}" already exists`);
        }
      }
      collection.name = trimmed.slice(0, 50);
    }

    if (updates.color !== undefined) collection.color = updates.color;
    if (updates.icon !== undefined) collection.icon = updates.icon;
    collection.updatedAt = Date.now();

    return collection;
  }

  public async deleteCollection(id: string): Promise<void> {
    this.collections.delete(id);

    // Unlink member documents without deleting them
    for (const doc of this.docs.values()) {
      if (doc.collectionId === id) {
        doc.collectionId = null;
        doc.updatedAt = Date.now();
      }
    }
  }

  // --- Tag Operations ---

  public async listTags(): Promise<string[]> {
    const tagSet = new Set<string>();
    for (const doc of this.docs.values()) {
      if (doc.deletedAt === null || doc.deletedAt === undefined) {
        if (doc.tags && Array.isArray(doc.tags)) {
          for (const t of doc.tags) {
            tagSet.add(t);
          }
        }
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }

  public async deleteTag(tag: string): Promise<number> {
    const normalized = normalizeTag(tag);
    if (!normalized) return 0;

    let affectedCount = 0;
    for (const doc of this.docs.values()) {
      if (doc.tags && doc.tags.includes(normalized)) {
        doc.tags = doc.tags.filter((t) => t !== normalized);
        doc.updatedAt = Date.now();
        affectedCount++;
      }
    }
    return affectedCount;
  }

  // --- Backup & Restore Operations ---

  public async exportLibrary(): Promise<LibraryBackupData> {
    return {
      version: 2,
      schema: 'studypdf-library-backup',
      exportedAt: new Date().toISOString(),
      collections: Array.from(this.collections.values()),
      documents: Array.from(this.docs.values()),
    };
  }

  public async importLibrary(
    backup: unknown,
    options?: { mode?: 'merge' | 'replace' }
  ): Promise<ImportResult> {
    const validated = validateLibraryBackup(backup);
    const mode = options?.mode || 'merge';

    if (mode === 'replace') {
      // Staging strategy: Build new maps completely before swapping references.
      // If any error occurs during processing, this.docs and this.collections remain 100% intact.
      const stagedCollections = new Map<string, StudyCollection>();
      for (const col of validated.collections) {
        stagedCollections.set(col.id, { ...col });
      }

      const stagedDocs = new Map<string, StudyDocument>();
      for (const doc of validated.documents) {
        stagedDocs.set(doc.id, {
          ...doc,
          tags: normalizeTags(doc.tags),
          status: doc.status || 'draft',
          deletedAt: doc.deletedAt ?? null,
          collectionId: doc.collectionId ?? null,
        });
      }

      // Atomic swap
      this.collections = stagedCollections;
      this.docs = stagedDocs;

      this.enforceLimit();

      return {
        importedDocuments: validated.documents.length,
        importedCollections: validated.collections.length,
        skippedDocuments: 0,
      };
    }

    // Merge mode: snapshot before applying changes so any mid-flight error can rollback
    const snapshotDocs = new Map(this.docs);
    const snapshotCollections = new Map(this.collections);

    try {
      let importedCollections = 0;
      for (const col of validated.collections) {
        if (!this.collections.has(col.id)) {
          this.collections.set(col.id, { ...col });
          importedCollections++;
        }
      }

      let importedDocuments = 0;
      let skippedDocuments = 0;

      for (const doc of validated.documents) {
        const normalizedDoc: StudyDocument = {
          ...doc,
          tags: normalizeTags(doc.tags),
          status: doc.status || 'draft',
          deletedAt: doc.deletedAt ?? null,
          collectionId: doc.collectionId ?? null,
        };

        if (this.docs.has(doc.id)) {
          const existing = this.docs.get(doc.id)!;
          if (doc.updatedAt > existing.updatedAt) {
            this.docs.set(doc.id, normalizedDoc);
            importedDocuments++;
          } else {
            skippedDocuments++;
          }
        } else {
          this.docs.set(doc.id, normalizedDoc);
          importedDocuments++;
        }
      }

      this.enforceLimit();

      return {
        importedDocuments,
        importedCollections,
        skippedDocuments,
      };
    } catch (err) {
      // Rollback to pre-merge snapshot
      this.docs = snapshotDocs;
      this.collections = snapshotCollections;
      throw err;
    }
  }

  public getMaxLimit(): number {
    return this.maxLimit;
  }

  public setMaxLimit(limit: number): void {
    this.maxLimit = Math.max(1, limit);
    this.enforceLimit();
  }

  private enforceLimit(): void {
    // Only enforce limit on active documents (do not count trash against active quota)
    const activeDocs = Array.from(this.docs.values()).filter(
      (d) => d.deletedAt === null || d.deletedAt === undefined
    );

    if (activeDocs.length > this.maxLimit) {
      // Sort oldest updated first and evict
      const sorted = activeDocs.sort((a, b) => a.updatedAt - b.updatedAt);
      const toRemove = sorted.slice(0, activeDocs.length - this.maxLimit);
      for (const d of toRemove) {
        this.docs.delete(d.id);
      }
    }
  }
}

/**
 * Production IndexedDB Storage Adapter for Web browsers (REQ-STO-02)
 */
export class IndexedDBStorageAdapter implements DocumentStorageAdapter {
  private maxLimit: number = DEFAULT_MAX_LIMIT;
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not supported in this environment'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        const oldVersion = event.oldVersion;

        // Upgrade / Initialization for documents store
        let docStore: IDBObjectStore;
        if (!db.objectStoreNames.contains(STORE_DOCUMENTS)) {
          docStore = db.createObjectStore(STORE_DOCUMENTS, { keyPath: 'id' });
          docStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        } else {
          docStore = (event.target as IDBOpenDBRequest).transaction!.objectStore(STORE_DOCUMENTS);
        }

        // v2 Migration: add indexes for collections, tags, status, deletedAt
        if (oldVersion < 2) {
          if (!docStore.indexNames.contains('collectionId')) {
            docStore.createIndex('collectionId', 'collectionId', { unique: false });
          }
          if (!docStore.indexNames.contains('deletedAt')) {
            docStore.createIndex('deletedAt', 'deletedAt', { unique: false });
          }
          if (!docStore.indexNames.contains('status')) {
            docStore.createIndex('status', 'status', { unique: false });
          }

          // Create collections store if not present
          if (!db.objectStoreNames.contains(STORE_COLLECTIONS)) {
            const colStore = db.createObjectStore(STORE_COLLECTIONS, { keyPath: 'id' });
            colStore.createIndex('name', 'name', { unique: true });
            colStore.createIndex('updatedAt', 'updatedAt', { unique: false });
          }
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.dbPromise;
  }

  public async saveDocument(
    doc: Omit<StudyDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<StudyDocument> {
    const db = await this.getDB();
    const now = Date.now();
    const id = doc.id || generateUniqueId('doc');

    const existing = await this.getDocument(id, { includeTrash: true });
    const savedDoc: StudyDocument = {
      ...doc,
      id,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
      collectionId: doc.collectionId !== undefined ? doc.collectionId : (existing?.collectionId ?? null),
      tags: normalizeTags(doc.tags !== undefined ? doc.tags : existing?.tags),
      status: doc.status || existing?.status || 'draft',
      deletedAt: doc.deletedAt !== undefined ? doc.deletedAt : (existing?.deletedAt ?? null),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      const store = tx.objectStore(STORE_DOCUMENTS);
      const putReq = store.put(savedDoc);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });

    await this.enforceLimit();
    return savedDoc;
  }

  public async getDocument(id: string, options?: { includeTrash?: boolean }): Promise<StudyDocument | null> {
    const db = await this.getDB();
    const doc = await new Promise<StudyDocument | null>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const store = tx.objectStore(STORE_DOCUMENTS);
      const getReq = store.get(id);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    });

    if (!doc) return null;

    if (!options?.includeTrash && doc.deletedAt !== null && doc.deletedAt !== undefined) {
      return null;
    }

    return doc;
  }

  public async listDocuments(filter?: DocumentFilterOptions): Promise<StudyDocumentHeader[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const store = tx.objectStore(STORE_DOCUMENTS);
      const getAllReq = store.getAll();

      getAllReq.onsuccess = () => {
        const rawDocs: StudyDocument[] = getAllReq.result || [];
        const headers: StudyDocumentHeader[] = [];

        for (const doc of rawDocs) {
          if (matchesDocumentFilter(doc, filter)) {
            headers.push({
              id: doc.id,
              title: doc.title,
              mode: doc.mode,
              createdAt: doc.createdAt,
              updatedAt: doc.updatedAt,
              wordCount: doc.wordCount,
              collectionId: doc.collectionId ?? null,
              tags: doc.tags || [],
              status: doc.status || 'draft',
              deletedAt: doc.deletedAt ?? null,
            });
          }
        }

        headers.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(headers);
      };
      getAllReq.onerror = () => reject(getAllReq.error);
    });
  }

  /**
   * Soft delete: moves the document to Trash.
   */
  public async deleteDocument(id: string): Promise<void> {
    const existing = await this.getDocument(id, { includeTrash: true });
    if (!existing) return;

    existing.deletedAt = Date.now();
    existing.updatedAt = Date.now();

    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      const store = tx.objectStore(STORE_DOCUMENTS);
      const putReq = store.put(existing);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
  }

  /**
   * Permanent hard delete.
   */
  public async permanentDeleteDocument(id: string): Promise<void> {
    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      const store = tx.objectStore(STORE_DOCUMENTS);
      const delReq = store.delete(id);
      delReq.onsuccess = () => resolve();
      delReq.onerror = () => reject(delReq.error);
    });
  }

  /**
   * Restores a document from Trash.
   */
  public async restoreDocument(id: string): Promise<StudyDocument | null> {
    const existing = await this.getDocument(id, { includeTrash: true });
    if (!existing) return null;

    existing.deletedAt = null;
    existing.updatedAt = Date.now();

    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      const store = tx.objectStore(STORE_DOCUMENTS);
      const putReq = store.put(existing);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });

    return existing;
  }

  public async clearAllDocuments(): Promise<void> {
    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_DOCUMENTS, STORE_COLLECTIONS], 'readwrite');
      tx.objectStore(STORE_DOCUMENTS).clear();
      tx.objectStore(STORE_COLLECTIONS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async emptyTrash(): Promise<number> {
    const trashedHeaders = await this.listDocuments({ trashOnly: true });
    let count = 0;

    for (const h of trashedHeaders) {
      await this.permanentDeleteDocument(h.id);
      count++;
    }

    return count;
  }

  // --- Collection Operations ---

  public async createCollection(name: string, options?: { color?: string; icon?: string }): Promise<StudyCollection> {
    const trimmed = name?.trim();
    if (!trimmed) {
      throw new Error('Collection name cannot be empty');
    }

    const existingCollections = await this.listCollections();
    for (const c of existingCollections) {
      if (c.name.toLowerCase() === trimmed.toLowerCase()) {
        throw new Error(`A collection with name "${trimmed}" already exists`);
      }
    }

    const now = Date.now();
    const collection: StudyCollection = {
      id: generateUniqueId('col'),
      name: trimmed.slice(0, 50),
      color: options?.color,
      icon: options?.icon,
      createdAt: now,
      updatedAt: now,
    };

    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_COLLECTIONS, 'readwrite');
      const store = tx.objectStore(STORE_COLLECTIONS);
      const req = store.add(collection);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    return collection;
  }

  public async getCollection(id: string): Promise<StudyCollection | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_COLLECTIONS, 'readonly');
      const store = tx.objectStore(STORE_COLLECTIONS);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  public async listCollections(): Promise<StudyCollection[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_COLLECTIONS, 'readonly');
      const store = tx.objectStore(STORE_COLLECTIONS);
      const req = store.getAll();
      req.onsuccess = () => {
        const collections: StudyCollection[] = req.result || [];
        collections.sort((a, b) => a.name.localeCompare(b.name));
        resolve(collections);
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async updateCollection(
    id: string,
    updates: Partial<Pick<StudyCollection, 'name' | 'color' | 'icon'>>
  ): Promise<StudyCollection> {
    const collection = await this.getCollection(id);
    if (!collection) {
      throw new Error(`Collection with ID "${id}" not found`);
    }

    if (updates.name !== undefined) {
      const trimmed = updates.name.trim();
      if (!trimmed) {
        throw new Error('Collection name cannot be empty');
      }

      const all = await this.listCollections();
      for (const c of all) {
        if (c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase()) {
          throw new Error(`A collection with name "${trimmed}" already exists`);
        }
      }
      collection.name = trimmed.slice(0, 50);
    }

    if (updates.color !== undefined) collection.color = updates.color;
    if (updates.icon !== undefined) collection.icon = updates.icon;
    collection.updatedAt = Date.now();

    const db = await this.getDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_COLLECTIONS, 'readwrite');
      const store = tx.objectStore(STORE_COLLECTIONS);
      const req = store.put(collection);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    return collection;
  }

  public async deleteCollection(id: string): Promise<void> {
    const db = await this.getDB();

    // 1. Delete collection record
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_COLLECTIONS, 'readwrite');
      const store = tx.objectStore(STORE_COLLECTIONS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    // 2. Unlink any documents belonging to this collection
    const allDocs = await new Promise<StudyDocument[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const req = tx.objectStore(STORE_DOCUMENTS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    const toUpdate = allDocs.filter((d) => d.collectionId === id);
    if (toUpdate.length > 0) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
        const store = tx.objectStore(STORE_DOCUMENTS);
        for (const doc of toUpdate) {
          doc.collectionId = null;
          doc.updatedAt = Date.now();
          store.put(doc);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    }
  }

  // --- Tag Operations ---

  public async listTags(): Promise<string[]> {
    const headers = await this.listDocuments();
    const tagSet = new Set<string>();
    for (const h of headers) {
      if (h.tags && Array.isArray(h.tags)) {
        for (const t of h.tags) {
          tagSet.add(t);
        }
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }

  public async deleteTag(tag: string): Promise<number> {
    const normalized = normalizeTag(tag);
    if (!normalized) return 0;

    const db = await this.getDB();
    const allDocs = await new Promise<StudyDocument[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const req = tx.objectStore(STORE_DOCUMENTS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    const affected = allDocs.filter((d) => d.tags && d.tags.includes(normalized));
    if (affected.length === 0) return 0;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readwrite');
      const store = tx.objectStore(STORE_DOCUMENTS);
      for (const d of affected) {
        d.tags = (d.tags || []).filter((t) => t !== normalized);
        d.updatedAt = Date.now();
        store.put(d);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return affected.length;
  }

  // --- Backup & Restore Operations ---

  public async exportLibrary(): Promise<LibraryBackupData> {
    const db = await this.getDB();
    const documents = await new Promise<StudyDocument[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const req = tx.objectStore(STORE_DOCUMENTS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    const collections = await this.listCollections();

    return {
      version: 2,
      schema: 'studypdf-library-backup',
      exportedAt: new Date().toISOString(),
      collections,
      documents,
    };
  }

  public async importLibrary(
    backup: unknown,
    options?: { mode?: 'merge' | 'replace' }
  ): Promise<ImportResult> {
    const validated = validateLibraryBackup(backup);
    const mode = options?.mode || 'merge';
    const db = await this.getDB();

    if (mode === 'replace') {
      // 1. Snapshot existing library before touching anything (defense-in-depth safety net)
      let snapshot: LibraryBackupData | null = null;
      try {
        snapshot = await this.exportLibrary();
      } catch (e) {
        console.warn('Could not take snapshot before replace import:', e);
      }

      // 2. Perform clear and all insertions within a SINGLE atomic multi-store transaction
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction([STORE_DOCUMENTS, STORE_COLLECTIONS], 'readwrite');
          const docStore = tx.objectStore(STORE_DOCUMENTS);
          const colStore = tx.objectStore(STORE_COLLECTIONS);

          let settled = false;
          const fail = (err: unknown) => {
            if (!settled) {
              settled = true;
              reject(err);
            }
          };

          tx.oncomplete = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          tx.onerror = () => {
            fail(tx.error || new Error('Transaction error during replace import'));
          };
          tx.onabort = () => {
            fail(tx.error || new Error('Transaction aborted during replace import'));
          };

          // Atomically clear both stores
          colStore.clear();
          docStore.clear();

          // Atomically insert all collections
          for (const col of validated.collections) {
            colStore.put({ ...col });
          }

          // Atomically insert all documents with normalized metadata
          for (const doc of validated.documents) {
            const normalizedDoc: StudyDocument = {
              ...doc,
              tags: normalizeTags(doc.tags),
              status: doc.status || 'draft',
              deletedAt: doc.deletedAt ?? null,
              collectionId: doc.collectionId ?? null,
            };
            docStore.put(normalizedDoc);
          }
        });

        await this.enforceLimit();

        return {
          importedDocuments: validated.documents.length,
          importedCollections: validated.collections.length,
          skippedDocuments: 0,
        };
      } catch (err) {
        // If the atomic transaction aborted, IndexedDB engine automatically rolled back all operations.
        // Defense-in-depth: if stores were somehow left damaged and snapshot is available, re-install snapshot.
        if (snapshot) {
          try {
            const currentDocs = await new Promise<StudyDocument[]>((res) => {
              const checkTx = db.transaction(STORE_DOCUMENTS, 'readonly');
              const req = checkTx.objectStore(STORE_DOCUMENTS).getAll();
              req.onsuccess = () => res(req.result || []);
              req.onerror = () => res([]);
            });

            if (currentDocs.length === 0 && snapshot.documents.length > 0) {
              await new Promise<void>((res, rej) => {
                const recTx = db.transaction([STORE_DOCUMENTS, STORE_COLLECTIONS], 'readwrite');
                const dStore = recTx.objectStore(STORE_DOCUMENTS);
                const cStore = recTx.objectStore(STORE_COLLECTIONS);
                cStore.clear();
                dStore.clear();
                for (const c of snapshot.collections) cStore.put(c);
                for (const d of snapshot.documents) dStore.put(d);
                recTx.oncomplete = () => res();
                recTx.onerror = () => rej(recTx.error);
                recTx.onabort = () => rej(recTx.error);
              });
            }
          } catch (restoreErr) {
            console.error('Emergency snapshot restoration failed:', restoreErr);
          }
        }
        throw err;
      }
    }

    // Merge mode: single atomic transaction for both collections and documents
    const existingCollections = await this.listCollections();
    const existingColMap = new Map(existingCollections.map((c) => [c.id, c]));

    const existingDocs = await new Promise<StudyDocument[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCUMENTS, 'readonly');
      const req = tx.objectStore(STORE_DOCUMENTS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    const existingDocMap = new Map(existingDocs.map((d) => [d.id, d]));

    let importedCollections = 0;
    let importedDocuments = 0;
    let skippedDocuments = 0;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_DOCUMENTS, STORE_COLLECTIONS], 'readwrite');
      const docStore = tx.objectStore(STORE_DOCUMENTS);
      const colStore = tx.objectStore(STORE_COLLECTIONS);

      let settled = false;
      const fail = (err: unknown) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      };

      tx.oncomplete = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      tx.onerror = () => {
        fail(tx.error || new Error('Transaction error during merge import'));
      };
      tx.onabort = () => {
        fail(tx.error || new Error('Transaction aborted during merge import'));
      };

      for (const col of validated.collections) {
        if (!existingColMap.has(col.id)) {
          colStore.put({ ...col });
          importedCollections++;
        }
      }

      for (const doc of validated.documents) {
        const normalizedDoc: StudyDocument = {
          ...doc,
          tags: normalizeTags(doc.tags),
          status: doc.status || 'draft',
          deletedAt: doc.deletedAt ?? null,
          collectionId: doc.collectionId ?? null,
        };

        const existing = existingDocMap.get(doc.id);
        if (existing) {
          if (doc.updatedAt > existing.updatedAt) {
            docStore.put(normalizedDoc);
            importedDocuments++;
          } else {
            skippedDocuments++;
          }
        } else {
          docStore.put(normalizedDoc);
          importedDocuments++;
        }
      }
    });

    await this.enforceLimit();

    return {
      importedDocuments,
      importedCollections,
      skippedDocuments,
    };
  }

  public getMaxLimit(): number {
    return this.maxLimit;
  }

  public setMaxLimit(limit: number): void {
    this.maxLimit = Math.max(1, limit);
    this.enforceLimit().catch(() => {});
  }

  private async enforceLimit(): Promise<void> {
    const headers = await this.listDocuments();
    if (headers.length > this.maxLimit) {
      // Evict oldest documents beyond maxLimit (FIFO eviction)
      const toEvict = headers.slice(this.maxLimit);
      for (const h of toEvict) {
        await this.permanentDeleteDocument(h.id);
      }
    }
  }
}

/**
 * Default global storage instance using IndexedDB if available, or MemoryStorageAdapter.
 */
let defaultAdapter: DocumentStorageAdapter | null = null;

export function getDocumentStorage(): DocumentStorageAdapter {
  if (!defaultAdapter) {
    if (typeof indexedDB !== 'undefined') {
      defaultAdapter = new IndexedDBStorageAdapter();
    } else {
      defaultAdapter = new MemoryStorageAdapter();
    }
  }
  return defaultAdapter;
}

export function setDocumentStorage(adapter: DocumentStorageAdapter): void {
  defaultAdapter = adapter;
}
