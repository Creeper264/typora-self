import { useState, useEffect, useRef, useCallback } from 'react';
import { extractHeadings } from '../lib/text-utils';
import type { HeadingItem } from '../types/editor';

interface UseOutlineOptions {
  /** Debounce delay in ms (default 300) */
  debounceMs?: number;
}

interface UseOutlineReturn {
  headings: HeadingItem[];
  activeHeadingId: string | null;
  setActiveHeading: (id: string | null) => void;
  scrollToHeading: (heading: HeadingItem) => void;
}

export function useOutline(
  content: string,
  options: UseOutlineOptions = {}
): UseOutlineReturn {
  const { debounceMs = 300 } = options;
  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeHeadingIdRef = useRef<string | null>(null);

  // Keep ref in sync with state
  useEffect(() => {
    activeHeadingIdRef.current = activeHeadingId;
  }, [activeHeadingId]);

  // Debounced heading extraction
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      const extracted = extractHeadings(content);
      setHeadings(extracted);

      // If active heading no longer exists, clear it
      if (activeHeadingIdRef.current) {
        const stillExists = extracted.some((h) => h.id === activeHeadingIdRef.current);
        if (!stillExists) {
          setActiveHeadingId(null);
        }
      }
    }, debounceMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [content, debounceMs]);

  // Auto-detect active heading based on cursor position
  const updateActiveHeadingFromPosition = useCallback(
    (cursorPos: number) => {
      let active: HeadingItem | null = null;
      for (let i = headings.length - 1; i >= 0; i--) {
        if (headings[i].position <= cursorPos) {
          active = headings[i];
          break;
        }
      }
      setActiveHeadingId(active?.id ?? null);
    },
    [headings]
  );

  // Expose position-based update for editor integration
  useEffect(() => {
    // Listen for custom event from editor components
    const handler = (e: CustomEvent<{ position: number }>) => {
      updateActiveHeadingFromPosition(e.detail.position);
    };
    window.addEventListener('editor-cursor-change', handler as EventListener);
    return () => {
      window.removeEventListener('editor-cursor-change', handler as EventListener);
    };
  }, [updateActiveHeadingFromPosition]);

  // Scroll to heading in the editor
  const scrollToHeading = useCallback(
    (heading: HeadingItem) => {
      setActiveHeadingId(heading.id);

      // Dispatch event for editor to handle scrolling
      window.dispatchEvent(
        new CustomEvent('outline-scroll-to', {
          detail: { position: heading.position, headingId: heading.id },
        })
      );
    },
    []
  );

  return {
    headings,
    activeHeadingId,
    setActiveHeading: setActiveHeadingId,
    scrollToHeading,
  };
}
