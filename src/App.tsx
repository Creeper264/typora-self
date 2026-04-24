import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { MilkdownEditor } from './components/editor/MilkdownEditor';
import { SourceModeEditor } from './components/editor/SourceModeEditor';
import { TabBar } from './components/tabs/TabBar';
import { Sidebar } from './components/layout/Sidebar';
import { StatusBar } from './components/layout/StatusBar';
import { useEditorStore } from './stores/editorStore';
import { useFileStore } from './stores/fileStore';
import { useUIStore } from './stores/uiStore';
import { useSettingsStore } from './stores/settingsStore';
import { useTheme } from './hooks/useTheme';
import { countWords, countCharacters, extractHeadings } from './lib/text-utils';
import * as bridge from './lib/tauri-bridge';
import type { MilkdownEditorRef } from './components/editor/MilkdownEditor';
import type { SourceModeEditorRef } from './components/editor/SourceModeEditor';
import type { HeadingItem } from './types/editor';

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
  const toggleFindReplace = useUIStore((s) => s.toggleFindReplace);

  const { showLineNumber } = useSettingsStore();

  // Editor refs
  const milkdownRef = useRef<MilkdownEditorRef>(null);
  const sourceRef = useRef<SourceModeEditorRef>(null);

  // State
  const [, setHeadings] = useState<HeadingItem[]>([]);

  // Current content
  const currentContent = activeTab?.content || '';

  // Handle content change
  const handleContentChange = useCallback((content: string) => {
    if (activeTab) {
      updateTabContent(activeTab.id, content);

      // Update counts
      const words = countWords(content);
      const chars = countCharacters(content);
      setCounts(words, chars, 0);

      // Update headings
      const newHeadings = extractHeadings(content);
      setHeadings(newHeadings);
    }
  }, [activeTab, updateTabContent, setCounts]);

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
      } else if (e.key === 'F8') {
        e.preventDefault();
        useEditorStore.getState().setFocusMode(!isFocusMode);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNewFile, handleOpenFile, handleSaveFile, toggleMode, toggleFindReplace, isFocusMode]);

  // Welcome screen when no tabs are open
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
    <div className={`h-screen w-screen flex flex-col ${isDark ? 'dark' : ''} ${isFocusMode ? 'focus-mode' : ''}`}>
      {/* Tab bar */}
      <TabBar />

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {showSidebar && <Sidebar />}

        {/* Editor area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Editor */}
          <div className={`flex-1 overflow-hidden bg-[var(--editor-bg)] ${isFocusMode ? 'focus-mode' : ''}`}>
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
    </div>
  );
}
