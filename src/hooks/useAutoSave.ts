import { useEffect, useRef, useCallback } from 'react';

interface UseAutoSaveOptions {
  content: string;
  filePath: string | null;
  enabled: boolean;
  interval: number; // seconds
  onSave: (content: string, filePath: string) => Promise<void>;
  onDirtyChange: (dirty: boolean) => void;
}

export function useAutoSave({
  content,
  filePath,
  enabled,
  interval,
  onSave,
  onDirtyChange,
}: UseAutoSaveOptions) {
  const lastSavedContent = useRef(content);
  const lastSavedAt = useRef(Date.now());
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSaving = useRef(false);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }
    };
  }, []);

  // Track dirty state
  useEffect(() => {
    const isDirty = content !== lastSavedContent.current;
    onDirtyChange(isDirty);
  }, [content, onDirtyChange]);

  // Perform save
  const performSave = useCallback(async () => {
    if (!filePath || isSaving.current || content === lastSavedContent.current) {
      return;
    }

    isSaving.current = true;
    try {
      await onSave(content, filePath);
      lastSavedContent.current = content;
      lastSavedAt.current = Date.now();
    } catch (error) {
      console.error('Auto-save failed:', error);
    } finally {
      isSaving.current = false;
    }
  }, [content, filePath, onSave]);

  // Hybrid throttle + debounce strategy
  useEffect(() => {
    if (!enabled || !filePath) return;

    const now = Date.now();
    const timeSinceLastSave = (now - lastSavedAt.current) / 1000;
    const intervalMs = interval * 1000;

    // If enough time has passed, save immediately (throttle)
    if (timeSinceLastSave >= interval && content !== lastSavedContent.current) {
      performSave();
    } else {
      // Otherwise, debounce
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current);
      }
      saveTimeout.current = setTimeout(() => {
        performSave();
      }, Math.min(intervalMs, 2000));
    }
  }, [content, enabled, filePath, interval, performSave]);

  // Manual save
  const saveNow = useCallback(async () => {
    if (!filePath) return;
    await performSave();
  }, [filePath, performSave]);

  return { saveNow };
}
