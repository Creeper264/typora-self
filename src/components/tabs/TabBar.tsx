import { useState, useRef, useCallback } from 'react';
import { useFileStore } from '../../stores/fileStore';
import { X, FileText } from 'lucide-react';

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

export function TabBar() {
  const { openTabs, activeTabId, switchTab, closeTab, closeOtherTabs, closeAllTabs } = useFileStore();
  const [dragState, setDragState] = useState<DragState>({ draggedId: null, dragOverId: null });
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, tabId: '' });
  const dragNodeRef = useRef<HTMLDivElement | null>(null);

  // Get clean tabs (not dirty)
  const hasCleanTabs = openTabs.some(tab => !tab.isDirty);

  // Drag handlers
  const handleDragStart = useCallback((e: React.DragEvent, tabId: string) => {
    setDragState({ draggedId: tabId, dragOverId: null });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tabId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, tabId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragState.draggedId && dragState.draggedId !== tabId) {
      setDragState(prev => ({ ...prev, dragOverId: tabId }));
    }
  }, [dragState.draggedId]);

  const handleDragLeave = useCallback(() => {
    setDragState(prev => ({ ...prev, dragOverId: null }));
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData('text/plain');
    
    if (draggedId && draggedId !== targetId) {
      // Reorder tabs
      const newTabs = [...openTabs];
      const draggedIndex = newTabs.findIndex(t => t.id === draggedId);
      const targetIndex = newTabs.findIndex(t => t.id === targetId);
      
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

  // Context menu handlers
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
    setContextMenu(prev => ({ ...prev, visible: false }));
  }, []);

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
    const cleanTabs = openTabs.filter(tab => !tab.isDirty);
    cleanTabs.forEach(tab => closeTab(tab.id));
    closeContextMenu();
  }, [openTabs, closeTab, closeContextMenu]);

  if (openTabs.length === 0) return null;

  return (
    <>
      <div 
        className="flex items-center h-9 bg-[var(--color-background)] border-b border-[var(--color-border)] overflow-x-auto select-none"
        onClick={closeContextMenu}
      >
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

      {/* Context Menu */}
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
