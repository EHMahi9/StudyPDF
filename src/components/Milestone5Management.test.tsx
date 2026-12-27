import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { CollectionsView } from './CollectionsView';
import { TagsView } from './TagsView';
import { TrashView } from './TrashView';
import { InputWorkspace } from './InputWorkspace';
import { DesktopSidebar } from './DesktopSidebar';
import { MemoryStorageAdapter, type StudyCollection, type StudyDocumentHeader } from '../lib/storage';

const dummyNormalization = {
  text: '',
  stats: {
    lineCount: 0,
    wordCount: 0,
    characterCount: 0,
    copyButtonsRemoved: 0,
    modelHeadersRemoved: 0,
  },
};

describe('Milestone 5: Collections, Tags & Trash Management Views', () => {

  describe('CollectionsView Component', () => {
    const mockCollections: StudyCollection[] = [
      {
        id: 'col_biology',
        name: 'Cell Biology',
        color: '#10B981',
        createdAt: 1000,
        updatedAt: 1000,
      },
      {
        id: 'col_history',
        name: 'World History',
        color: '#6D5DFB',
        createdAt: 2000,
        updatedAt: 2000,
      },
    ];

    const mockDocs: StudyDocumentHeader[] = [
      {
        id: 'doc_1',
        title: 'Mitochondria Notes',
        mode: 'study-notes',
        createdAt: 1000,
        updatedAt: 1000,
        wordCount: 350,
        collectionId: 'col_biology',
        tags: ['biology', 'midterm'],
        status: 'ready',
      },
      {
        id: 'doc_2',
        title: 'French Revolution Overview',
        mode: 'faithful',
        createdAt: 2000,
        updatedAt: 2000,
        wordCount: 520,
        collectionId: 'col_history',
        tags: ['history'],
        status: 'draft',
      },
    ];

    it('renders list of collections with title, count, and action buttons', () => {
      const html = renderToString(
        <CollectionsView
          collections={mockCollections}
          documents={mockDocs}
          selectedCollectionId={null}
          onSelectCollection={vi.fn()}
          onCreateCollection={vi.fn()}
          onRenameCollection={vi.fn()}
          onDeleteCollection={vi.fn()}
          onSelectDocument={vi.fn()}
          onRemoveDocumentFromCollection={vi.fn()}
          onMoveDocumentToCollection={vi.fn()}
        />
      );

      expect(html).toContain('Collections');
      expect(html).toContain('Cell Biology');
      expect(html).toContain('World History');
      expect(html).toContain('New Collection');
      expect(html).toContain('aria-label="Collections manager"');
    });

    it('renders collection details when a collection is selected', () => {
      const html = renderToString(
        <CollectionsView
          collections={mockCollections}
          documents={mockDocs}
          selectedCollectionId="col_biology"
          onSelectCollection={vi.fn()}
          onCreateCollection={vi.fn()}
          onRenameCollection={vi.fn()}
          onDeleteCollection={vi.fn()}
          onSelectDocument={vi.fn()}
          onRemoveDocumentFromCollection={vi.fn()}
          onMoveDocumentToCollection={vi.fn()}
        />
      );

      expect(html).toContain('Cell Biology');
      expect(html).toContain('Mitochondria Notes');
      expect(html).toContain('Remove');
      expect(html).toContain('collection-move-select');
      expect(html).toContain('Move to another collection');
    });
  });

  describe('TagsView Component', () => {
    const mockTags = ['biology', 'midterm', 'history'];
    const mockDocs: StudyDocumentHeader[] = [
      {
        id: 'doc_1',
        title: 'Cell Membranes',
        mode: 'study-notes',
        createdAt: 1000,
        updatedAt: 1000,
        wordCount: 400,
        tags: ['biology', 'midterm'],
        status: 'ready',
      },
    ];

    it('renders tag cloud with hashtag pills and document counts', () => {
      const html = renderToString(
        <TagsView
          tags={mockTags}
          documents={mockDocs}
          selectedTag={null}
          onSelectTag={vi.fn()}
          onDeleteTag={vi.fn()}
          onSelectDocument={vi.fn()}
          onRemoveTagFromDocument={vi.fn()}
        />
      );

      expect(html).toContain('Tags');
      expect(html).toContain('#biology');
      expect(html).toContain('#midterm');
      expect(html).toContain('#history');
      expect(html).toContain('aria-label="Tags and taxonomy browser"');
    });

    it('renders tagged documents list when a specific tag is active', () => {
      const html = renderToString(
        <TagsView
          tags={mockTags}
          documents={mockDocs}
          selectedTag="biology"
          onSelectTag={vi.fn()}
          onDeleteTag={vi.fn()}
          onSelectDocument={vi.fn()}
          onRemoveTagFromDocument={vi.fn()}
        />
      );

      expect(html).toContain('#biology');
      expect(html).toContain('Cell Membranes');
      expect(html).toContain('Remove tag');
      expect(html).toContain('← All Tags');
    });
  });

  describe('TrashView Component (Figma Screen I)', () => {
    const mockTrashedDocs: StudyDocumentHeader[] = [
      {
        id: 'doc_trash_1',
        title: 'Outdated Chapter 1 Notes',
        mode: 'faithful',
        createdAt: 1000,
        updatedAt: 2000,
        deletedAt: 3000,
        wordCount: 180,
        status: 'draft',
      },
    ];

    it('renders trashed documents with deletion notice and restore/delete actions', () => {
      const html = renderToString(
        <TrashView
          trashedDocuments={mockTrashedDocs}
          onRestoreDocument={vi.fn()}
          onPermanentDeleteDocument={vi.fn()}
          onEmptyTrash={vi.fn()}
        />
      );

      expect(html).toContain('Trash');
      expect(html).toContain('Outdated Chapter 1 Notes');
      expect(html).toContain('Empty Trash');
      expect(html).toContain('Restore');
      expect(html).toContain('btn-perm-delete-item');
      expect(html).toContain('title="Delete permanently"');
      expect(html).toContain('aria-label="Trash bin and soft-deleted documents"');
    });

    it('renders empty trash state with Figma Screen I empty state copy', () => {
      const html = renderToString(
        <TrashView
          trashedDocuments={[]}
          onRestoreDocument={vi.fn()}
          onPermanentDeleteDocument={vi.fn()}
          onEmptyTrash={vi.fn()}
        />
      );

      expect(html).toContain('Trash is empty');
      expect(html).toContain('Deleted documents stay in Trash until restored or permanently purged.');
      expect(html).not.toContain('Empty Trash');
    });
  });

  describe('InputWorkspace Metadata Assignment', () => {
    const mockCollections = [
      { id: 'col_1', name: 'Biochemistry', color: '#10B981' },
      { id: 'col_2', name: 'Neuroscience', color: '#6D5DFB' },
    ];

    it('renders collection dropdown and tag pills when provided', () => {
      const html = renderToString(
        <InputWorkspace
          rawText="Test content"
          onTextChange={vi.fn()}
          normalizationResult={dummyNormalization}
          autoNormalize={true}
          onToggleNormalize={vi.fn()}
          selectedMode="faithful"
          notesText=""
          onNotesTextChange={vi.fn()}
          isNotesCustomEdited={false}
          onResetNotes={vi.fn()}
          activeEditorTab="source"
          onSelectEditorTab={vi.fn()}
          collections={mockCollections}
          selectedCollectionId="col_1"
          onSelectCollection={vi.fn()}
          tags={['exam', 'ch1']}
          onAddTag={vi.fn()}
          onRemoveTag={vi.fn()}
        />
      );

      expect(html).toContain('workspace-metadata-bar');
      expect(html).toContain('meta-collection-select');
      expect(html).toContain('Biochemistry');
      expect(html).toContain('Neuroscience');
      expect(html).toContain('#exam');
      expect(html).toContain('#ch1');
      expect(html).toContain('Add #tag...');
    });
  });

  describe('Desktop Navigation with 4 sections', () => {
    it('switches between Library, Collections, Tags, and Trash', () => {
      const html = renderToString(
        <DesktopSidebar
          isCollapsed={false}
          onToggleCollapse={vi.fn()}
          onNewCapture={vi.fn()}
          documentCount={15}
          theme="light"
          onToggleTheme={vi.fn()}
          onOpenAbout={vi.fn()}
          activeNav="collections"
          collectionsCount={5}
          tagsCount={12}
          trashCount={2}
        />
      );

      expect(html).toContain('Library');
      expect(html).toContain('Collections');
      expect(html).toContain('Tags');
      expect(html).toContain('Trash');
      expect(html).toContain('5');
      expect(html).toContain('12');
      expect(html).toContain('2');
    });
  });

  describe('Storage Integration for Milestone 5 Operations', () => {
    it('executes full soft-delete, restore, and empty trash cycle', async () => {
      const storage = new MemoryStorageAdapter();

      // Create document
      const doc = await storage.saveDocument({
        title: 'Original Active Note',
        sourceText: 'Hello world',
        processedMarkdown: 'Hello world',
        mode: 'faithful',
        wordCount: 2,
        tags: ['test-tag'],
      });

      expect((await storage.listDocuments()).length).toBe(1);
      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(0);

      // Soft delete
      await storage.deleteDocument(doc.id);
      expect((await storage.listDocuments()).length).toBe(0);
      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(1);

      // Restore
      await storage.restoreDocument(doc.id);
      expect((await storage.listDocuments()).length).toBe(1);
      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(0);

      // Soft delete again and empty trash
      await storage.deleteDocument(doc.id);
      const purged = await storage.emptyTrash();
      expect(purged).toBe(1);
      expect((await storage.listDocuments({ trashOnly: true })).length).toBe(0);
      expect(await storage.getDocument(doc.id, { includeTrash: true })).toBeNull();
    });

    it('preserves documents when collection or tag is deleted', async () => {
      const storage = new MemoryStorageAdapter();

      // Create collection
      const col = await storage.createCollection('Organic Chemistry', { color: '#EC4899' });

      // Create document assigned to collection and tag
      const doc = await storage.saveDocument({
        title: 'Alkanes and Alkenes',
        sourceText: 'Reactions...',
        processedMarkdown: 'Reactions...',
        mode: 'faithful',
        wordCount: 5,
        collectionId: col.id,
        tags: ['orgo', 'chem'],
      });

      expect(doc.collectionId).toBe(col.id);
      expect((await storage.listCollections()).length).toBe(1);
      expect(await storage.listTags()).toContain('orgo');

      // Delete collection safely
      await storage.deleteCollection(col.id);
      expect((await storage.listCollections()).length).toBe(0);

      // Document still exists in library, with collectionId unlinked
      const retrieved = await storage.getDocument(doc.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.collectionId).toBeNull();

      // Delete tag safely
      await storage.deleteTag('orgo');
      const retrievedAfterTag = await storage.getDocument(doc.id);
      expect(retrievedAfterTag?.tags).not.toContain('orgo');
      expect(retrievedAfterTag?.tags).toContain('chem');
    });
  });
});
