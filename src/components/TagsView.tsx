import React, { useState } from 'react';
import type { StudyDocumentHeader } from '../lib/storage';
import {
  PlusIcon,
  TagIcon,
  TrashIcon,
} from './Icons';

export interface TagsViewProps {
  tags: string[];
  documents: StudyDocumentHeader[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  onDeleteTag: (tag: string) => Promise<void>;
  onSelectDocument: (id: string) => void;
  onRemoveTagFromDocument: (docId: string, tag: string) => Promise<void>;
  onBackToLibrary?: () => void;
  onNewCapture?: () => void;
}

export const TagsView: React.FC<TagsViewProps> = ({
  tags,
  documents,
  selectedTag,
  onSelectTag,
  onDeleteTag,
  onSelectDocument,
  onRemoveTagFromDocument,
  onBackToLibrary,
  onNewCapture,
}) => {
  const [confirmDeleteTag, setConfirmDeleteTag] = useState<string | null>(null);

  const activeDocs = documents.filter((d) => !d.deletedAt);
  const taggedDocs = selectedTag
    ? activeDocs.filter((d) => d.tags && d.tags.includes(selectedTag))
    : [];

  const handleDeleteTag = async (tag: string) => {
    try {
      await onDeleteTag(tag);
      setConfirmDeleteTag(null);
      if (selectedTag === tag) {
        onSelectTag(null);
      }
    } catch (e) {
      console.error('Failed to delete tag:', e);
    }
  };

  return (
    <div className="tags-view" role="region" aria-label="Tags and taxonomy browser">
      <header className="tags-header">
        <div className="tags-title-row">
          <div>
            <span className="brand-pill">TAXONOMY</span>
            <div className="tags-title-wrap">
              <h2 className="tags-title">{selectedTag ? `#${selectedTag}` : 'Tags'}</h2>
              <span className="queue-count-pill">
                {selectedTag ? taggedDocs.length : tags.length}
              </span>
            </div>
            <p className="tags-subtitle">
              {selectedTag
                ? `${taggedDocs.length} note${taggedDocs.length === 1 ? '' : 's'} tagged with #${selectedTag}`
                : `${tags.length} topic tags across your study documents`}
            </p>
          </div>

          <div className="tags-header-actions">
            {selectedTag ? (
              <button
                type="button"
                className="filter-chip"
                onClick={() => onSelectTag(null)}
                aria-label="Back to all tags"
              >
                ← All Tags
              </button>
            ) : onBackToLibrary ? (
              <button
                type="button"
                className="filter-chip"
                onClick={onBackToLibrary}
                aria-label="Back to active library"
              >
                ← Library
              </button>
            ) : null}
          </div>
        </div>

        {confirmDeleteTag && (
          <div className="clear-confirm-banner tags-confirm-banner" role="alert">
            <p>
              <strong>Remove #{confirmDeleteTag} from all documents?</strong> Notes will remain in
              your library; only the tag label will be removed.
            </p>
            <div className="confirm-btn-group">
              <button
                type="button"
                className="btn-danger-confirm-sm"
                onClick={() => handleDeleteTag(confirmDeleteTag)}
              >
                Yes, Remove Tag
              </button>
              <button
                type="button"
                className="btn-secondary-cancel-sm"
                onClick={() => setConfirmDeleteTag(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="tags-content">
        {selectedTag ? (
          <div className="tags-detail-view">
            {taggedDocs.length === 0 ? (
              <div className="mobile-empty-state">
                <span className="mobile-empty-icon" aria-hidden="true">
                  <TagIcon size={32} />
                </span>
                <h3>No notes tagged with #{selectedTag}</h3>
              </div>
            ) : (
              <ul className="tags-doc-list" aria-label={`Notes tagged #${selectedTag}`}>
                {taggedDocs.map((doc) => (
                  <li key={doc.id} className="tags-doc-card">
                    <div
                      className="tags-doc-info"
                      onClick={() => onSelectDocument(doc.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectDocument(doc.id);
                        }
                      }}
                      aria-label={`Open document ${doc.title}`}
                    >
                      <h4 className="tags-doc-title">{doc.title}</h4>
                      <div className="tags-doc-meta">
                        <span className="doc-word-count">{doc.wordCount} words</span>
                        <span className="doc-mode-pill">
                          {doc.mode === 'faithful' ? 'Faithful' : 'Notes'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn-remove-tag-from-doc"
                      onClick={() => onRemoveTagFromDocument(doc.id, selectedTag)}
                      aria-label={`Remove #${selectedTag} from ${doc.title}`}
                      title={`Remove tag #${selectedTag} from this note`}
                    >
                      Remove tag
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : tags.length === 0 ? (
          <div className="mobile-empty-state">
            <span className="mobile-empty-icon" aria-hidden="true">
              <TagIcon size={36} />
            </span>
            <h3>No tags created yet</h3>
            <p>
              Tag your study documents with topic labels like #biology, #formulas, or #exam in the
              editor to easily browse them here.
            </p>
            {onNewCapture && (
              <button type="button" className="btn-primary" onClick={onNewCapture}>
                <PlusIcon size={16} />
                <span>Create New Note</span>
              </button>
            )}
          </div>
        ) : (
          <div className="tags-grid" role="group" aria-label="Available tags cloud">
            {tags.map((tag) => {
              const count = activeDocs.filter((d) => d.tags && d.tags.includes(tag)).length;

              return (
                <div key={tag} className="tag-card">
                  <button
                    type="button"
                    className="tag-card-main"
                    onClick={() => onSelectTag(tag)}
                    aria-label={`Filter by tag #${tag} (${count} documents)`}
                  >
                    <span className="tag-hash">#</span>
                    <span className="tag-label">{tag}</span>
                    <span className="tag-count-pill">{count}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-tag-delete"
                    onClick={() => setConfirmDeleteTag(tag)}
                    aria-label={`Delete tag #${tag}`}
                    title={`Delete tag #${tag} across all notes`}
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
