import React, { useState } from 'react';
import { type StudyDocumentHeader } from '../lib/storage';
import {
  RestoreIcon,
  TrashIcon,
} from './Icons';

export interface TrashViewProps {
  trashedDocuments: StudyDocumentHeader[];
  onRestoreDocument: (id: string) => Promise<void>;
  onPermanentDeleteDocument: (id: string) => Promise<void>;
  onEmptyTrash: () => Promise<void>;
  onSelectDocument?: (id: string) => void;
  onBackToLibrary?: () => void;
  isCompactRail?: boolean;
}

export const TrashView: React.FC<TrashViewProps> = ({
  trashedDocuments,
  onRestoreDocument,
  onPermanentDeleteDocument,
  onEmptyTrash,
  onSelectDocument,
  onBackToLibrary,
  isCompactRail = false,
}) => {
  const [confirmEmpty, setConfirmEmpty] = useState<boolean>(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleRestore = async (id: string) => {
    setRestoringId(id);
    try {
      await onRestoreDocument(id);
    } finally {
      setRestoringId(null);
    }
  };

  const handlePermanentDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onPermanentDeleteDocument(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleEmptyTrash = async () => {
    try {
      await onEmptyTrash();
      setConfirmEmpty(false);
    } catch (e) {
      console.error('Failed to empty trash:', e);
    }
  };

  return (
    <div
      className={`trash-view ${isCompactRail ? 'trash-view-rail' : ''}`}
      role="region"
      aria-label="Trash bin and soft-deleted documents"
    >
      <header className="trash-header">
        <div className="trash-title-row">
          <div className="trash-title-group">
            <span className="brand-pill">ARCHIVE</span>
            <div className="trash-title-wrap">
              <h2 className="trash-title">Trash</h2>
              <span className="queue-count-pill">{trashedDocuments.length}</span>
            </div>
            <p className="trash-subtitle">
              Deleted notes stay here until restored or permanently emptied.
            </p>
          </div>

          <div className="trash-header-actions">
            {onBackToLibrary && (
              <button
                type="button"
                className="filter-chip"
                onClick={onBackToLibrary}
                aria-label="Back to active library"
              >
                ← Library
              </button>
            )}

            {trashedDocuments.length > 0 && !confirmEmpty && (
              <button
                type="button"
                className="btn-empty-trash"
                onClick={() => setConfirmEmpty(true)}
                aria-label="Empty Trash permanently"
                title="Permanently remove all trashed notes"
              >
                <TrashIcon size={14} />
                <span>Empty Trash</span>
              </button>
            )}
          </div>
        </div>

        {confirmEmpty && (
          <div className="clear-confirm-banner trash-confirm-banner" role="alert">
            <p>
              <strong>Permanently delete all {trashedDocuments.length} notes in Trash?</strong> This
              operation cannot be undone.
            </p>
            <div className="confirm-btn-group">
              <button
                type="button"
                className="btn-danger-confirm"
                onClick={handleEmptyTrash}
              >
                Yes, Empty Trash
              </button>
              <button
                type="button"
                className="btn-secondary-cancel"
                onClick={() => setConfirmEmpty(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="trash-content">
        {trashedDocuments.length === 0 ? (
          <div className="mobile-empty-state trash-empty-card">
            <span className="mobile-empty-icon" aria-hidden="true">
              <TrashIcon size={36} />
            </span>
            <h3>Trash is empty</h3>
            <p>Deleted documents stay in Trash until restored or permanently purged.</p>
          </div>
        ) : (
          <ul className="trash-list" aria-label="Deleted documents in Trash">
            {trashedDocuments.map((doc) => {
              const formattedDate = doc.deletedAt
                ? new Date(doc.deletedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Recently';

              return (
                <li key={doc.id} className="trash-item-card">
                  <div className="trash-item-body">
                    <div className="trash-item-top">
                      <span className="status-pill draft">Deleted</span>
                      <span className="doc-mode-pill">
                        {doc.mode === 'faithful' ? 'Faithful' : 'Notes'}
                      </span>
                      <span className="doc-date">Deleted {formattedDate}</span>
                    </div>

                    <h3
                      className="trash-item-title"
                      onClick={() => onSelectDocument?.(doc.id)}
                      title={doc.title}
                    >
                      {doc.title}
                    </h3>

                    <div className="trash-item-meta">
                      <span>{doc.wordCount} words</span>
                    </div>
                  </div>

                  {confirmDeleteId === doc.id ? (
                    <div className="trash-item-confirm" role="alert">
                      <span>Delete permanently?</span>
                      <button
                        type="button"
                        className="btn-danger-confirm-sm"
                        onClick={() => handlePermanentDelete(doc.id)}
                        disabled={deletingId === doc.id}
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-cancel-sm"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="trash-item-actions">
                      <button
                        type="button"
                        className="btn-restore-item"
                        onClick={() => handleRestore(doc.id)}
                        disabled={restoringId === doc.id}
                        aria-label={`Restore ${doc.title} to library`}
                        title="Restore to active library"
                      >
                        <RestoreIcon size={14} />
                        <span>Restore</span>
                      </button>

                      <button
                        type="button"
                        className="btn-perm-delete-item"
                        onClick={() => setConfirmDeleteId(doc.id)}
                        disabled={deletingId === doc.id}
                        aria-label={`Permanently delete ${doc.title}`}
                        title="Delete permanently"
                      >
                        <TrashIcon size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
};
