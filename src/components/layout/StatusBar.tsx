import { useTranslation } from 'react-i18next';
import { useEditorStore } from '../../stores/editorStore';
import { useFileStore } from '../../stores/fileStore';

export function StatusBar() {
  const { t } = useTranslation();
  const { cursorLine, cursorColumn, wordCount, charCount, selectionCount } = useEditorStore();
  const activeTab = useFileStore((s) => s.getActiveTab());

  if (!activeTab) return null;

  return (
    <div className="flex items-center justify-between h-6 px-3 text-xs bg-[var(--color-background)] border-t border-[var(--color-border)] text-[var(--color-muted)] select-none">
      <div className="flex items-center gap-4">
        <span>
          {t('statusBar.line')} {cursorLine}, {t('statusBar.column')} {cursorColumn}
        </span>
        {selectionCount > 0 && (
          <span>({selectionCount} {t('statusBar.selection')})</span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span>{wordCount} {t('statusBar.words')}</span>
        <span>{charCount} {t('statusBar.characters')}</span>
        <span>{t('statusBar.encoding')}</span>
        <span>{t('statusBar.lineEnding')}</span>
      </div>
    </div>
  );
}
