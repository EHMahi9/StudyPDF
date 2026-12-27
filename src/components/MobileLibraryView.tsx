import React, { useState, useMemo } from 'react';
import { type StudyDocumentHeader } from '../lib/storage';
import {
  FileTextIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from './Icons';

export interface MobileLibraryViewProps {
  documents: StudyDocumentHeader[];
  activeDocId: string | null;
  onSelectDocument: (id: string) => void;
  onDeleteDocument: (id: string) => void;
  onNewCapture: () => void;
}

type FilterChip = 'all' | 'ready' | 'draft';

export const MobileLibraryView: React.FC<MobileLibraryViewProps> = ({
  documents,
  activeDocId,
  onSelectDocument,
  onDeleteDocument,
  onNewCapture,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const readyCount = useMemo(
    () => documents.filter((d) => d.status === 'ready').length,
    [documents]
  );
  const draftCount = useMemo(
    () => documents.filter((d) => d.status !== 'ready').length,
    [documents]
  );

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      if (activeFilter === 'ready' && doc.status !== 'ready') return false;
      if (activeFilter === 'draft' && doc.status === 'ready') return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return doc.title.toLowerCase().includes(query);
      }
      return true;
    });
  }, [documents, activeFilter, searchQuery]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await onDeleteDocument(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mobile-view mobile-library-view" aria-label="Mobile document library">
      <header className="mobile-library-header">
        <div className="mobile-library-title-row">
          <div>
            <span className="brand-pill">STUDYPDF</span>
            <h1 className="mobile-page-title">Your library</h1>
            <p className="mobile-page-subtitle">
              {documents.length} {documents.length === 1 ? 'document' : 'documents'} saved locally
            </p>
          </div>
          <button
            type="button"
            className="mobile-btn-new-capture"
            onClick={onNewCapture}
            aria-label="New capture"
            title="Create a new document capture"
          >
            <PlusIcon size={16} />
            <span>New</span>
          </button>
        </div>

        <div className="mobile-search-bar">
          <span className="search-icon-wrapper" aria-hidden="true">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="mobile-search-input"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search library documents"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="mobile-filter-chips" role="group" aria-label="Document readiness filter">
          <button
            type="button"
            className={`filter-chip ${activeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setActiveFilter('all')}
            aria-pressed={activeFilter === 'all'}
          >
            All ({documents.length})
          </button>
          <button
            type="button"
            className={`filter-chip ${activeFilter === 'ready' ? 'active' : ''}`}
            onClick={() => setActiveFilter('ready')}
            aria-pressed={activeFilter === 'ready'}
          >
            Ready ({readyCount})
          </button>
          <button
            type="button"
            className={`filter-chip ${activeFilter === 'draft' ? 'active' : ''}`}
            onClick={() => setActiveFilter('draft')}
            aria-pressed={activeFilter === 'draft'}
          >
            Drafts ({draftCount})
          </button>
        </div>
      </header>

      <main className="mobile-library-content">
        {filteredDocuments.length === 0 ? (
          <div className="mobile-empty-state">
            <span className="mobile-empty-icon" aria-hidden="true">
              <FileTextIcon size={32} />
            </span>
            <h3>{documents.length === 0 ? 'No documents yet' : 'No matching documents'}</h3>
            <p>
              {documents.length === 0
                ? 'Capture text, organize into notes, and export beautiful PDFs.'
                : 'Try adjusting your search query or filter chip.'}
            </p>
            {documents.length === 0 && (
              <button
                type="button"
                className="btn-primary"
                onClick={onNewCapture}
              >
                <PlusIcon size={16} />
                <span>Start New Capture</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="mobile-doc-list" aria-label="Saved documents list">
            {filteredDocuments.map((doc) => {
              const isSelected = activeDocId === doc.id;
              const isReady = doc.status === 'ready';
              const formattedDate = new Date(doc.updatedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });

              return (
                <li
                  key={doc.id}
                  className={`mobile-doc-card ${isSelected ? 'active' : ''}`}
                  onClick={() => onSelectDocument(doc.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectDocument(doc.id);
                    }
                  }}
                  aria-label={`Load document: ${doc.title}`}
                >
                  <div className="mobile-doc-top">
                    <span className={`status-pill ${isReady ? 'ready' : 'draft'}`}>
                      {isReady ? 'Ready' : 'Draft'}
                    </span>
                    <span className="doc-mode-pill">
                      {doc.mode === 'faithful' ? 'Faithful' : 'Notes'}
                    </span>
                    <span className="doc-date">{formattedDate}</span>
                  </div>

                  <h3 className="mobile-doc-title">{doc.title}</h3>

                  <div className="mobile-doc-bottom">
                    <span className="doc-word-count">{doc.wordCount} words</span>
                    <button
                      type="button"
                      className="mobile-btn-delete"
                      onClick={(e) => handleDelete(e, doc.id)}
                      disabled={deletingId === doc.id}
                      aria-label={`Delete ${doc.title}`}
                      title="Delete document"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
};
