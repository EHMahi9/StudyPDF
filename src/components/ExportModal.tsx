import React, { useState } from 'react';
import { generateExportFilename } from '../lib/storage';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  selectedMode: 'faithful' | 'notes';
  onSaveToHistory: () => Promise<void>;
  documentElementId?: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  documentTitle,
  selectedMode,
  onSaveToHistory,
  documentElementId = 'document-print-area',
}) => {
  const [activeTab, setActiveTab] = useState<'vector' | 'raster'>('vector');
  const [customTitle, setCustomTitle] = useState<string>(documentTitle);
  const [isGeneratingRaster, setIsGeneratingRaster] = useState<boolean>(false);
  const [rasterError, setRasterError] = useState<string | null>(null);

  if (!isOpen) return null;

  const modeType = selectedMode === 'faithful' ? 'faithful' : 'study-notes';
  const defaultFilename = generateExportFilename(customTitle || documentTitle, modeType);

  const handleOpenPrintDialog = async () => {
    // 1. Save document to local history automatically
    try {
      await onSaveToHistory();
    } catch (e) {
      console.warn('Failed to auto-save to history:', e);
    }

    // 2. Temporarily set document.title to the desired filename so the browser uses it as default save name
    const originalTitle = document.title;
    document.title = defaultFilename;

    // 3. Trigger native print dialog
    try {
      window.print();
    } finally {
      // 4. Restore original document title cleanly
      document.title = originalTitle;
      onClose();
    }
  };

  const handleDirectRasterDownload = async () => {
    setIsGeneratingRaster(true);
    setRasterError(null);

    try {
      // Dynamically import html2canvas and jspdf to avoid inflating startup bundle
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
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pdf = new jsPDF({
        unit: 'pt',
        format: 'a4',
        orientation: 'portrait',
      });

      const pageWidth = 595.28;
      const pageHeight = 841.89;
      const margin = 24;
      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;
      const imgWidth = contentWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= contentHeight;

      while (heightLeft > 0) {
        position -= contentHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= contentHeight;
      }

      pdf.save(`${defaultFilename}.pdf`);

      await onSaveToHistory();
      onClose();
    } catch (err: any) {
      console.error('Direct raster PDF download error:', err);
      setRasterError(err?.message || 'Failed to generate image PDF.');
    } finally {
      setIsGeneratingRaster(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
      <div className="modal-card export-modal">
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-badge-icon" aria-hidden="true">📥</span>
            <div>
              <h2 id="export-modal-title" className="modal-title">Export Study Document</h2>
              <p className="modal-subtitle">Save your formatted study notes as a professional PDF</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close export dialog"
          >
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* Document Title / Filename Configuration */}
          <div className="form-group">
            <label htmlFor="document-filename-input" className="form-label">
              Document Topic / Suggested Filename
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
              Default output: <code>{defaultFilename}.pdf</code>
            </span>
          </div>

          {/* Export Method Selector */}
          <div className="export-tabs-container">
            <div className="export-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'vector'}
                className={`export-tab ${activeTab === 'vector' ? 'active' : ''}`}
                onClick={() => setActiveTab('vector')}
              >
                <span className="tab-tag">Recommended</span>
                <span>Save as Vector PDF</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'raster'}
                className={`export-tab ${activeTab === 'raster' ? 'active' : ''}`}
                onClick={() => setActiveTab('raster')}
              >
                <span>Direct Image PDF (Fallback)</span>
              </button>
            </div>

            {activeTab === 'vector' ? (
              <div className="export-tab-panel" role="tabpanel">
                <div className="feature-callout vector-callout">
                  <div className="callout-badge">⭐ 100% Vector Quality</div>
                  <ul className="guidance-list">
                    <li>
                      <strong>Selectable &amp; Searchable Text:</strong> You can copy definitions, search keywords (Ctrl+F), and highlight notes.
                    </li>
                    <li>
                      <strong>HarfBuzz Bengali Script:</strong> Perfect consonant-vowel ligatures and complex conjuncts (বাংলা যুক্তাক্ষর).
                    </li>
                    <li>
                      <strong>Crisp KaTeX Math:</strong> Equations and fractions remain infinitely sharp at 400% zoom.
                    </li>
                    <li>
                      <strong>Zero-Orphan Heading Discipline:</strong> Headings and tables will not be split awkwardly across page breaks.
                    </li>
                  </ul>

                  <div className="step-instruction-box">
                    <div className="instruction-step">
                      <span className="step-number">1</span>
                      <span>Click <strong>Open Print Window</strong> below.</span>
                    </div>
                    <div className="instruction-step">
                      <span className="step-number">2</span>
                      <span>In the browser destination dropdown, select <strong>&quot;Save as PDF&quot;</strong>.</span>
                    </div>
                    <div className="instruction-step">
                      <span className="step-number">3</span>
                      <span>Click <strong>Save</strong> to save your vector PDF.</span>
                    </div>
                  </div>
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    Cancel
                  </button>
                  <button type="button" className="btn-primary" onClick={handleOpenPrintDialog}>
                    🖨️ Open Print Window (Save as PDF)
                  </button>
                </div>
              </div>
            ) : (
              <div className="export-tab-panel" role="tabpanel">
                <div className="feature-callout fallback-callout">
                  <div className="callout-warning-badge">⚠️ Visual Fallback Only</div>
                  <p className="callout-disclaimer">
                    This triggers a single-click direct file download via canvas snapshot.
                    <strong> Text in this PDF is not selectable or searchable</strong>, and lines of text or equations may be sliced at page margins.
                    Use this only if your browser print dialog is unavailable.
                  </p>

                  {rasterError && (
                    <div className="raster-error-box" role="alert">
                      {rasterError}
                    </div>
                  )}
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-warning"
                    onClick={handleDirectRasterDownload}
                    disabled={isGeneratingRaster}
                  >
                    {isGeneratingRaster ? 'Generating Image PDF...' : '💾 Download Image PDF Directly'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
