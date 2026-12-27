import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { InputWorkspace } from './InputWorkspace';

const dummyNormalization = {
  text: '',
  stats: {
    lineCount: 0,
    wordCount: 0,
    characterCount: 0,
    copyButtonsRemoved: 0,
    modelHeadersRemoved: 0,
  },
};

describe('InputWorkspace Component (Milestone 2)', () => {
  it('renders all 4 format preset cards when onSelectMode is provided', () => {
    const handleSelectMode = vi.fn();

    const html = renderToString(
      <InputWorkspace
        rawText=""
        onTextChange={() => {}}
        normalizationResult={dummyNormalization}
        autoNormalize={true}
        onToggleNormalize={() => {}}
        selectedMode="faithful"
        onSelectMode={handleSelectMode}
        notesText=""
        onNotesTextChange={() => {}}
        isNotesCustomEdited={false}
        onResetNotes={() => {}}
        activeEditorTab="source"
        onSelectEditorTab={() => {}}
      />
    );

    expect(html).toContain('Faithful');
    expect(html).toContain('Clean document');
    expect(html).toContain('Study notes');
    expect(html).toContain('Exam revision');
    expect(html).toContain('format-presets-container');
    expect(html).toContain('format-presets-grid');
  });

  it('displays the DEC-004 link-only warning banner when input is solely a URL', () => {
    const linkOnlyText = 'https://chatgpt.com/share/67bc7d54-1234';

    const html = renderToString(
      <InputWorkspace
        rawText={linkOnlyText}
        onTextChange={() => {}}
        normalizationResult={{
          ...dummyNormalization,
          text: linkOnlyText,
          stats: { ...dummyNormalization.stats, characterCount: linkOnlyText.length },
        }}
        autoNormalize={true}
        onToggleNormalize={() => {}}
        selectedMode="faithful"
        notesText=""
        onNotesTextChange={() => {}}
        isNotesCustomEdited={false}
        onResetNotes={() => {}}
        activeEditorTab="source"
        onSelectEditorTab={() => {}}
      />
    );

    // Assert accessible alert banner with exact required copy is present
    expect(html).toContain('link-only-warning-banner');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Link only — the original answer text was not received.');
    expect(html).toContain('You pasted a web link instead of the conversation text.');

    // Verify textarea retains user input (non-destructive)
    expect(html).toContain(linkOnlyText);
  });

  it('does NOT display the link-only warning banner for normal prose or empty text', () => {
    const emptyHtml = renderToString(
      <InputWorkspace
        rawText=""
        onTextChange={() => {}}
        normalizationResult={dummyNormalization}
        autoNormalize={true}
        onToggleNormalize={() => {}}
        selectedMode="faithful"
        notesText=""
        onNotesTextChange={() => {}}
        isNotesCustomEdited={false}
        onResetNotes={() => {}}
        activeEditorTab="source"
        onSelectEditorTab={() => {}}
      />
    );

    expect(emptyHtml).not.toContain('link-only-warning-banner');
    expect(emptyHtml).not.toContain('Link only — the original answer text was not received.');

    const proseWithLinkHtml = renderToString(
      <InputWorkspace
        rawText="Check out the sorting algorithms reference at https://example.com"
        onTextChange={() => {}}
        normalizationResult={dummyNormalization}
        autoNormalize={true}
        onToggleNormalize={() => {}}
        selectedMode="faithful"
        notesText=""
        onNotesTextChange={() => {}}
        isNotesCustomEdited={false}
        onResetNotes={() => {}}
        activeEditorTab="source"
        onSelectEditorTab={() => {}}
      />
    );

    expect(proseWithLinkHtml).not.toContain('link-only-warning-banner');
  });

  it('renders subtabs and exam revision notice when exam-revision preset is active', () => {
    const html = renderToString(
      <InputWorkspace
        rawText="# Computer Science Notes"
        onTextChange={() => {}}
        normalizationResult={dummyNormalization}
        autoNormalize={true}
        onToggleNormalize={() => {}}
        selectedMode="exam-revision"
        notesText=""
        onNotesTextChange={() => {}}
        isNotesCustomEdited={false}
        onResetNotes={() => {}}
        activeEditorTab="source"
        onSelectEditorTab={() => {}}
      />
    );

    expect(html).toContain('Review');
    expect(html).toContain('exam sheet');
    expect(html).toContain('High-yield exam sheet');
  });

  it('renders accessible format preset cards with role="radio" and labels', () => {
    const handleSelectMode = vi.fn();
    const handleReviewDocument = vi.fn();

    const html = renderToString(
      <InputWorkspace
        rawText="Some study material"
        onTextChange={() => {}}
        normalizationResult={dummyNormalization}
        autoNormalize={true}
        onToggleNormalize={() => {}}
        selectedMode="notes"
        onSelectMode={handleSelectMode}
        notesText=""
        onNotesTextChange={() => {}}
        isNotesCustomEdited={false}
        onResetNotes={() => {}}
        activeEditorTab="source"
        onSelectEditorTab={() => {}}
        onReviewDocument={handleReviewDocument}
      />
    );

    // Verify all 4 preset radio roles and accessibility
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="Format preset selection"');
    expect(html).toContain('role="radio"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-checked="false"');

    // Verify review document action button
    expect(html).toContain('btn-review-document');
    expect(html).toContain('Review document');

    // Verify textarea container and empty hint
    expect(html).toContain('textarea-container');
    expect(html).toContain('markdown-textarea');
  });
});
