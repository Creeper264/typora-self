import { useCallback } from 'react';
import { useEditorStore } from '../stores/editorStore';
import { useFileStore } from '../stores/fileStore';

export function useEditor() {
  const editorMode = useEditorStore((s) => s.mode);
  const isDirty = useEditorStore((s) => s.isDirty);
  const cursorLine = useEditorStore((s) => s.cursorLine);
  const cursorColumn = useEditorStore((s) => s.cursorColumn);
  const wordCount = useEditorStore((s) => s.wordCount);
  const charCount = useEditorStore((s) => s.charCount);
  const toggleMode = useEditorStore((s) => s.toggleMode);
  const setDirty = useEditorStore((s) => s.setDirty);
  const setCursor = useEditorStore((s) => s.setCursor);
  const setCounts = useEditorStore((s) => s.setCounts);

  const activeTab = useFileStore((s) => s.getActiveTab());
  const updateTabContent = useFileStore((s) => s.updateTabContent);
  const markTabClean = useFileStore((s) => s.markTabClean);

  const getMarkdown = useCallback(() => {
    return activeTab?.content ?? '';
  }, [activeTab]);

  const setMarkdown = useCallback((markdown: string) => {
    if (activeTab) {
      updateTabContent(activeTab.id, markdown);
    }
  }, [activeTab, updateTabContent]);

  const markClean = useCallback(() => {
    if (activeTab) {
      markTabClean(activeTab.id);
      setDirty(false);
    }
  }, [activeTab, markTabClean, setDirty]);

  return {
    editorMode,
    isDirty,
    cursorLine,
    cursorColumn,
    wordCount,
    charCount,
    content: activeTab?.content ?? '',
    filePath: activeTab?.filePath ?? null,
    fileName: activeTab?.fileName ?? 'Untitled',
    toggleMode,
    setDirty,
    setCursor,
    setCounts,
    getMarkdown,
    setMarkdown,
    markClean,
  };
}
