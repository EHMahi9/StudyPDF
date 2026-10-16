import React, { useState } from 'react';

interface MarkdownPreviewProps {
  htmlContent: string;
  hasInput: boolean;
  selectedMode: 'faithful' | 'notes';
  isNotesCustomEdited?: boolean;
  onOpenExport?: () => void;
}

export const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({
  htmlContent,
  hasInput,
  selectedMode,
  isNotesCustomEdited,
  onOpenExport,
}) => {
  const [printLayoutPreview, setPrintLayoutPreview] = useState<boolean>(false);

  return (
    <div className={`preview-container ${printLayoutPreview ? 'print-simulation' : ''}`} aria-label="Live document preview">
      <div className="preview-header">
        <div className="preview-mode-tag">
          <span className="live-dot" aria-hidden="true" />
          <span>Live Formatted Preview</span>
        </div>

        <div className="preview-header-right">
          <button
            type="button"
            className={`print-toggle-btn ${printLayoutPreview ? 'active' : ''}`}
            onClick={() => setPrintLayoutPreview(!printLayoutPreview)}
            title="Toggle A4 Page Print Margin Simulation"
          >
            {printLayoutPreview ? '📄 A4 Sheet View' : '🖥️ Fluid Screen View'}
          </button>

          {hasInput && onOpenExport && (
            <button
              type="button"
              className="export-trigger-btn"
              onClick={onOpenExport}
              title="Open Export PDF dialog"
            >
              📥 Export PDF
            </button>
          )}

          <span className="mode-indicator-pill">
            {selectedMode === 'faithful' ? (
              'Mode 1: Faithful Document'
            ) : (
              <>
                Mode 2: Study Notes
                {isNotesCustomEdited && <span className="edited-indicator"> (Customized)</span>}
              </>
            )}
          </span>
        </div>
      </div>

      <div className="preview-body">
        {hasInput ? (
          <div id="document-print-area" className="document-sheet">
            {/* Header for print preview simulation */}
            <div className="document-sheet-header">
              <span className="sheet-title">StudyPDF Document</span>
              <span className="sheet-meta">
                {selectedMode === 'faithful' ? 'Faithful Preservation Mode' : 'Exam Study Notes Mode'}
              </span>
            </div>

            <article
              className="markdown-content printable-document"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />

            {/* Footer for print preview simulation */}
            <div className="document-sheet-footer">
              <span>StudyPDF &bull; Client-Side Document</span>
              <span className="sheet-page-indicator">Page 1 of 1</span>
            </div>
          </div>
        ) : (
          <div className="empty-preview-state">
            <div className="empty-icon" aria-hidden="true">
              📑
            </div>
            <h3>Ready for Your Study Documents</h3>
            <p>
              Paste or type your ChatGPT or AI explanation on the left (or click <strong>Load Sample</strong>)
              to see it instantly transformed with typography, GFM tables, code blocks, KaTeX math, and Bengali script.
            </p>
            <div className="supported-formats-list">
              <span className="format-tag">CommonMark</span>
              <span className="format-tag">GFM Tables</span>
              <span className="format-tag">Code Blocks</span>
              <span className="format-tag">KaTeX Math ($E=mc^2$)</span>
              <span className="format-tag">বাংলা (Bengali)</span>
              <span className="format-tag">Study Notes Cards</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
