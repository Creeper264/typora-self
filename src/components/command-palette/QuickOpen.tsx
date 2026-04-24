import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { File, Clock, FolderOpen, X } from 'lucide-react';
import { useFileStore } from '../../stores/fileStore';
import { useUIStore } from '../../stores/uiStore';
import * as bridge from '../../lib/tauri-bridge';

interface QuickOpenItem {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  type: 'recent' | 'tab' | 'file';
  path: string;
}

// Fuzzy match scoring
function fuzzyMatch(query: string, text: string): { matches: boolean; score: number } {
  const q = query.toLowerCase();
  const t = text.toLowerCase();

  // Exact substring match gets highest score
  const idx = t.indexOf(q);
  if (idx >= 0) {
    return { matches: true, score: 1000 - idx };
  }

  // Character-by-character fuzzy match
  let qi = 0;
  let score = 0;
  let lastMatchIdx = -1;

  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      // Bonus for consecutive matches
      score += lastMatchIdx === ti - 1 ? 10 : 1;
      // Bonus for matching at word boundaries
      if (ti === 0 || t[ti - 1] === ' ' || t[ti - 1] === '-' || t[ti - 1] === '_') {
        score += 5;
      }
      lastMatchIdx = ti;
      qi++;
    }
  }

  return { matches: qi === q.length, score };
}

interface QuickOpenProps {
  onClose: () => void;
  onOpenFile?: (path: string) => void;
}

export function QuickOpen({ onClose, onOpenFile }: QuickOpenProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [workspaceFiles, setWorkspaceFiles] = useState<QuickOpenItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { openTabs, recentFiles } = useFileStore();
  const showQuickOpen = useUIStore((s) => s.showQuickOpen);

  // Build items from tabs and recent files
  const tabItems: QuickOpenItem[] = useMemo(
    () =>
      openTabs.map((tab) => ({
        id: `tab-${tab.id}`,
        label: tab.fileName,
        description: tab.filePath || t('quickOpen.untitled', 'Untitled'),
        icon: <File size={14} />,
        type: 'tab' as const,
        path: tab.filePath || '',
      })),
    [openTabs, t]
  );

  const recentItems: QuickOpenItem[] = useMemo(
    () =>
      recentFiles.map((file) => ({
        id: `recent-${file.path}`,
        label: file.name,
        description: file.path,
        icon: <Clock size={14} />,
        type: 'recent' as const,
        path: file.path,
      })),
    [recentFiles]
  );

  // All items (tabs first, then recent, then workspace files)
  const allItems = useMemo(
    () => [...tabItems, ...recentItems, ...workspaceFiles],
    [tabItems, recentItems, workspaceFiles]
  )

  // Filter and sort items by fuzzy score
  const filteredItems = useMemo(() => {
    if (!query.trim()) return allItems;

    const scored = allItems
      .map((item) => {
        const { matches, score } = fuzzyMatch(query, item.label + ' ' + item.description);
        return { item, matches, score };
      })
      .filter((s) => s.matches)
      .sort((a, b) => b.score - a.score)
      .map((s) => s.item);

    return scored;
  }, [query, allItems]);

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Load workspace files when query starts
  useEffect(() => {
    if (!query.trim()) {
      setWorkspaceFiles([]);
      return;
    }

    // For now, we only search recent + tabs.
    // Workspace file search requires a workspace directory which isn't set up yet.
    // This can be enhanced later when file-mgmt-dev adds workspace support.
  }, [query]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, filteredItems.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredItems[selectedIndex]) {
            handleSelect(filteredItems[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    },
    [filteredItems, selectedIndex, onClose]
  );

  // Scroll selected item into view
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl) return;
    const selected = listEl.children[selectedIndex] as HTMLElement;
    if (selected) {
      selected.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleSelect = useCallback(
    async (item: QuickOpenItem) => {
      if (item.type === 'tab') {
        // Switch to existing tab
        const tab = openTabs.find((t) => `tab-${t.id}` === item.id);
        if (tab) {
          useFileStore.getState().switchTab(tab.id);
        }
      } else if (item.path) {
        // Open file
        try {
          const content = await bridge.readFile(item.path);
          onOpenFile?.(item.path);
          useFileStore.getState().openTab(item.path, content);
        } catch (err) {
          console.error('Failed to open file:', err);
        }
      }
      onClose();
    },
    [openTabs, onOpenFile, onClose]
  );

  // Close on backdrop click
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    },
    [onClose]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      onClick={handleBackdropClick}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30" />

      {/* Modal */}
      <div className="relative w-[560px] max-h-[400px] bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center px-3 py-2 border-b border-[var(--color-border)]">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('quickOpen.placeholder', 'Search files by name (type @ for recent)...')}
            className="flex-1 bg-transparent text-sm text-[var(--color-foreground)] placeholder:text-[var(--color-muted)] focus:outline-none"
            spellCheck={false}
          />
          {query && (
            <button
              className="p-1 text-[var(--color-muted)] hover:text-[var(--color-foreground)]"
              onClick={() => setQuery('')}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Results */}
        <div ref={listRef} className="overflow-y-auto flex-1 py-1">
          {filteredItems.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-sm text-[var(--color-muted)]">
              {query
                ? t('quickOpen.noResults', 'No matching files')
                : t('quickOpen.empty', 'Type to search files...')}
            </div>
          ) : (
            filteredItems.map((item, index) => (
              <div
                key={item.id}
                className={`flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors ${
                  index === selectedIndex
                    ? 'bg-[var(--color-accent)] bg-opacity-20'
                    : 'hover:bg-[var(--color-border)]'
                }`}
                onClick={() => handleSelect(item)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <span className="text-[var(--color-muted)]">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-[var(--color-foreground)] truncate">
                    {item.label}
                  </div>
                  <div className="text-xs text-[var(--color-muted)] truncate">
                    {item.description}
                  </div>
                </div>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded ${
                    item.type === 'tab'
                      ? 'bg-[var(--color-accent)] bg-opacity-10 text-[var(--color-accent)]'
                      : item.type === 'recent'
                        ? 'bg-[var(--color-border)] text-[var(--color-muted)]'
                        : 'bg-[var(--color-border)] text-[var(--color-muted)]'
                  }`}
                >
                  {item.type === 'tab'
                    ? t('quickOpen.openTab', 'Open')
                    : item.type === 'recent'
                      ? t('quickOpen.recent', 'Recent')
                      : t('quickOpen.file', 'File')}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-1.5 border-t border-[var(--color-border)] text-[10px] text-[var(--color-muted)] flex items-center gap-3">
          <span>
            <kbd className="px-1 border border-[var(--color-border)] rounded text-[9px]">↑↓</kbd>{' '}
            {t('quickOpen.navigate', 'navigate')}
          </span>
          <span>
            <kbd className="px-1 border border-[var(--color-border)] rounded text-[9px]">Enter</kbd>{' '}
            {t('quickOpen.open', 'open')}
          </span>
          <span>
            <kbd className="px-1 border border-[var(--color-border)] rounded text-[9px]">Esc</kbd>{' '}
            {t('quickOpen.close', 'close')}
          </span>
        </div>
      </div>
    </div>
  );
}
