import React, { useState } from 'react';
import { generateExportFilename } from '../lib/storage';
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
  CheckIcon,
  CloseIcon,
  FileTextIcon,
  InfoIcon,
  LockIcon,
  PageIcon,
  PrinterIcon,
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
  selectedMode: 'faithful' | 'notes';
  onSaveToHistory: () => Promise<void>;
  documentElementId?: string;
  includeColophon?: boolean;
  onIncludeColophonChange?: (enabled: boolean) => void;
}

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
  const [activeTab, setActiveTab] = useState<'vector' | 'raster'>('vector');
  const [customTitle, setCustomTitle] = useState<string>(documentTitle);
  const [isGeneratingRaster, setIsGeneratingRaster] = useState<boolean>(false);
  const [rasterError, setRasterError] = useState<string | null>(null);

  if (!isOpen) return null;

  const modeType = selectedMode === 'faithful' ? 'faithful' : 'study-notes';
  const defaultFilename = generateExportFilename(customTitle || documentTitle, modeType);

  const handleOpenPrintDialog = async () => {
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
      onClose();
    }
  };

  const handleDirectRasterDownload = async () => {
    setIsGeneratingRaster(true);
    setRasterError(null);

    try {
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
        // Freeze the paper geometry in the cloned document so output does not
        // depend on the A4-simulation toggle or the preview pane's viewport.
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
        // The DOM header/footer are preview furniture. This PDF replaces them
        // with vector text stamped below, so they must never enter the raster.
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

      // Validate and convert to integer rows before creating the PDF, so a bad
      // plan cannot produce a partial document or an empty band.
      const boundaries = roundPageBoundaries(plan.offsets, contentHeight);

      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        orientation: 'portrait',
      });

      const contentWidth = A4_WIDTH_PT - DIRECT_PDF_MARGIN_PT * 2;

      const stampFooter = (pageIndex: number, pageCount: number) => {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7.5);
        pdf.setTextColor(107, 114, 128);

        const baseline = A4_HEIGHT_PT - 10.5;

        // Q3: the neutral product label appears on the first page only.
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
        stampFooter(pageIndex + 1, plan.pageCount);
      }

      pdf.save(`${defaultFilename}.pdf`);

      await onSaveToHistory();
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate image PDF.';
      console.error('Direct raster PDF download error:', err);
      setRasterError(message);
    } finally {
      setIsGeneratingRaster(false);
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
              <span className="eyebrow">Export / A4</span>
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
          >
            <CloseIcon size={18} />
          </button>
        </div>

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
            />
            <span className="form-help">
              Suggested filename <code>{defaultFilename}.pdf</code>
            </span>
          </div>

          <div className="export-tabs-container">
            <div className="export-tabs" role="tablist" aria-label="Export format">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'vector'}
                className={`export-tab ${activeTab === 'vector' ? 'active' : ''}`}
                onClick={() => setActiveTab('vector')}
              >
                <span className="export-tab-icon">
                  <PageIcon size={18} />
                </span>
                <span className="export-tab-copy">
                  <strong>Save as Vector PDF</strong>
                  <small>Selectable text · recommended</small>
                </span>
                <span className="tab-tag">Recommended</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'raster'}
                className={`export-tab ${activeTab === 'raster' ? 'active' : ''}`}
                onClick={() => setActiveTab('raster')}
              >
                <span className="export-tab-icon">
                  <FileTextIcon size={18} />
                </span>
                <span className="export-tab-copy">
                  <strong>Direct Image PDF</strong>
                  <small>Visual fallback only</small>
                </span>
              </button>
            </div>

            {activeTab === 'vector' ? (
              <div className="export-tab-panel" role="tabpanel">
                <div className="feature-callout vector-callout">
                  <div className="callout-heading">
                    <span className="callout-icon">
                      <SparkIcon size={16} />
                    </span>
                    <div>
                      <strong>Print-quality typesetting</strong>
                      <p>Text remains crisp, searchable, and ready to annotate.</p>
                    </div>
                  </div>

                  <div className="feature-grid">
                    <div className="feature-item">
                      <CheckIcon size={14} />
                      <span>Selectable, searchable text</span>
                    </div>
                    <div className="feature-item">
                      <CheckIcon size={14} />
                      <span>Bengali script shaping</span>
                    </div>
                    <div className="feature-item">
                      <CheckIcon size={14} />
                      <span>Sharp KaTeX mathematics</span>
                    </div>
                    <div className="feature-item">
                      <CheckIcon size={14} />
                      <span>Careful page-break rules</span>
                    </div>
                  </div>

                  <p className="form-help">
                    Browser print handles pagination itself. Automatic <code>Page X of Y</code>{' '}
                    numbering is added only to Direct Image PDF.
                  </p>

                  <div className="step-instruction-box">
                    <div className="instruction-step">
                      <span className="step-number">1</span>
                      <span>Open the print window below.</span>
                    </div>
                    <div className="instruction-step">
                      <span className="step-number">2</span>
                      <span>
                        Choose <strong>Save as PDF</strong> as the destination.
                      </span>
                    </div>
                    <div className="instruction-step">
                      <span className="step-number">3</span>
                      <span>Save your document.</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="export-tab-panel" role="tabpanel">
                <div className="feature-callout fallback-callout">
                  <div className="callout-heading">
                    <span className="callout-icon">
                      <InfoIcon size={16} />
                    </span>
                    <div>
                      <strong>Visual fallback only</strong>
                      <p>
                        A direct download from a canvas snapshot. Text will not be selectable or searchable,
                        and long content may split at page margins. Use this only when the print dialog is
                        unavailable.
                      </p>
                    </div>
                  </div>

                  {rasterError && (
                    <div className="raster-error-box" role="alert">
                      {rasterError}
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
                disabled={!onIncludeColophonChange}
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
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            {activeTab === 'vector' ? (
              <button type="button" className="btn-primary" onClick={handleOpenPrintDialog}>
                <PrinterIcon size={16} />
                <span>Open Print Window</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary btn-warning"
                onClick={handleDirectRasterDownload}
                disabled={isGeneratingRaster}
              >
                {isGeneratingRaster ? 'Generating Image PDF...' : 'Download Image PDF Directly'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
