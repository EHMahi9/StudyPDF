import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MobileTabBar } from './MobileTabBar';

describe('MobileTabBar', () => {
  it('renders all five tabs with correct labels and accessible tab semantics', () => {
    const html = renderToString(
      <MobileTabBar
        activeTab="capture"
        onSelectTab={vi.fn()}
        documentCount={3}
      />
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('Library');
    expect(html).toContain('Capture');
    expect(html).toContain('Collections');
    expect(html).toContain('Tags');
    expect(html).toContain('Settings');
    expect(html).toContain('aria-label="Mobile primary navigation"');
  });

  it('correctly sets active state and badge count on active tab', () => {
    const html = renderToString(
      <MobileTabBar
        activeTab="library"
        onSelectTab={vi.fn()}
        documentCount={5}
      />
    );

    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('mobile-tab-button active');
    expect(html).toContain('mobile-tab-badge');
    expect(html).toContain('5 documents');
  });

  it('sets inactive aria-selected="false" for non-active tabs', () => {
    const html = renderToString(
      <MobileTabBar
        activeTab="tags"
        onSelectTab={vi.fn()}
        documentCount={0}
      />
    );

    expect(html).toContain('aria-selected="false"');
  });
});
