import React, { useState } from 'react';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  PageIcon,
  PenIcon,
} from './Icons';

interface MarkdownPreviewProps {
  htmlContent: string;
  hasInput: boolean;
  selectedMode: 'faithful' | 'notes' | 'clean-doc' | 'exam-revision';
  isNotesCustomEdited?: boolean;
  onLoadSample?: () => void;
  includeColophon?: boolean;
  onBackToEditor?: () => void;
  onOpenExport?: () => void;
}

export const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({
  htmlContent,
  hasInput,
  selectedMode,
  isNotesCustomEdited,
  onLoadSample,
  includeColophon = false,
  onBackToEditor,
  onOpenExport,
}) => {
  const [printLayoutPreview, setPrintLayoutPreview] = useState<boolean>(false);

  const getPresetLabel = () => {
    switch (selectedMode) {
      case 'faithful':
        return 'Faithful';
      case 'clean-doc':
        return 'Clean document';
      case 'notes':
        return 'Study notes';
      case 'exam-revision':
        return 'Exam revision';
    }
  };

  const getSheetMeta = () => {
    switch (selectedMode) {
      case 'faithful':
        return 'Faithful document';
      case 'clean-doc':
        return 'Clean document';
      case 'notes':
        return 'Study notes';
      case 'exam-revision':
        return 'Exam revision sheet';
    }
  };

  return (
    <div
      className={`preview-container ${printLayoutPreview ? 'print-simulation' : ''}`}
      aria-label="Live document preview"
    >
      <div className="preview-header workspace-toolbar">
        <div className="panel-heading">
          <span className="panel-heading-icon" aria-hidden="true">
            <EyeIcon size={17} />
          </span>
          <div className="panel-heading-copy">
            <span className="panel-title">Document preview</span>
            <span className="panel-subtitle">
              {hasInput ? 'Set for a clean A4 page' : 'Pure white paper, always'}
            </span>
          </div>
        </div>

        <div className="preview-header-right">
          {onBackToEditor && (
            <button
              type="button"
              className="page-view-btn mobile-edit-btn"
              onClick={onBackToEditor}
              title="Return to capture editor"
              aria-label="Return to editor"
            >
              <ChevronLeftIcon size={14} />
              <span>Edit</span>
            </button>
          )}

          <button
            type="button"
            className={`page-view-btn ${printLayoutPreview ? 'active' : ''}`}
            onClick={() => setPrintLayoutPreview(!printLayoutPreview)}
            title="Toggle page margin simulation"
            aria-pressed={printLayoutPreview}
          >
            <PageIcon size={14} />
            <span>{printLayoutPreview ? 'A4 page' : 'Fluid view'}</span>
          </button>

          <span className="mode-indicator-pill">
            {getPresetLabel()}
            {(selectedMode === 'notes' || selectedMode === 'exam-revision') && isNotesCustomEdited && (
              <span className="edited-indicator">edited</span>
            )}
          </span>

          {onOpenExport && hasInput && (
            <button
              type="button"
              className="page-view-btn export-pill-btn mobile-export-btn"
              onClick={onOpenExport}
              title="Export PDF"
              aria-label="Export PDF"
            >
              <DownloadIcon size={14} />
              <span>Export</span>
            </button>
          )}
        </div>
      </div>

      <div className="preview-body">
        {hasInput ? (
          <div id="document-print-area" className="document-sheet">
            <div className="document-sheet-header">
              <span className="sheet-title">StudyPDF</span>
              <span className="sheet-meta">{getSheetMeta()}</span>
            </div>

            <article
              className="markdown-content printable-document"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />

            {includeColophon && (
              <div className="document-colophon">
                <span>Typeset with StudyPDF</span>
                <span>Developed by Ebnul Hasan Mahi</span>
              </div>
            )}

            <div className="document-sheet-footer">
              <span>StudyPDF &bull; Client-side document</span>
            </div>
          </div>
        ) : (
          <div className="document-sheet empty-sheet">
            <div className="empty-paper-topline">
              <span>StudyPDF</span>
              <span>Preview / 01</span>
            </div>

            <div className="empty-preview-state">
              <div className="empty-document-glyph" aria-hidden="true">
                <FileTextIcon size={28} />
                <span className="empty-glyph-rule" />
              </div>
              <span className="eyebrow">Your desk is ready</span>
              <h3>A clean page for clear thinking.</h3>
              <p>
                Capture a lecture, reading, or AI explanation in the source panel. StudyPDF sets it in a calm,
                print-ready document that stays white in every theme.
              </p>
              {onLoadSample && (
                <button type="button" className="text-action" onClick={onLoadSample}>
                  <PenIcon size={15} />
                  <span>Open an example document</span>
                  <ArrowRightIcon size={15} />
                </button>
              )}
            </div>

            <div className="empty-paper-footer">
              <span>CommonMark</span>
              <span>GFM tables</span>
              <span>KaTeX</span>
              <span>বাংলা</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
