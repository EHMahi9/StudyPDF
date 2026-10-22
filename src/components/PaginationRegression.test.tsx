import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ExportModal } from './ExportModal';
import { MarkdownPreview } from './MarkdownPreview';
import { formatPageNumber } from '../lib/pdfPagination';

describe('Pagination regression: preview footer', () => {
  it('does not render a stale hardcoded page number in unpaginated preview', () => {
    const html = renderToString(
      <MarkdownPreview htmlContent="<p>Hello</p>" hasInput selectedMode="faithful" />
    );

    expect(html).not.toContain('Page 1 of 1');
    expect(html).not.toContain('sheet-page-indicator');
  });

  it('guarantees single-page export formatPageNumber produces Page 1 of 1', () => {
    expect(formatPageNumber(1, 1)).toBe('Page 1 of 1');
  });

  it('retains the neutral product label exactly once', () => {
    const html = renderToString(
      <MarkdownPreview htmlContent="<p>Hello</p>" hasInput selectedMode="faithful" />
    );

    expect(html).toContain('StudyPDF • Client-side document');
    expect(html.match(/StudyPDF • Client-side document/g)).toHaveLength(1);
  });

  it('keeps creator attribution off by default and opt-in only', () => {
    const defaultHtml = renderToString(
      <MarkdownPreview htmlContent="<p>Hello</p>" hasInput selectedMode="faithful" />
    );
    const optedInHtml = renderToString(
      <MarkdownPreview
        htmlContent="<p>Hello</p>"
        hasInput
        selectedMode="faithful"
        includeColophon
      />
    );

    expect(defaultHtml).not.toContain('document-colophon');
    expect(defaultHtml).not.toContain('Developed by Ebnul Hasan Mahi');
    expect(optedInHtml).toContain('document-colophon');
    expect(optedInHtml).toContain('Developed by Ebnul Hasan Mahi');
  });
});

describe('Pagination regression: export-path copy', () => {
  it('does not claim automatic numbering on the browser-print path', () => {
    const html = renderToString(
      <ExportModal
        isOpen
        onClose={() => {}}
        documentTitle="Pagination Review"
        selectedMode="faithful"
        onSaveToHistory={async () => {}}
      />
    );

    expect(html).toContain('Browser print handles pagination itself.');
    expect(html).toContain('Page X of Y');
    expect(html).toContain('numbering is added only to Direct Image PDF.');
  });
});
