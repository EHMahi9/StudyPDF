import React, { useState } from 'react';
import type { StudyCollection, StudyDocumentHeader } from '../lib/storage';
import {
  FolderIcon,
  PenIcon,
  PlusIcon,
  TrashIcon,
} from './Icons';

export interface CollectionsViewProps {
  collections: StudyCollection[];
  documents: StudyDocumentHeader[];
  selectedCollectionId: string | null;
  onSelectCollection: (id: string | null) => void;
  onCreateCollection: (name: string, color?: string) => Promise<void>;
  onRenameCollection: (id: string, name: string) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
  onSelectDocument: (id: string) => void;
  onRemoveDocumentFromCollection: (docId: string) => Promise<void>;
  onMoveDocumentToCollection: (docId: string, colId: string | null) => Promise<void>;
  onBackToLibrary?: () => void;
  onNewCapture?: () => void;
}

const COLOR_PALETTE = [
  '#6D5DFB', // Indigo
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#3B82F6', // Blue
  '#8B5CF6', // Purple
];

export const CollectionsView: React.FC<CollectionsViewProps> = ({
  collections,
  documents,
  selectedCollectionId,
  onSelectCollection,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onSelectDocument,
  onRemoveDocumentFromCollection,
  onMoveDocumentToCollection,
  onBackToLibrary,
  onNewCapture,
}) => {
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [newCollectionName, setNewCollectionName] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>(COLOR_PALETTE[0]);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCollectionName.trim();
    if (!trimmed) {
      setCreateError('Collection name cannot be empty.');
      return;
    }
    if (trimmed.length > 50) {
      setCreateError('Collection name cannot exceed 50 characters.');
      return;
    }
    const duplicate = collections.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setCreateError('A collection with this name already exists.');
      return;
    }

    try {
      await onCreateCollection(trimmed, selectedColor);
      setNewCollectionName('');
      setIsCreating(false);
      setCreateError(null);
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create collection.');
    }
  };

  const handleRenameSubmit = async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editingName.trim();
    if (!trimmed) {
      setEditError('Collection name cannot be empty.');
      return;
    }
    if (trimmed.length > 50) {
      setEditError('Collection name cannot exceed 50 characters.');
      return;
    }
    const duplicate = collections.some(
      (c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setEditError('A collection with this name already exists.');
      return;
    }

    try {
      await onRenameCollection(id, trimmed);
      setEditingId(null);
      setEditingName('');
      setEditError(null);
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : 'Failed to rename collection.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await onDeleteCollection(id);
      setConfirmDeleteId(null);
      if (selectedCollectionId === id) {
        onSelectCollection(null);
      }
    } catch (err) {
      console.error('Failed to delete collection:', err);
    }
  };

  const activeCollection = collections.find((c) => c.id === selectedCollectionId);
  const collectionDocs = selectedCollectionId
    ? documents.filter((d) => d.collectionId === selectedCollectionId && !d.deletedAt)
    : [];

  return (
    <div className="collections-view" role="region" aria-label="Collections manager">
      <header className="collections-header">
        <div className="collections-title-row">
          <div>
            <span className="brand-pill">ORGANIZATION</span>
            <div className="collections-title-wrap">
              <h2 className="collections-title">
                {activeCollection ? activeCollection.name : 'Collections'}
              </h2>
              <span className="queue-count-pill">
                {activeCollection ? collectionDocs.length : collections.length}
              </span>
            </div>
            <p className="collections-subtitle">
              {activeCollection
                ? `${collectionDocs.length} study note${collectionDocs.length === 1 ? '' : 's'} in this collection`
                : 'Group lecture notes and study sets into subjects'}
            </p>
          </div>

          <div className="collections-header-actions">
            {activeCollection ? (
              <button
                type="button"
                className="filter-chip"
                onClick={() => onSelectCollection(null)}
                aria-label="Back to all collections"
              >
                ← All Collections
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

            {!activeCollection && !isCreating && (
              <button
                type="button"
                className="btn-new-collection"
                onClick={() => setIsCreating(true)}
                aria-label="Create new collection"
                title="Create a new collection"
              >
                <PlusIcon size={15} />
                <span>New Collection</span>
              </button>
            )}
          </div>
        </div>

        {isCreating && (
          <form className="collection-form-card" onSubmit={handleCreateSubmit}>
            <div className="form-heading">
              <strong>Create Collection</strong>
            </div>

            <input
              type="text"
              className="collection-name-input"
              placeholder="e.g. Molecular Biology"
              value={newCollectionName}
              onChange={(e) => {
                setNewCollectionName(e.target.value);
                setCreateError(null);
              }}
              maxLength={50}
              autoFocus
              aria-label="Collection name"
            />

            <div className="color-picker-row">
              <span className="color-picker-label">Color accent:</span>
              <div className="color-swatches" role="radiogroup" aria-label="Collection color accent">
                {COLOR_PALETTE.map((color) => (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={selectedColor === color}
                    className={`color-swatch-btn ${selectedColor === color ? 'active' : ''}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setSelectedColor(color)}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </div>

            {createError && (
              <div className="form-error-msg" role="alert">
                {createError}
              </div>
            )}

            <div className="collection-form-actions">
              <button
                type="submit"
                className="btn-primary-sm"
                disabled={!newCollectionName.trim()}
              >
                Save Collection
              </button>
              <button
                type="button"
                className="btn-secondary-sm"
                onClick={() => {
                  setIsCreating(false);
                  setNewCollectionName('');
                  setCreateError(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </header>

      <main className="collections-content">
        {activeCollection ? (
          <div className="collection-detail-view">
            {collectionDocs.length === 0 ? (
              <div className="mobile-empty-state">
                <span className="mobile-empty-icon" aria-hidden="true">
                  <FolderIcon size={32} />
                </span>
                <h3>No notes in this collection yet</h3>
                <p>Move existing documents here or capture a new note into "{activeCollection.name}".</p>
                {onNewCapture && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={onNewCapture}
                  >
                    <PlusIcon size={16} />
                    <span>Create Note</span>
                  </button>
                )}
              </div>
            ) : (
              <ul className="collection-doc-list" aria-label={`Notes in ${activeCollection.name}`}>
                {collectionDocs.map((doc) => (
                  <li key={doc.id} className="collection-doc-card">
                    <div
                      className="collection-doc-info"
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
                      <h4 className="collection-doc-title">{doc.title}</h4>
                      <div className="collection-doc-meta">
                        <span className="doc-word-count">{doc.wordCount} words</span>
                        <span className="doc-mode-pill">
                          {doc.mode === 'faithful' ? 'Faithful' : 'Notes'}
                        </span>
                      </div>
                    </div>

                    <div className="collection-doc-actions">
                      <select
                        className="collection-move-select"
                        value={doc.collectionId || ''}
                        onChange={(e) => onMoveDocumentToCollection(doc.id, e.target.value || null)}
                        aria-label={`Move ${doc.title} to collection`}
                        title="Move to another collection"
                      >
                        <option value="">(No collection)</option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="btn-remove-from-col"
                        onClick={() => onRemoveDocumentFromCollection(doc.id)}
                        aria-label={`Remove ${doc.title} from collection`}
                        title="Remove from this collection (document stays in library)"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : collections.length === 0 ? (
          <div className="mobile-empty-state">
            <span className="mobile-empty-icon" aria-hidden="true">
              <FolderIcon size={36} />
            </span>
            <h3>No collections yet</h3>
            <p>Organize study materials, lecture series, and exam sets into collections.</p>
            {!isCreating && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsCreating(true)}
              >
                <PlusIcon size={16} />
                <span>Create First Collection</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="collections-grid" aria-label="Collections list">
            {collections.map((col) => {
              const count = documents.filter((d) => d.collectionId === col.id && !d.deletedAt).length;
              const isEditing = editingId === col.id;

              return (
                <li key={col.id} className="collection-card">
                  {isEditing ? (
                    <form
                      className="collection-rename-form"
                      onSubmit={(e) => handleRenameSubmit(col.id, e)}
                    >
                      <input
                        type="text"
                        className="collection-name-input"
                        value={editingName}
                        onChange={(e) => {
                          setEditingName(e.target.value);
                          setEditError(null);
                        }}
                        maxLength={50}
                        autoFocus
                        aria-label="Rename collection"
                      />
                      {editError && <div className="form-error-msg">{editError}</div>}
                      <div className="collection-form-actions">
                        <button type="submit" className="btn-primary-sm">
                          Save
                        </button>
                        <button
                          type="button"
                          className="btn-secondary-sm"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : confirmDeleteId === col.id ? (
                    <div className="collection-delete-confirm" role="alert">
                      <p>
                        <strong>Delete "{col.name}"?</strong> Notes in this collection will remain
                        safe in your library.
                      </p>
                      <div className="confirm-btn-group">
                        <button
                          type="button"
                          className="btn-danger-confirm-sm"
                          onClick={() => handleDelete(col.id)}
                        >
                          Yes, Delete
                        </button>
                        <button
                          type="button"
                          className="btn-secondary-cancel-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Keep
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        className="collection-card-main"
                        onClick={() => onSelectCollection(col.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectCollection(col.id);
                          }
                        }}
                        aria-label={`Open collection: ${col.name}`}
                      >
                        <span
                          className="collection-color-indicator"
                          style={{ backgroundColor: col.color || '#6D5DFB' }}
                          aria-hidden="true"
                        />
                        <div className="collection-card-text">
                          <h3 className="collection-title">{col.name}</h3>
                          <span className="collection-doc-count">
                            {count} {count === 1 ? 'document' : 'documents'}
                          </span>
                        </div>
                      </div>

                      <div className="collection-card-actions">
                        <button
                          type="button"
                          className="btn-icon-quiet"
                          onClick={() => {
                            setEditingId(col.id);
                            setEditingName(col.name);
                            setEditError(null);
                          }}
                          aria-label={`Rename ${col.name}`}
                          title="Rename collection"
                        >
                          <PenIcon size={14} />
                        </button>

                        <button
                          type="button"
                          className="btn-icon-danger"
                          onClick={() => setConfirmDeleteId(col.id)}
                          aria-label={`Delete ${col.name}`}
                          title="Delete collection"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </>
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
