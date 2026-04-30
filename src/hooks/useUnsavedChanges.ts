import { useEffect, useCallback } from 'react';
import { useFileStore } from '../stores/fileStore';

/**
 * Hook to warn users about unsaved changes when closing the window.
 * Registers a beforeunload handler that triggers the browser's
 * native "unsaved changes" dialog.
 */
export function useUnsavedChanges() {
  const openTabs = useFileStore((s) => s.openTabs);

  /** Whether there are any dirty tabs */
  const hasUnsavedChanges = openTabs.some((tab) => tab.isDirty);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  return { hasUnsavedChanges };
}

/**
 * Hook to check if a specific file path is already open in a tab.
 * Returns the tab id if found, null otherwise.
 */
export function useFindTabByPath() {
  const openTabs = useFileStore((s) => s.openTabs);

  return useCallback(
    (filePath: string): string | null => {
      const tab = openTabs.find((t) => t.filePath === filePath);
      return tab?.id ?? null;
    },
    [openTabs]
  );
}
