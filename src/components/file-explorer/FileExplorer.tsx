import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '../../stores/fileStore';
import { FolderOpen, FileText, ChevronRight, ChevronDown, Folder, FilePlus, FolderPlus, Trash2, Edit3, ExternalLink } from 'lucide-react';
import * as bridge from '../../lib/tauri-bridge';

interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
  children?: TreeNode[];
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  node: TreeNode | null;
}

interface RenameState {
  active: boolean;
  path: string;
  currentName: string;
  value: string;
}

// Flat list item for virtualized rendering
interface FlatItem {
  node: TreeNode;
  depth: number;
}

const ITEM_HEIGHT = 24; // pixels per row
const BUFFER_ITEMS = 10; // extra items to render above/below viewport

function getFileIconClass(name: string): string {
  if (name.endsWith('.md') || name.endsWith('.markdown')) return 'text-blue-500';
  if (name.endsWith('.json')) return 'text-yellow-500';
  if (name.endsWith('.rs')) return 'text-orange-500';
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'text-blue-400';
  if (name.endsWith('.js') || name.endsWith('.jsx')) return 'text-yellow-400';
  if (name.endsWith('.css') || name.endsWith('.scss')) return 'text-purple-400';
  if (name.endsWith('.html')) return 'text-orange-400';
  if (name.endsWith('.py')) return 'text-green-500';
  if (name.endsWith('.toml') || name.endsWith('.yaml') || name.endsWith('.yml')) return 'text-gray-400';
  return 'text-[var(--color-muted)]';
}

function sortNode(node: TreeNode): TreeNode {
  if (node.isDirectory) {
    return {
      ...node,
      children: node.children
        ?.map(sortNode)
        .sort((a, b) => {
          if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
          return a.name.localeCompare(b.name);
        }),
    };
  }
  return node;
}

// Flatten tree into a visible list (only expanded nodes)
function flattenTree(nodes: TreeNode[], expandedPaths: Set<string>, depth: number = 0): FlatItem[] {
  const result: FlatItem[] = [];
  for (const node of nodes) {
    result.push({ node, depth });
    if (node.isDirectory && expandedPaths.has(node.path) && node.children) {
      result.push(...flattenTree(node.children, expandedPaths, depth + 1));
    }
  }
  return result;
}

// Workspace persistence key
const WORKSPACE_KEY = 'typora-self-workspace';

function loadWorkspace(): string | null {
  try {
    return localStorage.getItem(WORKSPACE_KEY);
  } catch {
    return null;
  }
}

function saveWorkspace(path: string | null) {
  try {
    if (path) {
      localStorage.setItem(WORKSPACE_KEY, path);
    } else {
      localStorage.removeItem(WORKSPACE_KEY);
    }
  } catch {
    // ignore
  }
}

export function FileExplorer() {
  const { t } = useTranslation();
  const { openTab } = useFileStore();
  const [rootPath, setRootPath] = useState<string | null>(loadWorkspace);
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, node: null });
  const [renameState, setRenameState] = useState<RenameState>({ active: false, path: '', currentName: '', value: '' });
  const [newItemState, setNewItemState] = useState<{ active: boolean; parentPath: string; isFolder: boolean; value: string } | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  // Load workspace on mount
  useEffect(() => {
    if (rootPath) {
      loadDirectory(rootPath);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Observe viewport height
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportHeight(entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const loadDirectory = useCallback(async (path: string) => {
    try {
      const entries = await bridge.listDirectory(path);
      setTree(entries.map((e) => sortNode({
        name: e.name,
        path: e.path,
        isDirectory: e.is_directory,
        isFile: e.is_file,
      })));
    } catch (error) {
      console.error('Failed to load directory:', error);
    }
  }, []);

  useEffect(() => {
    const handleWorkspaceChange = (event: Event) => {
      const path = (event as CustomEvent<string>).detail;
      if (!path) return;

      setRootPath(path);
      setExpandedPaths(new Set());
      loadDirectory(path);
    };

    window.addEventListener('typora-self-workspace-change', handleWorkspaceChange);
    return () => window.removeEventListener('typora-self-workspace-change', handleWorkspaceChange);
  }, [loadDirectory]);

  const refreshTree = useCallback(async () => {
    if (!rootPath) return;
    await loadDirectory(rootPath);
  }, [rootPath, loadDirectory]);

  const openFolder = useCallback(async () => {
    try {
      const path = await bridge.openFolderPicker();
      if (path) {
        setRootPath(path);
        saveWorkspace(path);
        const entries = await bridge.listDirectory(path);
        setTree(entries.map((e) => sortNode({
          name: e.name,
          path: e.path,
          isDirectory: e.is_directory,
          isFile: e.is_file,
        })));
        setExpandedPaths(new Set());
      }
    } catch (error) {
      console.error('Failed to open folder:', error);
    }
  }, []);

  const toggleExpand = useCallback(async (node: TreeNode) => {
    const newExpanded = new Set(expandedPaths);
    if (newExpanded.has(node.path)) {
      newExpanded.delete(node.path);
    } else {
      newExpanded.add(node.path);
      if (!node.children) {
        try {
          const entries = await bridge.listDirectory(node.path);
          node.children = entries.map((e) => sortNode({
            name: e.name,
            path: e.path,
            isDirectory: e.is_directory,
            isFile: e.is_file,
          }));
        } catch (error) {
          console.error('Failed to load directory:', error);
        }
      }
    }
    setExpandedPaths(newExpanded);
  }, [expandedPaths]);

  const handleFileClick = useCallback(async (node: TreeNode) => {
    try {
      const content = await bridge.readFile(node.path);
      openTab(node.path, content);
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  }, [openTab]);

  // Context menu handlers
  const handleContextMenu = useCallback((e: React.MouseEvent, node: TreeNode) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, node });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(prev => ({ ...prev, visible: false }));
  }, []);

  // New file/folder
  const handleNewFile = useCallback((parentPath: string) => {
    setNewItemState({ active: true, parentPath, isFolder: false, value: '' });
    closeContextMenu();
  }, [closeContextMenu]);

  const handleNewFolder = useCallback((parentPath: string) => {
    setNewItemState({ active: true, parentPath, isFolder: true, value: '' });
    closeContextMenu();
  }, [closeContextMenu]);

  const confirmNewItem = useCallback(async () => {
    if (!newItemState || !newItemState.value.trim()) return;
    
    const fullPath = `${newItemState.parentPath}/${newItemState.value.trim()}`;
    try {
      if (newItemState.isFolder) {
        await bridge.createNewFolder(fullPath);
      } else {
        await bridge.createNewFile(fullPath);
      }
      await refreshTree();
    } catch (error) {
      console.error('Failed to create item:', error);
    }
    setNewItemState(null);
  }, [newItemState, refreshTree]);

  // Rename
  const handleRename = useCallback((node: TreeNode) => {
    setRenameState({
      active: true,
      path: node.path,
      currentName: node.name,
      value: node.name,
    });
    closeContextMenu();
  }, [closeContextMenu]);

  const confirmRename = useCallback(async () => {
    if (!renameState.active || !renameState.value.trim() || renameState.value === renameState.currentName) {
      setRenameState({ active: false, path: '', currentName: '', value: '' });
      return;
    }
    
    const dir = renameState.path.substring(0, renameState.path.lastIndexOf('/') + 1) || 
                renameState.path.substring(0, renameState.path.lastIndexOf('\\') + 1);
    const newPath = `${dir}${renameState.value.trim()}`;
    
    try {
      await bridge.renamePath(renameState.path, newPath);
      await refreshTree();
    } catch (error) {
      console.error('Failed to rename:', error);
    }
    setRenameState({ active: false, path: '', currentName: '', value: '' });
  }, [renameState, refreshTree]);

  // Delete
  const handleDelete = useCallback(async (node: TreeNode) => {
    closeContextMenu();
    if (!confirm(`Delete "${node.name}"?`)) return;
    
    try {
      await bridge.deletePath(node.path);
      await refreshTree();
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  }, [closeContextMenu, refreshTree]);

  // Reveal in explorer
  const handleReveal = useCallback(async (node: TreeNode) => {
    closeContextMenu();
    try {
      await bridge.revealInExplorer(node.path);
    } catch (error) {
      console.error('Failed to reveal in explorer:', error);
    }
  }, [closeContextMenu]);

  // Click outside to close context menu
  useEffect(() => {
    if (!contextMenu.visible) return;
    const handler = () => closeContextMenu();
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [contextMenu.visible, closeContextMenu]);

  // Virtualized rendering
  const flatItems = useMemo(() => flattenTree(tree, expandedPaths), [tree, expandedPaths]);
  const totalHeight = flatItems.length * ITEM_HEIGHT;
  
  const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - BUFFER_ITEMS);
  const endIndex = Math.min(flatItems.length, Math.ceil((scrollTop + viewportHeight) / ITEM_HEIGHT) + BUFFER_ITEMS);
  const visibleItems = flatItems.slice(startIndex, endIndex);

  const handleScroll = useCallback(() => {
    if (scrollRef.current) {
      setScrollTop(scrollRef.current.scrollTop);
    }
  }, []);

  const handleNewFileAtRoot = useCallback(() => {
    if (rootPath) {
      setNewItemState({ active: true, parentPath: rootPath, isFolder: false, value: '' });
    }
  }, [rootPath]);

  const handleNewFolderAtRoot = useCallback(() => {
    if (rootPath) {
      setNewItemState({ active: true, parentPath: rootPath, isFolder: true, value: '' });
    }
  }, [rootPath]);

  return (
    <div className="h-full flex flex-col bg-[var(--color-background)]" onClick={closeContextMenu}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)]">
        <span className="text-xs font-semibold uppercase text-[var(--color-muted)]">
          {t('fileExplorer.title')}
        </span>
        <div className="flex items-center gap-1">
          {rootPath && (
            <>
              <button
                onClick={handleNewFileAtRoot}
                className="p-1 rounded hover:bg-[var(--color-border)] text-[var(--color-muted)]"
                title="New File"
              >
                <FilePlus size={14} />
              </button>
              <button
                onClick={handleNewFolderAtRoot}
                className="p-1 rounded hover:bg-[var(--color-border)] text-[var(--color-muted)]"
                title="New Folder"
              >
                <FolderPlus size={14} />
              </button>
            </>
          )}
          <button
            onClick={openFolder}
            className="p-1 rounded hover:bg-[var(--color-border)] text-[var(--color-muted)]"
            title="Open Folder"
          >
            <FolderOpen size={14} />
          </button>
        </div>
      </div>

      {/* Tree view with virtualization */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto py-1"
        onScroll={handleScroll}
      >
        {rootPath ? (
          <div style={{ height: totalHeight, position: 'relative' }}>
            <div style={{ transform: `translateY(${startIndex * ITEM_HEIGHT}px)` }}>
              {visibleItems.map(({ node, depth }) => (
                <div
                  key={node.path}
                  className="flex items-center gap-1 px-2 cursor-pointer hover:bg-[var(--color-border)] text-sm text-[var(--color-foreground)]"
                  style={{ height: ITEM_HEIGHT, paddingLeft: `${depth * 16 + 8}px` }}
                  onClick={() => node.isDirectory ? toggleExpand(node) : handleFileClick(node)}
                  onContextMenu={(e) => handleContextMenu(e, node)}
                >
                  {node.isDirectory ? (
                    <>
                      {expandedPaths.has(node.path) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      <Folder size={14} className="text-yellow-600" />
                    </>
                  ) : (
                    <>
                      <span className="w-[14px]" />
                      <FileText size={14} className={getFileIconClass(node.name)} />
                    </>
                  )}
                  
                  {/* Rename input or name */}
                  {renameState.active && renameState.path === node.path ? (
                    <input
                      className="flex-1 bg-[var(--editor-bg)] border border-[var(--color-accent)] text-sm px-1 outline-none"
                      value={renameState.value}
                      onChange={(e) => setRenameState(prev => ({ ...prev, value: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') confirmRename();
                        if (e.key === 'Escape') setRenameState({ active: false, path: '', currentName: '', value: '' });
                      }}
                      onBlur={confirmRename}
                      autoFocus
                    />
                  ) : (
                    <span className="truncate">{node.name}</span>
                  )}
                </div>
              ))}
              
              {/* New item input at bottom */}
              {newItemState?.active && (() => {
                // Find the depth for the parent
                const parentItem = flatItems.find(item => item.node.path === newItemState.parentPath);
                const depth = parentItem ? parentItem.depth + 1 : 0;
                return (
                  <div
                    className="flex items-center gap-1 px-2 text-sm"
                    style={{ height: ITEM_HEIGHT, paddingLeft: `${depth * 16 + 8}px` }}
                  >
                    {newItemState.isFolder ? (
                      <Folder size={14} className="text-yellow-600" />
                    ) : (
                      <FileText size={14} className="text-blue-500" />
                    )}
                    <input
                      className="flex-1 bg-[var(--editor-bg)] border border-[var(--color-accent)] text-sm px-1 outline-none"
                      value={newItemState.value}
                      placeholder={newItemState.isFolder ? 'folder name' : 'filename'}
                      onChange={(e) => setNewItemState(prev => prev ? { ...prev, value: e.target.value } : null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') confirmNewItem();
                        if (e.key === 'Escape') setNewItemState(null);
                      }}
                      onBlur={confirmNewItem}
                      autoFocus
                    />
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-[var(--color-muted)] text-sm gap-2 px-4 text-center">
            <Folder size={32} />
            <p>Open a folder to browse files</p>
            <button
              onClick={openFolder}
              className="text-[var(--color-accent)] hover:underline"
            >
              {t('fileExplorer.title')}
            </button>
          </div>
        )}
      </div>

      {/* Context Menu */}
      {contextMenu.visible && contextMenu.node && (
        <div
          className="fixed bg-[var(--color-background)] border border-[var(--color-border)] rounded shadow-lg py-1 z-50 min-w-[170px]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          {contextMenu.node.isDirectory && (
            <>
              <button
                className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] flex items-center gap-2"
                onClick={() => handleNewFile(contextMenu.node!.path)}
              >
                <FilePlus size={14} />
                New File
              </button>
              <button
                className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] flex items-center gap-2"
                onClick={() => handleNewFolder(contextMenu.node!.path)}
              >
                <FolderPlus size={14} />
                New Folder
              </button>
              <div className="border-t border-[var(--color-border)] my-1" />
            </>
          )}
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] flex items-center gap-2"
            onClick={() => handleRename(contextMenu.node!)}
          >
            <Edit3 size={14} />
            Rename
          </button>
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] flex items-center gap-2 text-red-500"
            onClick={() => handleDelete(contextMenu.node!)}
          >
            <Trash2 size={14} />
            Delete
          </button>
          <div className="border-t border-[var(--color-border)] my-1" />
          <button
            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--color-border)] flex items-center gap-2"
            onClick={() => handleReveal(contextMenu.node!)}
          >
            <ExternalLink size={14} />
            Reveal in Explorer
          </button>
        </div>
      )}
    </div>
  );
}
