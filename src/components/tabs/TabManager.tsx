import { useEffect, useRef, useCallback } from 'react';
import { useFileStore } from '../stores/fileStore';
import { useEditorStore } from '../stores/editorStore';
import { MilkdownEditor, MilkdownEditorRef } from './editor/MilkdownEditor';
import { SourceModeEditor, SourceModeEditorRef } from './editor/SourceModeEditor';
import { useSettingsStore } from '../stores/settingsStore';
import { useTheme } from '../hooks/useTheme';

interface TabManagerProps {
  onContentChange: (content: string) => void;
}

// Store editor instances per tab
const editorRefs = new Map<string, { milkdown: MilkdownEditorRef | null; source: SourceModeEditorRef | null }>();

// Store serialized state per tab
interface TabEditorState {
  content: string;
  cursorPos: number;
  scrollTop: number;
}

const tabStates = new Map<string, TabEditorState>();

export function TabManager({ onContentChange }: TabManagerProps) {
  const activeTab = useFileStore((s) => s.getActiveTab());
  const editorMode = useEditorStore((s) => s.mode);
  const { isDark } = useTheme();
  const { showLineNumber } = useSettingsStore();
  
  // Refs for the current active tab's editors
  const currentMilkdownRef = useRef<MilkdownEditorRef>(null);
  const currentSourceRef = useRef<SourceModeEditorRef>(null);

  // Save current tab state before switching
  const saveCurrentTabState = useCallback(() => {
    if (!activeTab) return;
    
    const state: TabEditorState = {
      content: activeTab.content,
      cursorPos: 0,
      scrollTop: 0,
    };
    
    // Try to get cursor position from source editor
    if (currentSourceRef.current && editorMode === 'source') {
      // SourceModeEditor would need to expose cursor position
      // For now, we store content
    }
    
    tabStates.set(activeTab.id, state);
  }, [activeTab, editorMode]);

  // Save state when tab changes or unmounts
  useEffect(() => {
    return () => {
      saveCurrentTabState();
    };
  }, [saveCurrentTabState]);

  // Handle content change
  const handleContentChange = useCallback((content: string) => {
    if (activeTab) {
      // Update stored state
      tabStates.set(activeTab.id, {
        content,
        cursorPos: 0,
        scrollTop: 0,
      });
      onContentChange(content);
    }
  }, [activeTab, onContentChange]);

  if (!activeTab) {
    return null;
  }

  // Get stored state for this tab
  const storedState = tabStates.get(activeTab.id);
  const currentContent = storedState?.content ?? activeTab.content;

  return (
    <div className="h-full w-full">
      {editorMode === 'wysiwyg' ? (
        <MilkdownEditor
          ref={currentMilkdownRef}
          value={currentContent}
          onChange={handleContentChange}
        />
      ) : (
        <SourceModeEditor
          ref={currentSourceRef}
          value={currentContent}
          onChange={handleContentChange}
          isDark={isDark}
          showLineNumber={showLineNumber}
        />
      )}
    </div>
  );
}
