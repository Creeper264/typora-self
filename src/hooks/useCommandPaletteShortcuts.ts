import { useEffect } from 'react';
import { useUIStore } from '../stores/uiStore';

/**
 * Registers the Ctrl+Shift+P / Cmd+Shift+P keyboard shortcut
 * to toggle the command palette overlay.
 */
export function useCommandPaletteShortcuts() {
  const toggleCommandPalette = useUIStore((s) => s.toggleCommandPalette);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;

      if (isCtrl && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        toggleCommandPalette();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleCommandPalette]);
}
