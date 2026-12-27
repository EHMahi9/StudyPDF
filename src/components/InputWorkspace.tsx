import React, { useMemo, useRef, useState } from 'react';
import { isLinkOnlyCapture, type NormalizationResult } from '../lib/normalizer';
import { SAMPLE_CHATGPT_RESPONSE } from '../lib/sample';
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckIcon,
  ClipboardIcon,
  FileTextIcon,
  FolderIcon,
  PenIcon,
  ResetIcon,
  SparkIcon,
  TagIcon,
  UploadIcon,
  InfoIcon,
} from './Icons';

export type FormatPreset = 'faithful' | 'clean-doc' | 'notes' | 'exam-revision';

interface InputWorkspaceProps {
  rawText: string;
  onTextChange: (newText: string) => void;
  normalizationResult: NormalizationResult;
  autoNormalize: boolean;
  onToggleNormalize: (enabled: boolean) => void;
  selectedMode: FormatPreset;
  onSelectMode?: (mode: FormatPreset) => void;
  notesText: string;
  onNotesTextChange: (text: string) => void;
  isNotesCustomEdited: boolean;
  onResetNotes: () => void;
  activeEditorTab: 'source' | 'review';
  onSelectEditorTab: (tab: 'source' | 'review') => void;
  onReviewDocument?: () => void;
  notesStats?: {
    takeawaysCount: number;
    definitionsCount: number;
    calloutsCount: number;
    checklistCount: number;
  };
  collections?: Array<{ id: string; name: string; color?: string }>;
  selectedCollectionId?: string | null;
  onSelectCollection?: (id: string | null) => void;
  tags?: string[];
  onAddTag?: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
}

const FORMAT_PRESETS: Array<{
  id: FormatPreset;
  label: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'faithful',
    label: 'Faithful',
    badge: 'Verbatim',
    description: 'Preserve exact source wording and structure verbatim.',
  },
  {
    id: 'clean-doc',
    label: 'Clean document',
    badge: 'Cleaned',
    description: 'Strips conversational AI filler and copy button artifacts.',
  },
  {
    id: 'notes',
    label: 'Study notes',
    badge: 'Outline',
    description: 'Structured outline with takeaways, glossary & checklist.',
  },
  {
    id: 'exam-revision',
    label: 'Exam revision',
    badge: 'High-yield',
    description: 'Front-loaded checklists, quick formula sheet & Q&A flashcards.',
  },
];

export const InputWorkspace: React.FC<InputWorkspaceProps> = ({
  rawText,
  onTextChange,
  normalizationResult,
  autoNormalize,
  onToggleNormalize,
  selectedMode,
  onSelectMode,
  notesText,
  onNotesTextChange,
  isNotesCustomEdited,
  onResetNotes,
  activeEditorTab,
  onSelectEditorTab,
  onReviewDocument,
  notesStats,
  collections,
  selectedCollectionId,
  onSelectCollection,
  tags = [],
  onAddTag,
  onRemoveTag,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);
  const [newTagInput, setNewTagInput] = useState<string>('');

  const isLinkOnly = useMemo(() => isLinkOnlyCapture(rawText), [rawText]);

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

  const isEditingReview =
    (selectedMode === 'notes' || selectedMode === 'exam-revision') && activeEditorTab === 'review';

  return (
    <div className="input-workspace" onDragOver={handleDragOver} onDrop={handleDrop}>
      <div className="workspace-toolbar">
        <div className="panel-heading">
          <span className="panel-heading-icon" aria-hidden="true">
            {isEditingReview ? <PenIcon size={17} /> : <FileTextIcon size={17} />}
          </span>
          <div className="panel-heading-copy">
            <span className="panel-title">
              {isEditingReview
                ? selectedMode === 'exam-revision'
                  ? 'Review exam sheet'
                  : 'Review notes'
                : 'Source material'}
            </span>
            <span className="panel-subtitle">
              {isEditingReview
                ? 'Shape the generated outline'
                : 'Capture a lecture, reading, or AI answer'}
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

      {(onSelectCollection || onAddTag || (tags && tags.length > 0)) && (
        <div className="workspace-metadata-bar" aria-label="Document organization">
          {onSelectCollection && (
            <div className="meta-collection-group">
              <FolderIcon size={14} className="meta-icon" />
              <label htmlFor="meta-collection-select" className="sr-only">
                Collection
              </label>
              <select
                id="meta-collection-select"
                className="meta-collection-select"
                value={selectedCollectionId || ''}
                onChange={(e) => onSelectCollection(e.target.value || null)}
                aria-label="Assign to collection"
              >
                <option value="">No Collection</option>
                {collections?.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(onAddTag || (tags && tags.length > 0)) && (
            <div className="meta-tags-group">
              <TagIcon size={14} className="meta-icon" />
              <div className="meta-tag-chips">
                {tags.map((t) => (
                  <span key={t} className="meta-tag-chip">
                    #{t}
                    {onRemoveTag && (
                      <button
                        type="button"
                        className="meta-tag-remove-btn"
                        onClick={() => onRemoveTag(t)}
                        aria-label={`Remove tag ${t}`}
                        title={`Remove #${t}`}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                {onAddTag && (
                  <input
                    type="text"
                    className="meta-tag-input"
                    placeholder="Add #tag..."
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        const clean = newTagInput.replace(/^#/, '').trim();
                        if (clean) {
                          onAddTag(clean);
                          setNewTagInput('');
                        }
                      }
                    }}
                    aria-label="Add tag"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {onSelectMode && !isEditingReview && (
        <div className="format-presets-container" role="radiogroup" aria-label="Format preset selection">
          <div className="format-presets-grid">
            {FORMAT_PRESETS.map((preset) => {
              const isSelected = selectedMode === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`format-card ${isSelected ? 'active' : ''}`}
                  onClick={() => onSelectMode(preset.id)}
                >
                  <div className="format-card-header">
                    <span className="format-card-title">{preset.label}</span>
                    <span className="format-card-badge">{preset.badge}</span>
                  </div>
                  <span className="format-card-desc">{preset.description}</span>
                </button>
              );
            })}
          </div>

          {onReviewDocument && (
            <div className="mobile-review-action">
              <button
                type="button"
                className="btn-review-document"
                onClick={onReviewDocument}
                disabled={rawText.trim().length === 0}
                aria-label="Review document in preview"
                title={rawText.trim().length === 0 ? 'Enter or paste text first' : 'Review formatted document in preview'}
              >
                <span>Review document</span>
                <ArrowRightIcon size={15} />
              </button>
            </div>
          )}
        </div>
      )}

      {isLinkOnly && !isEditingReview && (
        <div className="link-only-warning-banner" role="alert" aria-live="polite">
          <div className="link-warning-icon" aria-hidden="true">
            <AlertTriangleIcon size={18} />
          </div>
          <div className="link-warning-content">
            <div className="link-warning-title">
              Link only — the original answer text was not received.
            </div>
            <p className="link-warning-copy">
              You pasted a web link instead of the conversation text. StudyPDF formats text and markdown directly on your device — please copy and paste the full response text from your AI chat to generate a study document.
            </p>
          </div>
        </div>
      )}

      {(selectedMode === 'notes' || selectedMode === 'exam-revision') && (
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
            <span>Review {selectedMode === 'exam-revision' ? 'exam sheet' : 'notes'}</span>
            {isNotesCustomEdited && <span className="edited-dot" title="Custom edited" />}
          </button>
        </div>
      )}

      {(selectedMode === 'notes' || selectedMode === 'exam-revision') && (
        <div className="heuristic-notice-banner" role="region" aria-label="Heuristic extraction notice">
          <InfoIcon size={15} />
          <p>
            {selectedMode === 'exam-revision' ? (
              <>
                <strong>High-yield exam sheet.</strong> Front-loads checklists, formulas, and Q&A flashcards. Edit
                the review sheet before export; your full source is preserved.
              </>
            ) : (
              <>
                <strong>Structured locally.</strong> Rule-based extraction creates the study outline. Edit the review
                notes before export; your full source is preserved.
              </>
            )}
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
