import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CloseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LockIcon,
  MoonIcon,
  SunIcon,
  TrashIcon,
  UploadIcon,
  CheckIcon,
  AlertTriangleIcon,
} from './Icons';
import {
  getDocumentStorage,
  validateLibraryBackup,
  type LibraryBackupData,
} from '../lib/storage';
import {
  computeStorageDiagnostics,
  type StorageDiagnostics,
} from '../lib/storageDiagnostics';
import { deliverBackupFile } from '../lib/backupDelivery';
import {
  getSaveDestinationInfo,
  selectCustomSaveDestination,
  resetSaveDestinationToDefault,
  isNativeMobilePlatform,
  type SaveDestinationInfo,
} from '../lib/exportDelivery';

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRefreshData?: () => Promise<void>;
  onOpenAbout?: () => void;
  onOpenTrash?: () => void;
}

const CREATOR = {
  name: 'Ebnul Hasan Mahi',
  portfolio: 'https://www.ebnulhasanmahi.me/',
  github: 'https://github.com/EHMahi9',
  linkedin: 'https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/',
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  onRefreshData,
  onOpenAbout,
  onOpenTrash,
}) => {
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);

  // Backup & Restore State
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stagedBackup, setStagedBackup] = useState<LibraryBackupData | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReplace, setConfirmReplace] = useState<boolean>(false);
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Clear all data state
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  // Save destination state
  const [saveLocation, setSaveLocation] = useState<SaveDestinationInfo | null>(null);
  const [isChangingLocation, setIsChangingLocation] = useState<boolean>(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const isNative = isNativeMobilePlatform();

  const loadSaveLocation = useCallback(async () => {
    try {
      const info = await getSaveDestinationInfo();
      setSaveLocation(info);
    } catch (e) {
      console.warn('Failed to load save destination:', e);
    }
  }, []);

  const handleChooseFolder = async () => {
    setIsChangingLocation(true);
    setLocationError(null);
    setLocationNotice(null);
    try {
      const res = await selectCustomSaveDestination();
      if (res.success && res.displayName) {
        setLocationNotice(`Save destination updated to: ${res.displayName}`);
        await loadSaveLocation();
      }
    } catch (e) {
      setLocationError(e instanceof Error ? e.message : 'Could not set custom folder.');
    } finally {
      setIsChangingLocation(false);
    }
  };

  const handleResetLocation = async () => {
    setIsChangingLocation(true);
    setLocationError(null);
    setLocationNotice(null);
    try {
      const res = await resetSaveDestinationToDefault();
      if (res.success) {
        setLocationNotice(`Reset save destination to: ${res.displayName}`);
        await loadSaveLocation();
      }
    } catch (e) {
      setLocationError(e instanceof Error ? e.message : 'Could not reset save destination.');
    } finally {
      setIsChangingLocation(false);
    }
  };

  const storage = getDocumentStorage();

  const loadDiagnostics = useCallback(async () => {
    try {
      const diag = await computeStorageDiagnostics(storage);
      setDiagnostics(diag);
    } catch (e) {
      console.warn('Failed to load storage diagnostics:', e);
    }
  }, [storage]);

  useEffect(() => {
    if (isOpen) {
      loadDiagnostics();
      loadSaveLocation();
      setExportNotice(null);
      setExportError(null);
      setRestoreNotice(null);
      setRestoreError(null);
      setStagedBackup(null);
      setConfirmReplace(false);
      setConfirmClearAll(false);
      setLocationNotice(null);
      setLocationError(null);
    }
  }, [isOpen, loadDiagnostics, loadSaveLocation]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // 1. Export Backup Action
  const handleExportBackup = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportNotice(null);
    setExportError(null);

    try {
      const backup = await storage.exportLibrary();
      const result = await deliverBackupFile(backup);

      if (result.success) {
        setExportNotice(`Backup exported: ${result.filename}`);
      } else if (!result.canceled) {
        setExportError(result.error || 'Failed to export backup file.');
      }
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  // 2. Select and Validate File for Restore
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreError(null);
    setRestoreNotice(null);
    setStagedBackup(null);
    setConfirmReplace(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          throw new Error('Selected backup file is empty.');
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          throw new Error('Invalid JSON format: The file could not be parsed.');
        }

        const validated = validateLibraryBackup(parsed);
        setStagedBackup(validated);
      } catch (err: unknown) {
        setRestoreError(err instanceof Error ? err.message : 'Invalid backup file.');
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.onerror = () => {
      setRestoreError('Failed to read backup file from device.');
    };

    reader.readAsText(file);
  };

  // 3. Confirm and Execute Restore
  const handleExecuteRestore = async () => {
    if (!stagedBackup || isRestoring) return;
    if (restoreMode === 'replace' && !confirmReplace) {
      setRestoreError('Please confirm the replacement warning before proceeding.');
      return;
    }

    setIsRestoring(true);
    setRestoreError(null);
    setRestoreNotice(null);

    try {
      const result = await storage.importLibrary(stagedBackup, { mode: restoreMode });
      await loadDiagnostics();
      if (onRefreshData) {
        await onRefreshData();
      }

      setRestoreNotice(
        `Restored ${result.importedDocuments} document${
          result.importedDocuments === 1 ? '' : 's'
        } and ${result.importedCollections} collection${
          result.importedCollections === 1 ? '' : 's'
        } successfully (${restoreMode} mode).`
      );
      setStagedBackup(null);
      setConfirmReplace(false);
    } catch (err: unknown) {
      setRestoreError(err instanceof Error ? err.message : 'Restore operation failed.');
    } finally {
      setIsRestoring(false);
    }
  };

  // 4. Clear All Local Data
  const handleClearAll = async () => {
    setIsClearing(true);
    try {
      await storage.clearAllDocuments();
      await loadDiagnostics();
      if (onRefreshData) {
        await onRefreshData();
      }
      setConfirmClearAll(false);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close settings dialog"
        >
          <CloseIcon size={18} />
        </button>

        <header className="settings-modal-header">
          <h2 id="settings-modal-title" className="settings-modal-title">
            Settings & Diagnostics
          </h2>
          <p className="settings-modal-subtitle">
            Local storage diagnostics, library backup and restore, and visual preferences
          </p>
        </header>

        <main className="settings-modal-body">
          {/* Appearance Section */}
          <section className="settings-section" aria-labelledby="theme-heading">
            <h3 id="theme-heading" className="settings-section-title">
              Appearance & Paper Isolation
            </h3>
            <div className="settings-card">
              <div className="settings-row">
                <div>
                  <span className="settings-label">Color Theme</span>
                  <p className="settings-desc">
                    Active: {theme === 'light' ? 'Light Theme' : 'Oxford Navy (Dark)'}
                  </p>
                </div>
                <button
                  type="button"
                  className="theme-toggle-btn"
                  onClick={onToggleTheme}
                  aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                >
                  {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
                  <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
                </button>
              </div>

              <div className="settings-paper-notice">
                <span className="paper-notice-badge">Document-Paper Isolation</span>
                <p>
                  Study notes preview and exported PDF pages always render on pure white paper
                  (<code>#FFFFFF</code>) with dark academic typography (<code>#0F172A</code>)
                  regardless of your selected application theme.
                </p>
              </div>
            </div>
          </section>

          {/* Storage Diagnostics Section */}
          <section className="settings-section" aria-labelledby="diagnostics-heading">
            <div className="section-title-row">
              <h3 id="diagnostics-heading" className="settings-section-title">
                Storage Diagnostics
              </h3>
              <span className="diagnostic-badge-status">
                {diagnostics?.isAvailable ? 'Storage Online' : 'Checking...'}
              </span>
            </div>

            <div className="settings-card">
              <div className="settings-privacy-note">
                <LockIcon size={14} />
                <div>
                  <strong className="privacy-badge-title">Local-First Architecture</strong>
                  <p className="privacy-badge-copy">
                    Your library is stored on this device. StudyPDF doesn't upload your documents to a cloud service.
                  </p>
                </div>
              </div>

              <div className="diagnostics-metrics-grid">
                <div className="diag-metric-item">
                  <span className="diag-metric-label">Engine</span>
                  <strong className="diag-metric-val">{diagnostics?.adapterType ?? 'IndexedDB'}</strong>
                </div>

                <div className="diag-metric-item">
                  <span className="diag-metric-label">Active Notes</span>
                  <strong className="diag-metric-val">{diagnostics?.activeDocumentsCount ?? 0} docs</strong>
                </div>

                <div className="diag-metric-item">
                  <span className="diag-metric-label">Collections</span>
                  <strong className="diag-metric-val">{diagnostics?.collectionsCount ?? 0}</strong>
                </div>

                <div className="diag-metric-item">
                  <span className="diag-metric-label">Taxonomy Tags</span>
                  <strong className="diag-metric-val">{diagnostics?.tagsCount ?? 0}</strong>
                </div>

                <div className="diag-metric-item">
                  <span className="diag-metric-label">Trash Bin</span>
                  <strong className="diag-metric-val">
                    {diagnostics?.trashedDocumentsCount ?? 0} notes
                  </strong>
                </div>

                <div className="diag-metric-item">
                  <span className="diag-metric-label">Estimated Payload</span>
                  <strong className="diag-metric-val">
                    {diagnostics?.estimatedPayloadFormatted ?? '0 B'}
                  </strong>
                </div>
              </div>

              <p className="diag-footnote">
                * Estimated payload size represents serialized JSON document content excluding
                IndexedDB index structures and B-tree allocation overhead.
              </p>

              {onOpenTrash && (diagnostics?.trashedDocumentsCount ?? 0) > 0 && (
                <div className="diag-actions-row">
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={() => {
                      onClose();
                      onOpenTrash();
                    }}
                    aria-label="Open Trash management view"
                  >
                    Manage Trashed Notes ({diagnostics?.trashedDocumentsCount}) →
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Library Backup & Restore Section */}
          <section className="settings-section" aria-labelledby="backup-heading">
            <h3 id="backup-heading" className="settings-section-title">
              Library Backup & Restore
            </h3>
            <div className="settings-card">
              <p className="settings-desc">
                Export an unencrypted JSON snapshot of your complete study library (including notes,
                collections, tags, and trash), or restore from a previously exported backup file.
              </p>

              {exportNotice && (
                <div className="settings-toast toast-success" role="status">
                  <CheckIcon size={15} />
                  <span>{exportNotice}</span>
                </div>
              )}

              {exportError && (
                <div className="settings-toast toast-error" role="alert">
                  <AlertTriangleIcon size={15} />
                  <span>{exportError}</span>
                </div>
              )}

              <div className="backup-action-buttons">
                <button
                  type="button"
                  className="btn-backup-export"
                  onClick={handleExportBackup}
                  disabled={isExporting}
                  aria-label="Export library backup JSON file"
                  title="Download full library snapshot (.json)"
                >
                  <DownloadIcon size={16} />
                  <span>{isExporting ? 'Exporting...' : 'Export Backup (.json)'}</span>
                </button>

                <button
                  type="button"
                  className="btn-backup-import"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isRestoring}
                  aria-label="Select backup JSON file to restore"
                  title="Import from a .json backup file"
                >
                  <UploadIcon size={16} />
                  <span>Restore from Backup...</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={handleFileSelect}
                />
              </div>

              {/* Pre-Import Inspection Card */}
              {stagedBackup && (
                <div className="staged-backup-card" role="region" aria-label="Backup inspection">
                  <div className="staged-backup-header">
                    <h4 className="staged-backup-title">Backup File Verified</h4>
                  </div>

                  <div className="staged-backup-stats">
                    <span>
                      <strong>{stagedBackup.documents.length}</strong> document(s)
                    </span>
                    <span>·</span>
                    <span>
                      <strong>{stagedBackup.collections.length}</strong> collection(s)
                    </span>
                    <span>·</span>
                    <span className="staged-date">
                      Exported: {new Date(stagedBackup.exportedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Mode Selection */}
                  <div className="restore-mode-group" role="radiogroup" aria-label="Import mode">
                    <label
                      className={`mode-choice-card ${restoreMode === 'merge' ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="restoreMode"
                        value="merge"
                        checked={restoreMode === 'merge'}
                        onChange={() => setRestoreMode('merge')}
                      />
                      <div>
                        <strong>Merge Mode (Recommended)</strong>
                        <p>
                          Adds new notes and collections. Existing notes are preserved unless the
                          backup contains a newer timestamp. Non-destructive.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`mode-choice-card ${restoreMode === 'replace' ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="restoreMode"
                        value="replace"
                        checked={restoreMode === 'replace'}
                        onChange={() => setRestoreMode('replace')}
                      />
                      <div>
                        <strong>Replace Mode (Destructive)</strong>
                        <p>
                          Completely wipes all current local notes, collections, and trash,
                          replacing them with the backup records.
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Replace Confirmation Safeguard */}
                  {restoreMode === 'replace' && (
                    <div className="replace-confirm-banner" role="alert">
                      <AlertTriangleIcon size={16} />
                      <label className="replace-checkbox-label">
                        <input
                          type="checkbox"
                          checked={confirmReplace}
                          onChange={(e) => setConfirmReplace(e.target.checked)}
                        />
                        <span>
                          <strong>I understand:</strong> This will permanently overwrite and replace
                          my current library records.
                        </span>
                      </label>
                    </div>
                  )}

                  <div className="staged-actions-row">
                    <button
                      type="button"
                      className="btn-confirm-restore"
                      onClick={handleExecuteRestore}
                      disabled={isRestoring || (restoreMode === 'replace' && !confirmReplace)}
                    >
                      {isRestoring ? 'Restoring...' : `Execute ${restoreMode === 'merge' ? 'Merge' : 'Replace'} Import`}
                    </button>
                    <button
                      type="button"
                      className="btn-cancel-restore"
                      onClick={() => setStagedBackup(null)}
                      disabled={isRestoring}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {restoreNotice && (
                <div className="settings-toast toast-success" role="status">
                  <CheckIcon size={15} />
                  <span>{restoreNotice}</span>
                </div>
              )}

              {restoreError && (
                <div className="settings-toast toast-error" role="alert">
                  <AlertTriangleIcon size={15} />
                  <span>{restoreError}</span>
                </div>
              )}
            </div>
          </section>

          {/* Default Save Location Section */}
          <section className="settings-section" aria-labelledby="save-location-heading">
            <h3 id="save-location-heading" className="settings-section-title">
              Default Save Location
            </h3>
            <div className="settings-card">
              <div className="settings-row">
                <div>
                  <span className="settings-label">Save Destination</span>
                  <p className="save-location-path-display">
                    <code>{saveLocation?.displayName || 'Downloads/StudyPDF Notes'}</code>
                  </p>
                  <p className="settings-desc">
                    {isNative
                      ? 'Exported PDFs, PNG images, and JSON backups are saved directly to this folder without opening a file picker.'
                      : 'Web browsers manage download destinations directly. On Android, StudyPDF saves directly to this folder without a file picker.'}
                  </p>
                </div>

                {isNative && (
                  <div className="settings-row-action">
                    <button
                      type="button"
                      className="filter-chip"
                      onClick={handleChooseFolder}
                      disabled={isChangingLocation}
                      aria-label="Choose another folder"
                    >
                      Choose folder
                    </button>
                    {saveLocation?.isCustom && (
                      <button
                        type="button"
                        className="filter-chip btn-reset-location"
                        onClick={handleResetLocation}
                        disabled={isChangingLocation}
                        aria-label="Reset to default Downloads folder"
                      >
                        Reset default
                      </button>
                    )}
                  </div>
                )}
              </div>

              {locationNotice && (
                <div className="settings-toast toast-success" role="status">
                  <CheckIcon size={15} />
                  <span>{locationNotice}</span>
                </div>
              )}

              {locationError && (
                <div className="settings-toast toast-error" role="alert">
                  <AlertTriangleIcon size={15} />
                  <span>{locationError}</span>
                </div>
              )}
            </div>
          </section>

          {/* Danger Zone / Safe Reset */}
          <section className="settings-section" aria-labelledby="danger-heading">
            <h3 id="danger-heading" className="settings-section-title">
              Danger Zone
            </h3>
            <div className="settings-card">
              <div className="settings-row">
                <div>
                  <span className="settings-label">Clear All Local Data</span>
                  <p className="settings-desc">
                    Purges all documents, collections, tags, and trash from this device.
                  </p>
                </div>

                {!confirmClearAll ? (
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => setConfirmClearAll(true)}
                    disabled={(diagnostics?.activeDocumentsCount ?? 0) === 0 && (diagnostics?.trashedDocumentsCount ?? 0) === 0}
                  >
                    <TrashIcon size={15} />
                    <span>Clear Data</span>
                  </button>
                ) : null}
              </div>

              {confirmClearAll && (
                <div className="clear-confirm-banner" role="alert">
                  <p>
                    <strong>Permanently purge all saved documents and collections?</strong> This
                    action cannot be undone. Consider exporting a backup first.
                  </p>
                  <div className="confirm-btn-group">
                    <button
                      type="button"
                      className="btn-danger-confirm"
                      onClick={handleClearAll}
                      disabled={isClearing}
                    >
                      {isClearing ? 'Purging...' : 'Yes, Delete Everything'}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-cancel"
                      onClick={() => setConfirmClearAll(false)}
                      disabled={isClearing}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* About & Attribution */}
          <section className="settings-section" aria-labelledby="about-sec-heading">
            <h3 id="about-sec-heading" className="settings-section-title">
              About & Attribution
            </h3>
            <div className="settings-card">
              <div className="creator-card">
                <span className="creator-label">Developed by</span>
                <span className="creator-name">{CREATOR.name}</span>
                <div className="creator-links">
                  <a
                    href={CREATOR.portfolio}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="creator-link-pill"
                  >
                    Portfolio <ExternalLinkIcon size={12} />
                  </a>
                  <a
                    href={CREATOR.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="creator-link-pill"
                  >
                    GitHub <ExternalLinkIcon size={12} />
                  </a>
                  <a
                    href={CREATOR.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="creator-link-pill"
                  >
                    LinkedIn <ExternalLinkIcon size={12} />
                  </a>
                </div>
              </div>

              {onOpenAbout && (
                <div className="about-modal-link-row">
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={() => {
                      onClose();
                      onOpenAbout();
                    }}
                  >
                    View StudyPDF Information Modal →
                  </button>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
