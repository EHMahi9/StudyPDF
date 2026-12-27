import { isNativeMobilePlatform, triggerWebDownload, NativeSave } from './exportDelivery';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { LibraryBackupData } from './storage';

export interface BackupExportResult {
  success: boolean;
  filename: string;
  method: 'web-download' | 'native-saf' | 'native-share';
  error?: string;
  canceled?: boolean;
}

/**
 * Generates standard backup filename: studypdf-backup-YYYY-MM-DD.json
 */
export function generateBackupFilename(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `studypdf-backup-${yyyy}-${mm}-${dd}.json`;
}

/**
 * Converts a UTF-8 string to a base64 string safely across runtimes.
 */
export function stringToBase64(str: string): string {
  const globalBuf = (
    globalThis as unknown as {
      Buffer?: { from: (s: string, enc: string) => { toString: (enc: string) => string } };
    }
  ).Buffer;
  if (typeof globalBuf !== 'undefined') {
    return globalBuf.from(str, 'utf-8').toString('base64');
  }
  return btoa(unescape(encodeURIComponent(str)));
}

/**
 * Delivers a validated LibraryBackupData payload to the user as a real file download
 * or native file save/share sheet.
 */
export async function deliverBackupFile(
  backup: LibraryBackupData,
  filename?: string
): Promise<BackupExportResult> {
  const targetFilename = filename || generateBackupFilename();
  const jsonContent = JSON.stringify(backup, null, 2);

  // 1. Native mobile platform (Capacitor Android / iOS)
  if (isNativeMobilePlatform()) {
    try {
      const base64Data = stringToBase64(jsonContent);

      await Filesystem.writeFile({
        path: targetFilename,
        data: base64Data,
        directory: Directory.Cache,
      });

      // Try fast automatic save directly to configured/default location
      try {
        const autoRes = await NativeSave.saveFile({
          filename: targetFilename,
          mimeType: 'application/json',
          cacheFilename: targetFilename,
          base64Data,
        });

        if (autoRes && autoRes.success) {
          return { success: true, filename: targetFilename, method: 'native-saf' };
        }
      } catch {
        // Fall through to SAF file picker
      }

      // Try NativeSave SAF file picker
      try {
        const safRes = await NativeSave.saveFileWithPicker({
          filename: targetFilename,
          mimeType: 'application/json',
          cacheFilename: targetFilename,
          base64Data,
        });

        if (safRes.success && !safRes.canceled) {
          return { success: true, filename: targetFilename, method: 'native-saf' };
        }
        if (safRes.canceled) {
          return {
            success: false,
            filename: targetFilename,
            method: 'native-saf',
            canceled: true,
            error: 'Save operation was cancelled.',
          };
        }
      } catch {
        // NativeSave plugin unavailable; fallback to Share
      }

      // Share fallback
      const { uri } = await Filesystem.getUri({
        path: targetFilename,
        directory: Directory.Cache,
      });

      if (uri) {
        await Share.share({
          title: targetFilename,
          url: uri,
          dialogTitle: 'Save StudyPDF Library Backup',
        });
        return { success: true, filename: targetFilename, method: 'native-share' };
      }
    } catch (e: unknown) {
      console.warn('Native mobile backup delivery failed, falling back to web download:', e);
    }
  }

  // 2. Standard Web browser download
  try {
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
    triggerWebDownload(blob, targetFilename);
    return { success: true, filename: targetFilename, method: 'web-download' };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to export backup file.';
    return { success: false, filename: targetFilename, method: 'web-download', error: msg };
  }
}
