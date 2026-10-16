/**
 * StudyPDF Document Storage Abstraction Layer (REQ-STO-01)
 *
 * Provides a decoupled persistence interface with an IndexedDB implementation (REQ-STO-02)
 * and an in-memory fallback for environments without IndexedDB (e.g. SSR, test runners).
 * Implements a configurable 20-document FIFO limit (REQ-STO-04) and granular deletion
 * plus "Clear All Local Data" (REQ-STO-05).
 */

export interface StudyDocument {
  id: string;
  title: string;
  sourceText: string;
  processedMarkdown: string;
  mode: 'faithful' | 'study-notes';
  createdAt: number;
  updatedAt: number;
  wordCount: number;
}

export type StudyDocumentHeader = Pick<
  StudyDocument,
  'id' | 'title' | 'mode' | 'createdAt' | 'updatedAt' | 'wordCount'
>;

export interface DocumentStorageAdapter {
  saveDocument(
    doc: Omit<StudyDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<StudyDocument>;
  getDocument(id: string): Promise<StudyDocument | null>;
  listDocuments(): Promise<StudyDocumentHeader[]>;
  deleteDocument(id: string): Promise<void>;
  clearAllDocuments(): Promise<void>;
  getMaxLimit(): number;
  setMaxLimit(limit: number): void;
}

const DB_NAME = 'StudyPDF_DB';
const DB_VERSION = 1;
const STORE_NAME = 'documents';
const DEFAULT_MAX_LIMIT = 20;

/**
 * Extract a clean human-readable title from source or markdown text.
 */
export function extractDocumentTitle(text: string, defaultTitle = 'Untitled Study Notes'): string {
  if (!text || !text.trim()) return defaultTitle;
  
  // Look for first markdown heading (# Title or ## Title)
  const headingMatch = text.match(/^#+\s+(.+)$/m);
  if (headingMatch && headingMatch[1].trim()) {
    // Strip markdown formatting like bold/italic from title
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
  const cleanTitle = title
    .replace(/[^\w\u0980-\u09FF\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40) || 'Document';
  const dateStr = new Date().toISOString().slice(0, 10);
  return `StudyPDF-${modeLabel}-${cleanTitle}-${dateStr}`;
}

/**
 * In-memory fallback adapter used in tests or when IndexedDB is blocked.
 */
export class MemoryStorageAdapter implements DocumentStorageAdapter {
  private docs: Map<string, StudyDocument> = new Map();
  private maxLimit: number = DEFAULT_MAX_LIMIT;

  public async saveDocument(
    doc: Omit<StudyDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<StudyDocument> {
    const now = Date.now();
    const id = doc.id || `doc_${now}_${Math.random().toString(36).slice(2, 8)}`;
    const existing = this.docs.get(id);

    const savedDoc: StudyDocument = {
      ...doc,
      id,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    this.docs.set(id, savedDoc);
    this.enforceLimit();
    return savedDoc;
  }

  public async getDocument(id: string): Promise<StudyDocument | null> {
    return this.docs.get(id) || null;
  }

  public async listDocuments(): Promise<StudyDocumentHeader[]> {
    const list = Array.from(this.docs.values()).map(
      ({ id, title, mode, createdAt, updatedAt, wordCount }) => ({
        id,
        title,
        mode,
        createdAt,
        updatedAt,
        wordCount,
      })
    );
    // Sort descending by updatedAt (newest first)
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public async deleteDocument(id: string): Promise<void> {
    this.docs.delete(id);
  }

  public async clearAllDocuments(): Promise<void> {
    this.docs.clear();
  }

  public getMaxLimit(): number {
    return this.maxLimit;
  }

  public setMaxLimit(limit: number): void {
    this.maxLimit = Math.max(1, limit);
    this.enforceLimit();
  }

  private enforceLimit(): void {
    if (this.docs.size > this.maxLimit) {
      // Sort oldest updated first and evict
      const sorted = Array.from(this.docs.values()).sort((a, b) => a.updatedAt - b.updatedAt);
      const toRemove = sorted.slice(0, this.docs.size - this.maxLimit);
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
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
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
    const id = doc.id || `doc_${now}_${Math.random().toString(36).slice(2, 8)}`;

    const existing = await this.getDocument(id);
    const savedDoc: StudyDocument = {
      ...doc,
      id,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(savedDoc);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });

    await this.enforceLimit();
    return savedDoc;
  }

  public async getDocument(id: string): Promise<StudyDocument | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(id);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    });
  }

  public async listDocuments(): Promise<StudyDocumentHeader[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getAllReq = store.getAll();

      getAllReq.onsuccess = () => {
        const docs: StudyDocument[] = getAllReq.result || [];
        const headers: StudyDocumentHeader[] = docs.map(
          ({ id, title, mode, createdAt, updatedAt, wordCount }) => ({
            id,
            title,
            mode,
            createdAt,
            updatedAt,
            wordCount,
          })
        );
        headers.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(headers);
      };
      getAllReq.onerror = () => reject(getAllReq.error);
    });
  }

  public async deleteDocument(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const delReq = store.delete(id);
      delReq.onsuccess = () => resolve();
      delReq.onerror = () => reject(delReq.error);
    });
  }

  public async clearAllDocuments(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const clearReq = store.clear();
      clearReq.onsuccess = () => resolve();
      clearReq.onerror = () => reject(clearReq.error);
    });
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
        await this.deleteDocument(h.id);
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
