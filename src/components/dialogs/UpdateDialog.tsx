import { useTranslation } from 'react-i18next';
import { Download, RefreshCw, X, CheckCircle, AlertCircle } from 'lucide-react';
import type { useAutoUpdate } from '../../hooks/useAutoUpdate';

interface UpdateDialogProps {
  updateState: ReturnType<typeof useAutoUpdate>;
  onClose: () => void;
}

/**
 * Dialog for displaying and installing application updates.
 * Shows update info, download progress, and install prompt.
 */
export function UpdateDialog({ updateState, onClose }: UpdateDialogProps) {
  const { t } = useTranslation();
  const { status, updateInfo, progress, error, installUpdate } = updateState;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/30" />

      <div
        className="relative w-[420px] bg-[var(--color-background)] border border-[var(--color-border)] rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2">
            <Download size={18} className="text-[var(--color-accent)]" />
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              {status === 'ready' ? 'Update Ready' : 'Update Available'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[var(--color-border)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {updateInfo && (
            <div>
              <div className="text-sm text-[var(--color-muted)] mb-1">New version</div>
              <div className="text-lg font-semibold text-[var(--color-foreground)]">
                v{updateInfo.version}
              </div>
              {updateInfo.date && (
                <div className="text-xs text-[var(--color-muted)] mt-1">
                  Released: {new Date(updateInfo.date).toLocaleDateString()}
                </div>
              )}
              {updateInfo.notes && (
                <div className="mt-3 text-sm text-[var(--color-foreground)] bg-[var(--color-border)] rounded p-3 max-h-40 overflow-y-auto">
                  {updateInfo.notes}
                </div>
              )}
            </div>
          )}

          {/* Download progress */}
          {status === 'downloading' && (
            <div>
              <div className="flex justify-between text-xs text-[var(--color-muted)] mb-1">
                <span>Downloading...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 bg-[var(--color-border)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--color-accent)] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Ready to install */}
          {status === 'ready' && (
            <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
              <CheckCircle size={16} />
              <span>Update downloaded. Restart to apply.</span>
            </div>
          )}

          {/* Error */}
          {status === 'error' && error && (
            <div className="flex items-center gap-2 text-sm text-red-500">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--color-border)]">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm rounded border border-[var(--color-border)] hover:bg-[var(--color-border)] transition-colors"
          >
            {status === 'ready' ? t('dialogs.ok') : 'Later'}
          </button>
          {(status === 'available' || status === 'error') && (
            <button
              onClick={installUpdate}
              className="px-4 py-1.5 text-sm bg-[var(--color-accent)] text-white rounded hover:opacity-90 transition-opacity flex items-center gap-1.5"
            >
              <Download size={14} />
              Download & Install
            </button>
          )}
          {status === 'ready' && (
            <button
              onClick={() => {
                import('@tauri-apps/plugin-process').then((p) => p.relaunch());
              }}
              className="px-4 py-1.5 text-sm bg-[var(--color-accent)] text-white rounded hover:opacity-90 transition-opacity flex items-center gap-1.5"
            >
              <RefreshCw size={14} />
              Restart Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
