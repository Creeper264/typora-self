import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { save } from '@tauri-apps/plugin-dialog';
import { MilkdownEditor } from './components/editor/MilkdownEditor';
import { SourceModeEditor } from './components/editor/SourceModeEditor';
import { TabBar } from './components/tabs/TabBar';
import { Sidebar } from './components/layout/Sidebar';
import { StatusBar } from './components/layout/StatusBar';
import { FindReplaceBar } from './components/search/FindReplaceBar';
import { QuickOpen } from './components/command-palette/QuickOpen';
import { CommandPalette } from './components/command-palette/CommandPalette';
import { CrashRecoveryDialog } from './components/dialogs/CrashRecoveryDialog';
import { SettingsDialog } from './components/settings/SettingsDialog';
import { UpdateDialog } from './components/dialogs/UpdateDialog';
import { useEditorStore } from './stores/editorStore';
import { useFileStore } from './stores/fileStore';
import { useUIStore } from './stores/uiStore';
import { useSettingsStore } from './stores/settingsStore';
import { useTheme } from './hooks/useTheme';
import { useSearch } from './hooks/useSearch';
import { useOutline } from './hooks/useOutline';
import { useAutoSave } from './hooks/useAutoSave';
import { useCrashRecovery } from './hooks/useCrashRecovery';
import { useAutoUpdate } from './hooks/useAutoUpdate';
import { useDragDrop, createDefaultDropHandler } from './hooks/useDragDrop';
import { useUnsavedChanges } from './hooks/useUnsavedChanges';
import { useCommandPaletteShortcuts } from './hooks/useCommandPaletteShortcuts';
import { countWords, countCharacters } from './lib/text-utils';
import { generateHtml } from './lib/export-html';
import { exportToPdf } from './lib/export-pdf';
import * as bridge from './lib/tauri-bridge';
import type { MilkdownEditorRef } from './components/editor/MilkdownEditor';
import type { SourceModeEditorRef } from './components/editor/SourceModeEditor';

/**
 * Decode file path from URI (handles Windows file:// paths).
 */
function decodePath(path: string): string {
  try {
    return decodeURIComponent(path.replace(/^file:\/\//, ''));
  } catch {
    return path;
  }
}

const WORKSPACE_KEY = 'typora-self-workspace';

export default function App() {
  const { t } = useTranslation();
  const { isDark } = useTheme();

  // ── Store selectors ──────────────────────────────────────────────
  const editorMode = useEditorStore((s) => s.mode);
  const toggleMode = useEditorStore((s) => s.toggleMode);
  const setDirty = useEditorStore((s) => s.setDirty);
  const setCounts = useEditorStore((s) => s.setCounts);
  const isFocusMode = useEditorStore((s) => s.isFocusMode);

  const activeTab = useFileStore((s) => s.getActiveTab());
  const openTab = useFileStore((s) => s.openTab);
  const updateTabContent = useFileStore((s) => s.updateTabContent);

  const showSidebar = useUIStore((s) => s.showSidebar);
  const showStatusBar = useUIStore((s) => s.showStatusBar);
  const showFindReplace = useUIStore((s) => s.showFindReplace);
  const showQuickOpen = useUIStore((s) => s.showQuickOpen);
  const showCommandPalette = useUIStore((s) => s.showCommandPalette);
  const showSettingsDialog = useUIStore((s) => s.showSettingsDialog);
  const toggleFindReplace = useUIStore((s) => s.toggleFindReplace);
  const toggleQuickOpen = useUIStore((s) => s.toggleQuickOpen);
  const toggleSettingsDialog = useUIStore((s) => s.toggleSettingsDialog);
  const hideAllOverlays = useUIStore((s) => s.hideAllOverlays);
  const setSidebarTab = useUIStore((s) => s.setSidebarTab);

  const { showLineNumber, contentTheme, autoSave, autoSaveInterval } = useSettingsStore();

  // ── Editor refs ──────────────────────────────────────────────────
  const milkdownRef = useRef<MilkdownEditorRef>(null);
  const sourceRef = useRef<SourceModeEditorRef>(null);

  // Current content from the active tab
  const currentContent = activeTab?.content ?? '';

  // ── Outline navigation ───────────────────────────────────────────
  // Extracts headings from the current content with debounced updates.
  // Listens for cursor changes via custom 'editor-cursor-change' events.
  const { headings, activeHeadingId, scrollToHeading } = useOutline(currentContent);

  /** Handle heading click from the outline sidebar. */
  const handleHeadingClick = useCallback(
    (heading: { id: string; level: number; text: string; position: number }) => {
      scrollToHeading(heading);
      // Also dispatch event so the editor can scroll to the position
      window.dispatchEvent(
        new CustomEvent('outline-scroll-to', {
          detail: { position: heading.position, headingId: heading.id },
        })
      );
    },
    [scrollToHeading]
  );

  // ── Find & Replace ───────────────────────────────────────────────
  const [showReplace, setShowReplace] = useState(false);
  const search = useSearch({
    content: currentContent,
    onReplace: useCallback(
      (newContent: string) => {
        if (activeTab) {
          updateTabContent(activeTab.id, newContent);
        }
      },
      [activeTab, updateTabContent]
    ),
  });

  // ── Content change handler ───────────────────────────────────────
  const handleContentChange = useCallback(
    (content: string) => {
      if (activeTab) {
        updateTabContent(activeTab.id, content);
        const words = countWords(content);
        const chars = countCharacters(content);
        setCounts(words, chars, 0);
      }
    },
    [activeTab, updateTabContent, setCounts]
  );

  /** Read current content from whichever editor is active. */
  const getCurrentEditorContent = useCallback(() => {
    if (editorMode === 'wysiwyg') {
      return milkdownRef.current?.getMarkdown() ?? activeTab?.content ?? '';
    }
    return sourceRef.current?.getValue() ?? activeTab?.content ?? '';
  }, [activeTab?.content, editorMode]);

  // ── Auto-save ────────────────────────────────────────────────────
  // Automatically saves the active file at the configured interval.
  // Only activates when the file has a path (not untitled) and autoSave is enabled.
  useAutoSave({
    content: currentContent,
    filePath: activeTab?.filePath ?? null,
    enabled: autoSave && !!activeTab?.filePath,
    interval: autoSaveInterval,
    onSave: useCallback(
      async (content: string, filePath: string) => {
        await bridge.writeFile(filePath, content);
        if (activeTab) {
          useFileStore.getState().markTabClean(activeTab.id);
          setDirty(false);
        }
      },
      [activeTab, setDirty]
    ),
    onDirtyChange: useCallback(
      (dirty: boolean) => setDirty(dirty),
      [setDirty]
    ),
  });

  // ── Crash recovery ───────────────────────────────────────────────
  // On mount, checks for unsaved backups from a previous session.
  // If found, shows a dialog allowing the user to restore them.
  const { showRecovery, dismissRecovery } = useCrashRecovery();

  const handleRecoveryRestore = useCallback(
    (content: string, filePath: string) => {
      openTab(filePath, content);
    },
    [openTab]
  );

  // ── Auto-update ─────────────────────────────────────────────────
  // Checks for app updates on mount and periodically.
  const updateState = useAutoUpdate();
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);

  // Show update dialog when an update is available
  useEffect(() => {
    if (updateState.status === 'available') {
      setShowUpdateDialog(true);
    }
  }, [updateState.status]);

  // ── Drag-and-drop file opening ──────────────────────────────────
  // Opens files dropped onto the window.
  const handleFileDrop = useCallback(
    (paths: string[]) => {
      const handler = createDefaultDropHandler(openTab);
      handler(paths);
    },
    [openTab]
  );
  useDragDrop({ onFileDrop: handleFileDrop });

  // ── Unsaved changes guard ───────────────────────────────────────
  // Shows browser's native "unsaved changes" dialog on window close.
  useUnsavedChanges();

  // ── Command palette shortcuts ────────────────────────────────────
  // Registers Ctrl+Shift+P to toggle the command palette.
  useCommandPaletteShortcuts();

  // ── File operations ──────────────────────────────────────────────
  const handleNewFile = useCallback(() => {
    openTab('', '# Untitled\n\nStart writing here...\n');
  }, [openTab]);

  const handleOpenFile = useCallback(async () => {
    try {
      const selected = await bridge.openFilePicker();
      if (selected) {
        const content = await bridge.readFile(selected);
        openTab(selected, content);
      }
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  }, [openTab]);

  const handleOpenFolder = useCallback(async () => {
    try {
      const selected = await bridge.openFolderPicker();
      if (!selected) return;

      localStorage.setItem(WORKSPACE_KEY, selected);
      window.dispatchEvent(
        new CustomEvent<string>('typora-self-workspace-change', { detail: selected })
      );
      useUIStore.setState({ showSidebar: true });
      setSidebarTab('files');

      if (!useFileStore.getState().getActiveTab()) {
        openTab('', '# Untitled\n\nStart writing here...\n');
      }
    } catch (error) {
      console.error('Failed to open folder:', error);
    }
  }, [openTab, setSidebarTab]);

  const handleSaveFile = useCallback(async () => {
    if (!activeTab) return;
    const content = getCurrentEditorContent();

    if (!activeTab.filePath) {
      try {
        const selected = await bridge.saveFilePicker('untitled.md');
        if (selected) {
          await bridge.writeFile(selected, content);
          updateTabContent(activeTab.id, content);
          useFileStore.getState().updateTabFilePath(activeTab.id, selected);
          useFileStore.getState().markTabClean(activeTab.id);
          setDirty(false);
        }
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    } else {
      try {
        await bridge.writeFile(activeTab.filePath, content);
        updateTabContent(activeTab.id, content);
        useFileStore.getState().markTabClean(activeTab.id);
        setDirty(false);
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    }
  }, [activeTab, getCurrentEditorContent, setDirty, updateTabContent]);

  const handleExportHtml = useCallback(async () => {
    if (!activeTab) return;
    const content = getCurrentEditorContent();

    try {
      const defaultName = activeTab.fileName.replace(/\.(md|markdown|txt)$/i, '') || 'untitled';
      const selected = await save({
        defaultPath: `${defaultName}.html`,
        filters: [{ name: 'HTML', extensions: ['html', 'htm'] }],
      });

      if (selected) {
        const decodedPath = decodePath(selected as string);
        const targetPath = /\.(html|htm)$/i.test(decodedPath)
          ? decodedPath
          : `${decodedPath}.html`;
        const html = generateHtml({
          content,
          theme: contentTheme,
          title: activeTab.fileName,
        });
        await bridge.saveHtmlFile(html, targetPath);
      }
    } catch (error) {
      console.error('Failed to export HTML:', error);
    }
  }, [activeTab, contentTheme, getCurrentEditorContent]);

  const handleExportPdf = useCallback(async () => {
    if (!activeTab) return;
    try {
      await exportToPdf();
    } catch (error) {
      console.error('Failed to export PDF:', error);
    }
  }, [activeTab]);

  // ── Keyboard shortcuts ───────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;

      if (isCtrl && e.key === 'n') {
        e.preventDefault();
        handleNewFile();
      } else if (isCtrl && e.key === 'o') {
        e.preventDefault();
        handleOpenFile();
      } else if (isCtrl && e.key === 's') {
        e.preventDefault();
        handleSaveFile();
      } else if (isCtrl && e.key === '/') {
        e.preventDefault();
        toggleMode();
      } else if (isCtrl && e.key === 'f') {
        e.preventDefault();
        toggleFindReplace();
      } else if (isCtrl && e.key === 'p') {
        e.preventDefault();
        toggleQuickOpen();
      } else if (e.key === 'F8') {
        e.preventDefault();
        useEditorStore.getState().setFocusMode(!isFocusMode);
      } else if (isCtrl && e.key === ',') {
        e.preventDefault();
        toggleSettingsDialog();
      } else if (e.key === 'Escape') {
        if (showFindReplace || showQuickOpen || showCommandPalette || showSettingsDialog) {
          hideAllOverlays();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleNewFile,
    handleOpenFile,
    handleSaveFile,
    toggleMode,
    toggleFindReplace,
    toggleQuickOpen,
    toggleSettingsDialog,
    isFocusMode,
    showFindReplace,
    showQuickOpen,
    showCommandPalette,
    showSettingsDialog,
    hideAllOverlays,
  ]);

  // ── Welcome screen (no tabs open) ────────────────────────────────
  if (!activeTab) {
    return (
      <div className="h-screen w-screen flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-6">
            <h1 className="text-3xl font-bold text-[var(--color-foreground)]">
              {t('app.name')}
            </h1>
            <p className="text-[var(--color-muted)] text-lg">
              A Typora-like Markdown Editor
            </p>
            <div className="flex flex-col gap-3 items-center">
              <button
                onClick={handleNewFile}
                className="px-6 py-2.5 bg-[var(--color-accent)] text-white rounded-lg hover:opacity-90 transition-opacity w-48"
              >
                {t('file.new')}
              </button>
              <button
                onClick={handleOpenFile}
                className="px-6 py-2.5 border border-[var(--color-border)] rounded-lg hover:bg-[var(--color-border)] transition-colors w-48"
              >
                {t('file.open')}
              </button>
              <button
                onClick={handleOpenFolder}
                className="px-6 py-2.5 border border-[var(--color-border)] rounded-lg hover:bg-[var(--color-border)] transition-colors w-48"
              >
                Open Folder
              </button>
            </div>
            <div className="text-sm text-[var(--color-muted)] mt-8 space-y-1">
              <p>Ctrl+N New | Ctrl+O Open | Ctrl+/ Toggle Source</p>
            </div>
          </div>
        </div>

        {/* Crash recovery dialog */}
        {showRecovery && (
          <CrashRecoveryDialog
            onRecovered={handleRecoveryRestore}
            onDismiss={dismissRecovery}
          />
        )}
      </div>
    );
  }

  // ── Main editor view ─────────────────────────────────────────────
  return (
    <div
      className={`h-screen w-screen flex flex-col ${isDark ? 'dark' : ''} ${
        isFocusMode ? 'focus-mode' : ''
      }`}
    >
      {/* Tab bar */}
      <TabBar
        onNewFile={handleNewFile}
        onOpenFolder={handleOpenFolder}
        onSave={handleSaveFile}
        onExportHtml={handleExportHtml}
        onExportPdf={handleExportPdf}
      />

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar with file explorer and outline */}
        {showSidebar && (
          <Sidebar
            headings={headings}
            activeHeadingId={activeHeadingId}
            onHeadingClick={handleHeadingClick}
          />
        )}

        {/* Editor area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Find & Replace Bar */}
          {showFindReplace && (
            <FindReplaceBar
              query={search.query}
              replaceQuery={search.replaceQuery}
              isCaseSensitive={search.isCaseSensitive}
              isWholeWord={search.isWholeWord}
              isRegex={search.isRegex}
              matchCount={search.matchCount}
              currentMatchIndex={search.currentMatchIndex}
              showReplace={showReplace}
              onQueryChange={search.setQuery}
              onReplaceQueryChange={search.setReplaceQuery}
              onCaseSensitiveChange={search.setCaseSensitive}
              onWholeWordChange={search.setWholeWord}
              onRegexChange={search.setRegex}
              onFindNext={search.findNext}
              onFindPrevious={search.findPrevious}
              onReplaceCurrent={search.replaceCurrent}
              onReplaceAll={search.replaceAll}
              onClose={() => toggleFindReplace()}
              onToggleReplace={() => setShowReplace((v) => !v)}
            />
          )}

          {/* Editor */}
          <div
            className={`flex-1 overflow-hidden bg-[var(--editor-bg)] ${
              isFocusMode ? 'focus-mode' : ''
            }`}
          >
            {editorMode === 'wysiwyg' ? (
              <MilkdownEditor
                key={activeTab.id}
                ref={milkdownRef}
                value={currentContent}
                onChange={handleContentChange}
              />
            ) : (
              <SourceModeEditor
                key={activeTab.id}
                ref={sourceRef}
                value={currentContent}
                onChange={handleContentChange}
                isDark={isDark}
                showLineNumber={showLineNumber}
              />
            )}
          </div>
        </div>
      </div>

      {/* Status bar */}
      {showStatusBar && <StatusBar />}

      {/* Quick Open Modal */}
      {showQuickOpen && <QuickOpen onClose={() => toggleQuickOpen()} />}

      {/* Command Palette */}
      {showCommandPalette && <CommandPalette />}

      {/* Settings Dialog */}
      {showSettingsDialog && <SettingsDialog />}

      {/* Update Dialog */}
      {showUpdateDialog && (
        <UpdateDialog
          updateState={updateState}
          onClose={() => setShowUpdateDialog(false)}
        />
      )}

      {/* Crash Recovery Dialog */}
      {showRecovery && (
        <CrashRecoveryDialog
          onRecovered={handleRecoveryRestore}
          onDismiss={dismissRecovery}
        />
      )}
    </div>
  );
}
