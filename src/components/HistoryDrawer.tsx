import React, { useState } from 'react';
import { type StudyDocumentHeader } from '../lib/storage';
import { CloseIcon, DownloadIcon, FileTextIcon, LibraryIcon, LockIcon, TrashIcon } from './Icons';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  documents: StudyDocumentHeader[];
  onLoadDocument: (id: string) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
  onSaveCurrentDraft: () => Promise<void>;
  hasCurrentDraft: boolean;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  documents,
  onLoadDocument,
  onDeleteDocument,
  onClearAll,
  onSaveCurrentDraft,
  hasCurrentDraft,
}) => {
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClearAllConfirm = async () => {
    await onClearAll();
    setConfirmClearAll(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteDocument(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="drawer-card history-drawer" role="dialog" aria-modal="true" aria-labelledby="history-drawer-title">
        <div className="drawer-header">
          <div className="drawer-title-group">
            <span className="drawer-icon" aria-hidden="true">
              <LibraryIcon size={20} />
            </span>
            <div>
              <span className="eyebrow">Library</span>
              <h2 id="history-drawer-title" className="drawer-title">
                Saved Study Notes
              </h2>
              <p className="drawer-subtitle">Local history · up to 20 documents</p>
            </div>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close history drawer"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="drawer-actions-bar">
          <button
            type="button"
            className="btn-save-draft"
            onClick={onSaveCurrentDraft}
            disabled={!hasCurrentDraft}
            title={hasCurrentDraft ? 'Save active input to local history' : 'Type or paste content to save'}
          >
            <DownloadIcon size={14} />
            <span>Save Current Note</span>
          </button>

          {documents.length > 0 && !confirmClearAll && (
            <button
              type="button"
              className="btn-clear-danger"
              onClick={() => setConfirmClearAll(true)}
              title="Purge all local documents from browser storage"
            >
              Clear All
            </button>
          )}
        </div>

        {confirmClearAll && (
          <div className="clear-confirm-banner" role="alert">
            <p>
              <strong>Delete every saved note?</strong> This removes all documents from this browser and
              cannot be undone.
            </p>
            <div className="confirm-btn-group">
              <button type="button" className="btn-danger-confirm" onClick={handleClearAllConfirm}>
                Delete everything
              </button>
              <button type="button" className="btn-secondary-cancel" onClick={() => setConfirmClearAll(false)}>
                Keep notes
              </button>
            </div>
          </div>
        )}

        <div className="drawer-body">
          {documents.length === 0 ? (
            <div className="empty-history-state">
              <span className="empty-history-icon" aria-hidden="true">
                <FileTextIcon size={26} />
              </span>
              <h3>No Saved Documents Yet</h3>
              <p>
                Export a document or choose <strong>Save Current Note</strong>. Saved notes stay in this
                browser.
              </p>
            </div>
          ) : (
            <ul className="history-list" aria-label="List of saved study documents">
              {documents.map((doc, index) => {
                const dateStr = new Date(doc.updatedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <li key={doc.id} className="history-item">
                    <span className="history-index" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="history-item-info">
                      <div className="history-item-top">
                        <span className={`item-mode-pill ${doc.mode}`}>
                          {doc.mode === 'faithful' ? 'Mode 1: Faithful' : 'Mode 2: Study Notes'}
                        </span>
                        <span className="item-date">{dateStr}</span>
                      </div>
                      <h4 className="item-title">{doc.title}</h4>
                      <div className="item-meta">
                        <span>{doc.wordCount} words</span>
                      </div>
                    </div>

                    <div className="history-item-actions">
                      <button
                        type="button"
                        className="btn-item-load"
                        onClick={() => onLoadDocument(doc.id)}
                        title="Load this document into the workspace"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        className="btn-item-delete"
                        onClick={() => handleDelete(doc.id)}
                        disabled={deletingId === doc.id}
                        title="Delete this document"
                        aria-label={`Delete ${doc.title}`}
                      >
                        <TrashIcon size={15} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="drawer-footer">
          <p className="privacy-notice">
            <LockIcon size={14} />
            <span>
              <strong>On this device only.</strong> Clearing browser data removes local history completely.
            </span>
          </p>
        </div>
      </aside>
    </div>
  );
};
