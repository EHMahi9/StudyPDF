import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  base64ToBlob,
  cleanBase64Payload,
  savePdf,
  sharePdf,
  saveImage,
  shareImage,
  deliverPdfFile,
  deliverImageFile,
  isNativeMobilePlatform,
  NativeSave,
  getSaveDestinationInfo,
  selectCustomSaveDestination,
  resetSaveDestinationToDefault,
} from './exportDelivery';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

vi.mock('@capacitor/core', () => {
  const mockPlugin = {
    saveFile: vi.fn(),
    saveFileWithPicker: vi.fn(),
    chooseCustomDirectory: vi.fn(),
    getSaveDestination: vi.fn(),
    resetSaveDestination: vi.fn(),
  };
  return {
    Capacitor: {
      isNativePlatform: vi.fn(),
    },
    registerPlugin: vi.fn(() => mockPlugin),
  };
});

vi.mock('@capacitor/filesystem', () => ({
  Directory: {
    Cache: 'CACHE',
    Documents: 'DOCUMENTS',
  },
  Filesystem: {
    writeFile: vi.fn(),
    stat: vi.fn(),
    getUri: vi.fn(),
  },
}));

vi.mock('@capacitor/share', () => ({
  Share: {
    share: vi.fn(),
  },
}));

describe('exportDelivery utilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('cleanBase64Payload', () => {
    it('strips data URI prefix with application/pdf', () => {
      const input = 'data:application/pdf;base64,JVBERi0xLjQK';
      expect(cleanBase64Payload(input)).toBe('JVBERi0xLjQK');
    });

    it('strips data URI prefix with image/png', () => {
      const input = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA';
      expect(cleanBase64Payload(input)).toBe('iVBORw0KGgoAAAANSUhEUgAA');
    });

    it('returns raw base64 unchanged if no prefix is present', () => {
      const input = 'JVBERi0xLjQK';
      expect(cleanBase64Payload(input)).toBe('JVBERi0xLjQK');
    });
  });

  describe('base64ToBlob', () => {
    it('converts base64 data to a valid Blob with correct MIME type and byte size', () => {
      const base64 = 'SGVsbG8gV29ybGQ=';
      const blob = base64ToBlob(base64, 'text/plain');
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('text/plain');
      expect(blob.size).toBe(11);
    });
  });

  describe('isNativeMobilePlatform', () => {
    it('delegates to Capacitor.isNativePlatform', () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
      expect(isNativeMobilePlatform()).toBe(true);

      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
      expect(isNativeMobilePlatform()).toBe(false);
    });
  });

  describe('savePdf - Web Platform Path', () => {
    it('initiates browser download and never calls NativeSave or Share', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const createElementSpy = vi.spyOn(document, 'createElement');
      const appendChildSpy = vi.spyOn(document.body, 'appendChild');
      const removeChildSpy = vi.spyOn(document.body, 'removeChild');

      const dummyBase64 = 'JVBERi0xLjQK';
      const result = await savePdf('test-doc.pdf', dummyBase64);

      expect(result.success).toBe(true);
      expect(result.method).toBe('web-download');
      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(appendChildSpy).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalled();

      expect(Filesystem.writeFile).not.toHaveBeenCalled();
      expect(Share.share).not.toHaveBeenCalled();
      expect(NativeSave.saveFileWithPicker).not.toHaveBeenCalled();
    });

    it('throws an error if payload is empty', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);
      await expect(savePdf('test.pdf', '')).rejects.toThrow(
        'File save failed: payload data is empty.'
      );
    });
  });

  describe('savePdf - Native Android SAF Path', () => {
    beforeEach(() => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    });

    it('writes to Cache, verifies stat, and calls NativeSave.saveFileWithPicker (NO Share sheet)', async () => {
      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'StudyPDF-Algorithms.pdf';
      const fileUri = 'file:///data/user/0/com.studypdf.app/cache/StudyPDF-Algorithms.pdf';
      const destUri = 'content://com.android.providers.downloads.documents/document/123';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 512000,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(NativeSave.saveFileWithPicker).mockResolvedValue({
        success: true,
        uri: destUri,
      });

      const result = await savePdf(filename, dummyBase64);

      expect(result.success).toBe(true);
      expect(result.method).toBe('native-saf');
      expect(result.filePath).toBe(destUri);

      // Verify Cache write & stat
      expect(Filesystem.writeFile).toHaveBeenCalledWith({
        path: filename,
        data: dummyBase64,
        directory: Directory.Cache,
      });
      expect(Filesystem.stat).toHaveBeenCalledWith({
        path: filename,
        directory: Directory.Cache,
      });

      // Verify NativeSave called with streaming cacheFilename
      expect(NativeSave.saveFileWithPicker).toHaveBeenCalledWith({
        filename,
        mimeType: 'application/pdf',
        cacheFilename: filename,
      });

      // CRITICAL: Share must NEVER be called during Save
      expect(Share.share).not.toHaveBeenCalled();
    });

    it('handles SAF user cancellation cleanly without false success or error', async () => {
      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'StudyPDF-Notes.pdf';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: 'cache://StudyPDF-Notes.pdf' });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 1024,
        mtime: Date.now(),
        uri: 'cache://StudyPDF-Notes.pdf',
      });
      vi.mocked(NativeSave.saveFileWithPicker).mockResolvedValue({
        success: false,
        canceled: true,
      });

      const result = await savePdf(filename, dummyBase64);

      expect(result.success).toBe(false);
      expect(result.canceled).toBe(true);
      expect(result.method).toBe('native-saf');
      expect(Share.share).not.toHaveBeenCalled();
    });

    it('fails closed and throws error if Filesystem.stat reports 0 bytes', async () => {
      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'empty.pdf';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: 'cache://empty.pdf' });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 0,
        mtime: Date.now(),
        uri: 'cache://empty.pdf',
      });

      await expect(savePdf(filename, dummyBase64)).rejects.toThrow(
        'File verification failed: empty.pdf was not written or has 0 bytes.'
      );

      expect(NativeSave.saveFileWithPicker).not.toHaveBeenCalled();
      expect(Share.share).not.toHaveBeenCalled();
    });
  });

  describe('sharePdf - Native Mobile Share Sheet Path', () => {
    beforeEach(() => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    });

    it('writes to Cache, verifies stat, resolves URI, and invokes Share.share (NO file picker)', async () => {
      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'StudyPDF-Share.pdf';
      const fileUri = 'file:///cache/StudyPDF-Share.pdf';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 204800,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(Filesystem.getUri).mockResolvedValue({ uri: fileUri });
      vi.mocked(Share.share).mockResolvedValue({});

      const result = await sharePdf(filename, dummyBase64, 'Share Study PDF');

      expect(result.success).toBe(true);
      expect(result.method).toBe('native-share');
      expect(result.filePath).toBe(fileUri);

      expect(Share.share).toHaveBeenCalledWith({
        title: filename,
        url: fileUri,
        dialogTitle: 'Share Study PDF',
      });

      // CRITICAL: NativeSave file picker must NEVER be invoked during Share
      expect(NativeSave.saveFileWithPicker).not.toHaveBeenCalled();
    });

    it('handles user cancellation of Share dialog gracefully', async () => {
      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'cancelled.pdf';
      const fileUri = 'file:///cache/cancelled.pdf';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 1024,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(Filesystem.getUri).mockResolvedValue({ uri: fileUri });
      vi.mocked(Share.share).mockRejectedValue(new Error('Share dialog canceled'));

      const result = await sharePdf(filename, dummyBase64);

      expect(result.success).toBe(false);
      expect(result.canceled).toBe(true);
      expect(result.method).toBe('native-share');
    });
  });

  describe('saveImage and shareImage', () => {
    it('saveImage dispatches to NativeSave with image/png and does NOT invoke Share', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

      const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAA';
      const filename = 'document.png';
      const fileUri = 'file:///cache/document.png';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 102400,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(NativeSave.saveFileWithPicker).mockResolvedValue({
        success: true,
        uri: 'content://downloads/document.png',
      });

      const result = await saveImage(filename, dummyPngBase64, 'image/png');

      expect(result.success).toBe(true);
      expect(result.method).toBe('native-saf');
      expect(NativeSave.saveFileWithPicker).toHaveBeenCalledWith({
        filename,
        mimeType: 'image/png',
        cacheFilename: filename,
      });
      expect(Share.share).not.toHaveBeenCalled();
    });

    it('shareImage dispatches to Share.share with image/png and does NOT invoke NativeSave', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

      const dummyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAA';
      const filename = 'snapshot.png';
      const fileUri = 'file:///cache/snapshot.png';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 102400,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(Filesystem.getUri).mockResolvedValue({ uri: fileUri });
      vi.mocked(Share.share).mockResolvedValue({});

      const result = await shareImage(filename, dummyPngBase64, 'image/png', 'Share Image');

      expect(result.success).toBe(true);
      expect(result.method).toBe('native-share');
      expect(Share.share).toHaveBeenCalledWith({
        title: filename,
        url: fileUri,
        dialogTitle: 'Share Image',
      });
      expect(NativeSave.saveFileWithPicker).not.toHaveBeenCalled();
    });
  });

  describe('automatic non-picker saving and save destinations', () => {
    it('saves directly via NativeSave.saveFile without launching file picker', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'auto-note.pdf';
      const fileUri = 'file:///cache/auto-note.pdf';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 51200,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(NativeSave.saveFile).mockResolvedValue({
        success: true,
        path: 'Downloads/StudyPDF Notes/auto-note.pdf',
        displayName: 'Downloads/StudyPDF Notes',
      });

      const result = await savePdf(filename, dummyBase64);

      expect(result.success).toBe(true);
      expect(result.method).toBe('native-saf');
      expect(result.filePath).toBe('Downloads/StudyPDF Notes/auto-note.pdf');
      expect(result.displayName).toBe('Downloads/StudyPDF Notes');
      expect(NativeSave.saveFile).toHaveBeenCalledWith({
        filename,
        mimeType: 'application/pdf',
        cacheFilename: filename,
      });
      expect(NativeSave.saveFileWithPicker).not.toHaveBeenCalled();
    });

    it('falls back to NativeSave.saveFileWithPicker if automatic saveFile throws', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

      const dummyBase64 = 'JVBERi0xLjQK';
      const filename = 'fallback-note.pdf';
      const fileUri = 'file:///cache/fallback-note.pdf';

      vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: fileUri });
      vi.mocked(Filesystem.stat).mockResolvedValue({
        name: filename,
        type: 'file',
        size: 51200,
        mtime: Date.now(),
        uri: fileUri,
      });
      vi.mocked(NativeSave.saveFile).mockRejectedValue(new Error('MediaStore unavailable'));
      vi.mocked(NativeSave.saveFileWithPicker).mockResolvedValue({
        success: true,
        uri: 'content://tree/custom-note.pdf',
        displayName: 'Selected Folder',
      });

      const result = await savePdf(filename, dummyBase64);

      expect(result.success).toBe(true);
      expect(NativeSave.saveFileWithPicker).toHaveBeenCalledWith({
        filename,
        mimeType: 'application/pdf',
        cacheFilename: filename,
      });
    });

    it('getSaveDestinationInfo returns default browser downloads when on web platform', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const info = await getSaveDestinationInfo();
      expect(info.isCustom).toBe(false);
      expect(info.displayName).toBe('Browser downloads');
    });

    it('getSaveDestinationInfo delegates to NativeSave on native mobile', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
      vi.mocked(NativeSave.getSaveDestination).mockResolvedValue({
        isCustom: true,
        uri: 'content://tree/custom',
        displayName: 'Custom Study Folder',
        defaultPath: 'Downloads/StudyPDF Notes',
      });

      const info = await getSaveDestinationInfo();
      expect(info.isCustom).toBe(true);
      expect(info.displayName).toBe('Custom Study Folder');
    });

    it('selectCustomSaveDestination launches native directory picker', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
      vi.mocked(NativeSave.chooseCustomDirectory).mockResolvedValue({
        success: true,
        uri: 'content://tree/my-notes',
        displayName: 'My Notes',
      });

      const res = await selectCustomSaveDestination();
      expect(res.success).toBe(true);
      expect(res.displayName).toBe('My Notes');
    });

    it('resetSaveDestinationToDefault resets destination to Downloads/StudyPDF Notes', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
      vi.mocked(NativeSave.resetSaveDestination).mockResolvedValue({
        success: true,
        displayName: 'Downloads/StudyPDF Notes',
      });

      const res = await resetSaveDestinationToDefault();
      expect(res.success).toBe(true);
      expect(res.displayName).toBe('Downloads/StudyPDF Notes');
    });
  });

  describe('backwards compatibility helpers (deliverPdfFile, deliverImageFile)', () => {
    it('deliverPdfFile and deliverImageFile route to share implementation without errors', async () => {
      vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

      const resultPdf = await deliverPdfFile('test.pdf', 'JVBERi0xLjQK');
      expect(resultPdf.success).toBe(true);

      const resultImg = await deliverImageFile('test.png', 'iVBORw0KGgoAAAANSUhEUgAA');
      expect(resultImg.success).toBe(true);
    });
  });
});
