import { useState, useEffect } from 'react';
import * as bridge from '../lib/tauri-bridge';

/**
 * Hook to check for unsaved backups on app startup.
 * Returns whether to show the recovery dialog and a dismiss function.
 *
 * Usage:
 * ```tsx
 * const { showRecovery, dismissRecovery } = useCrashRecovery();
 * ```
 */
export function useCrashRecovery() {
  const [showRecovery, setShowRecovery] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkBackups = async () => {
      try {
        const hasBackups = await bridge.hasUnsavedBackups();
        if (!cancelled && hasBackups) {
          setShowRecovery(true);
        }
      } catch (e) {
        console.error('Failed to check for backups:', e);
      } finally {
        if (!cancelled) {
          setHasChecked(true);
        }
      }
    };

    checkBackups();

    return () => {
      cancelled = true;
    };
  }, []);

  return {
    showRecovery,
    hasChecked,
    dismissRecovery: () => setShowRecovery(false),
  };
}
