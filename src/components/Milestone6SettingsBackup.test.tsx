import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SettingsModal } from './SettingsModal';
import { MobileSettingsView } from './MobileSettingsView';
import {
  computeStorageDiagnostics,
  formatByteSize,
} from '../lib/storageDiagnostics';
import {
  generateBackupFilename,
  stringToBase64,
} from '../lib/backupDelivery';
import {
  MemoryStorageAdapter,
  validateLibraryBackup,
  type LibraryBackupData,
} from '../lib/storage';

describe('Milestone 6: Settings, Storage Diagnostics & Backup/Restore', () => {
  let storage: MemoryStorageAdapter;

  beforeEach(() => {
    storage = new MemoryStorageAdapter();
  });

  describe('Storage Diagnostics (Read-Only)', () => {
    it('computes accurate counts and payload size without mutating data', async () => {
      // 1. Seed storage with active, trash, collections, and tags
      const col = await storage.createCollection('Cardiology', { color: '#EC4899' });
      await storage.saveDocument({
        title: 'ECG Interpretation',
        sourceText: 'Heart rhythms...',
        processedMarkdown: 'Heart rhythms...',
        mode: 'faithful',
        wordCount: 150,
        collectionId: col.id,
        tags: ['cardio', 'clinical'],
      });

      const trashDoc = await storage.saveDocument({
        title: 'Draft to discard',
        sourceText: 'Old draft...',
        processedMarkdown: 'Old draft...',
        mode: 'faithful',
        wordCount: 20,
      });
      await storage.deleteDocument(trashDoc.id);

      // 2. Compute diagnostics
      const diag = await computeStorageDiagnostics(storage);

      expect(diag.isAvailable).toBe(true);
      expect(diag.adapterType).toBe('Memory');
      expect(diag.activeDocumentsCount).toBe(1);
      expect(diag.trashedDocumentsCount).toBe(1);
      expect(diag.collectionsCount).toBe(1);
      expect(diag.tagsCount).toBe(2);
      expect(diag.estimatedPayloadSizeBytes).toBeGreaterThan(0);
      expect(diag.estimatedPayloadFormatted).toContain('B');

      // 3. Verify read-only invariant: data in storage was not changed
      const activeAfter = await storage.listDocuments();
      expect(activeAfter.length).toBe(1);
      const trashAfter = await storage.listDocuments({ trashOnly: true });
      expect(trashAfter.length).toBe(1);
    });

    it('formats bytes properly in B, KB, and MB', () => {
      expect(formatByteSize(500)).toBe('500 B');
      expect(formatByteSize(2048)).toBe('2.0 KB');
      expect(formatByteSize(1048576 * 3)).toBe('3.00 MB');
    });
  });

  describe('Backup Filename & Serializer Utilities', () => {
    it('generates standard studypdf-backup-YYYY-MM-DD.json filename', () => {
      const fixedDate = new Date('2026-10-27T12:00:00Z');
      const filename = generateBackupFilename(fixedDate);
      expect(filename).toBe('studypdf-backup-2026-10-27.json');
    });

    it('encodes UTF-8 strings into base64 safely', () => {
      const input = 'StudyPDF — বাংলা ও KaTeX';
      const b64 = stringToBase64(input);
      expect(typeof b64).toBe('string');
      expect(b64.length).toBeGreaterThan(0);
    });
  });

  describe('Backup Schema Validation & Rejection', () => {
    it('validates a complete v2 backup payload preserving all document metadata', () => {
      const validPayload: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: '2026-10-27T12:00:00.000Z',
        collections: [
          {
            id: 'col_neuro',
            name: 'Neurology',
            color: '#6D5DFB',
            createdAt: 1000,
            updatedAt: 1000,
          },
        ],
        documents: [
          {
            id: 'doc_cranial',
            title: 'Cranial Nerves Summary',
            sourceText: '12 cranial nerves...',
            processedMarkdown: '12 cranial nerves...',
            mode: 'study-notes',
            createdAt: 1000,
            updatedAt: 2000,
            wordCount: 80,
            collectionId: 'col_neuro',
            tags: ['neuro', 'anatomy'],
            status: 'ready',
            deletedAt: null,
          },
        ],
      };

      const validated = validateLibraryBackup(validPayload);
      expect(validated.version).toBe(2);
      expect(validated.schema).toBe('studypdf-library-backup');
      expect(validated.documents.length).toBe(1);
      expect(validated.documents[0].collectionId).toBe('col_neuro');
      expect(validated.documents[0].tags).toEqual(['neuro', 'anatomy']);
      expect(validated.documents[0].status).toBe('ready');
      expect(validated.documents[0].deletedAt).toBeNull();
    });

    it('rejects invalid JSON structures and unsupported schemas', () => {
      expect(() => validateLibraryBackup(null)).toThrow('Payload must be a non-null object');
      expect(() => validateLibraryBackup('random string')).toThrow('Payload must be a non-null object');
      expect(() => validateLibraryBackup({ schema: 'other-app-backup' })).toThrow('Unrecognized backup format');
      expect(() => validateLibraryBackup({ schema: 'studypdf-library-backup', version: 99 })).toThrow(
        'Unsupported backup version: 99'
      );
      expect(() =>
        validateLibraryBackup({
          schema: 'studypdf-library-backup',
          version: 2,
          documents: 'not-array',
        })
      ).toThrow('"documents" must be an array');
      expect(() =>
        validateLibraryBackup({
          schema: 'studypdf-library-backup',
          version: 2,
          documents: [{ noTitle: 'here' }],
        })
      ).toThrow('missing valid "title"');
    });
  });

  describe('Merge Mode Import Semantics', () => {
    it('merges new documents and only updates existing records if backup is newer', async () => {
      // 1. Existing local record with updatedAt: 5000
      await storage.saveDocument({
        id: 'doc_existing',
        title: 'Local Newer Title',
        sourceText: 'Local newer text',
        processedMarkdown: 'Local newer text',
        mode: 'faithful',
        wordCount: 10,
      });
      const localDoc = (await storage.getDocument('doc_existing'))!;
      localDoc.updatedAt = 5000;

      // 2. Backup containing:
      // - Older version of doc_existing (updatedAt: 3000)
      // - Brand new document doc_incoming (updatedAt: 4000)
      const backup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_new', name: 'New Collection', createdAt: 1000, updatedAt: 1000 }],
        documents: [
          {
            id: 'doc_existing',
            title: 'Outdated Title in Backup',
            sourceText: 'Old text',
            processedMarkdown: 'Old text',
            mode: 'faithful',
            createdAt: 1000,
            updatedAt: 3000, // Older than local (5000)
            wordCount: 5,
          },
          {
            id: 'doc_incoming',
            title: 'New Incoming Note',
            sourceText: 'Brand new text',
            processedMarkdown: 'Brand new text',
            mode: 'faithful',
            createdAt: 1000,
            updatedAt: 4000,
            wordCount: 8,
          },
        ],
      };

      const result = await storage.importLibrary(backup, { mode: 'merge' });
      expect(result.importedCollections).toBe(1);
      expect(result.importedDocuments).toBe(1); // Only incoming was added
      expect(result.skippedDocuments).toBe(1); // doc_existing was skipped because local was newer

      // Verify local document was preserved
      const retrievedExisting = await storage.getDocument('doc_existing');
      expect(retrievedExisting?.title).toBe('Local Newer Title');

      // Verify incoming document was added
      const retrievedIncoming = await storage.getDocument('doc_incoming');
      expect(retrievedIncoming?.title).toBe('New Incoming Note');
    });
  });

  describe('Replace Mode Import Semantics', () => {
    it('wipes current library and collections and installs backup records faithfully', async () => {
      // 1. Create existing local data
      await storage.createCollection('Obsolete Local Collection');
      await storage.saveDocument({
        title: 'Obsolete Note',
        sourceText: 'To be wiped',
        processedMarkdown: 'To be wiped',
        mode: 'faithful',
        wordCount: 5,
      });

      expect((await storage.listDocuments()).length).toBe(1);
      expect((await storage.listCollections()).length).toBe(1);

      // 2. Import backup in replace mode
      const backup: LibraryBackupData = {
        version: 2,
        schema: 'studypdf-library-backup',
        exportedAt: new Date().toISOString(),
        collections: [{ id: 'col_fresh', name: 'Fresh Collection', createdAt: 1000, updatedAt: 1000 }],
        documents: [
          {
            id: 'doc_fresh',
            title: 'Fresh Replacement Note',
            sourceText: 'Replacement text',
            processedMarkdown: 'Replacement text',
            mode: 'study-notes',
            createdAt: 1000,
            updatedAt: 2000,
            wordCount: 12,
            collectionId: 'col_fresh',
            tags: ['fresh'],
          },
        ],
      };

      const result = await storage.importLibrary(backup, { mode: 'replace' });
      expect(result.importedCollections).toBe(1);
      expect(result.importedDocuments).toBe(1);

      // 3. Verify previous local records are completely replaced
      const cols = await storage.listCollections();
      expect(cols.length).toBe(1);
      expect(cols[0].name).toBe('Fresh Collection');

      const docs = await storage.listDocuments();
      expect(docs.length).toBe(1);
      expect(docs[0].title).toBe('Fresh Replacement Note');
      expect(docs[0].collectionId).toBe('col_fresh');
    });
  });

  describe('SettingsModal Component (Desktop)', () => {
    it('renders modal dialog with appearance, diagnostics, backup/restore, and attribution', () => {
      const html = renderToString(
        <SettingsModal
          isOpen={true}
          onClose={vi.fn()}
          theme="dark"
          onToggleTheme={vi.fn()}
          onRefreshData={vi.fn()}
          onOpenAbout={vi.fn()}
          onOpenTrash={vi.fn()}
        />
      );

      expect(html).toContain('settings-modal');
      expect(html).toContain('role="dialog"');
      expect(html).toContain('aria-modal="true"');
      expect(html).toContain('Appearance &amp; Paper Isolation');
      expect(html).toContain('Document-Paper Isolation');
      expect(html).toContain('Storage Diagnostics');
      expect(html).toContain('Library Backup &amp; Restore');
      expect(html).toContain('Export Backup (.json)');
      expect(html).toContain('Restore from Backup...');
      expect(html).toContain('Danger Zone');
      expect(html).toContain('Ebnul Hasan Mahi');
    });

    it('returns null when isOpen is false', () => {
      const html = renderToString(
        <SettingsModal
          isOpen={false}
          onClose={vi.fn()}
          theme="light"
          onToggleTheme={vi.fn()}
        />
      );

      expect(html).toBe('');
    });
  });

  describe('MobileSettingsView Component (Mobile Tab 5)', () => {
    it('renders complete settings experience with touch targets and trash link', () => {
      const html = renderToString(
        <MobileSettingsView
          theme="light"
          onToggleTheme={vi.fn()}
          documentCount={7}
          trashCount={2}
          onClearAllDocuments={vi.fn()}
          onOpenAbout={vi.fn()}
          onOpenTrash={vi.fn()}
          onRefreshData={vi.fn()}
        />
      );

      expect(html).toContain('mobile-settings-view');
      expect(html).toContain('Settings');
      expect(html).toContain('Appearance &amp; Paper Isolation');
      expect(html).toContain('Storage &amp; Privacy Diagnostics');
      expect(html).toContain('Library Backup &amp; Restore');
      expect(html).toContain('Export Backup (.json)');
      expect(html).toContain('Restore from Backup...');
      expect(html).toContain('View Trash');
      expect(html).toContain('Danger Zone');
      expect(html).toContain('Ebnul Hasan Mahi');
    });
  });
});
