import { useFileStore } from '../../stores/fileStore';
import { useEditorStore } from '../../stores/editorStore';

export function TitleBar() {
  const activeTab = useFileStore((s) => s.getActiveTab());
  const isDirty = useEditorStore((s) => s.isDirty);
  const isFocusMode = useEditorStore((s) => s.isFocusMode);

  // In focus mode, hide the title bar content (native decorations still show)
  if (isFocusMode) return null;

  const fileName = activeTab?.fileName || 'Untitled';
  const dirtyIndicator = (activeTab?.isDirty || isDirty) ? ' •' : '';
  const title = `${fileName}${dirtyIndicator} - Typora Self`;

  return (
    <div
      className="flex items-center h-8 px-3 bg-[var(--color-background)] border-b border-[var(--color-border)] select-none"
      data-tauri-drag-region
    >
      <span
        className="text-xs text-[var(--color-muted)] truncate"
        data-tauri-drag-region
      >
        {title}
      </span>
    </div>
  );
}
