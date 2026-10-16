import React, { useRef, useState } from 'react';
import type { NormalizationResult } from '../lib/normalizer';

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

const SAMPLE_CHATGPT_RESPONSE = `# Computer Science: Binary Search Algorithm

ChatGPT said:
Binary Search is an efficient algorithm for finding an item from a sorted list of items. It works by repeatedly dividing in half the portion of the list that could contain the item.

## 1. Complexity Comparison

| Algorithm | Best Time | Average Time | Worst Time | Space Complexity |
| :--- | :---: | :---: | :---: | ---: |
| Linear Search | O(1) | O(n) | O(n) | O(1) |
| Binary Search | O(1) | O(log n) | O(log n) | O(1) |

Mathematical Recurrence Relation:
$$T(n) = T\\left(\\frac{n}{2}\\right) + O(1)$$
Using Master Theorem: $a=1, b=2, f(n)=O(1) \\implies T(n) = \\Theta(\\log n)$.

## 2. Implementation Example

Copy code
\`\`\`python
def binary_search(arr, target):
    """
    Performs binary search on a sorted list.
    Returns index of target if found, else -1.
    """
    left = 0
    right = len(arr) - 1

    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1
\`\`\`

## 3. Key Concepts to Remember

> **Important Rule:** Binary search **requires** the collection to be sorted beforehand. If unsorted, the result is undefined.

- **Midpoint Calculation**: Avoid integer overflow using left + (right - left) // 2.
- **Time Complexity**: Halves search space each step, yielding O(log n).
- **Space Complexity**: O(1) auxiliary space for iterative implementation.

- [x] Initial array must be sorted in ascending order.
- [ ] Practice recursive implementation for exam revision.

## 4. দ্বিমুখী অনুসন্ধান (Bengali Summary)

বাইনারি সার্চ অ্যালগরিদম একটি সাজানো তালিকার মধ্যবিন্দু নির্ণয় করে দ্রুত লক্ষ্য উপাদান খুঁজে বের করে। প্রতি ধাপে অনুসন্ধানের পরিধি অর্ধেক হয়ে যায়, ফলে এর সময় জটিলতা $O(\\log n)$।
পরীক্ষা ও যুক্তবর্ণ: ক্ষমা, বিজ্ঞান, সত্ত্ব, অঙ্ক, কাণ্ড।`;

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
        setClipboardNotice('Clipboard API not supported. Please use Ctrl+V / Cmd+V.');
        setTimeout(() => setClipboardNotice(null), 4000);
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text) {
        onTextChange(text);
        setClipboardNotice('Text pasted from clipboard!');
        setTimeout(() => setClipboardNotice(null), 2500);
      } else {
        setClipboardNotice('Clipboard is empty.');
        setTimeout(() => setClipboardNotice(null), 2500);
      }
    } catch {
      setClipboardNotice('Clipboard permission denied. Please paste using Ctrl+V / Cmd+V.');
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
      {/* Workspace Sub-Tabs when in Study Notes mode */}
      {selectedMode === 'notes' && (
        <div className="workspace-subtabs" role="tablist" aria-label="Editor sub-views">
          <button
            type="button"
            role="tab"
            aria-selected={activeEditorTab === 'source'}
            className={`subtab-btn ${activeEditorTab === 'source' ? 'active' : ''}`}
            onClick={() => onSelectEditorTab('source')}
          >
            📥 1. Source Input
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeEditorTab === 'review'}
            className={`subtab-btn ${activeEditorTab === 'review' ? 'active' : ''}`}
            onClick={() => onSelectEditorTab('review')}
          >
            ✏️ 2. Editable Review Notes
            {isNotesCustomEdited && <span className="edited-dot" title="Custom edited" />}
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="workspace-toolbar">
        <div className="toolbar-left">
          {!isEditingReview ? (
            <>
              <button
                type="button"
                className="tool-btn primary"
                onClick={handlePasteClick}
                title="Paste text from system clipboard"
              >
                📋 Paste Clipboard
              </button>
              <button
                type="button"
                className="tool-btn"
                onClick={() => fileInputRef.current?.click()}
                title="Import a markdown or text file"
              >
                📂 Import File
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
                className="tool-btn"
                onClick={() => onTextChange(SAMPLE_CHATGPT_RESPONSE)}
                title="Load a rich example response with Bengali, Math, and Tables"
              >
                💡 Load Sample
              </button>
            </>
          ) : (
            <div className="review-toolbar-info">
              <span className="review-title-badge">Review &amp; Edit Pre-Export Notes</span>
              {notesStats && (
                <span className="review-stats-badge">
                  {notesStats.takeawaysCount} takeaways, {notesStats.definitionsCount} definitions
                </span>
              )}
            </div>
          )}
        </div>

        <div className="toolbar-right">
          {isEditingReview && isNotesCustomEdited && (
            <button
              type="button"
              className="tool-btn warning"
              onClick={onResetNotes}
              title="Discard custom edits and re-generate from source input"
            >
              ↺ Reset to Generated
            </button>
          )}

          {!isEditingReview && rawText.length > 0 && (
            <button
              type="button"
              className="tool-btn danger"
              onClick={() => onTextChange('')}
              title="Clear source input"
            >
              ✕ Clear
            </button>
          )}
        </div>
      </div>

      {clipboardNotice && (
        <div className="clipboard-toast" role="status" aria-live="polite">
          {clipboardNotice}
        </div>
      )}

      {/* Heuristic Notice Banner for Study Notes */}
      {selectedMode === 'notes' && (
        <div className="heuristic-notice-banner" role="region" aria-label="Heuristic extraction notice">
          <span className="notice-icon" aria-hidden="true">💡</span>
          <div className="notice-text">
            <strong>Rule-Based Study Notes Active:</strong> Extracted using deterministic client-side algorithms (no external AI). You can edit the text directly in the <strong>Editable Review Notes</strong> tab before export. Your original source is preserved intact.
          </div>
        </div>
      )}

      {/* Textarea container */}
      <div className="textarea-container">
        {!isEditingReview ? (
          <>
            <label htmlFor="markdown-editor" className="sr-only">
              Source Markdown and text input
            </label>
            <textarea
              id="markdown-editor"
              className="markdown-textarea"
              rows={16}
              placeholder="Paste or type your ChatGPT / AI response here... (Supports CommonMark, GFM tables, code blocks, KaTeX math $E=mc^2$, and Bengali script)"
              value={rawText}
              onChange={(e) => onTextChange(e.target.value)}
            />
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
              placeholder="Study Notes markdown will appear here for review and editing..."
              value={notesText}
              onChange={(e) => onNotesTextChange(e.target.value)}
            />
          </>
        )}
      </div>

      {/* Footer controls & metrics */}
      <div className="workspace-footer">
        <div className="metrics-bar">
          {!isEditingReview ? (
            <>
              <span className="metric-pill">Lines: {normalizationResult.stats.lineCount}</span>
              <span className="metric-pill">Words: {normalizationResult.stats.wordCount}</span>
              <span className="metric-pill">Chars: {normalizationResult.stats.characterCount}</span>
            </>
          ) : (
            <>
              <span className="metric-pill">Review Mode: Editable Markdown</span>
              <span className="metric-pill">
                {isNotesCustomEdited ? 'Status: Custom Edited' : 'Status: Generated from Source'}
              </span>
            </>
          )}
        </div>

        {!isEditingReview && (
          <div className="cleanup-control">
            <label className="toggle-label" title="Conservatively strip isolated 'Copy code' labels and conversational headers">
              <input
                type="checkbox"
                checked={autoNormalize}
                onChange={(e) => onToggleNormalize(e.target.checked)}
              />
              <span>Clean AI copy artifacts</span>
            </label>

            {(normalizationResult.stats.copyButtonsRemoved > 0 ||
              normalizationResult.stats.modelHeadersRemoved > 0) && (
              <span className="cleanup-badge" title="Artifacts cleaned without modifying body text">
                Cleaned: {normalizationResult.stats.copyButtonsRemoved} copy btn(s),{' '}
                {normalizationResult.stats.modelHeadersRemoved} header(s)
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
