import React, { useRef, useState } from 'react';
import type { NormalizationResult } from '../lib/normalizer';
import { SAMPLE_CHATGPT_RESPONSE } from '../lib/sample';
import {
  CheckIcon,
  ClipboardIcon,
  FileTextIcon,
  PenIcon,
  ResetIcon,
  SparkIcon,
  UploadIcon,
  InfoIcon,
} from './Icons';

interface InputWorkspaceProps {
  rawText: string;
  onTextChange: (newText: string) => void;
  normalizationResult: NormalizationResult;
  autoNormalize: boolean;
  onToggleNormalize: (enabled: boolean) => void;
  selectedMode: 'faithful' | 'notes';
  notesText: string;
  onNotesTextChange: (text: string) => void;
  isNotesCustomEdited: boolean;
  onResetNotes: () => void;
  activeEditorTab: 'source' | 'review';
  onSelectEditorTab: (tab: 'source' | 'review') => void;
  notesStats?: {
    takeawaysCount: number;
    definitionsCount: number;
    calloutsCount: number;
    checklistCount: number;
  };
}

export const InputWorkspace: React.FC<InputWorkspaceProps> = ({
  rawText,
  onTextChange,
  normalizationResult,
  autoNormalize,
  onToggleNormalize,
  selectedMode,
  notesText,
  onNotesTextChange,
  isNotesCustomEdited,
  onResetNotes,
  activeEditorTab,
  onSelectEditorTab,
  notesStats,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  const handlePasteClick = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        setClipboardNotice('Clipboard access is unavailable. Use Ctrl+V or Cmd+V.');
        setTimeout(() => setClipboardNotice(null), 4000);
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text) {
        onTextChange(text);
        setClipboardNotice('Pasted from your clipboard.');
        setTimeout(() => setClipboardNotice(null), 2500);
      } else {
        setClipboardNotice('Your clipboard is empty.');
        setTimeout(() => setClipboardNotice(null), 2500);
      }
    } catch {
      setClipboardNotice('Clipboard permission was declined. Use Ctrl+V or Cmd+V.');
      setTimeout(() => setClipboardNotice(null), 4000);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onTextChange(content);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.md') || file.name.endsWith('.txt'))) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          onTextChange(content);
        }
      };
      reader.readAsText(file);
    }
  };

  const isEditingReview = selectedMode === 'notes' && activeEditorTab === 'review';

  return (
    <div className="input-workspace" onDragOver={handleDragOver} onDrop={handleDrop}>
      <div className="workspace-toolbar">
        <div className="panel-heading">
          <span className="panel-heading-icon" aria-hidden="true">
            {isEditingReview ? <PenIcon size={17} /> : <FileTextIcon size={17} />}
          </span>
          <div className="panel-heading-copy">
            <span className="panel-title">{isEditingReview ? 'Review notes' : 'Source material'}</span>
            <span className="panel-subtitle">
              {isEditingReview ? 'Shape the generated outline' : 'Capture a lecture, reading, or AI answer'}
            </span>
          </div>
        </div>

        <div className="toolbar-left">
          {!isEditingReview ? (
            <>
              <button
                type="button"
                className="tool-btn tool-btn-primary"
                onClick={handlePasteClick}
                title="Paste text from system clipboard"
              >
                <ClipboardIcon size={15} />
                <span>Paste Clipboard</span>
              </button>
              <button
                type="button"
                className="tool-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Import a markdown or text file"
              >
                <UploadIcon size={15} />
                <span>Import File</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.txt"
                style={{ display: 'none' }}
                onChange={handleFileSelect}
              />
              <button
                type="button"
                className="tool-btn tool-btn-quiet"
                onClick={() => onTextChange(SAMPLE_CHATGPT_RESPONSE)}
                title="Load a rich example response with Bengali, math, and tables"
              >
                <SparkIcon size={15} />
                <span>Load Sample</span>
              </button>
              {rawText.length > 0 && (
                <button
                  type="button"
                  className="tool-btn tool-btn-danger"
                  onClick={() => onTextChange('')}
                  title="Clear source input"
                >
                  Clear
                </button>
              )}
            </>
          ) : (
            <div className="review-toolbar-info">
              {notesStats && (
                <span className="review-stats-badge">
                  {notesStats.takeawaysCount} takeaways · {notesStats.definitionsCount} definitions
                </span>
              )}
              {isNotesCustomEdited && (
                <button
                  type="button"
                  className="tool-btn tool-btn-quiet"
                  onClick={onResetNotes}
                  title="Discard custom edits and regenerate from source input"
                >
                  <ResetIcon size={15} />
                  <span>Reset to Generated</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {selectedMode === 'notes' && (
        <div className="workspace-subtabs" role="tablist" aria-label="Editor sub-views">
          <button
            type="button"
            role="tab"
            aria-selected={activeEditorTab === 'source'}
            className={`subtab-btn ${activeEditorTab === 'source' ? 'active' : ''}`}
            onClick={() => onSelectEditorTab('source')}
          >
            <span className="subtab-index">01</span>
            <span>Source input</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeEditorTab === 'review'}
            className={`subtab-btn ${activeEditorTab === 'review' ? 'active' : ''}`}
            onClick={() => onSelectEditorTab('review')}
          >
            <span className="subtab-index">02</span>
            <span>Review notes</span>
            {isNotesCustomEdited && <span className="edited-dot" title="Custom edited" />}
          </button>
        </div>
      )}

      {selectedMode === 'notes' && (
        <div className="heuristic-notice-banner" role="region" aria-label="Heuristic extraction notice">
          <InfoIcon size={15} />
          <p>
            <strong>Structured locally.</strong> Rule-based extraction creates the study outline. Edit the review
            notes before export; your full source is preserved.
          </p>
        </div>
      )}

      {clipboardNotice && (
        <div className="clipboard-toast" role="status" aria-live="polite">
          <CheckIcon size={14} />
          <span>{clipboardNotice}</span>
        </div>
      )}

      <div className={`textarea-container ${rawText.length === 0 && !isEditingReview ? 'is-empty' : ''}`}>
        {!isEditingReview ? (
          <>
            <label htmlFor="markdown-editor" className="sr-only">
              Source Markdown and text input
            </label>
            <textarea
              id="markdown-editor"
              className="markdown-textarea"
              rows={16}
              placeholder="Paste or type your lecture notes, reading, or AI response here..."
              value={rawText}
              onChange={(e) => onTextChange(e.target.value)}
              spellCheck={false}
            />
            <div className="editor-empty-hint" aria-hidden="true">
              <span>Markdown, tables, math, and Bengali are welcome.</span>
              <span className="editor-key-hint">Ctrl V</span>
            </div>
          </>
        ) : (
          <>
            <label htmlFor="review-editor" className="sr-only">
              Editable Study Notes Markdown Review
            </label>
            <textarea
              id="review-editor"
              className="markdown-textarea review-textarea"
              rows={16}
              placeholder="Study notes markdown will appear here for review and editing..."
              value={notesText}
              onChange={(e) => onNotesTextChange(e.target.value)}
              spellCheck={false}
            />
          </>
        )}
      </div>

      <div className="workspace-footer">
        <div className="metrics-bar">
          {!isEditingReview ? (
            <>
              <span>Lines: {normalizationResult.stats.lineCount}</span>
              <span>Words: {normalizationResult.stats.wordCount}</span>
              <span>Chars: {normalizationResult.stats.characterCount}</span>
            </>
          ) : (
            <>
              <span>Mode: Editable Markdown</span>
              <span>{isNotesCustomEdited ? 'Status: Edited' : 'Status: Generated'}</span>
            </>
          )}
        </div>

        {!isEditingReview && (
          <div className="cleanup-control">
            {(normalizationResult.stats.copyButtonsRemoved > 0 ||
              normalizationResult.stats.modelHeadersRemoved > 0) && (
              <span
                className="cleanup-badge"
                title="Artifacts cleaned without modifying body text"
              >
                {normalizationResult.stats.copyButtonsRemoved + normalizationResult.stats.modelHeadersRemoved}{' '}
                cleaned
              </span>
            )}
            <label className="toggle-label" title="Conservatively strip isolated copy buttons and conversational headers">
              <input
                type="checkbox"
                checked={autoNormalize}
                onChange={(e) => onToggleNormalize(e.target.checked)}
              />
              <span className="toggle-track" aria-hidden="true">
                <span className="toggle-thumb" />
              </span>
              <span>Clean AI copy artifacts</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
