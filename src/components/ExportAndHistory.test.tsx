import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ExportModal } from './ExportModal';
import { HistoryDrawer } from './HistoryDrawer';
import { type StudyDocumentHeader } from '../lib/storage';

describe('ExportModal Component (REQ-PDF)', () => {
  it('does not render when isOpen is false', () => {
    const html = renderToString(
      <ExportModal
        isOpen={false}
        onClose={vi.fn()}
        documentTitle="Algorithms 101"
        selectedMode="faithful"
        onSaveToHistory={vi.fn()}
      />
    );
    expect(html).toBe('');
  });

  it('renders modal with guidance and title when isOpen is true', () => {
    const html = renderToString(
      <ExportModal
        isOpen={true}
        onClose={vi.fn()}
        documentTitle="Algorithms 101"
        selectedMode="faithful"
        onSaveToHistory={vi.fn()}
      />
    );
    expect(html).toContain('Export Study Document');
    expect(html).toContain('Save as Vector PDF');
    expect(html).toContain('Direct Image PDF (Fallback)');
    expect(html).toContain('Open Print Window');
    expect(html).toContain('StudyPDF-Faithful-Algorithms_101');
  });

  it('displays vector quality guidance and step-by-step instructions', () => {
    const html = renderToString(
      <ExportModal
        isOpen={true}
        onClose={vi.fn()}
        documentTitle="Bangla Math Review"
        selectedMode="notes"
        onSaveToHistory={vi.fn()}
      />
    );
    expect(html).toContain('100% Vector Quality');
    expect(html).toContain('Selectable &amp; Searchable Text');
    expect(html).toContain('HarfBuzz Bengali Script');
    expect(html).toContain('Crisp KaTeX Math');
    expect(html).toContain('Save as PDF');
  });
});

describe('HistoryDrawer Component (REQ-STO)', () => {
  const mockDocs: StudyDocumentHeader[] = [
    {
      id: 'doc-1',
      title: 'Operating Systems Chapter 1',
      mode: 'faithful',
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
      wordCount: 350,
    },
    {
      id: 'doc-2',
      title: 'বাংলা ব্যাকরণ ও সাহিত্য',
      mode: 'study-notes',
      createdAt: 1700000050000,
      updatedAt: 1700000050000,
      wordCount: 120,
    },
  ];

  it('does not render when isOpen is false', () => {
    const html = renderToString(
      <HistoryDrawer
        isOpen={false}
        onClose={vi.fn()}
        documents={mockDocs}
        onLoadDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        onClearAll={vi.fn()}
        onSaveCurrentDraft={vi.fn()}
        hasCurrentDraft={true}
      />
    );
    expect(html).toBe('');
  });

  it('renders list of saved documents with metadata', () => {
    const html = renderToString(
      <HistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        documents={mockDocs}
        onLoadDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        onClearAll={vi.fn()}
        onSaveCurrentDraft={vi.fn()}
        hasCurrentDraft={true}
      />
    );
    expect(html).toContain('Saved Study Notes');
    expect(html).toContain('Operating Systems Chapter 1');
    expect(html).toContain('বাংলা ব্যাকরণ ও সাহিত্য');
    expect(html).toContain('Mode 1: Faithful');
    expect(html).toContain('Mode 2: Study Notes');
    expect(html).toContain('350<!-- --> words');
    expect(html).toContain('120<!-- --> words');
    expect(html).toContain('btn-clear-danger');
  });

  it('renders empty state when no documents exist', () => {
    const html = renderToString(
      <HistoryDrawer
        isOpen={true}
        onClose={vi.fn()}
        documents={[]}
        onLoadDocument={vi.fn()}
        onDeleteDocument={vi.fn()}
        onClearAll={vi.fn()}
        onSaveCurrentDraft={vi.fn()}
        hasCurrentDraft={false}
      />
    );
    expect(html).toContain('No Saved Documents Yet');
    expect(html).not.toContain('btn-clear-danger');
  });
});
