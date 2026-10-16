import { describe, it, expect, beforeEach } from 'vitest';
import {
  MemoryStorageAdapter,
  extractDocumentTitle,
  generateExportFilename,
} from './storage';

describe('Storage Abstraction Layer (REQ-STO)', () => {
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

  describe('CRUD operations & Persistence (REQ-STO-01 & REQ-STO-02)', () => {
    it('saves and retrieves a document by ID', async () => {
      const docInput = {
        title: 'Data Structures 101',
        sourceText: '# DS 101\nArrays and Lists',
        processedMarkdown: '# DS 101\nArrays and Lists',
        mode: 'faithful' as const,
        wordCount: 15,
      };

      const saved = await storage.saveDocument(docInput);
      expect(saved.id).toBeDefined();
      expect(saved.title).toBe('Data Structures 101');
      expect(saved.createdAt).toBeGreaterThan(0);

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

      // Advance clock slightly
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

  describe('Granular Deletion & Clear All (REQ-STO-05)', () => {
    it('deletes a single document without touching others', async () => {
      const d1 = await storage.saveDocument({
        title: 'Doc 1',
        sourceText: 'T1',
        processedMarkdown: 'T1',
        mode: 'faithful',
        wordCount: 2,
      });
      const d2 = await storage.saveDocument({
        title: 'Doc 2',
        sourceText: 'T2',
        processedMarkdown: 'T2',
        mode: 'study-notes',
        wordCount: 4,
      });

      await storage.deleteDocument(d1.id);

      expect(await storage.getDocument(d1.id)).toBeNull();
      expect(await storage.getDocument(d2.id)).not.toBeNull();
      const list = await storage.listDocuments();
      expect(list.length).toBe(1);
      expect(list[0].id).toBe(d2.id);
    });

    it('clears all documents immediately', async () => {
      await storage.saveDocument({
        title: 'Doc A',
        sourceText: 'TA',
        processedMarkdown: 'TA',
        mode: 'faithful',
        wordCount: 1,
      });
      await storage.saveDocument({
        title: 'Doc B',
        sourceText: 'TB',
        processedMarkdown: 'TB',
        mode: 'faithful',
        wordCount: 1,
      });

      expect((await storage.listDocuments()).length).toBe(2);

      await storage.clearAllDocuments();

      expect((await storage.listDocuments()).length).toBe(0);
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
