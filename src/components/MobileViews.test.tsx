import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MobileLibraryView } from './MobileLibraryView';
import { MobileCollectionsView } from './MobileCollectionsView';
import { MobileTagsView } from './MobileTagsView';
import { MobileSettingsView } from './MobileSettingsView';
import { ExportModal } from './ExportModal';
import { type StudyDocumentHeader } from '../lib/storage';

const mockDocs: StudyDocumentHeader[] = [
  {
    id: 'doc-1',
    title: 'Photosynthesis Study Notes',
    mode: 'study-notes',
    status: 'ready',
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    wordCount: 450,
    collectionId: 'col-1',
    tags: ['biology', 'science'],
  },
  {
    id: 'doc-2',
    title: 'Operating Systems Scheduling',
    mode: 'faithful',
    status: 'draft',
    createdAt: 1700001000000,
    updatedAt: 1700001000000,
    wordCount: 280,
    collectionId: null,
    tags: ['cs'],
  },
];

describe('MobileLibraryView (Mobile Screen A)', () => {
  it('renders header, search bar, filter chips, and document list', () => {
    const html = renderToString(
      <MobileLibraryView
        documents={mockDocs}
        activeDocId="doc-1"
        onSelectDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('Your library');
    expect(html).toContain('STUDYPDF');
    expect(html).toContain('Search documents...');
    expect(html).toContain('All (<!-- -->2<!-- -->)');
    expect(html).toContain('Ready (<!-- -->1<!-- -->)');
    expect(html).toContain('Drafts (<!-- -->1<!-- -->)');
    expect(html).toContain('Photosynthesis Study Notes');
    expect(html).toContain('Operating Systems Scheduling');
    expect(html).toContain('450');
    expect(html).toContain('words');
    expect(html).toContain('280');
  });

  it('renders empty state when there are no documents', () => {
    const html = renderToString(
      <MobileLibraryView
        documents={[]}
        activeDocId={null}
        onSelectDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('No documents yet');
    expect(html).toContain('Start New Capture');
  });
});

describe('MobileCollectionsView', () => {
  it('renders collections manager header and empty or loaded state', () => {
    const html = renderToString(
      <MobileCollectionsView
        onSelectDocument={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('COLLECTIONS');
    expect(html).toContain('Collections');
  });
});

describe('MobileTagsView', () => {
  it('renders tags taxonomy header', () => {
    const html = renderToString(
      <MobileTagsView
        onSelectDocument={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('TAXONOMY');
    expect(html).toContain('Tags');
  });
});

describe('MobileSettingsView', () => {
  it('renders appearance, storage privacy, diagnostics, and creator attribution', () => {
    const html = renderToString(
      <MobileSettingsView
        theme="dark"
        onToggleTheme={vi.fn()}
        documentCount={7}
        onClearAllDocuments={vi.fn().mockResolvedValue(undefined)}
        onOpenAbout={vi.fn()}
      />
    );

    expect(html).toContain('PREFERENCES');
    expect(html).toContain('Settings');
    expect(html).toContain('Appearance');
    expect(html).toContain('Storage &amp; Privacy');
    expect(html).toContain('Local-First Architecture');
    expect(html).toContain('7');
    expect(html).toContain('docs');
    expect(html).toContain('Ebnul Hasan Mahi');
    expect(html).toContain('Portfolio');
    expect(html).toContain('GitHub');
    expect(html).toContain('LinkedIn');
  });
});

describe('ExportModal Export Complete State (Screen Mobile D)', () => {
  it('renders initial export dialog with actions intact', () => {
    const html = renderToString(
      <ExportModal
        isOpen={true}
        onClose={vi.fn()}
        documentTitle="Calculus III"
        selectedMode="faithful"
        onSaveToHistory={vi.fn().mockResolvedValue(undefined)}
      />
    );

    expect(html).toContain('Export Study Document');
    expect(html).toContain('Save PDF');
    expect(html).toContain('Share PDF');
    expect(html).toContain('High-Resolution Image (PNG)');
    expect(html).toContain('Open Print Window');
  });
});
