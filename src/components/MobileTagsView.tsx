import React, { useState, useEffect } from 'react';
import {
  getDocumentStorage,
  type StudyDocumentHeader,
} from '../lib/storage';
import {
  TagIcon,
  PlusIcon,
} from './Icons';

export interface MobileTagsViewProps {
  onSelectDocument: (id: string) => void;
  onNewCapture: () => void;
}

export const MobileTagsView: React.FC<MobileTagsViewProps> = ({
  onSelectDocument,
  onNewCapture,
}) => {
  const [tags, setTags] = useState<string[]>([]);
  const [documents, setDocuments] = useState<StudyDocumentHeader[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const storage = getDocumentStorage();

  useEffect(() => {
    let mounted = true;
    Promise.all([
      storage.listTags(),
      storage.listDocuments(),
    ]).then(([tList, docs]) => {
      if (mounted) {
        setTags(tList);
        setDocuments(docs);
        setIsLoading(false);
      }
    }).catch((e) => {
      console.warn('Failed to load tags:', e);
      if (mounted) setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [storage]);

  const taggedDocs = selectedTag
    ? documents.filter((d) => d.tags && d.tags.includes(selectedTag))
    : [];

  return (
    <div className="mobile-view mobile-tags-view" aria-label="Tags browser">
      <header className="mobile-library-header">
        <div className="mobile-library-title-row">
          <div>
            <span className="brand-pill">TAXONOMY</span>
            <h1 className="mobile-page-title">
              {selectedTag ? `#${selectedTag}` : 'Tags'}
            </h1>
            <p className="mobile-page-subtitle">
              {selectedTag
                ? `${taggedDocs.length} documents tagged with #${selectedTag}`
                : `${tags.length} active tag${tags.length === 1 ? '' : 's'} across documents`}
            </p>
          </div>
          {selectedTag && (
            <button
              type="button"
              className="filter-chip"
              onClick={() => setSelectedTag(null)}
              aria-label="Back to all tags"
            >
              ← All Tags
            </button>
          )}
        </div>

        {tags.length > 0 && !selectedTag && (
          <div className="tags-cloud-container" role="group" aria-label="Available tags">
            {tags.map((tag) => {
              const count = documents.filter((d) => d.tags && d.tags.includes(tag)).length;
              return (
                <button
                  key={tag}
                  type="button"
                  className="tag-pill-btn"
                  onClick={() => setSelectedTag(tag)}
                  aria-label={`Filter by tag ${tag}`}
                >
                  <span className="tag-hash">#</span>
                  <span className="tag-name">{tag}</span>
                  <span className="tag-count">{count}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="mobile-library-content">
        {isLoading ? (
          <div className="mobile-empty-state">
            <p>Loading tags...</p>
          </div>
        ) : selectedTag ? (
          taggedDocs.length === 0 ? (
            <div className="mobile-empty-state">
              <span className="mobile-empty-icon" aria-hidden="true">
                <TagIcon size={32} />
              </span>
              <h3>No documents with #{selectedTag}</h3>
            </div>
          ) : (
            <ul className="mobile-doc-list" aria-label={`Documents tagged #${selectedTag}`}>
              {taggedDocs.map((doc) => (
                <li
                  key={doc.id}
                  className="mobile-doc-card"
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
                  <h3 className="mobile-doc-title">{doc.title}</h3>
                  <div className="mobile-doc-bottom">
                    <span className="doc-word-count">{doc.wordCount} words</span>
                    <span className="doc-mode-pill">
                      {doc.mode === 'faithful' ? 'Faithful' : 'Notes'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : tags.length === 0 ? (
          <div className="mobile-empty-state">
            <span className="mobile-empty-icon" aria-hidden="true">
              <TagIcon size={32} />
            </span>
            <h3>No tags created yet</h3>
            <p>
              Organize your documents with topic tags to quickly retrieve exam checklists, lecture
              topics, and revision sets.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={onNewCapture}
            >
              <PlusIcon size={16} />
              <span>Create Note</span>
            </button>
          </div>
        ) : null}
      </main>
    </div>
  );
};
