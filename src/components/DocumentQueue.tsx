import React, { useMemo, useState } from 'react';
import type { StudyDocumentHeader } from '../lib/storage';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FileTextIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from './Icons';

export type StatusFilter = 'all' | 'ready' | 'draft';

export interface DocumentQueueProps {
  documents: StudyDocumentHeader[];
  activeDocId: string | null;
  onSelectDocument: (id: string) => void;
  onDeleteDocument: (id: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onNewCapture: () => void;
  collections?: Array<{ id: string; name: string; color?: string }>;
}

export const DocumentQueue: React.FC<DocumentQueueProps> = ({
  documents,
  activeDocId,
  onSelectDocument,
  onDeleteDocument,
  isCollapsed,
  onToggleCollapse,
  onNewCapture,
  collections = [],
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const collectionsMap = useMemo(
    () => new Map(collections.map((c) => [c.id, c])),
    [collections]
  );

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // 1. Status Filter
      if (statusFilter === 'ready' && doc.status !== 'ready') return false;
      if (statusFilter === 'draft' && doc.status === 'ready') return false;

      // 2. Search Query (title or tag match)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesTitle = doc.title.toLowerCase().includes(query);
        const matchesTag = doc.tags?.some((t) => t.toLowerCase().includes(query));
        return matchesTitle || matchesTag;
      }

      return true;
    });
  }, [documents, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    const ready = documents.filter((d) => d.status === 'ready').length;
    const draft = documents.filter((d) => d.status !== 'ready').length;
    return { all: documents.length, ready, draft };
  }, [documents]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await onDeleteDocument(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (isCollapsed) {
    return (
      <div className="document-queue-collapsed" aria-label="Document queue collapsed">
        <button
          type="button"
          className="queue-expand-rail-btn"
          onClick={onToggleCollapse}
          aria-label="Expand document queue"
          title="Expand document queue"
        >
          <ChevronRightIcon size={14} />
          <span className="queue-vertical-label">Library ({documents.length})</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      className="document-queue"
      aria-label="Document queue and library"
      aria-expanded={!isCollapsed}
    >
      <div className="queue-header">
        <div className="queue-title-wrap">
          <h2 className="queue-title">Library</h2>
          <span className="queue-count-pill">{documents.length}</span>
        </div>

        <div className="queue-header-actions">
          <button
            type="button"
            className="queue-action-icon-btn"
            onClick={onNewCapture}
            title="Create new capture draft"
            aria-label="New capture"
          >
            <PlusIcon size={15} />
          </button>
          <button
            type="button"
            className="queue-action-icon-btn"
            onClick={onToggleCollapse}
            title="Collapse document queue"
            aria-label="Collapse document queue"
          >
            <ChevronLeftIcon size={15} />
          </button>
        </div>
      </div>

      <div className="queue-search-wrap">
        <div className="queue-search-bar">
          <SearchIcon size={14} className="queue-search-icon" />
          <input
            type="text"
            className="queue-search-input"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search saved documents"
          />
          {searchQuery && (
            <button
              type="button"
              className="queue-search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="queue-filter-chips" role="group" aria-label="Filter documents by readiness">
          <button
            type="button"
            className={`filter-chip ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All <span className="chip-count">{counts.all}</span>
          </button>
          <button
            type="button"
            className={`filter-chip ${statusFilter === 'ready' ? 'active' : ''}`}
            onClick={() => setStatusFilter('ready')}
          >
            Ready <span className="chip-count">{counts.ready}</span>
          </button>
          <button
            type="button"
            className={`filter-chip ${statusFilter === 'draft' ? 'active' : ''}`}
            onClick={() => setStatusFilter('draft')}
          >
            Drafts <span className="chip-count">{counts.draft}</span>
          </button>
        </div>
      </div>

      <div className="queue-list-container">
        {filteredDocuments.length === 0 ? (
          <div className="queue-empty-state">
            <span className="queue-empty-icon" aria-hidden="true">
              <FileTextIcon size={24} />
            </span>
            <span className="queue-empty-title">
              {searchQuery ? 'No matching documents' : 'No saved documents'}
            </span>
            <p className="queue-empty-copy">
              {searchQuery
                ? 'Try a different search term or clear the filter.'
                : 'Click "+ New capture" or paste text into the workspace to start.'}
            </p>
          </div>
        ) : (
          <ul className="queue-list" role="listbox" aria-label="Saved documents list">
            {filteredDocuments.map((doc) => {
              const isSelected = activeDocId === doc.id;
              const dateStr = new Date(doc.updatedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });

              return (
                <li
                  key={doc.id}
                  role="option"
                  aria-selected={isSelected}
                  className={`queue-card ${isSelected ? 'active' : ''}`}
                  onClick={() => onSelectDocument(doc.id)}
                >
                  <div className="queue-card-top">
                    <span className={`queue-mode-tag ${doc.mode}`}>
                      {doc.mode === 'faithful' ? 'Faithful' : 'Study Notes'}
                    </span>
                    <span className={`queue-status-tag ${doc.status === 'ready' ? 'ready' : 'draft'}`}>
                      {doc.status === 'ready' ? 'Ready' : 'Draft'}
                    </span>
                    {doc.collectionId && collectionsMap.has(doc.collectionId) && (
                      <span
                        className="queue-card-col-badge"
                        style={{ borderColor: collectionsMap.get(doc.collectionId)?.color }}
                      >
                        <span
                          className="col-dot"
                          style={{ backgroundColor: collectionsMap.get(doc.collectionId)?.color }}
                        />
                        {collectionsMap.get(doc.collectionId)?.name}
                      </span>
                    )}
                    <span className="queue-card-date">{dateStr}</span>
                  </div>

                  <h3 className="queue-card-title" title={doc.title}>
                    {doc.title}
                  </h3>

                  {doc.tags && doc.tags.length > 0 && (
                    <div className="queue-card-tags">
                      {doc.tags.map((t) => (
                        <span key={t} className="queue-tag-chip">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="queue-card-bottom">
                    <span className="queue-card-words">{doc.wordCount} words</span>
                    <button
                      type="button"
                      className="queue-card-delete-btn"
                      onClick={(e) => handleDelete(e, doc.id)}
                      disabled={deletingId === doc.id}
                      title={`Delete "${doc.title}"`}
                      aria-label={`Delete "${doc.title}"`}
                    >
                      <TrashIcon size={13} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
};
