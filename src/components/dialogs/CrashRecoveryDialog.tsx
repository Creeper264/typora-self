import { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, Trash2, X } from 'lucide-react';
import * as bridge from '../../lib/tauri-bridge';
import type { BackupInfo } from '../../lib/tauri-bridge';

interface CrashRecoveryDialogProps {
  onRecovered: (content: string, filePath: string) => void;
  onDismiss: () => void;
}

export function CrashRecoveryDialog({ onRecovered, onDismiss }: CrashRecoveryDialogProps) {
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    try {
      const backupList = await bridge.listAllBackups();
      setBackups(backupList);
    } catch (e) {
      setError('Failed to load backups');
      console.error('Failed to load backups:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (backup: BackupInfo) => {
    try {
      const content = await bridge.restoreBackup(backup.id);
      await bridge.deleteBackup(backup.id); // Clean up after restore
      onRecovered(content, backup.file_path);
    } catch (e) {
      setError('Failed to restore backup');
      console.error('Failed to restore backup:', e);
    }
  };

  const handleDelete = async (backupId: string) => {
    try {
      await bridge.deleteBackup(backupId);
      setBackups(prev => prev.filter(b => b.id !== backupId));
      if (backups.length === 1) {
        onDismiss();
      }
    } catch (e) {
      setError('Failed to delete backup');
      console.error('Failed to delete backup:', e);
    }
  };

  const handleDismissAll = async () => {
    try {
      for (const backup of backups) {
        await bridge.deleteBackup(backup.id);
      }
      onDismiss();
    } catch (e) {
      setError('Failed to delete backups');
      console.error('Failed to delete backups:', e);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatSize = (size: number) => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg p-6 animate-pulse">
          Checking for backups...
        </div>
      </div>
    );
  }

  if (backups.length === 0) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-xl max-w-lg w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] bg-red-500/10">
          <div className="flex items-center gap-2 text-red-500">
            <AlertTriangle size={20} />
            <h2 className="font-semibold">Crash Recovery</h2>
          </div>
          <button
            onClick={onDismiss}
            className="p-1 rounded hover:bg-[var(--color-border)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <p className="text-sm text-[var(--color-muted)] mb-4">
            Unsaved work was detected from a previous session. Would you like to recover any of these files?
          </p>

          {error && (
            <div className="text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded mb-4">
              {error}
            </div>
          )}

          {/* Backup list */}
          <div className="max-h-60 overflow-y-auto border border-[var(--color-border)] rounded">
            {backups.map((backup) => (
              <div
                key={backup.id}
                className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)] last:border-b-0"
              >
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm font-medium" title={backup.file_path}>
                    {backup.file_path.split(/[\\/]/).pop() || 'Untitled'}
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">
                    {formatDate(backup.created_at)} · {formatSize(backup.size)}
                  </div>
                </div>
                <div className="flex items-center gap-1 ml-2">
                  <button
                    onClick={() => handleRestore(backup)}
                    className="p-1.5 rounded hover:bg-[var(--color-border)] text-green-600"
                    title="Restore"
                  >
                    <RefreshCw size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(backup.id)}
                    className="p-1.5 rounded hover:bg-[var(--color-border)] text-red-500"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--color-border)]">
          <button
            onClick={handleDismissAll}
            className="px-3 py-1.5 text-sm rounded border border-[var(--color-border)] hover:bg-[var(--color-border)]"
          >
            Dismiss All
          </button>
        </div>
      </div>
    </div>
  );
}

// Hook to check for backups on startup
export function useCrashRecovery() {
  const [showRecovery, setShowRecovery] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    const checkBackups = async () => {
      try {
        const hasBackups = await bridge.hasUnsavedBackups();
        if (hasBackups) {
          setShowRecovery(true);
        }
      } catch (e) {
        console.error('Failed to check for backups:', e);
      } finally {
        setHasChecked(true);
      }
    };
    checkBackups();
  }, []);

  return { showRecovery, hasChecked, dismissRecovery: () => setShowRecovery(false) };
}
