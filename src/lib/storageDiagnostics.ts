import {
  getDocumentStorage,
  type DocumentStorageAdapter,
  IndexedDBStorageAdapter,
} from './storage';

export interface StorageDiagnostics {
  adapterType: 'IndexedDB' | 'Memory';
  isAvailable: boolean;
  activeDocumentsCount: number;
  trashedDocumentsCount: number;
  collectionsCount: number;
  tagsCount: number;
  maxLimit: number;
  estimatedPayloadSizeBytes: number;
  estimatedPayloadFormatted: string;
}

/**
 * Formats a raw byte count into a human-readable string.
 */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Computes live, read-only diagnostics from the storage adapter.
 * Invariant: This function never modifies, migrates, or writes data.
 */
export async function computeStorageDiagnostics(
  storage: DocumentStorageAdapter = getDocumentStorage()
): Promise<StorageDiagnostics> {
  const isIndexedDB = storage instanceof IndexedDBStorageAdapter;
  const adapterType: 'IndexedDB' | 'Memory' = isIndexedDB ? 'IndexedDB' : 'Memory';

  let isAvailable = true;
  let activeDocsCount = 0;
  let trashedDocsCount = 0;
  let collectionsCount = 0;
  let tagsCount = 0;
  let maxLimit = 20;
  let estimatedSizeBytes = 0;

  try {
    const [activeDocs, trashedDocs, collections, tags, backup] = await Promise.all([
      storage.listDocuments(),
      storage.listDocuments({ trashOnly: true }),
      storage.listCollections(),
      storage.listTags(),
      storage.exportLibrary(),
    ]);

    activeDocsCount = activeDocs.length;
    trashedDocsCount = trashedDocs.length;
    collectionsCount = collections.length;
    tagsCount = tags.length;
    maxLimit = storage.getMaxLimit();

    const serialized = JSON.stringify(backup);
    if (typeof TextEncoder !== 'undefined') {
      estimatedSizeBytes = new TextEncoder().encode(serialized).length;
    } else {
      estimatedSizeBytes = serialized.length;
    }
  } catch (e) {
    console.warn('Failed to compute storage diagnostics:', e);
    isAvailable = false;
  }

  return {
    adapterType,
    isAvailable,
    activeDocumentsCount: activeDocsCount,
    trashedDocumentsCount: trashedDocsCount,
    collectionsCount,
    tagsCount,
    maxLimit,
    estimatedPayloadSizeBytes: estimatedSizeBytes,
    estimatedPayloadFormatted: formatByteSize(estimatedSizeBytes),
  };
}
