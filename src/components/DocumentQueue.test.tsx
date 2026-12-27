import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { DocumentQueue } from './DocumentQueue';
import type { StudyDocumentHeader } from '../lib/storage';

const mockDocuments: StudyDocumentHeader[] = [
  {
    id: 'doc_1',
    title: 'Algorithms: Binary Search',
    createdAt: Date.now() - 7200000,
    updatedAt: Date.now() - 3600000,
    mode: 'faithful',
    wordCount: 450,
    status: 'ready',
  },
  {
    id: 'doc_2',
    title: 'Operating Systems: Deadlocks',
    createdAt: Date.now() - 14400000,
    updatedAt: Date.now() - 7200000,
    mode: 'study-notes',
    wordCount: 820,
    status: 'draft',
  },
];

describe('DocumentQueue Component (Milestone 3, Figma Screen F)', () => {
  it('renders expanded queue with header, search input, filter chips, and document list', () => {
    const html = renderToString(
      <DocumentQueue
        documents={mockDocuments}
        activeDocId="doc_1"
        onSelectDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('document-queue');
    expect(html).toContain('Library');
    expect(html).toContain('2'); // Count
    expect(html).toContain('Search documents...');
    expect(html).toContain('All');
    expect(html).toContain('Ready');
    expect(html).toContain('Drafts');
    expect(html).toContain('Algorithms: Binary Search');
    expect(html).toContain('Operating Systems: Deadlocks');
    expect(html).toContain('450');
    expect(html).toContain('820');
    expect(html).toContain('words');
    // Active document selection
    expect(html).toContain('queue-card active');
  });

  it('renders collapsed rail state when isCollapsed is true', () => {
    const html = renderToString(
      <DocumentQueue
        documents={mockDocuments}
        activeDocId={null}
        onSelectDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        isCollapsed={true}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('document-queue-collapsed');
    expect(html).toContain('queue-expand-rail-btn');
    expect(html).toContain('Library');
    expect(html).toContain('queue-vertical-label');
    expect(html).not.toContain('Search documents...');
  });

  it('renders empty state when document list is empty', () => {
    const html = renderToString(
      <DocumentQueue
        documents={[]}
        activeDocId={null}
        onSelectDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
      />
    );

    expect(html).toContain('No saved documents');
    expect(html).toContain('queue-empty-state');
  });
});
