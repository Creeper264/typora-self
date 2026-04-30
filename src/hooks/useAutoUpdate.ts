import { useState, useEffect, useCallback } from 'react';
import { check, type Update } from '@tauri-apps/plugin-updater';

export type UpdateStatus = 'idle' | 'checking' | 'available' | 'downloading' | 'ready' | 'error';

interface UseAutoUpdateReturn {
  /** Current update status */
  status: UpdateStatus;
  /** Available update info */
  updateInfo: { version: string; date?: string; notes?: string } | null;
  /** Download progress (0-100) */
  progress: number;
  /** Error message if status is 'error' */
  error: string | null;
  /** Manually trigger update check */
  checkForUpdates: () => Promise<void>;
  /** Download and install the update */
  installUpdate: () => Promise<void>;
}

/**
 * Hook to check for and install application updates via Tauri updater plugin.
 *
 * Checks for updates on mount, then every 4 hours.
 * Provides functions to manually check and install updates.
 */
export function useAutoUpdate(): UseAutoUpdateReturn {
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [updateInfo, setUpdateInfo] = useState<{ version: string; date?: string; notes?: string } | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pendingUpdate, setPendingUpdate] = useState<Update | null>(null);

  const checkForUpdates = useCallback(async () => {
    setStatus('checking');
    setError(null);

    try {
      const update = await check();

      if (update) {
        setUpdateInfo({
          version: update.version,
          date: update.date ?? undefined,
          notes: update.body ?? undefined,
        });
        setPendingUpdate(update);
        setStatus('available');
      } else {
        setStatus('idle');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      setStatus('error');
    }
  }, []);

  const installUpdate = useCallback(async () => {
    if (!pendingUpdate) return;

    setStatus('downloading');
    setProgress(0);

    try {
      let downloaded = 0;
      let contentLength = 0;

      await pendingUpdate.downloadAndInstall((event) => {
        switch (event.event) {
          case 'Started':
            contentLength = event.data.contentLength ?? 0;
            break;
          case 'Progress':
            downloaded += event.data.chunkLength;
            if (contentLength > 0) {
              setProgress(Math.round((downloaded / contentLength) * 100));
            }
            break;
          case 'Finished':
            setProgress(100);
            break;
        }
      });

      setStatus('ready');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      setStatus('error');
    }
  }, [pendingUpdate]);

  // Check for updates on mount
  useEffect(() => {
    checkForUpdates();
  }, [checkForUpdates]);

  // Periodic check every 4 hours
  useEffect(() => {
    const interval = setInterval(checkForUpdates, 4 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [checkForUpdates]);

  return {
    status,
    updateInfo,
    progress,
    error,
    checkForUpdates,
    installUpdate,
  };
}
