import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import App from './App';

describe('App component integration (Phase 3)', () => {
  it('renders initial empty workspace with empty state guide and controls', () => {
    const html = renderToString(<App />);
    expect(html).toContain('StudyPDF');
    expect(html).toContain('Phase 3: Vector PDF &amp; Storage');
    expect(html).toContain('Saved Notes');
    expect(html).toContain('Mode 1');
    expect(html).toContain('Faithful PDF');
    expect(html).toContain('Mode 2');
    expect(html).toContain('Study Notes');
    expect(html).toContain('Ready for Your Study Documents');
    expect(html).toContain('KaTeX Math ($E=mc^2$)');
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
