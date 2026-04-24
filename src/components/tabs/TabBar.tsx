import { useFileStore } from '../../stores/fileStore';
import { X, FileText } from 'lucide-react';

export function TabBar() {
  const { openTabs, activeTabId, switchTab, closeTab } = useFileStore();

  if (openTabs.length === 0) return null;

  return (
    <div className="flex items-center h-9 bg-[var(--color-background)] border-b border-[var(--color-border)] overflow-x-auto select-none">
      {openTabs.map((tab) => (
        <div
          key={tab.id}
          className={`group flex items-center gap-1.5 px-3 h-full cursor-pointer border-r border-[var(--color-border)] min-w-[120px] max-w-[200px] text-sm transition-colors ${
            tab.id === activeTabId
              ? 'bg-[var(--editor-bg)] text-[var(--color-foreground)] border-b-2 border-b-[var(--color-accent)]'
              : 'text-[var(--color-muted)] hover:bg-[var(--editor-bg)]'
          }`}
          onClick={() => switchTab(tab.id)}
        >
          <FileText size={14} className="shrink-0" />
          <span className="truncate flex-1">
            {tab.fileName}
            {tab.isDirty && <span className="ml-1 text-[var(--color-accent)]">●</span>}
          </span>
          <button
            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-[var(--color-border)] transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
