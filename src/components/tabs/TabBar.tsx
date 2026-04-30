import { useState, useRef, useCallback } from 'react';
import { useFileStore } from '../../stores/fileStore';
import { ChevronDown, FileDown, FileText, FolderOpen, Plus, Save, X } from 'lucide-react';

interface DragState {
  draggedId: string | null;
  dragOverId: string | null;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  tabId: string;
}

interface TabBarProps {
  onNewFile?: () => void;
  onOpenFolder?: () => void;
  onSave?: () => void;
  onExportHtml?: () => void;
  onExportPdf?: () => void;
}

export function TabBar({ onNewFile, onOpenFolder, onSave, onExportHtml, onExportPdf }: TabBarProps) {
  const { openTabs, activeTabId, switchTab, closeTab, closeOtherTabs, closeAllTabs } = useFileStore();
  const [dragState, setDragState] = useState<DragState>({ draggedId: null, dragOverId: null });
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, tabId: '' });
  const [showExportMenu, setShowExportMenu] = useState(false);
  const dragNodeRef = useRef<HTMLDivElement | null>(null);

  const hasCleanTabs = openTabs.some((tab) => !tab.isDirty);

  const handleDragStart = useCallback((e: React.DragEvent, tabId: string) => {
    setDragState({ draggedId: tabId, dragOverId: null });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tabId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, tabId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragState.draggedId && dragState.draggedId !== tabId) {
      setDragState((prev) => ({ ...prev, dragOverId: tabId }));
    }
  }, [dragState.draggedId]);

  const handleDragLeave = useCallback(() => {
    setDragState((prev) => ({ ...prev, dragOverId: null }));
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain');

    if (draggedId && draggedId !== targetId) {
      const newTabs = [...openTabs];
      const draggedIndex = newTabs.findIndex((tab) => tab.id === draggedId);
      const targetIndex = newTabs.findIndex((tab) => tab.id === targetId);

      if (draggedIndex !== -1 && targetIndex !== -1) {
        const [draggedTab] = newTabs.splice(draggedIndex, 1);
        newTabs.splice(targetIndex, 0, draggedTab);
        useFileStore.setState({ openTabs: newTabs });
      }
    }

    setDragState({ draggedId: null, dragOverId: null });
  }, [openTabs]);

  const handleDragEnd = useCallback(() => {
    setDragState({ draggedId: null, dragOverId: null });
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, tabId: string) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      tabId,
    });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, []);

  const closeMenus = useCallback(() => {
    closeContextMenu();
    setShowExportMenu(false);
  }, [closeContextMenu]);

  const handleCloseTab = useCallback(() => {
    closeTab(contextMenu.tabId);
    closeContextMenu();
  }, [contextMenu.tabId, closeTab, closeContextMenu]);

  const handleCloseOthers = useCallback(() => {
    closeOtherTabs(contextMenu.tabId);
    closeContextMenu();
  }, [contextMenu.tabId, closeOtherTabs, closeContextMenu]);

  const handleCloseAll = useCallback(() => {
    closeAllTabs();
    closeContextMenu();
  }, [closeAllTabs, closeContextMenu]);

  const handleCloseSaved = useCallback(() => {
    const cleanTabs = openTabs.filter((tab) => !tab.isDirty);
    cleanTabs.forEach((tab) => closeTab(tab.id));
    closeContextMenu();
  }, [openTabs, closeTab, closeContextMenu]);

  if (openTabs.length === 0) return null;

  return (
    <>
      <div
        className="flex items-center h-9 bg-[var(--color-background)] border-b border-[var(--color-border)] select-none"
        onClick={closeMenus}
      >
        <div className="flex items-center h-full min-w-0 flex-1 overflow-x-auto">
          {openTabs.map((tab) => (
            <div
              key={tab.id}
              ref={dragNodeRef}
              draggable
              onDragStart={(e) => handleDragStart(e, tab.id)}
              onDragOver={(e) => handleDragOver(e, tab.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, tab.id)}
              onDragEnd={handleDragEnd}
              className={`group flex items-center gap-1.5 px-3 h-full cursor-pointer border-r border-[var(--color-border)] min-w-[120px] max-w-[200px] text-sm transition-colors ${
                tab.id === activeTabId
                  ? 'bg-[var(--editor-bg)] text-[var(--color-foreground)] border-b-2 border-b-[var(--color-accent)]'
                  : 'text-[var(--color-muted)] hover:bg-[var(--editor-bg)]'
              } ${
                dragState.dragOverId === tab.id ? 'border-l-2 border-l-[var(--color-accent)]' : ''
              } ${
                dragState.draggedId === tab.id ? 'opacity-50' : ''
              }`}
              onClick={() => switchTab(tab.id)}
              onContextMenu={(e) => handleContextMenu(e, tab.id)}
            >
              <FileText size={14} className="shrink-0" />
              <span className="truncate flex-1">
                {tab.fileName}
                {tab.isDirty && <span className="ml-1 text-[var(--color-accent)]">*</span>}
              </span>
              <button
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-[var(--color-border)] transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                title="Close"
                aria-label="Close tab"
              >
                <X size={12} />
              </button>
            </div>
          ))}

          <button
            className="h-full w-9 shrink-0 flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-foreground)] hover:bg-[var(--editor-bg)] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onNewFile?.();
            }}
            title="New"
            aria-label="New file"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="relative flex items-center h-full shrink-0 border-l border-[var(--color-border)] bg-[var(--color-background)]">
          <button
            className="h-full px-2.5 flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-foreground)] hover:bg-[var(--editor-bg)] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFolder?.();
            }}
            title="Open Folder"
            aria-label="Open folder"
          >
            <FolderOpen size={15} />
            <span>Folder</span>
          </button>

          <div className="w-px h-5 bg-[var(--color-border)]" />

          <button
            className="h-full px-2.5 flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-foreground)] hover:bg-[var(--editor-bg)] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onSave?.();
            }}
            title="Save"
            aria-label="Save"
          >
            <Save size={15} />
            <span>Save</span>
          </button>

          <div className="w-px h-5 bg-[var(--color-border)]" />

          <button
            className="h-full px-2.5 flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-foreground)] hover:bg-[var(--editor-bg)] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              setShowExportMenu((value) => !value);
            }}
            title="Export"
            aria-label="Export"
          >
            <FileDown size={15} />
            <span>Export</span>
            <ChevronDown size={13} />
          </button>

          {showExportMenu && (
            <div
              className="absolute right-0 top-9 bg-[var(--color-background)] border border-[var(--color-border)] rounded shadow-lg py-1 z-50 min-w-[130px]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)]"
                onClick={() => {
                  setShowExportMenu(false);
                  onExportHtml?.();
                }}
              >
                HTML
              </button>
              <button
                className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)]"
                onClick={() => {
                  setShowExportMenu(false);
                  onExportPdf?.();
                }}
              >
                PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {contextMenu.visible && (
        <div
          className="fixed bg-[var(--color-background)] border border-[var(--color-border)] rounded shadow-lg py-1 z-50 min-w-[150px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] flex items-center gap-2"
            onClick={handleCloseTab}
          >
            <X size={14} />
            Close
          </button>
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)]"
            onClick={handleCloseOthers}
          >
            Close Others
          </button>
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)]"
            onClick={handleCloseAll}
          >
            Close All
          </button>
          <button
            className={`w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] ${
              !hasCleanTabs ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            onClick={hasCleanTabs ? handleCloseSaved : undefined}
            disabled={!hasCleanTabs}
          >
            Close Saved
          </button>
        </div>
      )}
    </>
  );
}
