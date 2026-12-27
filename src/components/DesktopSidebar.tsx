import React from 'react';
import BrandMark from './BrandMark';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FolderIcon,
  InfoIcon,
  LibraryIcon,
  LockIcon,
  MoonIcon,
  PanelLeftIcon,
  PlusIcon,
  SettingsIcon,
  SunIcon,
  TagIcon,
  TrashIcon,
} from './Icons';

export type DesktopNavSection = 'library' | 'collections' | 'tags' | 'trash';

export interface DesktopSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onNewCapture: () => void;
  documentCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAbout: () => void;
  onOpenSettings?: () => void;
  activeNav?: DesktopNavSection;
  onSelectNav?: (nav: DesktopNavSection) => void;
  collectionsCount?: number;
  tagsCount?: number;
  trashCount?: number;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  onNewCapture,
  documentCount,
  theme,
  onToggleTheme,
  onOpenAbout,
  onOpenSettings,
  activeNav = 'library',
  onSelectNav,
  collectionsCount = 0,
  tagsCount = 0,
  trashCount = 0,
}) => {
  return (
    <aside
      className={`desktop-sidebar ${isCollapsed ? 'collapsed' : ''}`}
      aria-label="Workspace navigation"
      aria-expanded={!isCollapsed}
    >
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark">
            <BrandMark size={28} />
          </div>
          {!isCollapsed && (
            <div className="sidebar-brand-copy">
              <span className="sidebar-brand-title">StudyPDF</span>
              <span className="sidebar-brand-badge">Desktop</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sidebar-toggle-btn"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar (Ctrl+\\)' : 'Collapse sidebar (Ctrl+\\)'}
          title={isCollapsed ? 'Expand sidebar (Ctrl+\\)' : 'Collapse sidebar (Ctrl+\\)'}
        >
          {isCollapsed ? <ChevronRightIcon size={15} /> : <ChevronLeftIcon size={15} />}
        </button>
      </div>

      <div className="sidebar-action-wrap">
        <button
          type="button"
          className="sidebar-new-btn"
          onClick={onNewCapture}
          title="Start a new capture draft"
        >
          <PlusIcon size={16} />
          {!isCollapsed && <span>New capture</span>}
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="Main sidebar navigation">
        <div className="sidebar-nav-group">
          {!isCollapsed && <span className="sidebar-nav-heading">Workspace</span>}
          <button
            type="button"
            className={`sidebar-nav-item ${activeNav === 'library' ? 'active' : ''}`}
            aria-current={activeNav === 'library' ? 'page' : undefined}
            onClick={() => onSelectNav?.('library')}
            title="Active document library"
          >
            <LibraryIcon size={17} />
            {!isCollapsed && (
              <>
                <span className="sidebar-nav-label">Library</span>
                {documentCount > 0 && <span className="sidebar-nav-count">{documentCount}</span>}
              </>
            )}
          </button>

          <button
            type="button"
            className={`sidebar-nav-item ${activeNav === 'collections' ? 'active' : ''}`}
            aria-current={activeNav === 'collections' ? 'page' : undefined}
            onClick={() => onSelectNav?.('collections')}
            title="Organized collections"
          >
            <FolderIcon size={17} />
            {!isCollapsed && (
              <>
                <span className="sidebar-nav-label">Collections</span>
                {collectionsCount > 0 && <span className="sidebar-nav-count">{collectionsCount}</span>}
              </>
            )}
          </button>

          <button
            type="button"
            className={`sidebar-nav-item ${activeNav === 'tags' ? 'active' : ''}`}
            aria-current={activeNav === 'tags' ? 'page' : undefined}
            onClick={() => onSelectNav?.('tags')}
            title="Topic tags and taxonomy"
          >
            <TagIcon size={17} />
            {!isCollapsed && (
              <>
                <span className="sidebar-nav-label">Tags</span>
                {tagsCount > 0 && <span className="sidebar-nav-count">{tagsCount}</span>}
              </>
            )}
          </button>

          <button
            type="button"
            className={`sidebar-nav-item ${activeNav === 'trash' ? 'active' : ''}`}
            aria-current={activeNav === 'trash' ? 'page' : undefined}
            onClick={() => onSelectNav?.('trash')}
            title="Archived & trashed notes"
          >
            <TrashIcon size={17} />
            {!isCollapsed && (
              <>
                <span className="sidebar-nav-label">Trash</span>
                {trashCount > 0 && <span className="sidebar-nav-count trash-badge">{trashCount}</span>}
              </>
            )}
          </button>
        </div>
      </nav>

      <div className="sidebar-footer">
        {!isCollapsed && (
          <div className="sidebar-privacy-card">
            <LockIcon size={13} />
            <div className="sidebar-privacy-text">
              <span className="sidebar-privacy-title">Local-first</span>
              <span className="sidebar-privacy-sub">On-device session</span>
            </div>
          </div>
        )}

        <div className="sidebar-footer-actions">
          <button
            type="button"
            className="sidebar-icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
          </button>

          {onOpenSettings && (
            <button
              type="button"
              className="sidebar-icon-btn"
              onClick={onOpenSettings}
              aria-label="StudyPDF Settings & Diagnostics"
              title="Settings & Diagnostics"
            >
              <SettingsIcon size={16} />
            </button>
          )}

          <button
            type="button"
            className="sidebar-icon-btn"
            onClick={onOpenAbout}
            aria-label="About StudyPDF"
            title="About StudyPDF"
          >
            <InfoIcon size={16} />
          </button>

          <button
            type="button"
            className="sidebar-icon-btn shortcut-indicator"
            onClick={onToggleCollapse}
            aria-label="Toggle sidebar shortcut: Ctrl+\\"
            title="Toggle sidebar shortcut (Ctrl+\\)"
          >
            <PanelLeftIcon size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};
