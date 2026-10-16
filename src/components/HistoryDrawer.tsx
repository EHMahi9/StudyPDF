import React, { useState } from 'react';
import { type StudyDocumentHeader } from '../lib/storage';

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
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="history-drawer-title">
      <div className="drawer-card history-drawer">
        <div className="drawer-header">
          <div className="drawer-title-group">
            <span className="drawer-icon" aria-hidden="true">📂</span>
            <div>
              <h2 id="history-drawer-title" className="drawer-title">Saved Study Notes</h2>
              <p className="drawer-subtitle">
                Local History (Max 20) &bull; 100% Client-Side Privacy
              </p>
            </div>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close history drawer"
          >
            ✕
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
            💾 Save Current Note
          </button>

          {documents.length > 0 && !confirmClearAll && (
            <button
              type="button"
              className="btn-clear-danger"
              onClick={() => setConfirmClearAll(true)}
              title="Purge all local documents from browser storage"
            >
              🗑️ Clear All
            </button>
          )}
        </div>

        {confirmClearAll && (
          <div className="clear-confirm-banner" role="alert">
            <p>
              <strong>Delete all saved notes?</strong> This immediately removes all saved documents from this browser. This cannot be undone.
            </p>
            <div className="confirm-btn-group">
              <button
                type="button"
                className="btn-danger-confirm"
                onClick={handleClearAllConfirm}
              >
                Yes, Delete Everything
              </button>
              <button
                type="button"
                className="btn-secondary-cancel"
                onClick={() => setConfirmClearAll(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="drawer-body">
          {documents.length === 0 ? (
            <div className="empty-history-state">
              <div className="empty-icon" aria-hidden="true">📝</div>
              <h3>No Saved Documents Yet</h3>
              <p>
                When you export notes or click <strong>Save Current Note</strong>, your study notes will be saved locally in your browser session.
              </p>
            </div>
          ) : (
            <ul className="history-list" aria-label="List of saved study documents">
              {documents.map((doc) => {
                const dateStr = new Date(doc.updatedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <li key={doc.id} className="history-item">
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
                        🗑️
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
            🔒 <strong>Zero Cloud Sync:</strong> All documents stay strictly inside your local browser storage. Clearing browser data or clicking &quot;Clear All&quot; removes them completely.
          </p>
        </div>
      </div>
    </div>
  );
};
