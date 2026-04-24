import { useTranslation } from 'react-i18next';
import { useUIStore } from '../../stores/uiStore';
import { FileExplorer } from '../file-explorer/FileExplorer';
import { OutlineView } from '../outline/OutlineView';
import type { HeadingItem } from '../../types/editor';

interface SidebarProps {
  headings?: HeadingItem[];
  activeHeadingId?: string | null;
  onHeadingClick?: (heading: HeadingItem) => void;
}

export function Sidebar({ headings, activeHeadingId, onHeadingClick }: SidebarProps) {
  const { t } = useTranslation();
  const { sidebarTab, setSidebarTab, sidebarWidth } = useUIStore();

  return (
    <div
      className="h-full flex flex-col border-r border-[var(--color-border)] bg-[var(--color-background)] select-none"
      style={{ width: sidebarWidth }}
    >
      {/* Tab switcher */}
      <div className="flex border-b border-[var(--color-border)]">
        <button
          className={`flex-1 py-1.5 text-xs font-medium transition-colors ${
            sidebarTab === 'files'
              ? 'text-[var(--color-foreground)] border-b-2 border-b-[var(--color-accent)]'
              : 'text-[var(--color-muted)] hover:text-[var(--color-foreground)]'
          }`}
          onClick={() => setSidebarTab('files')}
        >
          {t('fileExplorer.title')}
        </button>
        <button
          className={`flex-1 py-1.5 text-xs font-medium transition-colors ${
            sidebarTab === 'outline'
              ? 'text-[var(--color-foreground)] border-b-2 border-b-[var(--color-accent)]'
              : 'text-[var(--color-muted)] hover:text-[var(--color-foreground)]'
          }`}
          onClick={() => setSidebarTab('outline')}
        >
          {t('outline.title')}
        </button>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        {sidebarTab === 'files' ? (
          <FileExplorer />
        ) : (
          <OutlineView
            headings={headings}
            activeHeadingId={activeHeadingId}
            onHeadingClick={onHeadingClick}
          />
        )}
      </div>
    </div>
  );
}
