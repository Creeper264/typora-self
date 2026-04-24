import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '../../stores/fileStore';
import { FolderOpen, FileText, ChevronRight, ChevronDown, Folder } from 'lucide-react';
import * as bridge from '../../lib/tauri-bridge';

interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
  children?: TreeNode[];
}

export function FileExplorer() {
  const { t } = useTranslation();
  const { openTab } = useFileStore();
  const [rootPath, setRootPath] = useState<string | null>(null);
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());

  const openFolder = useCallback(async () => {
    try {
      const path = await bridge.openFolderPicker();
      if (path) {
        setRootPath(path);
        const entries = await bridge.listDirectory(path);
        setTree(entries.map(sortNode));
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
          node.children = entries.map(sortNode);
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

  const renderNode = (node: TreeNode, depth: number = 0) => (
    <div key={node.path}>
      <div
        className="flex items-center gap-1 px-2 py-0.5 cursor-pointer hover:bg-[var(--color-border)] text-sm text-[var(--color-foreground)]"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => node.isDirectory ? toggleExpand(node) : handleFileClick(node)}
      >
        {node.isDirectory ? (
          <>
            {expandedPaths.has(node.path) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <Folder size={14} className="text-yellow-600" />
          </>
        ) : (
          <>
            <span className="w-[14px]" />
            <FileText
              size={14}
              className={
                node.name.endsWith('.md') ? 'text-blue-500' :
                node.name.endsWith('.json') ? 'text-yellow-500' :
                node.name.endsWith('.rs') ? 'text-orange-500' :
                'text-[var(--color-muted)]'
              }
            />
          </>
        )}
        <span className="truncate">{node.name}</span>
      </div>
      {node.isDirectory && expandedPaths.has(node.path) && node.children && (
        <div>
          {node.children.map((child) => renderNode(child, depth + 1))}
        </div>
      )}
    </div>
  );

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

  return (
    <div className="h-full flex flex-col bg-[var(--color-background)]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)]">
        <span className="text-xs font-semibold uppercase text-[var(--color-muted)]">
          {t('fileExplorer.title')}
        </span>
        <button
          onClick={openFolder}
          className="p-1 rounded hover:bg-[var(--color-border)] text-[var(--color-muted)]"
          title="Open Folder"
        >
          <FolderOpen size={14} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {rootPath ? (
          tree.map((node) => renderNode(node))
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
    </div>
  );
}
