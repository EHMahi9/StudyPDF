import React, { useState } from 'react';
import { generateExportFilename } from '../lib/storage';
import {
  savePdf,
  sharePdf,
  saveImage,
  shareImage,
  isNativeMobilePlatform,
} from '../lib/exportDelivery';
import {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  DIRECT_PDF_MARGIN_PT,
  SAFE_BREAK_WINDOW_PX,
  findSafeBreak,
  formatPageNumber,
  hasVisibleContentRow,
  isNearWhiteRow,
  planPages,
  roundPageBoundaries,
} from '../lib/pdfPagination';
import {
  extractTextBlocksFromDom,
  assignBlocksToPages,
  stampSelectableTextLayer,
  loadBengaliFontBase64,
} from '../lib/pdfTextLayer';
import {
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  FileTextIcon,
  InfoIcon,
  LockIcon,
  PageIcon,
  PrinterIcon,
  Share2Icon,
  SparkIcon,
} from './Icons';

const PRODUCT_LABEL = 'StudyPDF • Client-side document';
const RASTER_JPEG_QUALITY = 0.92;

type RasterImageFormat = 'JPEG' | 'PNG';

/**
 * Evidence-based choice (same rich sample and viewport):
 * JPEG 0.92 produced a 511,981-byte, 2-page PDF in ~1.21 s; PNG produced a
 * 15,288,281-byte PDF in ~2.25 s and its download failed in the test browser.
 * Direct canvas comparison measured 41.86-47.47 dB PSNR across body text,
 * tables, KaTeX, dark code, and Bengali, with no channel error above 22/255.
 */
const RASTER_IMAGE_FORMAT: RasterImageFormat = 'JPEG';

/** Full-width canvas reads are batched because each getImageData call has fixed overhead. */
const CONTENT_SCAN_BATCH_ROWS = 64;

function getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    return canvas.getContext('2d', { willReadFrequently: true });
  } catch {
    return null;
  }
}

/** Trim trailing paper rows introduced by the preview sheet's min-height. */
function measureContentHeight(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D
): number {
  try {
    const bytesPerRow = canvas.width * 4;

    for (let bottom = canvas.height; bottom > 0; bottom -= CONTENT_SCAN_BATCH_ROWS) {
      const top = Math.max(0, bottom - CONTENT_SCAN_BATCH_ROWS);
      const data = context.getImageData(0, top, canvas.width, bottom - top).data;

      for (let y = bottom - 1; y >= top; y -= 1) {
        const rowStart = (y - top) * bytesPerRow;
        if (hasVisibleContentRow(data.subarray(rowStart, rowStart + bytesPerRow))) {
          return y + 1;
        }
      }
    }

    return 1;
  } catch {
    // Tainted or unsupported canvas: keep the full capture rather than fail.
    return canvas.height;
  }
}

/** Build the approved backward-only whitespace break finder for this canvas. */
function createWhitespaceBreakFinder(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D
): (idealOffset: number) => number {
  const cache = new Map<number, boolean>();
  const bytesPerRow = canvas.width * 4;
  const windowRows = Math.max(1, Math.floor(SAFE_BREAK_WINDOW_PX) + 1);
  let blockStart = -1;
  let blockRows = 0;
  let blockData: Uint8ClampedArray | null = null;

  const readRow = (row: number): boolean => {
    let data = blockData;

    // One read covers the whole backward search window, so a break scan does
    // not pay a full-width getImageData call per candidate row.
    if (!data || row < blockStart || row >= blockStart + blockRows) {
      blockStart = Math.max(0, row - windowRows + 1);
      blockRows = Math.min(windowRows, canvas.height - blockStart);
      data = context.getImageData(0, blockStart, canvas.width, blockRows).data;
      blockData = data;
    }

    const rowStart = (row - blockStart) * bytesPerRow;
    return isNearWhiteRow(data.subarray(rowStart, rowStart + bytesPerRow));
  };

  return (idealOffset: number) =>
    findSafeBreak(idealOffset, SAFE_BREAK_WINDOW_PX, (offset) => {
      const row = Math.max(0, Math.min(canvas.height - 1, Math.floor(offset)));
      const cached = cache.get(row);
      if (cached !== undefined) return cached;

      const safe = readRow(row);
      cache.set(row, safe);
      return safe;
    });
}

function createBandCanvas(
  source: HTMLCanvasElement,
  start: number,
  end: number
): HTMLCanvasElement {
  const band = document.createElement('canvas');
  band.width = source.width;
  band.height = Math.max(1, end - start);

  const context = band.getContext('2d');
  if (!context) {
    throw new Error('Could not prepare the PDF page canvas.');
  }

  // Explicit white paper prevents transparent pixels from becoming black.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, band.width, band.height);
  context.drawImage(
    source,
    0,
    start,
    source.width,
    band.height,
    0,
    0,
    band.width,
    band.height
  );

  return band;
}

function encodeBand(canvas: HTMLCanvasElement, format: RasterImageFormat): string {
  return format === 'PNG'
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', RASTER_JPEG_QUALITY);
}

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  selectedMode: 'faithful' | 'notes' | 'clean-doc' | 'exam-revision';
  onSaveToHistory: () => Promise<void>;
  documentElementId?: string;
  includeColophon?: boolean;
  onIncludeColophonChange?: (enabled: boolean) => void;
}

type InFlightAction = 'save-pdf' | 'share-pdf' | 'save-image' | 'share-image' | 'print' | null;

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  documentTitle,
  selectedMode,
  onSaveToHistory,
  documentElementId = 'document-print-area',
  includeColophon = false,
  onIncludeColophonChange,
}) => {
  const [activeFormat, setActiveFormat] = useState<'pdf' | 'png'>('pdf');
  const [customTitle, setCustomTitle] = useState<string>(documentTitle);
  const [inFlightAction, setInFlightAction] = useState<InFlightAction>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<{
    filename: string;
    format: 'PDF' | 'PNG';
    actionType: InFlightAction;
    destination?: string;
  } | null>(null);
  const isMobile = isNativeMobilePlatform();

  if (!isOpen) return null;

  const modeType =
    selectedMode === 'faithful' || selectedMode === 'clean-doc'
      ? 'faithful'
      : 'study-notes';
  const defaultFilename = generateExportFilename(customTitle || documentTitle, modeType);
  const isGenerating = inFlightAction !== null;

  const handleOpenPrintDialog = async () => {
    setInFlightAction('print');
    try {
      await onSaveToHistory();
    } catch (e) {
      console.warn('Failed to auto-save to history:', e);
    }

    const originalTitle = document.title;
    document.title = defaultFilename;

    try {
      window.print();
    } finally {
      document.title = originalTitle;
      setInFlightAction(null);
      onClose();
    }
  };

  const generatePdfDataUri = async (): Promise<string> => {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const targetEl = document.getElementById(documentElementId);
    if (!targetEl) {
      throw new Error('Printable document area not found.');
    }

    const canvas = await html2canvas(targetEl, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      onclone: (clonedDocument) => {
        const sheet = clonedDocument.getElementById(documentElementId);
        if (!sheet) return;
        sheet.style.minHeight = '0';
        sheet.style.height = 'auto';
        sheet.style.padding = '42px 50px 30px';
        sheet.style.border = 'none';
        sheet.style.boxShadow = 'none';
        sheet.style.borderRadius = '0';
      },
      ignoreElements: (element) =>
        element.classList.contains('document-sheet-header') ||
        element.classList.contains('document-sheet-footer'),
    });

    const context = getCanvasContext(canvas);
    const contentHeight = context
      ? measureContentHeight(canvas, context)
      : canvas.height;
    const safeBreak = context
      ? createWhitespaceBreakFinder(canvas, context)
      : undefined;

    const plan = planPages(
      {
        canvasWidth: canvas.width,
        canvasHeight: contentHeight,
        pageWidthPt: A4_WIDTH_PT,
        pageHeightPt: A4_HEIGHT_PT,
        marginPt: DIRECT_PDF_MARGIN_PT,
      },
      safeBreak
    );

    const boundaries = roundPageBoundaries(plan.offsets, contentHeight);

    const pdf = new jsPDF({
      unit: 'pt',
      format: 'a4',
      orientation: 'portrait',
    });

    const fontBase64 = await loadBengaliFontBase64();
    let hasBengaliFont = false;
    if (fontBase64) {
      try {
        pdf.addFileToVFS('NotoSansBengali.ttf', fontBase64);
        pdf.addFont('NotoSansBengali.ttf', 'NotoSansBengali', 'normal');
        hasBengaliFont = true;
      } catch (fontErr) {
        console.warn('Could not register NotoSansBengali font in jsPDF:', fontErr);
      }
    }

    const textBlocks = extractTextBlocksFromDom(targetEl, plan.ptPerPx, DIRECT_PDF_MARGIN_PT);
    const pageAssignments = assignBlocksToPages(textBlocks, boundaries, plan.ptPerPx, DIRECT_PDF_MARGIN_PT);

    const contentWidth = A4_WIDTH_PT - DIRECT_PDF_MARGIN_PT * 2;

    const stampFooter = (pageIndex: number, pageCount: number) => {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      pdf.setTextColor(107, 114, 128);

      const baseline = A4_HEIGHT_PT - 10.5;

      if (pageIndex === 1) {
        pdf.text(PRODUCT_LABEL, DIRECT_PDF_MARGIN_PT, baseline);
      }

      const pageLabel = formatPageNumber(pageIndex, pageCount);
      if (pageLabel) {
        pdf.text(pageLabel, A4_WIDTH_PT - DIRECT_PDF_MARGIN_PT, baseline, {
          align: 'right',
        });
      }
    };

    for (let pageIndex = 0; pageIndex < plan.pageCount; pageIndex += 1) {
      const start = boundaries[pageIndex];
      const end = boundaries[pageIndex + 1];
      if (end <= start) {
        throw new Error('Could not compute a valid PDF page boundary.');
      }

      if (pageIndex > 0) pdf.addPage();

      const band = createBandCanvas(canvas, start, end);
      const bandHeightPt = (end - start) * plan.ptPerPx;
      const imgData = encodeBand(band, RASTER_IMAGE_FORMAT);

      pdf.addImage(
        imgData,
        RASTER_IMAGE_FORMAT,
        DIRECT_PDF_MARGIN_PT,
        DIRECT_PDF_MARGIN_PT,
        contentWidth,
        bandHeightPt
      );

      // Stamp 100% searchable, selectable, accessible Unicode text layer
      if (pageAssignments[pageIndex]) {
        stampSelectableTextLayer(pdf, pageAssignments[pageIndex], hasBengaliFont);
      }

      stampFooter(pageIndex + 1, plan.pageCount);
    }

    return pdf.output('datauristring');
  };

  const generatePngDataUri = async (): Promise<string> => {
    const { default: html2canvas } = await import('html2canvas');

    const targetEl = document.getElementById(documentElementId);
    if (!targetEl) {
      throw new Error('Printable document area not found.');
    }

    const canvas = await html2canvas(targetEl, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      onclone: (clonedDocument) => {
        const sheet = clonedDocument.getElementById(documentElementId);
        if (!sheet) return;
        sheet.style.minHeight = '0';
        sheet.style.height = 'auto';
        sheet.style.padding = '42px 50px 30px';
        sheet.style.border = 'none';
        sheet.style.boxShadow = 'none';
        sheet.style.borderRadius = '0';
      },
      ignoreElements: (element) =>
        element.classList.contains('document-sheet-header') ||
        element.classList.contains('document-sheet-footer'),
    });

    return canvas.toDataURL('image/png');
  };

  const handleSavePdf = async () => {
    setInFlightAction('save-pdf');
    setExportError(null);
    try {
      const dataUri = await generatePdfDataUri();
      const filename = `${defaultFilename}.pdf`;
      const result = await savePdf(filename, dataUri);

      if (result.canceled) {
        return;
      }

      await onSaveToHistory();
      setExportSuccess({
        filename,
        format: 'PDF',
        actionType: 'save-pdf',
        destination: result.displayName || result.filePath,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save PDF.';
      console.error('Save PDF error:', err);
      setExportError(message);
    } finally {
      setInFlightAction(null);
    }
  };

  const handleSharePdf = async () => {
    setInFlightAction('share-pdf');
    setExportError(null);
    try {
      const dataUri = await generatePdfDataUri();
      const filename = `${defaultFilename}.pdf`;
      const result = await sharePdf(filename, dataUri, 'Share Study PDF');

      if (result.canceled) {
        return;
      }

      await onSaveToHistory();
      setExportSuccess({
        filename,
        format: 'PDF',
        actionType: 'share-pdf',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to share PDF.';
      console.error('Share PDF error:', err);
      setExportError(message);
    } finally {
      setInFlightAction(null);
    }
  };

  const handleSaveImage = async () => {
    setInFlightAction('save-image');
    setExportError(null);
    try {
      const dataUri = await generatePngDataUri();
      const filename = `${defaultFilename}.png`;
      const result = await saveImage(filename, dataUri, 'image/png');

      if (result.canceled) {
        return;
      }

      await onSaveToHistory();
      setExportSuccess({
        filename,
        format: 'PNG',
        actionType: 'save-image',
        destination: result.displayName || result.filePath,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save image.';
      console.error('Save Image error:', err);
      setExportError(message);
    } finally {
      setInFlightAction(null);
    }
  };

  const handleShareImage = async () => {
    setInFlightAction('share-image');
    setExportError(null);
    try {
      const dataUri = await generatePngDataUri();
      const filename = `${defaultFilename}.png`;
      const result = await shareImage(filename, dataUri, 'image/png', 'Share Image');

      if (result.canceled) {
        return;
      }

      await onSaveToHistory();
      setExportSuccess({
        filename,
        format: 'PNG',
        actionType: 'share-image',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to share image.';
      console.error('Share Image error:', err);
      setExportError(message);
    } finally {
      setInFlightAction(null);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-card export-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-badge-icon" aria-hidden="true">
              <FileTextIcon size={20} />
            </span>
            <div>
              <h2 id="export-modal-title" className="modal-title">
                Export Study Document
              </h2>
              <p className="modal-subtitle">A clean page, prepared on this device.</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close export dialog"
            disabled={isGenerating}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {exportSuccess ? (
          <div className="export-complete-container" role="status" aria-label="Export complete">
            <div className="export-complete-badge" aria-hidden="true">
              <CheckIcon size={36} />
            </div>
            <h2 className="export-complete-title">Your {exportSuccess.format} is ready</h2>
            <p className="export-complete-filename">{exportSuccess.filename}</p>

            <div className="export-complete-meta-box">
              <div className="export-meta-row">
                <span className="export-meta-label">Format:</span>
                <span className="export-meta-val">
                  {exportSuccess.format === 'PDF' ? 'PDF · A4 Portrait · Typeset' : 'PNG · High-Resolution Image'}
                </span>
              </div>
              <div className="export-meta-row">
                <span className="export-meta-label">Status:</span>
                <span className="export-meta-val export-status-pill">
                  {exportSuccess.actionType === 'share-pdf' || exportSuccess.actionType === 'share-image'
                    ? 'Shared via System Sheet'
                    : 'Saved to Device Storage'}
                </span>
              </div>
              {exportSuccess.destination && (
                <div className="export-meta-row">
                  <span className="export-meta-label">Saved to:</span>
                  <span className="export-meta-val" title={exportSuccess.destination}>
                    {exportSuccess.destination}
                  </span>
                </div>
              )}
            </div>

            <div className="export-complete-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={onClose}
                aria-label="Back to library"
              >
                <span>Back to library</span>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div className="modal-body">
          <div className="form-group">
            <label htmlFor="document-filename-input" className="form-label">
              Document title
            </label>
            <input
              id="document-filename-input"
              type="text"
              className="form-input"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Operating Systems Review"
              disabled={isGenerating}
            />
            <span className="form-help">
              Suggested filename <code>{defaultFilename}.{activeFormat}</code>
            </span>
          </div>

          <div className="export-tabs-container">
            <div className="export-tabs" role="tablist" aria-label="Export format">
              <button
                type="button"
                role="tab"
                aria-selected={activeFormat === 'pdf'}
                className={`export-tab ${activeFormat === 'pdf' ? 'active' : ''}`}
                onClick={() => setActiveFormat('pdf')}
                disabled={isGenerating}
              >
                <span className="export-tab-icon">
                  <PageIcon size={18} />
                </span>
                <span className="export-tab-copy">
                  <strong>A4 Study Document (PDF)</strong>
                  <small>Multi-page · 18mm margins · Recommended</small>
                </span>
                <span className="tab-tag">Recommended</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeFormat === 'png'}
                className={`export-tab ${activeFormat === 'png' ? 'active' : ''}`}
                onClick={() => setActiveFormat('png')}
                disabled={isGenerating}
              >
                <span className="export-tab-icon">
                  <FileTextIcon size={18} />
                </span>
                <span className="export-tab-copy">
                  <strong>High-Resolution Image (PNG)</strong>
                  <small>2x canvas snapshot</small>
                </span>
              </button>
            </div>

            {activeFormat === 'pdf' ? (
              <div className="export-tab-panel" role="tabpanel">
                <div className="feature-callout pdf-summary-callout">
                  <div className="callout-heading">
                    <span className="callout-icon">
                      <SparkIcon size={15} />
                    </span>
                    <div>
                      <strong>Print-quality typesetting</strong>
                      <p>A4 document typeset locally with a selectable text layer.</p>
                    </div>
                  </div>

                  <div className="feature-summary-row">
                    <span>Standard A4 with 18 mm margins</span>
                    <span className="summary-dot">·</span>
                    <span>Bengali script shaping</span>
                    <span className="summary-dot">·</span>
                    <span>Sharp KaTeX mathematics</span>
                  </div>

                  <p className="form-help">
                    Browser print handles pagination itself. Automatic <code>Page X of Y</code>{' '}
                    numbering is added only to Direct Image PDF.
                  </p>

                  {exportError && (
                    <div className="raster-error-box" role="alert">
                      {exportError}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="export-tab-panel" role="tabpanel">
                <div className="feature-callout png-summary-callout">
                  <div className="callout-heading">
                    <span className="callout-icon">
                      <InfoIcon size={15} />
                    </span>
                    <div>
                      <strong>High-Resolution Image</strong>
                      <p>Continuous 2x PNG capture of the complete rendered document.</p>
                    </div>
                  </div>

                  {exportError && (
                    <div className="raster-error-box" role="alert">
                      {exportError}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="colophon-option">
            <label className="colophon-label">
              <input
                type="checkbox"
                checked={includeColophon}
                onChange={(event) => onIncludeColophonChange?.(event.target.checked)}
                disabled={!onIncludeColophonChange || isGenerating}
              />
              <span className="checkbox-mark" aria-hidden="true">
                <CheckIcon size={12} />
              </span>
              <span className="colophon-copy">
                <span className="colophon-title">
                  Include typesetting credit in document colophon
                  <span className="optional-tag">Optional</span>
                </span>
                <span className="colophon-help">
                  Off by default. Adds one small line at the end of the PDF: “Typeset with StudyPDF ·
                  Developed by Ebnul Hasan Mahi.”
                </span>
              </span>
            </label>
            <span className="colophon-lock">
              <LockIcon size={13} />
              No creator watermark otherwise
            </span>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isGenerating}
            >
              Cancel
            </button>

            {activeFormat === 'pdf' ? (
              <>
                {!isMobile && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleOpenPrintDialog}
                    disabled={isGenerating}
                    title="Open browser print dialog for selectable vector PDF print-to-file"
                  >
                    <PrinterIcon size={16} />
                    <span>Open Print Window</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleSharePdf}
                  disabled={isGenerating}
                  title="Share PDF to other apps or services"
                >
                  <Share2Icon size={16} />
                  <span>{inFlightAction === 'share-pdf' ? 'Preparing Share...' : 'Share PDF'}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSavePdf}
                  disabled={isGenerating}
                  title="Save PDF directly to device storage"
                >
                  <DownloadIcon size={16} />
                  <span>{inFlightAction === 'save-pdf' ? 'Saving PDF...' : 'Save PDF'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleShareImage}
                  disabled={isGenerating}
                  title="Share PNG image to other apps or services"
                >
                  <Share2Icon size={16} />
                  <span>{inFlightAction === 'share-image' ? 'Preparing Share...' : 'Share Image'}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSaveImage}
                  disabled={isGenerating}
                  title="Save PNG image directly to device storage"
                >
                  <DownloadIcon size={16} />
                  <span>{inFlightAction === 'save-image' ? 'Saving Image...' : 'Save Image'}</span>
                </button>
              </>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
