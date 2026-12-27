import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AlertTriangleIcon,
  CheckIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LockIcon,
  MoonIcon,
  SunIcon,
  TrashIcon,
  UploadIcon,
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

export interface MobileSettingsViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  documentCount: number;
  onClearAllDocuments: () => Promise<void>;
  onOpenAbout: () => void;
  trashCount?: number;
  onOpenTrash?: () => void;
  onRefreshData?: () => Promise<void>;
}

const CREATOR = {
  name: 'Ebnul Hasan Mahi',
  portfolio: 'https://www.ebnulhasanmahi.me/',
  github: 'https://github.com/EHMahi9',
  linkedin: 'https://www.linkedin.com/in/ebnul-hasan-mahi-580b07395/',
};

export const MobileSettingsView: React.FC<MobileSettingsViewProps> = ({
  theme,
  onToggleTheme,
  documentCount,
  onClearAllDocuments,
  onOpenAbout,
  trashCount = 0,
  onOpenTrash,
  onRefreshData,
}) => {
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  // Diagnostics
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);

  // Backup & Restore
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
      console.warn('Failed to get save destination:', e);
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
      console.warn('Failed to compute storage diagnostics:', e);
    }
  }, [storage]);

  useEffect(() => {
    loadDiagnostics();
    loadSaveLocation();
  }, [loadDiagnostics, loadSaveLocation, documentCount, trashCount]);

  const handleClearConfirm = async () => {
    setIsClearing(true);
    try {
      await onClearAllDocuments();
      await loadDiagnostics();
      if (onRefreshData) {
        await onRefreshData();
      }
      setConfirmClear(false);
    } finally {
      setIsClearing(false);
    }
  };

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

  // 3. Execute Restore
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
        } (${restoreMode} mode).`
      );
      setStagedBackup(null);
      setConfirmReplace(false);
    } catch (err: unknown) {
      setRestoreError(err instanceof Error ? err.message : 'Restore operation failed.');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="mobile-view mobile-settings-view" aria-label="Settings and diagnostics">
      <header className="mobile-library-header">
        <span className="brand-pill">PREFERENCES</span>
        <h1 className="mobile-page-title">Settings</h1>
        <p className="mobile-page-subtitle">Appearance, privacy, and on-device storage</p>
      </header>

      <main className="mobile-settings-content">
        {/* Appearance Section */}
        <section className="settings-section" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading" className="settings-section-title">
            Appearance & Paper Isolation
          </h2>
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
                {theme === 'light' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
                <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              </button>
            </div>

            <div className="settings-paper-notice">
              <span className="paper-notice-badge">Document-Paper Isolation</span>
              <p>
                Study notes preview and exported PDF pages always render on pure white paper
                (<code>#FFFFFF</code>) with dark academic typography (<code>#0F172A</code>)
                in both application themes.
              </p>
            </div>
          </div>
        </section>

        {/* Storage Diagnostics Section */}
        <section className="settings-section" aria-labelledby="storage-heading">
          <div className="section-title-row">
            <h2 id="storage-heading" className="settings-section-title">
              Storage & Privacy Diagnostics
            </h2>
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
                <strong className="diag-metric-val">{diagnostics?.activeDocumentsCount ?? documentCount} docs</strong>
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
                <strong className="diag-metric-val">{trashCount} notes</strong>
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
              IndexedDB index structures and internal B-tree allocation.
            </p>

            {onOpenTrash && (
              <div className="settings-row">
                <div>
                  <span className="settings-label">Trash Bin</span>
                  <p className="settings-desc">Soft-deleted notes waiting to be restored or purged</p>
                </div>
                <div className="settings-row-action">
                  <span className="settings-badge-value">{trashCount} trashed</span>
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={onOpenTrash}
                    aria-label="Open Trash view"
                  >
                    View Trash
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Library Backup & Restore Section */}
        <section className="settings-section" aria-labelledby="backup-heading">
          <h2 id="backup-heading" className="settings-section-title">
            Library Backup & Restore
          </h2>
          <div className="settings-card">
            <p className="settings-desc">
              Export an unencrypted JSON snapshot of your complete study library (notes, collections,
              tags, and trash), or restore from a previously exported backup file.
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
                      name="restoreModeMobile"
                      value="merge"
                      checked={restoreMode === 'merge'}
                      onChange={() => setRestoreMode('merge')}
                    />
                    <div>
                      <strong>Merge Mode (Recommended)</strong>
                      <p>
                        Adds new notes and collections. Existing notes are preserved unless the
                        backup contains a newer timestamp.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`mode-choice-card ${restoreMode === 'replace' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="restoreModeMobile"
                      value="replace"
                      checked={restoreMode === 'replace'}
                      onChange={() => setRestoreMode('replace')}
                    />
                    <div>
                      <strong>Replace Mode (Destructive)</strong>
                      <p>
                        Completely wipes all current local notes, collections, and trash, replacing
                        them with the backup records.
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
          <h2 id="save-location-heading" className="settings-section-title">
            Default Save Location
          </h2>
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
          <h2 id="danger-heading" className="settings-section-title">
            Danger Zone
          </h2>
          <div className="settings-card">
            <div className="settings-row">
              <div>
                <span className="settings-label">Clear All Local Data</span>
                <p className="settings-desc">
                  Purges all documents, collections, tags, and trash from this device.
                </p>
              </div>

              {!confirmClear ? (
                <button
                  type="button"
                  className="btn-danger-outline"
                  onClick={() => setConfirmClear(true)}
                  disabled={documentCount === 0 && trashCount === 0}
                >
                  <TrashIcon size={15} />
                  <span>Clear Data</span>
                </button>
              ) : null}
            </div>

            {confirmClear && (
              <div className="clear-confirm-banner" role="alert">
                <p>
                  <strong>Permanently purge all saved documents and collections?</strong> This
                  action cannot be undone. Consider exporting a backup first.
                </p>
                <div className="confirm-btn-group">
                  <button
                    type="button"
                    className="btn-danger-confirm"
                    onClick={handleClearConfirm}
                    disabled={isClearing}
                  >
                    {isClearing ? 'Purging...' : 'Yes, Delete Everything'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-cancel"
                    onClick={() => setConfirmClear(false)}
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
        <section className="settings-section" aria-labelledby="about-heading">
          <h2 id="about-heading" className="settings-section-title">
            About StudyPDF
          </h2>
          <div className="settings-card">
            <div className="settings-row">
              <div>
                <span className="settings-label">StudyPDF Academic Workspace</span>
                <p className="settings-desc">Typesetting client-side study documents</p>
              </div>
              <button
                type="button"
                className="filter-chip"
                onClick={onOpenAbout}
                aria-label="Open About modal"
              >
                About Info
              </button>
            </div>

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
          </div>
        </section>
      </main>
    </div>
  );
};
