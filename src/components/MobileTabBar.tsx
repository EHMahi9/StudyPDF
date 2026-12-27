import React from 'react';
import {
  FolderIcon,
  LibraryIcon,
  PlusIcon,
  SettingsIcon,
  TagIcon,
} from './Icons';

export type MobileTabId = 'library' | 'capture' | 'collections' | 'tags' | 'settings';

export interface MobileTabBarProps {
  activeTab: MobileTabId;
  onSelectTab: (tab: MobileTabId) => void;
  documentCount?: number;
}

interface TabDefinition {
  id: MobileTabId;
  label: string;
  icon: React.FC<{ size?: number }>;
}

const TABS: TabDefinition[] = [
  { id: 'library', label: 'Library', icon: LibraryIcon },
  { id: 'capture', label: 'Capture', icon: PlusIcon },
  { id: 'collections', label: 'Collections', icon: FolderIcon },
  { id: 'tags', label: 'Tags', icon: TagIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeTab,
  onSelectTab,
  documentCount = 0,
}) => {
  return (
    <nav className="mobile-tab-bar" aria-label="Mobile primary navigation">
      <div className="mobile-tab-bar-inner" role="tablist" aria-label="Main Views">
        {TABS.map((tab) => {
          const IconComponent = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={tab.label}
              className={`mobile-tab-button ${isActive ? 'active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              <span className="mobile-tab-icon-wrapper">
                <IconComponent size={20} />
                {tab.id === 'library' && documentCount > 0 && (
                  <span className="mobile-tab-badge" aria-label={`${documentCount} documents`}>
                    {documentCount > 99 ? '99+' : documentCount}
                  </span>
                )}
              </span>
              <span className="mobile-tab-label">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
