import { useEffect } from 'react';
import { listen } from '@tauri-apps/api/event';
import * as bridge from '../lib/tauri-bridge';

interface UseDragDropOptions {
  /** Callback when files are dropped onto the window */
  onFileDrop: (paths: string[]) => void;
  /** Whether drag-drop is enabled */
  enabled?: boolean;
}

/**
 * Hook to handle file drag-and-drop on the Tauri window.
 * Listens for Tauri's drag-drop events and opens dropped files.
 */
export function useDragDrop({ onFileDrop, enabled = true }: UseDragDropOptions) {
  useEffect(() => {
    if (!enabled) return;

    let unlisten: (() => void) | null = null;

    const setup = async () => {
      unlisten = await listen<{ paths: string[]; position: { x: number; y: number } }>(
        'tauri://drag-drop',
        async (event) => {
          const paths = event.payload.paths;
          if (paths.length > 0) {
            onFileDrop(paths);
          }
        }
      );
    };

    setup();

    return () => {
      unlisten?.();
    };
  }, [enabled, onFileDrop]);
}

/**
 * Default handler for dropped files: reads and opens each file.
 */
export function createDefaultDropHandler(
  openTab: (filePath: string, content: string) => string
) {
  return async (paths: string[]) => {
    for (const path of paths) {
      try {
        const content = await bridge.readFile(path);
        openTab(path, content);
      } catch (e) {
        console.error('Failed to open dropped file:', path, e);
      }
    }
  };
}
