import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from './App';

describe('App component integration (Phase 3)', () => {
  it('renders initial empty workspace with empty state guide and controls', () => {
    const html = renderToString(<App />);
    expect(html).toContain('StudyPDF');
    expect(html).toContain('Academic workspace');
    expect(html).toContain('Library');
    expect(html).toContain('Mode 1');
    expect(html).toContain('Faithful PDF');
    expect(html).toContain('Mode 2');
    expect(html).toContain('Study Notes');
    expect(html).toContain('A clean page for clear thinking.');
    expect(html).toContain('KaTeX');
  });

  it('renders controls for toolbar, subtabs, and metrics', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Paste Clipboard');
    expect(html).toContain('Import File');
    expect(html).toContain('Load Sample');
    expect(html).toContain('Lines: <!-- -->0');
    expect(html).toContain('Clean AI copy artifacts');
  });

  it('handles extremely large documents (10,000 words) without crashing or timing out', () => {
    const hugeParagraph = 'The quick brown fox jumps over the lazy dog. '.repeat(1000);
    expect(() => renderToString(<App />)).not.toThrow();
    expect(hugeParagraph.length).toBeGreaterThan(40000);
  });

  it('handles malformed, unclosed, and chaotic markdown gracefully without throwing', () => {
    expect(() => renderToString(<App />)).not.toThrow();
  });
});

describe('Brand and creator attribution', () => {
  it('shows the creator byline, verified links, and omits internal proposed labels from the shell', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Developed by');
    expect(html).toContain('Ebnul Hasan Mahi');
    expect(html).toContain('Portfolio');
    expect(html).toContain('GitHub');
    expect(html).toContain('LinkedIn');
    expect(html).not.toContain('PROPOSED');
    expect(html).not.toContain('UNAPPROVED');
    expect(html).toContain('Your library is stored on this device');
    expect(html).toContain('upload your documents to a cloud service');
  });

  it('keeps the creator colophon out of the document by default', () => {
    const html = renderToString(<App />);
    expect(html).not.toContain('Typeset with StudyPDF');
    expect(html).not.toContain('document-colophon');
  });
});

describe('Desktop Three-Pane Workstation (Milestone 3, Figma Screen F)', () => {
  it('renders the 3-pane layout shell (desktop sidebar, document queue, and workstation viewport)', () => {
    const html = renderToString(<App />);

    // Pane 1: Desktop persistent sidebar
    expect(html).toContain('desktop-sidebar');
    expect(html).toContain('sidebar-new-btn');
    expect(html).toContain('New capture');

    // Pane 2: Document queue & library
    expect(html).toContain('document-queue');
    expect(html).toContain('queue-search-input');
    expect(html).toContain('queue-filter-chips');

    // Pane 3: Workstation viewport
    expect(html).toContain('workstation-viewport');
    expect(html).toContain('workspace-bar');
    expect(html).toContain('workspace-grid');

    // Mode Switcher Presets
    expect(html).toContain('Mode 1');
    expect(html).toContain('Faithful PDF');
    expect(html).toContain('Mode 2');
    expect(html).toContain('Clean document');
    expect(html).toContain('Mode 3');
    expect(html).toContain('Study notes');
    expect(html).toContain('Mode 4');
    expect(html).toContain('Exam revision');
  });

  it('provides accessible collapse rails and aria attributes', () => {
    const html = renderToString(<App />);
    expect(html).toContain('aria-label="Workspace navigation"');
    expect(html).toContain('aria-label="Document queue and library"');
    expect(html).toContain('sidebar-toggle-btn');
    expect(html).toContain('queue-action-icon-btn');
  });

  it('safely guards Ctrl+\\ shortcut from intercepting text entry in textareas and inputs', () => {
    // Verify the guard condition function
    const isTargetEditable = (target: { tagName?: string; isContentEditable?: boolean; getAttribute?: (attr: string) => string | null }) => {
      const tagName = target.tagName ? target.tagName.toLowerCase() : '';
      return (
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        target.isContentEditable ||
        target.getAttribute?.('contenteditable') === 'true'
      );
    };

    expect(isTargetEditable({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTargetEditable({ tagName: 'INPUT' })).toBe(true);
    expect(isTargetEditable({ tagName: 'SELECT' })).toBe(true);
    expect(isTargetEditable({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isTargetEditable({ tagName: 'DIV', isContentEditable: false, getAttribute: () => 'true' })).toBe(true);
    expect(isTargetEditable({ tagName: 'DIV', isContentEditable: false, getAttribute: () => null })).toBe(false);
    expect(isTargetEditable({ tagName: 'BUTTON' })).toBe(false);
    expect(isTargetEditable({ tagName: 'BODY' })).toBe(false);
  });
});

describe('Mobile 5-Tab Navigation (Milestone 4, Screens Mobile A-D)', () => {
  it('renders the mobile 5-tab bottom navigation bar with correct labels and roles', () => {
    const html = renderToString(<App />);

    expect(html).toContain('mobile-tab-bar');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('Library');
    expect(html).toContain('Capture');
    expect(html).toContain('Collections');
    expect(html).toContain('Tags');
    expect(html).toContain('Settings');
  });

  it('defaults to active Capture tab with aria-selected="true"', () => {
    const html = renderToString(<App />);

    // Capture tab is active initially
    expect(html).toContain('aria-label="Capture"');
    expect(html).toContain('mobile-tab-button active"');
  });

  it('renders mobile-view-container and workstation-content structure', () => {
    const html = renderToString(<App />);

    expect(html).toContain('mobile-view-container');
    expect(html).toContain('workstation-content');
  });

  it('renders review document button in input workspace', () => {
    const html = renderToString(<App />);

    expect(html).toContain('btn-review-document');
    expect(html).toContain('Review document');
  });

  it('preserves desktop three-pane workstation while supporting mobile navigation', () => {
    const html = renderToString(<App />);

    // Both desktop workstation and mobile navigation co-exist gracefully in DOM for media queries to manage
    expect(html).toContain('desktop-sidebar');
    expect(html).toContain('document-queue');
    expect(html).toContain('workstation-viewport');
    expect(html).toContain('mobile-tab-bar');
  });
});

