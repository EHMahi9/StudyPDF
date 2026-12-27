import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface SaveDestinationInfo {
  isCustom: boolean;
  uri: string | null;
  displayName: string;
  defaultPath: string;
}

/**
 * Interface definition for the custom NativeSave Android plugin.
 * Wraps fast MediaStore saving, custom directory SAF tree picker, and fallback SAF file picker.
 */
export interface NativeSavePluginInterface {
  saveFile(options: {
    filename: string;
    mimeType: string;
    cacheFilename?: string;
    base64Data?: string;
  }): Promise<{
    success: boolean;
    uri?: string;
    path?: string;
    filename?: string;
    destinationType?: 'default' | 'custom';
    displayName?: string;
  }>;
  saveFileWithPicker(options: {
    filename: string;
    mimeType: string;
    cacheFilename?: string;
    base64Data?: string;
  }): Promise<{
    success: boolean;
    canceled?: boolean;
    uri?: string;
    destinationType?: string;
    displayName?: string;
  }>;
  chooseCustomDirectory(): Promise<{
    success: boolean;
    canceled?: boolean;
    uri?: string;
    displayName?: string;
  }>;
  getSaveDestination(): Promise<SaveDestinationInfo>;
  resetSaveDestination(): Promise<{
    success: boolean;
    displayName: string;
  }>;
}

/**
 * Registered Capacitor plugin proxy for NativeSave.
 * When running in native Android, Capacitor forwards calls to NativeSavePlugin.java.
 * In a standard web browser, a graceful fallback definition prevents runtime reference errors.
 */
export const NativeSave = registerPlugin<NativeSavePluginInterface>('NativeSave', {
  web: () => ({
    async saveFile() {
      throw new Error('NativeSave plugin is not available on the Web platform.');
    },
    async saveFileWithPicker() {
      throw new Error('NativeSave plugin is not available on the Web platform.');
    },
    async chooseCustomDirectory() {
      return { success: false, canceled: true };
    },
    async getSaveDestination() {
      return {
        isCustom: false,
        uri: null,
        displayName: 'Browser downloads',
        defaultPath: 'Browser downloads',
      };
    },
    async resetSaveDestination() {
      return {
        success: true,
        displayName: 'Browser downloads',
      };
    },
  }),
});

export type ExportMimeType = 'application/pdf' | 'image/png' | 'image/jpeg';

export interface SaveFileOptions {
  filename: string;
  mimeType: ExportMimeType;
  base64Data: string;
}

export interface ShareFileOptions {
  filename: string;
  mimeType: ExportMimeType;
  base64Data: string;
  dialogTitle?: string;
}

export interface DeliveryResult {
  success: boolean;
  method: 'web-download' | 'native-saf' | 'native-share';
  filePath?: string;
  canceled?: boolean;
  error?: string;
  displayName?: string;
}

// Backwards compatibility alias
export type DeliverFileOptions = ShareFileOptions;

/**
 * Checks whether the application is running inside a native mobile runtime
 * (Capacitor Android or iOS), or in a standard Web browser.
 */
export function isNativeMobilePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Converts a raw base64 string (without the `data:...;base64,` prefix) into a Web Blob.
 */
export function base64ToBlob(base64Data: string, mimeType: string): Blob {
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Strips any data URI scheme prefix (e.g. `data:application/pdf;base64,`) if present,
 * returning the clean base64 payload.
 */
export function cleanBase64Payload(input: string): string {
  const commaIndex = input.indexOf(',');
  if (commaIndex !== -1 && input.slice(0, commaIndex).includes('base64')) {
    return input.slice(commaIndex + 1);
  }
  return input;
}

/**
 * Triggers a standard browser download using an anchor element and object URL.
 */
export function triggerWebDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

/**
 * Saves an exported file (PDF or Image) directly to the user's device storage.
 *
 * In Web browsers:
 * - Converts base64 to a Blob and initiates a standard browser DOM download.
 *
 * In Native Mobile (Android via Storage Access Framework):
 * 1. Writes base64 data to the application's private cache directory.
 * 2. Verifies with Filesystem.stat that the file exists and has non-zero size.
 * 3. Launches Android's native Storage Access Framework file picker (ACTION_CREATE_DOCUMENT)
 *    so the user chooses their destination folder (Documents, Downloads, Drive, etc.).
 * 4. The native bridge streams the file directly into the destination Uri using an 8 KB buffer.
 *
 * Enforces the invariants:
 * - NEVER invokes the Android Share Sheet.
 * - NEVER invokes the Android System Print Spooler.
 * - If the user cancels the file picker, returns { success: false, canceled: true } cleanly
 *   without throwing a false error or showing a false success state.
 */
export async function saveFileToDevice(
  options: SaveFileOptions
): Promise<DeliveryResult> {
  const { filename, mimeType } = options;
  const rawBase64 = cleanBase64Payload(options.base64Data);

  if (!rawBase64 || rawBase64.trim().length === 0) {
    throw new Error('File save failed: payload data is empty.');
  }

  // 1. Web browser path
  if (!isNativeMobilePlatform()) {
    const blob = base64ToBlob(rawBase64, mimeType);
    triggerWebDownload(blob, filename);
    return {
      success: true,
      method: 'web-download',
    };
  }

  // 2. Native mobile platform path (Android / iOS)
  try {
    // Write file to cache first for streaming transfer and verification
    await Filesystem.writeFile({
      path: filename,
      data: rawBase64,
      directory: Directory.Cache,
    });

    const stat = await Filesystem.stat({
      path: filename,
      directory: Directory.Cache,
    });

    if (!stat || stat.size === 0) {
      throw new Error(`File verification failed: ${filename} was not written or has 0 bytes.`);
    }

    // 1. Try fast automatic non-picker save directly to default or custom destination
    try {
      const autoResult = await NativeSave.saveFile({
        filename,
        mimeType,
        cacheFilename: filename,
      });

      if (autoResult && autoResult.success) {
        return {
          success: true,
          method: 'native-saf',
          filePath: autoResult.path || autoResult.uri,
          displayName: autoResult.displayName,
        };
      }
    } catch {
      // Fall back to explicit SAF file picker if automatic save is unavailable
    }

    // 2. Fallback: Launch native Storage Access Framework file picker (ACTION_CREATE_DOCUMENT)
    const pickerResult = await NativeSave.saveFileWithPicker({
      filename,
      mimeType,
      cacheFilename: filename,
    });

    if (pickerResult.canceled) {
      return {
        success: false,
        canceled: true,
        method: 'native-saf',
      };
    }

    return {
      success: true,
      method: 'native-saf',
      filePath: pickerResult.uri,
      displayName: pickerResult.displayName || 'Selected destination',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.toLowerCase().includes('cancel')) {
      return {
        success: false,
        canceled: true,
        method: 'native-saf',
      };
    }
    throw new Error(`Device file save failed: ${message}`);
  }
}

/**
 * Shares an exported file (PDF or Image) through the native system Share Sheet
 * or the Web Share API.
 *
 * In Native Mobile (Android / iOS via Capacitor):
 * 1. Writes base64 data to the application's private cache directory.
 * 2. Verifies with Filesystem.stat that the file exists and has non-zero size.
 * 3. Resolves the content:// URI.
 * 4. Hands the URI to @capacitor/share to open the native system Share Sheet.
 *
 * In Web browsers:
 * - Attempts to use navigator.share() if supported and files are allowed.
 * - Otherwise falls back to browser download.
 *
 * Enforces the invariants:
 * - NEVER invokes the Storage Access Framework file picker.
 * - If the user dismisses the share sheet, handles it gracefully.
 */
export async function shareFileNative(
  options: ShareFileOptions
): Promise<DeliveryResult> {
  const { filename, mimeType, dialogTitle = 'Share Study Document' } = options;
  const rawBase64 = cleanBase64Payload(options.base64Data);

  if (!rawBase64 || rawBase64.trim().length === 0) {
    throw new Error('File share failed: payload data is empty.');
  }

  // 1. Native mobile platform (Android / iOS)
  if (isNativeMobilePlatform()) {
    try {
      await Filesystem.writeFile({
        path: filename,
        data: rawBase64,
        directory: Directory.Cache,
      });

      const stat = await Filesystem.stat({
        path: filename,
        directory: Directory.Cache,
      });

      if (!stat || stat.size === 0) {
        throw new Error(`File verification failed: ${filename} was not written or has 0 bytes.`);
      }

      const { uri } = await Filesystem.getUri({
        path: filename,
        directory: Directory.Cache,
      });

      if (!uri) {
        throw new Error(`File verification failed: could not resolve URI for ${filename}.`);
      }

      await Share.share({
        title: filename,
        url: uri,
        dialogTitle,
      });

      return {
        success: true,
        method: 'native-share',
        filePath: uri,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.toLowerCase().includes('cancel')) {
        return {
          success: false,
          canceled: true,
          method: 'native-share',
          error: 'Share dialog dismissed by user.',
        };
      }
      throw new Error(`Mobile file share failed: ${message}`);
    }
  }

  // 2. Web browser fallback: try Web Share API if supported with files, otherwise download
  const blob = base64ToBlob(rawBase64, mimeType);
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        return {
          success: true,
          method: 'native-share',
        };
      }
    } catch (shareErr) {
      if (shareErr instanceof Error && shareErr.name === 'AbortError') {
        return {
          success: false,
          canceled: true,
          method: 'native-share',
        };
      }
      // If Web Share failed for other reasons, fall through to browser download below
    }
  }

  triggerWebDownload(blob, filename);
  return {
    success: true,
    method: 'web-download',
  };
}

/**
 * Dedicated helper to save a PDF document directly to storage.
 */
export async function savePdf(
  filename: string,
  base64PdfData: string
): Promise<DeliveryResult> {
  return saveFileToDevice({
    filename,
    mimeType: 'application/pdf',
    base64Data: base64PdfData,
  });
}

/**
 * Dedicated helper to share a PDF document via the system Share Sheet.
 */
export async function sharePdf(
  filename: string,
  base64PdfData: string,
  dialogTitle = 'Share Study PDF'
): Promise<DeliveryResult> {
  return shareFileNative({
    filename,
    mimeType: 'application/pdf',
    base64Data: base64PdfData,
    dialogTitle,
  });
}

/**
 * Dedicated helper to save a PNG image directly to storage.
 */
export async function saveImage(
  filename: string,
  base64ImageData: string,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png'
): Promise<DeliveryResult> {
  return saveFileToDevice({
    filename,
    mimeType,
    base64Data: base64ImageData,
  });
}

/**
 * Dedicated helper to share a PNG image via the system Share Sheet.
 */
export async function shareImage(
  filename: string,
  base64ImageData: string,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  dialogTitle = 'Share Image'
): Promise<DeliveryResult> {
  return shareFileNative({
    filename,
    mimeType,
    base64Data: base64ImageData,
    dialogTitle,
  });
}

/**
 * Backwards compatibility helper for existing code and tests.
 */
export async function deliverExportedFile(
  options: DeliverFileOptions
): Promise<DeliveryResult> {
  return shareFileNative(options);
}

/**
 * Retrieves the current save destination information.
 */
export async function getSaveDestinationInfo(): Promise<SaveDestinationInfo> {
  if (!isNativeMobilePlatform()) {
    return {
      isCustom: false,
      uri: null,
      displayName: 'Browser downloads',
      defaultPath: 'Browser downloads',
    };
  }
  try {
    return await NativeSave.getSaveDestination();
  } catch {
    return {
      isCustom: false,
      uri: null,
      displayName: 'Downloads/StudyPDF Notes',
      defaultPath: 'Downloads/StudyPDF Notes',
    };
  }
}

/**
 * Prompts user to select a custom destination folder via SAF tree picker.
 */
export async function selectCustomSaveDestination(): Promise<{
  success: boolean;
  canceled?: boolean;
  uri?: string;
  displayName?: string;
}> {
  if (!isNativeMobilePlatform()) {
    return { success: false, canceled: true };
  }
  return await NativeSave.chooseCustomDirectory();
}

/**
 * Resets save destination to the default Downloads/StudyPDF Notes.
 */
export async function resetSaveDestinationToDefault(): Promise<{
  success: boolean;
  displayName: string;
}> {
  if (!isNativeMobilePlatform()) {
    return { success: true, displayName: 'Browser downloads' };
  }
  return await NativeSave.resetSaveDestination();
}


/**
 * Backwards compatibility helper for existing code and tests.
 */
export async function deliverPdfFile(
  filename: string,
  base64PdfData: string,
  dialogTitle = 'Share Study PDF'
): Promise<DeliveryResult> {
  return sharePdf(filename, base64PdfData, dialogTitle);
}

/**
 * Backwards compatibility helper for existing code and tests.
 */
export async function deliverImageFile(
  filename: string,
  base64ImageData: string,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  dialogTitle = 'Share Image'
): Promise<DeliveryResult> {
  return shareImage(filename, base64ImageData, mimeType, dialogTitle);
}
