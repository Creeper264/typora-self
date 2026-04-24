import { useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MilkdownEditor } from './components/editor/MilkdownEditor';
import { SourceModeEditor } from './components/editor/SourceModeEditor';
import { TabBar } from './components/tabs/TabBar';
import { Sidebar } from './components/layout/Sidebar';
import { StatusBar } from './components/layout/StatusBar';
import { FindReplaceBar } from './components/search/FindReplaceBar';
import { QuickOpen } from './components/command-palette/QuickOpen';
import { useEditorStore } from './stores/editorStore';
import { useFileStore } from './stores/fileStore';
import { useUIStore } from './stores/uiStore';
import { useSettingsStore } from './stores/settingsStore';
import { useTheme } from './hooks/useTheme';
import { useSearch } from './hooks/useSearch';
import { countWords, countCharacters } from './lib/text-utils';
import * as bridge from './lib/tauri-bridge';
import type { MilkdownEditorRef } from './components/editor/MilkdownEditor';
import type { SourceModeEditorRef } from './components/editor/SourceModeEditor';

export default function App() {
  const { t } = useTranslation();
  const { isDark } = useTheme();

  // Stores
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
  const toggleFindReplace = useUIStore((s) => s.toggleFindReplace);
  const toggleQuickOpen = useUIStore((s) => s.toggleQuickOpen);
  const hideAllOverlays = useUIStore((s) => s.hideAllOverlays);

  const { showLineNumber } = useSettingsStore();

  // Editor refs
  const milkdownRef = useRef<MilkdownEditorRef>(null);
  const sourceRef = useRef<SourceModeEditorRef>(null);

  // Current content
  const currentContent = activeTab?.content || '';

  // Find & Replace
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

  // Handle content change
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

  // File operations
  const handleNewFile = useCallback(() => {
    openTab('', '# Untitled\n\nStart writing here...\n');
  }, [openTab]);

  const handleOpenFile = useCallback(async () => {
    try {
      const path = await bridge.openFilePicker();
      if (path) {
        const content = await bridge.readFile(path);
        openTab(path, content);
      }
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  }, [openTab]);

  const handleSaveFile = useCallback(async () => {
    if (!activeTab) return;

    if (!activeTab.filePath) {
      try {
        const path = await bridge.saveFilePicker(activeTab.fileName || 'untitled.md');
        if (path) {
          await bridge.writeFile(path, activeTab.content);
          useFileStore.getState().updateTabFilePath(activeTab.id, path);
          useFileStore.getState().markTabClean(activeTab.id);
          setDirty(false);
        }
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    } else {
      try {
        await bridge.writeFile(activeTab.filePath, activeTab.content);
        useFileStore.getState().markTabClean(activeTab.id);
        setDirty(false);
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    }
  }, [activeTab, setDirty]);

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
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
      } else if (e.key === 'Escape') {
        if (showFindReplace || showQuickOpen) {
          hideAllOverlays();
        }
      }
    },
    [
      handleNewFile,
      handleOpenFile,
      handleSaveFile,
      toggleMode,
      toggleFindReplace,
      toggleQuickOpen,
      isFocusMode,
      showFindReplace,
      showQuickOpen,
      hideAllOverlays,
    ]
  );

  // Welcome screen when no tabs are open
  if (!activeTab) {
    return (
      <div className="h-screen w-screen flex flex-col" onKeyDown={handleKeyDown as unknown as React.KeyboardEventHandler}>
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
            </div>
            <div className="text-sm text-[var(--color-muted)] mt-8 space-y-1">
              <p>Ctrl+N New | Ctrl+O Open | Ctrl+/ Toggle Source</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`h-screen w-screen flex flex-col ${isDark ? 'dark' : ''} ${
        isFocusMode ? 'focus-mode' : ''
      }`}
      onKeyDown={handleKeyDown as unknown as React.KeyboardEventHandler}
    >
      {/* Tab bar */}
      <TabBar />

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {showSidebar && <Sidebar />}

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
                ref={milkdownRef}
                value={currentContent}
                onChange={handleContentChange}
              />
            ) : (
              <SourceModeEditor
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
    </div>
  );
}
