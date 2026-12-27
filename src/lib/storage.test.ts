import { describe, it, expect, beforeEach } from 'vitest';
import {
  MemoryStorageAdapter,
  extractDocumentTitle,
  generateExportFilename,
  normalizeTag,
  normalizeTags,
  validateLibraryBackup,
  type LibraryBackupData,
} from './storage';

describe('Storage Abstraction Layer (Milestone 1)', () => {
  let storage: MemoryStorageAdapter;

  beforeEach(() => {
    storage = new MemoryStorageAdapter();
  });

  describe('extractDocumentTitle', () => {
    it('extracts markdown H1 as document title', () => {
      const text = '# Operating Systems Review\n\nSome body text...';
      expect(extractDocumentTitle(text)).toBe('Operating Systems Review');
    });

    it('extracts markdown H2 and removes formatting', () => {
      const text = '## **Algorithms** & *Complexity*\n\nBig-O notation...';
      expect(extractDocumentTitle(text)).toBe('Algorithms & Complexity');
    });

    it('extracts Bengali heading correctly', () => {
      const text = '# কম্পিউটার বিজ্ঞান পরিচিতি\n\nবাংলা নোট...';
      expect(extractDocumentTitle(text)).toBe('কম্পিউটার বিজ্ঞান পরিচিতি');
    });

    it('falls back to default title for empty input', () => {
      expect(extractDocumentTitle('')).toBe('Untitled Study Notes');
      expect(extractDocumentTitle('   \n\n  ')).toBe('Untitled Study Notes');
    });
  });

  describe('generateExportFilename', () => {
    it('generates standard format: StudyPDF-[Mode]-[Topic]-[Date]', () => {
      const fn = generateExportFilename('Binary Search Trees', 'study-notes');
      expect(fn).toMatch(/^StudyPDF-StudyNotes-Binary_Search_Trees-\d{4}-\d{2}-\d{2}$/);
    });

    it('sanitizes Bengali characters and spaces properly', () => {
      const fn = generateExportFilename('অ্যালগরিদম নোটস (CS 101)', 'faithful');
      expect(fn).toMatch(/^StudyPDF-Faithful-অ্যালগরিদম_নোটস_CS_101-\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('CRUD operations & Document Metadata', () => {
    it('saves and retrieves a document by ID with new status and tags', async () => {
      const docInput = {
        title: 'Data Structures 101',
        sourceText: '# DS 101\nArrays and Lists',
        processedMarkdown: '# DS 101\nArrays and Lists',
        mode: 'faithful' as const,
        wordCount: 15,
        status: 'ready' as const,
        tags: ['#cs', 'algorithms', 'cs'],
      };

      const saved = await storage.saveDocument(docInput);
      expect(saved.id).toBeDefined();
      expect(saved.title).toBe('Data Structures 101');
      expect(saved.createdAt).toBeGreaterThan(0);
      expect(saved.status).toBe('ready');
      expect(saved.tags).toEqual(['cs', 'algorithms']); // Deduplicated and normalized

      const retrieved = await storage.getDocument(saved.id);
      expect(retrieved).toEqual(saved);
    });

    it('lists document headers sorted descending by updatedAt', async () => {
      const doc1 = await storage.saveDocument({
        title: 'First Document',
        sourceText: 'Text 1',
        processedMarkdown: 'Text 1',
        mode: 'faithful',
        wordCount: 10,
      });

      await new Promise((r) => setTimeout(r, 10));

      const doc2 = await storage.saveDocument({
        title: 'Second Document',
        sourceText: 'Text 2',
        processedMarkdown: 'Text 2',
        mode: 'study-notes',
        wordCount: 20,
      });

      const list = await storage.listDocuments();
      expect(list.length).toBe(2);
      expect(list[0].id).toBe(doc2.id); // Newer first
      expect(list[1].id).toBe(doc1.id);
    });

    it('updates an existing document without duplicating it', async () => {
      const saved = await storage.saveDocument({
        title: 'Original Title',
        sourceText: 'Original text',
        processedMarkdown: 'Original text',
        mode: 'faithful',
        wordCount: 5,
      });

      const updated = await storage.saveDocument({
        id: saved.id,
        title: 'Updated Title',
        sourceText: 'Updated text',
        processedMarkdown: 'Updated text',
        mode: 'study-notes',
        wordCount: 8,
      });

      expect(updated.id).toBe(saved.id);
      expect(updated.title).toBe('Updated Title');
      expect(updated.createdAt).toBe(saved.createdAt);
      expect(updated.updatedAt).toBeGreaterThanOrEqual(saved.updatedAt);

      const all = await storage.listDocuments();
      expect(all.length).toBe(1);
    });
  });

  describe('Trash (Soft Delete) & Recovery Semantics', () => {
    it('soft-deletes a document and hides it from default listing', async () => {
      const d1 = await storage.saveDocument({
        title: 'Doc to trash',
        sourceText: 'Content',
        processedMarkdown: 'Content',
        mode: 'faithful',
        wordCount: 2,
      });
      const d2 = await storage.saveDocument({
        title: 'Active Doc',
        sourceText: 'Content 2',
        processedMarkdown: 'Content 2',
        mode: 'faithful',
        wordCount: 2,
      });

      // Move d1 to trash
      await storage.deleteDocument(d1.id);

      // Default getDocument returns null for soft-deleted documents
      expect(await storage.getDocument(d1.id)).toBeNull();
      // But passing includeTrash: true retrieves it
      const trashed = await storage.getDocument(d1.id, { includeTrash: true });
      expect(trashed).not.toBeNull();
      expect(trashed?.deletedAt).toBeGreaterThan(0);

      // Default listDocuments excludes trashed
      const activeList = await storage.listDocuments();
      expect(activeList.length).toBe(1);
      expect(activeList[0].id).toBe(d2.id);

      // listDocuments({ trashOnly: true }) returns only trashed
      const trashList = await storage.listDocuments({ trashOnly: true });
      expect(trashList.length).toBe(1);
      expect(trashList[0].id).toBe(d1.id);

      // listDocuments({ includeTrash: true }) returns both
      const allList = await storage.listDocuments({ includeTrash: true });
      expect(allList.length).toBe(2);
    });

    it('restores a soft-deleted document back to active list', async () => {
      const doc = await storage.saveDocument({
        title: 'Doc to restore',
        sourceText: 'Text',
        processedMarkdown: 'Text',
        mode: 'study-notes',
        wordCount: 3,
      });

      await storage.deleteDocument(doc.id);
      expect((await storage.listDocuments()).length).toBe(0);

      const restored = await storage.restoreDocument(doc.id);
      expect(restored).not.toBeNull();
      expect(restored?.deletedAt).toBeNull();

      const activeList = await storage.listDocuments();
      expect(activeList.length).toBe(1);
      expect(activeList[0].id).toBe(doc.id);
    });

    it('permanently deletes a document', async () => {
      const doc = await storage.saveDocument({
        title: 'Permanent delete',
        sourceText: 'Text',
        processedMarkdown: 'Text',
        mode: 'faithful',
        wordCount: 3,
      });

      await storage.permanentDeleteDocument(doc.id);

      expect(await storage.getDocument(doc.id, { includeTrash: true })).toBeNull();
      expect((await storage.listDocuments({ includeTrash: true })).length).toBe(0);
    });

    it('empties all documents in trash while keeping active documents intact', async () => {
      const active1 = await storage.saveDocument({ title: 'Active 1', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });
      const trash1 = await storage.saveDocument({ title: 'Trash 1', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });
      const trash2 = await storage.saveDocument({ title: 'Trash 2', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });

      await storage.deleteDocument(trash1.id);
      await storage.deleteDocument(trash2.id);

      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(2);
      expect((await storage.listDocuments()).length).toBe(1);

      const count = await storage.emptyTrash();
      expect(count).toBe(2);

      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(0);
      const remainingActive = await storage.listDocuments();
      expect(remainingActive.length).toBe(1);
      expect(remainingActive[0].id).toBe(active1.id);
    });
  });

  describe('Collections Management', () => {
    it('creates, retrieves, and lists collections', async () => {
      const col1 = await storage.createCollection('Computer Science', { color: '#6D5DFB', icon: 'code' });
      expect(col1.id).toMatch(/^col_/);
      expect(col1.name).toBe('Computer Science');
      expect(col1.color).toBe('#6D5DFB');

      const col2 = await storage.createCollection('Biology', { color: '#13BB87' });
      expect(col2.name).toBe('Biology');

      const list = await storage.listCollections();
      expect(list.length).toBe(2);
      // Alphabetically sorted
      expect(list[0].name).toBe('Biology');
      expect(list[1].name).toBe('Computer Science');

      const fetched = await storage.getCollection(col1.id);
      expect(fetched).toEqual(col1);
    });

    it('rejects empty collection names and duplicate names', async () => {
      await expect(storage.createCollection('')).rejects.toThrow('Collection name cannot be empty');
      await expect(storage.createCollection('   ')).rejects.toThrow('Collection name cannot be empty');

      await storage.createCollection('Algorithms');
      await expect(storage.createCollection('algorithms')).rejects.toThrow('already exists');
    });

    it('updates collection properties and rejects duplicates', async () => {
      const col = await storage.createCollection('Math');
      const updated = await storage.updateCollection(col.id, { name: 'Mathematics', color: '#3B82F6' });
      expect(updated.name).toBe('Mathematics');
      expect(updated.color).toBe('#3B82F6');

      await storage.createCollection('Physics');
      await expect(storage.updateCollection(col.id, { name: 'physics' })).rejects.toThrow('already exists');
    });

    it('deletes collection and unlinks member documents without deleting them', async () => {
      const col = await storage.createCollection('Literature');

      const d1 = await storage.saveDocument({
        title: 'Poetry',
        sourceText: '',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 10,
        collectionId: col.id,
      });

      const d2 = await storage.saveDocument({
        title: 'Prose',
        sourceText: '',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 15,
        collectionId: col.id,
      });

      expect(d1.collectionId).toBe(col.id);
      expect(d2.collectionId).toBe(col.id);

      // Delete the collection
      await storage.deleteCollection(col.id);

      // Collection is gone
      expect(await storage.getCollection(col.id)).toBeNull();

      // Documents still exist, but collectionId is unlinked to null
      const updatedD1 = await storage.getDocument(d1.id);
      const updatedD2 = await storage.getDocument(d2.id);
      expect(updatedD1).not.toBeNull();
      expect(updatedD1?.collectionId).toBeNull();
      expect(updatedD2).not.toBeNull();
      expect(updatedD2?.collectionId).toBeNull();
    });
  });

  describe('Tags System', () => {
    it('normalizes tags properly', () => {
      expect(normalizeTag('#lecture')).toBe('lecture');
      expect(normalizeTag('  #exam_prep  ')).toBe('exam_prep');
      expect(normalizeTag('')).toBe('');

      expect(normalizeTags(['#CS', 'cs', '  math  ', ''])).toEqual(['cs', 'math']);
    });

    it('lists aggregated unique tags from active documents', async () => {
      await storage.saveDocument({
        title: 'Doc 1',
        sourceText: '',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 1,
        tags: ['cs', 'midterm'],
      });

      await storage.saveDocument({
        title: 'Doc 2',
        sourceText: '',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 1,
        tags: ['cs', 'final', 'review'],
      });

      const tags = await storage.listTags();
      expect(tags).toEqual(['cs', 'final', 'midterm', 'review']);
    });

    it('deletes a tag across all documents', async () => {
      const d1 = await storage.saveDocument({
        title: 'Doc 1',
        sourceText: '',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 1,
        tags: ['cs', 'midterm'],
      });

      const d2 = await storage.saveDocument({
        title: 'Doc 2',
        sourceText: '',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 1,
        tags: ['midterm', 'bio'],
      });

      const count = await storage.deleteTag('midterm');
      expect(count).toBe(2);

      const d1Tags = (await storage.getDocument(d1.id))?.tags;
      const d2Tags = (await storage.getDocument(d2.id))?.tags;
      expect(d1Tags).toEqual(['cs']);
      expect(d2Tags).toEqual(['bio']);

      expect(await storage.listTags()).toEqual(['bio', 'cs']);
    });
  });

  describe('Document Filtering', () => {
    it('filters by collectionId, tag, status, and searchQuery', async () => {
      const col = await storage.createCollection('Engineering');

      const d1 = await storage.saveDocument({
        title: 'Circuits 101',
        sourceText: 'Ohm law and voltage',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 5,
        collectionId: col.id,
        tags: ['hardware', 'ee'],
        status: 'ready',
      });

      const d2 = await storage.saveDocument({
        title: 'Software Engineering',
        sourceText: 'Design patterns',
        processedMarkdown: '',
        mode: 'study-notes',
        wordCount: 5,
        collectionId: col.id,
        tags: ['software', 'cs'],
        status: 'draft',
      });

      const d3 = await storage.saveDocument({
        title: 'Art History',
        sourceText: 'Renaissance painters',
        processedMarkdown: '',
        mode: 'faithful',
        wordCount: 5,
        tags: ['history'],
        status: 'draft',
      });

      // Filter by collection
      const inCol = await storage.listDocuments({ collectionId: col.id });
      expect(inCol.length).toBe(2);
      expect(inCol.map((d) => d.id)).toContain(d1.id);
      expect(inCol.map((d) => d.id)).toContain(d2.id);

      // Filter unassigned collection
      const noCol = await storage.listDocuments({ collectionId: null });
      expect(noCol.length).toBe(1);
      expect(noCol[0].id).toBe(d3.id);

      // Filter by tag
      const hardwareDocs = await storage.listDocuments({ tag: 'hardware' });
      expect(hardwareDocs.length).toBe(1);
      expect(hardwareDocs[0].id).toBe(d1.id);

      // Filter by status
      const readyDocs = await storage.listDocuments({ status: 'ready' });
      expect(readyDocs.length).toBe(1);
      expect(readyDocs[0].id).toBe(d1.id);

      // Filter by search query
      const searchRes = await storage.listDocuments({ searchQuery: 'voltage' });
      expect(searchRes.length).toBe(1);
      expect(searchRes[0].id).toBe(d1.id);
    });
  });

  describe('Library Backup, Export & Validation', () => {
    it('exports library and restores in replace and merge modes', async () => {
      const col = await storage.createCollection('Chemistry');
      const doc = await storage.saveDocument({
        title: 'Organic Chemistry',
        sourceText: 'Hydrocarbons',
        processedMarkdown: 'Hydrocarbons',
        mode: 'faithful',
        wordCount: 10,
        collectionId: col.id,
        tags: ['chem'],
      });

      const backup = await storage.exportLibrary();
      expect(backup.schema).toBe('studypdf-library-backup');
      expect(backup.version).toBe(2);
      expect(backup.documents.length).toBe(1);
      expect(backup.collections.length).toBe(1);

      // Create a fresh storage adapter and import
      const freshStorage = new MemoryStorageAdapter();
      const res = await freshStorage.importLibrary(backup, { mode: 'replace' });
      expect(res.importedDocuments).toBe(1);
      expect(res.importedCollections).toBe(1);

      const restoredDoc = await freshStorage.getDocument(doc.id);
      expect(restoredDoc?.title).toBe('Organic Chemistry');
      expect(restoredDoc?.collectionId).toBe(col.id);

      const restoredCol = await freshStorage.getCollection(col.id);
      expect(restoredCol?.name).toBe('Chemistry');
    });

    it('rejects malformed or invalid backup payloads', () => {
      expect(() => validateLibraryBackup(null)).toThrow('non-null object');
      expect(() => validateLibraryBackup({ schema: 'unknown' })).toThrow('Unrecognized backup format');
      expect(() => validateLibraryBackup({ schema: 'studypdf-library-backup', version: 99 })).toThrow('Unsupported backup version');
      expect(() => validateLibraryBackup({ schema: 'studypdf-library-backup', version: 2, documents: 'not an array' })).toThrow('"documents" must be an array');
      expect(() => validateLibraryBackup({ schema: 'studypdf-library-backup', version: 2, documents: [{ title: 123 }] })).toThrow('missing valid "title"');
    });

    it('safely imports legacy documents missing v2 fields', async () => {
      const legacyBackup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [],
        documents: [
          {
            id: 'legacy_1',
            title: 'Old Document',
            sourceText: 'Old text',
            processedMarkdown: 'Old text',
            mode: 'faithful',
            createdAt: 1000,
            updatedAt: 2000,
            wordCount: 2,
            // v2 fields omitted
          } as any,
        ],
      };

      const res = await storage.importLibrary(legacyBackup, { mode: 'merge' });
      expect(res.importedDocuments).toBe(1);

      const doc = await storage.getDocument('legacy_1');
      expect(doc).not.toBeNull();
      expect(doc?.title).toBe('Old Document');
      expect(doc?.status).toBe('draft');
      expect(doc?.tags).toEqual([]);
      expect(doc?.collectionId).toBeNull();
      expect(doc?.deletedAt).toBeNull();
    });
  });

  describe('FIFO Eviction with Default Limit 20 (REQ-STO-04)', () => {
    it('enforces custom maxLimit and evicts oldest items', async () => {
      storage.setMaxLimit(3);

      const d1 = await storage.saveDocument({ title: 'Doc 1', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });
      await new Promise((r) => setTimeout(r, 5));
      const d2 = await storage.saveDocument({ title: 'Doc 2', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });
      await new Promise((r) => setTimeout(r, 5));
      const d3 = await storage.saveDocument({ title: 'Doc 3', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });

      let list = await storage.listDocuments();
      expect(list.length).toBe(3);

      await new Promise((r) => setTimeout(r, 5));
      const d4 = await storage.saveDocument({ title: 'Doc 4', sourceText: '', processedMarkdown: '', mode: 'faithful', wordCount: 1 });

      list = await storage.listDocuments();
      expect(list.length).toBe(3);
      // d1 (oldest) should have been evicted
      expect(await storage.getDocument(d1.id)).toBeNull();
      expect(await storage.getDocument(d2.id)).not.toBeNull();
      expect(await storage.getDocument(d3.id)).not.toBeNull();
      expect(await storage.getDocument(d4.id)).not.toBeNull();
    });
  });
});
