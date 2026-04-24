import type { HeadingItem } from '../../types/editor';

interface OutlineViewProps {
  headings?: HeadingItem[];
  onHeadingClick?: (heading: HeadingItem) => void;
}

export function OutlineView({ headings = [], onHeadingClick }: OutlineViewProps) {
  if (headings.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-[var(--color-muted)] text-sm">
        No headings found
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto py-2">
      <div className="px-3 py-1 text-xs font-semibold uppercase text-[var(--color-muted)] mb-1">
        Outline
      </div>
      {headings.map((heading) => (
        <div
          key={heading.id}
          className="flex items-center px-3 py-1 cursor-pointer hover:bg-[var(--color-border)] text-sm text-[var(--color-foreground)] transition-colors"
          style={{ paddingLeft: `${(heading.level - 1) * 12 + 12}px` }}
          onClick={() => onHeadingClick?.(heading)}
        >
          <span className="truncate">{heading.text}</span>
        </div>
      ))}
    </div>
  );
}
