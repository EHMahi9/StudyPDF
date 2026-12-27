import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { DesktopSidebar } from './DesktopSidebar';

describe('DesktopSidebar Component (Milestone 3, Figma Screen F)', () => {
  it('renders expanded state with brand lockup, new capture button, library nav, and privacy card', () => {
    const html = renderToString(
      <DesktopSidebar
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
        documentCount={5}
        theme="light"
        onToggleTheme={vi.fn()}
        onOpenAbout={vi.fn()}
      />
    );

    expect(html).toContain('desktop-sidebar');
    expect(html).not.toContain('desktop-sidebar collapsed');
    expect(html).toContain('StudyPDF');
    expect(html).toContain('Desktop');
    expect(html).toContain('New capture');
    expect(html).toContain('Library');
    expect(html).toContain('5');
    expect(html).toContain('Local-first');
    expect(html).toContain('On-device session');
    expect(html).toContain('aria-expanded="true"');
  });

  it('renders collapsed state with aria-expanded="false" and collapsed class', () => {
    const html = renderToString(
      <DesktopSidebar
        isCollapsed={true}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
        documentCount={3}
        theme="dark"
        onToggleTheme={vi.fn()}
        onOpenAbout={vi.fn()}
      />
    );

    expect(html).toContain('desktop-sidebar collapsed');
    expect(html).toContain('aria-expanded="false"');
    // In collapsed mode, textual brand labels are hidden
    expect(html).not.toContain('sidebar-brand-title');
    expect(html).not.toContain('Local-first');
  });

  it('renders all 4 workspace navigation items with counts and highlights activeNav (Milestone 5)', () => {
    const html = renderToString(
      <DesktopSidebar
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
        documentCount={12}
        theme="light"
        onToggleTheme={vi.fn()}
        onOpenAbout={vi.fn()}
        activeNav="trash"
        collectionsCount={4}
        tagsCount={9}
        trashCount={3}
      />
    );

    expect(html).toContain('Library');
    expect(html).toContain('12');
    expect(html).toContain('Collections');
    expect(html).toContain('4');
    expect(html).toContain('Tags');
    expect(html).toContain('9');
    expect(html).toContain('Trash');
    expect(html).toContain('3');
    // Trash button has active class and aria-current="page"
    expect(html).toMatch(/sidebar-nav-item active[^"]*"[^>]*aria-current="page"[^>]*title="Archived &amp; trashed notes"/);
  });

  it('renders Settings icon button when onOpenSettings is provided (Milestone 6)', () => {
    const html = renderToString(
      <DesktopSidebar
        isCollapsed={false}
        onToggleCollapse={vi.fn()}
        onNewCapture={vi.fn()}
        documentCount={3}
        theme="light"
        onToggleTheme={vi.fn()}
        onOpenAbout={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    expect(html).toContain('aria-label="StudyPDF Settings &amp; Diagnostics"');
    expect(html).toContain('title="Settings &amp; Diagnostics"');
  });
});
