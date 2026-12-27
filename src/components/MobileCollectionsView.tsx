import React, { useState, useEffect, useCallback } from 'react';
import {
  getDocumentStorage,
  type StudyCollection,
  type StudyDocumentHeader,
} from '../lib/storage';
import {
  FolderIcon,
  PlusIcon,
  TrashIcon,
} from './Icons';

export interface MobileCollectionsViewProps {
  onSelectDocument: (id: string) => void;
  onNewCapture: () => void;
}

export const MobileCollectionsView: React.FC<MobileCollectionsViewProps> = ({
  onSelectDocument,
  onNewCapture,
}) => {
  const [collections, setCollections] = useState<StudyCollection[]>([]);
  const [documents, setDocuments] = useState<StudyDocumentHeader[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [newCollectionName, setNewCollectionName] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const storage = getDocumentStorage();

  const loadData = useCallback(async () => {
    try {
      const [cols, docs] = await Promise.all([
        storage.listCollections(),
        storage.listDocuments(),
      ]);
      setCollections(cols);
      setDocuments(docs);
    } catch (e) {
      console.warn('Failed to load collections:', e);
    } finally {
      setIsLoading(false);
    }
  }, [storage]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      storage.listCollections(),
      storage.listDocuments(),
    ]).then(([cols, docs]) => {
      if (mounted) {
        setCollections(cols);
        setDocuments(docs);
        setIsLoading(false);
      }
    }).catch((e) => {
      console.warn('Failed to load collections:', e);
      if (mounted) setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [storage]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    try {
      await storage.createCollection(newCollectionName.trim());
      setNewCollectionName('');
      setIsCreating(false);
      await loadData();
    } catch (e) {
      console.error('Failed to create collection:', e);
    }
  };

  const handleDeleteCollection = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await storage.deleteCollection(id);
      if (selectedCollectionId === id) {
        setSelectedCollectionId(null);
      }
      await loadData();
    } catch (e) {
      console.error('Failed to delete collection:', e);
    }
  };

  const selectedCollection = collections.find((c) => c.id === selectedCollectionId);
  const collectionDocs = selectedCollectionId
    ? documents.filter((d) => d.collectionId === selectedCollectionId)
    : [];

  return (
    <div className="mobile-view mobile-collections-view" aria-label="Collections manager">
      <header className="mobile-library-header">
        <div className="mobile-library-title-row">
          <div>
            <span className="brand-pill">COLLECTIONS</span>
            <h1 className="mobile-page-title">
              {selectedCollection ? selectedCollection.name : 'Collections'}
            </h1>
            <p className="mobile-page-subtitle">
              {selectedCollection
                ? `${collectionDocs.length} documents in collection`
                : `${collections.length} collection${collections.length === 1 ? '' : 's'} created`}
            </p>
          </div>
          {!selectedCollection && (
            <button
              type="button"
              className="mobile-btn-new-capture"
              onClick={() => setIsCreating(true)}
              aria-label="New collection"
              title="Create a new collection"
            >
              <PlusIcon size={16} />
              <span>New</span>
            </button>
          )}
          {selectedCollection && (
            <button
              type="button"
              className="filter-chip"
              onClick={() => setSelectedCollectionId(null)}
              aria-label="Back to all collections"
            >
              ← Back
            </button>
          )}
        </div>

        {isCreating && (
          <form className="collection-create-form" onSubmit={handleCreateCollection}>
            <input
              type="text"
              className="mobile-search-input"
              placeholder="Collection name (e.g. Biology 101)"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              autoFocus
              aria-label="New collection name"
            />
            <div className="collection-form-actions">
              <button
                type="submit"
                className="btn-primary"
                disabled={!newCollectionName.trim()}
              >
                Create
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setIsCreating(false);
                  setNewCollectionName('');
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </header>

      <main className="mobile-library-content">
        {isLoading ? (
          <div className="mobile-empty-state">
            <p>Loading collections...</p>
          </div>
        ) : selectedCollection ? (
          collectionDocs.length === 0 ? (
            <div className="mobile-empty-state">
              <span className="mobile-empty-icon" aria-hidden="true">
                <FolderIcon size={32} />
              </span>
              <h3>No documents in this collection</h3>
              <p>Add documents to "{selectedCollection.name}" to organize your study notes.</p>
              <button
                type="button"
                className="btn-primary"
                onClick={onNewCapture}
              >
                <PlusIcon size={16} />
                <span>Create Note</span>
              </button>
            </div>
          ) : (
            <ul className="mobile-doc-list" aria-label={`Documents in ${selectedCollection.name}`}>
              {collectionDocs.map((doc) => (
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
        ) : collections.length === 0 ? (
          <div className="mobile-empty-state">
            <span className="mobile-empty-icon" aria-hidden="true">
              <FolderIcon size={32} />
            </span>
            <h3>No collections yet</h3>
            <p>Group lecture notes, subjects, and study sets into focused collections.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setIsCreating(true)}
            >
              <PlusIcon size={16} />
              <span>Create Collection</span>
            </button>
          </div>
        ) : (
          <ul className="mobile-collection-list" aria-label="Collections list">
            {collections.map((col) => {
              const docCount = documents.filter((d) => d.collectionId === col.id).length;
              return (
                <li
                  key={col.id}
                  className="mobile-collection-card"
                  onClick={() => setSelectedCollectionId(col.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCollectionId(col.id);
                    }
                  }}
                  aria-label={`Open collection: ${col.name}`}
                >
                  <div className="collection-card-left">
                    <span className="collection-icon-badge" aria-hidden="true">
                      <FolderIcon size={20} />
                    </span>
                    <div>
                      <h3 className="collection-name">{col.name}</h3>
                      <p className="collection-count">{docCount} {docCount === 1 ? 'document' : 'documents'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mobile-btn-delete"
                    onClick={(e) => handleDeleteCollection(e, col.id)}
                    aria-label={`Delete collection ${col.name}`}
                    title="Delete collection"
                  >
                    <TrashIcon size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
};
