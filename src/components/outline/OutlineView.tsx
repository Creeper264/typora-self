import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Copy, Link } from 'lucide-react';
import type { HeadingItem } from '../../types/editor';

interface OutlineViewProps {
  headings?: HeadingItem[];
  activeHeadingId?: string | null;
  onHeadingClick?: (heading: HeadingItem) => void;
  onCopyHeadingLink?: (heading: HeadingItem) => void;
}

interface TreeNode {
  heading: HeadingItem;
  children: TreeNode[];
}

function buildTree(headings: HeadingItem[]): TreeNode[] {
  const root: TreeNode[] = [];
  const stack: TreeNode[] = [];

  for (const heading of headings) {
    const node: TreeNode = { heading, children: [] };

    // Find parent node (lower level)
    while (stack.length > 0 && stack[stack.length - 1].heading.level >= heading.level) {
      stack.pop();
    }

    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else {
      root.push(node);
    }

    stack.push(node);
  }

  return root;
}

function TreeNodeComponent({
  node,
  activeHeadingId,
  onHeadingClick,
  onCopyHeadingLink,
  depth = 0,
}: {
  node: TreeNode;
  activeHeadingId?: string | null;
  onHeadingClick?: (heading: HeadingItem) => void;
  onCopyHeadingLink?: (heading: HeadingItem) => void;
  depth?: number;
}) {
  const { t } = useTranslation();
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });

  const isActive = node.heading.id === activeHeadingId;

  const handleClick = () => {
    onHeadingClick?.(node.heading);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuPos({ x: e.clientX, y: e.clientY });
    setShowContextMenu(true);
  };

  const handleCopyLink = () => {
    onCopyHeadingLink?.(node.heading);
    setShowContextMenu(false);
  };

  return (
    <div className="outline-node">
      <div
        className={`group flex items-center px-3 py-1.5 cursor-pointer transition-colors rounded-sm
          ${isActive
            ? 'bg-[var(--color-accent)] bg-opacity-20 text-[var(--color-accent)]'
            : 'hover:bg-[var(--color-border)] text-[var(--color-foreground)]'
          }`}
        style={{ paddingLeft: `${depth * 16 + 12}px` }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        <span
          className="text-xs font-mono mr-2 text-[var(--color-muted)] select-none"
          title={`H${node.heading.level}`}
        >
          H{node.heading.level}
        </span>
        <span className="flex-1 truncate text-sm">{node.heading.text}</span>
      </div>

      {/* Children */}
      {node.children.map((child) => (
        <TreeNodeComponent
          key={child.heading.id}
          node={child}
          activeHeadingId={activeHeadingId}
          onHeadingClick={onHeadingClick}
          onCopyHeadingLink={onCopyHeadingLink}
          depth={depth + 1}
        />
      ))}

      {/* Context Menu */}
      {showContextMenu && (
        <div
          className="fixed z-50 bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-lg py-1"
          style={{ left: contextMenuPos.x, top: contextMenuPos.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-[var(--color-border)] transition-colors"
            onClick={handleCopyLink}
          >
            <Link size={14} />
            {t('outline.copyLink', 'Copy Heading Link')}
          </button>
          <button
            className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-[var(--color-border)] transition-colors"
            onClick={() => {
              navigator.clipboard.writeText(node.heading.text);
              setShowContextMenu(false);
            }}
          >
            <Copy size={14} />
            {t('outline.copyText', 'Copy Heading Text')}
          </button>
        </div>
      )}
    </div>
  );
}

export function OutlineView({
  headings = [],
  activeHeadingId,
  onHeadingClick,
  onCopyHeadingLink,
}: OutlineViewProps) {
  const { t } = useTranslation();

  // Close context menu on click outside
  const handleClickOutside = useCallback(() => {
    // This is handled by the global click listener
  }, []);

  // Build tree structure
  const tree = buildTree(headings);

  if (headings.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-[var(--color-muted)] text-sm">
        {t('outline.noHeadings', 'No headings found')}
      </div>
    );
  }

  const handleCopyLink = (heading: HeadingItem) => {
    const slug = heading.text
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\u4e00-\u9fa5-]/g, '');
    const link = `#${slug}`;
    navigator.clipboard.writeText(link);
    onCopyHeadingLink?.(heading);
  };

  return (
    <div
      className="h-full overflow-y-auto py-2"
      onClick={handleClickOutside}
    >
      <div className="px-3 py-1 text-xs font-semibold uppercase text-[var(--color-muted)] mb-1 flex items-center justify-between">
        <span>{t('outline.title', 'Outline')}</span>
        <span className="text-[var(--color-muted)] font-normal">
          {headings.length}
        </span>
      </div>

      <div className="space-y-0.5">
        {tree.map((node) => (
          <TreeNodeComponent
            key={node.heading.id}
            node={node}
            activeHeadingId={activeHeadingId}
            onHeadingClick={onHeadingClick}
            onCopyHeadingLink={handleCopyLink}
          />
        ))}
      </div>
    </div>
  );
}
