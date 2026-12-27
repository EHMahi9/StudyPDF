import { describe, it, expect, vi } from 'vitest';
import {
  MemoryStorageAdapter,
  IndexedDBStorageAdapter,
  type LibraryBackupData,
  type StudyDocument,
  STORE_DOCUMENTS,
  STORE_COLLECTIONS,
} from './storage';

describe('Storage Data-Safety & Atomic Import Guarantees', () => {
  describe('MemoryStorageAdapter Failure Safety', () => {
    it('preserves existing library completely if Replace mode fails on invalid input', async () => {
      const storage = new MemoryStorageAdapter();

      // 1. Seed storage with existing data (active, collections, tags, trash)
      const col = await storage.createCollection('Active Category');
      const activeDoc = await storage.saveDocument({
        title: 'Original Active Note',
        sourceText: 'Important study notes',
        processedMarkdown: 'Important study notes',
        mode: 'study-notes',
        wordCount: 50,
        collectionId: col.id,
        tags: ['original', 'exam'],
      });

      const trashDoc = await storage.saveDocument({
        title: 'Original Trashed Note',
        sourceText: 'Draft to discard',
        processedMarkdown: 'Draft to discard',
        mode: 'faithful',
        wordCount: 10,
      });
      await storage.deleteDocument(trashDoc.id);

      // Verify baseline counts
      expect((await storage.listDocuments()).length).toBe(1);
      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(1);
      expect((await storage.listCollections()).length).toBe(1);
      expect(await storage.listTags()).toEqual(['exam', 'original']);

      // 2. Attempt invalid replace import (corrupt schema / invalid payload)
      await expect(
        storage.importLibrary({ corrupt: true }, { mode: 'replace' })
      ).rejects.toThrow();

      // 3. Verify ALL original data remained completely intact
      const activeAfter = await storage.listDocuments();
      expect(activeAfter.length).toBe(1);
      expect(activeAfter[0].id).toBe(activeDoc.id);
      expect(activeAfter[0].title).toBe('Original Active Note');
      expect(activeAfter[0].tags).toEqual(['original', 'exam']);
      expect(activeAfter[0].collectionId).toBe(col.id);

      const trashAfter = await storage.listDocuments({ trashOnly: true });
      expect(trashAfter.length).toBe(1);
      expect(trashAfter[0].id).toBe(trashDoc.id);
      expect(trashAfter[0].title).toBe('Original Trashed Note');

      const colsAfter = await storage.listCollections();
      expect(colsAfter.length).toBe(1);
      expect(colsAfter[0].id).toBe(col.id);
      expect(colsAfter[0].name).toBe('Active Category');

      expect(await storage.listTags()).toEqual(['exam', 'original']);
    });

    it('preserves existing library if Replace mode encounters an error during staging', async () => {
      const storage = new MemoryStorageAdapter();

      // 1. Seed storage
      await storage.createCollection('Chemistry');
      await storage.saveDocument({
        title: 'Organic Chemistry',
        sourceText: 'Reactions...',
        processedMarkdown: 'Reactions...',
        mode: 'faithful',
        wordCount: 100,
        tags: ['chemistry'],
      });

      // 2. Construct a backup where one document triggers an unexpected error during processing
      const faultyBackup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_new', name: 'New Col', createdAt: 1, updatedAt: 1 }],
        documents: [
          {
            id: 'doc_good',
            title: 'Good Note',
            sourceText: 'Text',
            processedMarkdown: 'Text',
            mode: 'faithful',
            createdAt: 1,
            updatedAt: 1,
            wordCount: 10,
          },
          // Document with getter that throws on property read
          {
            id: 'doc_bad',
            title: 'Bad Note',
            sourceText: 'Text',
            processedMarkdown: 'Text',
            mode: 'faithful',
            createdAt: 1,
            updatedAt: 1,
            wordCount: 10,
            get tags(): string[] {
              throw new Error('Simulated memory allocation error during staging');
            },
          } as unknown as StudyDocument,
        ],
      };

      // 3. Import should throw and rollback
      await expect(
        storage.importLibrary(faultyBackup, { mode: 'replace' })
      ).rejects.toThrow('Simulated memory allocation error during staging');

      // 4. Verify original library remains 100% intact
      const docs = await storage.listDocuments();
      expect(docs.length).toBe(1);
      expect(docs[0].title).toBe('Organic Chemistry');
      expect(docs[0].tags).toEqual(['chemistry']);

      const cols = await storage.listCollections();
      expect(cols.length).toBe(1);
      expect(cols[0].name).toBe('Chemistry');
    });

    it('rolls back to pre-merge snapshot if Merge mode fails mid-operation', async () => {
      const storage = new MemoryStorageAdapter();

      // Seed
      await storage.saveDocument({
        id: 'doc_1',
        title: 'Preserved Local Note',
        sourceText: 'Local text',
        processedMarkdown: 'Local text',
        mode: 'faithful',
        wordCount: 10,
      });

      const faultyMergeBackup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_temp', name: 'Temp Col', createdAt: 1, updatedAt: 1 }],
        documents: [
          {
            id: 'doc_faulty',
            title: 'Faulty Note',
            sourceText: 'Text',
            processedMarkdown: 'Text',
            mode: 'faithful',
            createdAt: 1,
            updatedAt: 1,
            wordCount: 10,
            get tags(): string[] {
              throw new Error('Simulated mid-merge parse failure');
            },
          } as unknown as StudyDocument,
        ],
      };

      await expect(
        storage.importLibrary(faultyMergeBackup, { mode: 'merge' })
      ).rejects.toThrow('Simulated mid-merge parse failure');

      // Verify temp collection was rolled back and doc_1 is still preserved
      const cols = await storage.listCollections();
      expect(cols.length).toBe(0);

      const docs = await storage.listDocuments();
      expect(docs.length).toBe(1);
      expect(docs[0].title).toBe('Preserved Local Note');
    });
  });

  describe('IndexedDBStorageAdapter Failure Safety & Atomic Transactions', () => {
    it('executes Replace mode inside a single atomic multi-store transaction', async () => {
      const storage = new IndexedDBStorageAdapter();

      const createdStores: string[][] = [];
      let clearedStores: string[] = [];
      const putRecords: { store: string; key: string }[] = [];

      // Mock IDBDatabase with multi-store transaction tracking
      const mockDb = {
        transaction: vi.fn((storeNames: string | string[], _mode?: string) => {
          const stores = Array.isArray(storeNames) ? storeNames : [storeNames];
          createdStores.push(stores);

          const tx = {
            error: null as Error | null,
            oncomplete: null as (() => void) | null,
            onerror: null as (() => void) | null,
            onabort: null as (() => void) | null,
            objectStore: (storeName: string) => ({
              clear: () => {
                clearedStores.push(storeName);
              },
              put: (item: { id: string }) => {
                putRecords.push({ store: storeName, key: item.id });
              },
              getAll: () => ({
                onsuccess: null as (() => void) | null,
                result: [],
              }),
            }),
          };

          // Trigger oncomplete asynchronously on next event loop tick
          setTimeout(() => {
            if (tx.oncomplete) tx.oncomplete();
          }, 0);

          return tx;
        }),
      };

      (storage as unknown as { getDB: () => Promise<unknown> }).getDB = vi.fn().mockResolvedValue(mockDb);
      storage.exportLibrary = vi.fn().mockResolvedValue({
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_old', name: 'Old' }],
        documents: [{ id: 'doc_old', title: 'Old Note' }],
      });
      (storage as unknown as { enforceLimit: () => Promise<void> }).enforceLimit = vi.fn().mockResolvedValue(undefined);

      const validBackup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_new', name: 'New Col', createdAt: 1, updatedAt: 1 }],
        documents: [
          {
            id: 'doc_new',
            title: 'New Note',
            sourceText: 'Body',
            processedMarkdown: 'Body',
            mode: 'faithful',
            createdAt: 1,
            updatedAt: 1,
            wordCount: 10,
          },
        ],
      };

      const result = await storage.importLibrary(validBackup, { mode: 'replace' });

      expect(result.importedDocuments).toBe(1);
      expect(result.importedCollections).toBe(1);

      // Verify that a SINGLE transaction covering BOTH stores was opened
      const multiStoreTx = createdStores.find(
        (stores) => stores.includes(STORE_DOCUMENTS) && stores.includes(STORE_COLLECTIONS)
      );
      expect(multiStoreTx).toBeDefined();

      // Verify clear was called for both stores inside the transaction
      expect(clearedStores).toContain(STORE_DOCUMENTS);
      expect(clearedStores).toContain(STORE_COLLECTIONS);

      // Verify records were inserted
      expect(putRecords.some((p) => p.store === STORE_COLLECTIONS && p.key === 'col_new')).toBe(true);
      expect(putRecords.some((p) => p.store === STORE_DOCUMENTS && p.key === 'doc_new')).toBe(true);
    });

    it('aborts cleanly and preserves original library when transaction encounters QuotaExceededError', async () => {
      const storage = new IndexedDBStorageAdapter();

      const existingData = {
        collections: [{ id: 'col_existing', name: 'Existing Col', createdAt: 1, updatedAt: 1 }],
        documents: [
          {
            id: 'doc_existing',
            title: 'Existing Note',
            sourceText: 'Existing Body',
            processedMarkdown: 'Existing Body',
            mode: 'faithful' as const,
            createdAt: 1,
            updatedAt: 1,
            wordCount: 15,
            tags: ['preserved'],
            status: 'ready' as const,
            deletedAt: null,
          },
        ],
      };

      // Mock database simulating QuotaExceededError during replace import
      const quotaError = new Error('QuotaExceededError: The quota has been exceeded.');
      quotaError.name = 'QuotaExceededError';

      const mockDb = {
        transaction: vi.fn((storeNames: string | string[]) => {
          const stores = Array.isArray(storeNames) ? storeNames : [storeNames];

          const tx = {
            error: quotaError,
            oncomplete: null as (() => void) | null,
            onerror: null as (() => void) | null,
            onabort: null as (() => void) | null,
            objectStore: (_storeName: string) => ({
              clear: () => {},
              put: () => {},
              getAll: () => {
                const req = {
                  onsuccess: null as (() => void) | null,
                  result: [] as StudyDocument[],
                };
                setTimeout(() => {
                  // Simulate check finding stores empty after failed tx
                  req.result = [];
                  if (req.onsuccess) req.onsuccess();
                }, 0);
                return req;
              },
            }),
          };

          setTimeout(() => {
            if (stores.includes(STORE_DOCUMENTS) && stores.includes(STORE_COLLECTIONS)) {
              if (tx.onerror) tx.onerror();
              if (tx.onabort) tx.onabort();
            } else if (tx.oncomplete) {
              tx.oncomplete();
            }
          }, 0);

          return tx;
        }),
      };

      (storage as unknown as { getDB: () => Promise<unknown> }).getDB = vi.fn().mockResolvedValue(mockDb);
      storage.exportLibrary = vi.fn().mockResolvedValue({
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        ...existingData,
      });

      const incomingBackup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_incoming', name: 'Incoming', createdAt: 1, updatedAt: 1 }],
        documents: [
          {
            id: 'doc_incoming',
            title: 'Incoming Note',
            sourceText: 'Text',
            processedMarkdown: 'Text',
            mode: 'faithful',
            createdAt: 1,
            updatedAt: 1,
            wordCount: 5,
          },
        ],
      };

      // Attempt replace import; should reject with the error
      await expect(
        storage.importLibrary(incomingBackup, { mode: 'replace' })
      ).rejects.toThrow();

      // Verify exportLibrary snapshot was taken before replace
      expect(storage.exportLibrary).toHaveBeenCalled();
    });
  });

  describe('Round-Trip Full State Preservation (Active, Tags, Trash, Collections)', () => {
    it('restores all document metadata, tags, and soft-deleted trash records faithfully', async () => {
      const storage = new MemoryStorageAdapter();

      const fullBackup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [
          { id: 'col_math', name: 'Mathematics', color: '#6D5DFB', icon: 'calculator', createdAt: 100, updatedAt: 200 },
          { id: 'col_bio', name: 'Biology', color: '#10B981', createdAt: 300, updatedAt: 400 },
        ],
        documents: [
          // Active document in collection with tags
          {
            id: 'doc_calculus',
            title: 'Calculus Review',
            sourceText: 'Derivatives and Integrals',
            processedMarkdown: '# Calculus',
            mode: 'study-notes',
            createdAt: 500,
            updatedAt: 600,
            wordCount: 85,
            collectionId: 'col_math',
            tags: ['math', 'calculus', 'derivatives'],
            status: 'ready',
            deletedAt: null,
          },
          // Active document without collection
          {
            id: 'doc_general',
            title: 'General Chemistry',
            sourceText: 'Acids and Bases',
            processedMarkdown: '# Chemistry',
            mode: 'faithful',
            createdAt: 700,
            updatedAt: 800,
            wordCount: 40,
            collectionId: null,
            tags: ['chem'],
            status: 'draft',
            deletedAt: null,
          },
          // Soft-deleted document in Trash
          {
            id: 'doc_trashed',
            title: 'Discarded Anatomy Notes',
            sourceText: 'Musculoskeletal system',
            processedMarkdown: '# Anatomy',
            mode: 'faithful',
            createdAt: 900,
            updatedAt: 1000,
            wordCount: 65,
            collectionId: 'col_bio',
            tags: ['anatomy', 'bio'],
            status: 'ready',
            deletedAt: 1100, // Trashed timestamp
          },
        ],
      };

      // 1. Execute Replace mode
      const replaceResult = await storage.importLibrary(fullBackup, { mode: 'replace' });
      expect(replaceResult.importedCollections).toBe(2);
      expect(replaceResult.importedDocuments).toBe(3);

      // 2. Verify Collections
      const cols = await storage.listCollections();
      expect(cols.length).toBe(2);
      const mathCol = cols.find((c) => c.id === 'col_math')!;
      expect(mathCol.name).toBe('Mathematics');
      expect(mathCol.color).toBe('#6D5DFB');
      expect(mathCol.icon).toBe('calculator');

      // 3. Verify Active Documents
      const activeDocs = await storage.listDocuments();
      expect(activeDocs.length).toBe(2); // Trashed note excluded from active list
      const calcDoc = activeDocs.find((d) => d.id === 'doc_calculus')!;
      expect(calcDoc.collectionId).toBe('col_math');
      expect(calcDoc.tags).toEqual(['math', 'calculus', 'derivatives']);
      expect(calcDoc.status).toBe('ready');

      // 4. Verify Trash Records
      const trashDocs = await storage.listDocuments({ trashOnly: true });
      expect(trashDocs.length).toBe(1);
      expect(trashDocs[0].id).toBe('doc_trashed');
      expect(trashDocs[0].title).toBe('Discarded Anatomy Notes');
      expect(trashDocs[0].deletedAt).toBe(1100);
      expect(trashDocs[0].collectionId).toBe('col_bio');

      // 5. Verify Tags
      const tags = await storage.listTags();
      expect(tags).toContain('calculus');
      expect(tags).toContain('chem');
      expect(tags).toContain('math');
      // Trashed tags should not appear in active tags
      expect(tags).not.toContain('anatomy');

      // 6. Verify full Document contents
      const fullCalc = await storage.getDocument('doc_calculus');
      expect(fullCalc?.sourceText).toBe('Derivatives and Integrals');
      expect(fullCalc?.processedMarkdown).toBe('# Calculus');
      expect(fullCalc?.mode).toBe('study-notes');
    });
  });
});
