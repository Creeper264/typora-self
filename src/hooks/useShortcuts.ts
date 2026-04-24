import { useEffect, useCallback } from 'react';
import { useCommandStore } from '../stores/commandStore';
import { useEditorStore } from '../stores/editorStore';
import { useUIStore } from '../stores/uiStore';
import { useFileStore } from '../stores/fileStore';
import * as bridge from '../lib/tauri-bridge';

// Platform detection: Cmd on macOS, Ctrl elsewhere
const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
export const modKey = isMac ? 'Cmd' : 'Ctrl';
export const modFlag = isMac ? 'metaKey' : 'ctrlKey';

export interface ShortcutDef {
  id: string;
  key: string; // e.g. 'ctrl+n', 'ctrl+shift+s', 'f8'
  label: string;
  labelZh?: string;
  category: string;
  action: () => void;
}

// Normalize a keyboard event into a shortcut key string
function eventToKey(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey) parts.push('ctrl');
  if (e.metaKey) parts.push('meta');
  if (e.altKey) parts.push('alt');
  if (e.shiftKey) parts.push('shift');

  // Normalize the key
  let key = e.key.toLowerCase();
  // Map special keys
  const keyMap: Record<string, string> = {
    ' ': 'space',
    '/': '/',
    '\\': '\\',
  };
  key = keyMap[key] || key;

  // For F-keys and special keys, use them as-is
  if (key.startsWith('f') && key.length > 1 && /^\d+$/.test(key.slice(1))) {
    parts.push(key);
  } else if (key === 'escape') {
    parts.push('escape');
  } else if (key === 'enter') {
    parts.push('enter');
  } else if (key === 'tab') {
    parts.push('tab');
  } else if (key === 'backspace') {
    parts.push('backspace');
  } else if (key === 'delete') {
    parts.push('delete');
  } else if (key === 'arrowup') {
    parts.push('arrowup');
  } else if (key === 'arrowdown') {
    parts.push('arrowdown');
  } else if (key === '/') {
    parts.push('/');
  } else {
    parts.push(key);
  }

  return parts.join('+');
}

// Build shortcut key from definition (platform-aware)
export function shortcutToPlatform(shortcut: string): string {
  return shortcut.replace(/\bctrl\b/gi, modKey).replace(/\bmeta\b/gi, modKey);
}

// Convert shortcut definition key to display string
export function formatShortcut(shortcut: string): string {
  return shortcut
    .replace(/\bctrl\b/gi, modKey)
    .replace(/\bmeta\b/gi, modKey)
    .split('+')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(isMac ? ' ' : '+');
}

// Check for shortcut conflicts
export function findConflicts(shortcuts: ShortcutDef[]): Map<string, ShortcutDef[]> {
  const keyMap = new Map<string, ShortcutDef[]>();
  for (const s of shortcuts) {
    const normalized = s.key.toLowerCase();
    const existing = keyMap.get(normalized) || [];
    existing.push(s);
    keyMap.set(normalized, existing);
  }
  const conflicts = new Map<string, ShortcutDef[]>();
  for (const [key, defs] of keyMap) {
    if (defs.length > 1) {
      conflicts.set(key, defs);
    }
  }
  return conflicts;
}

// Centralized shortcut definitions - created inside the hook to access stores
function getShortcutDefs(): ShortcutDef[] {
  const editorStore = useEditorStore.getState();
  const uiStore = useUIStore.getState();
  const fileStore = useFileStore.getState();
  const commandStore = useCommandStore.getState();

  return [
    // === File ===
    {
      id: 'file.new',
      key: 'ctrl+n',
      label: 'New File',
      labelZh: '新建文件',
      category: 'File',
      action: () => fileStore.openTab('', '# Untitled\n\nStart writing here...\n'),
    },
    {
      id: 'file.open',
      key: 'ctrl+o',
      label: 'Open File',
      labelZh: '打开文件',
      category: 'File',
      action: async () => {
        try {
          const path = await bridge.openFilePicker();
          if (path) {
            const content = await bridge.readFile(path);
            fileStore.openTab(path, content);
          }
        } catch (error) {
          console.error('Failed to open file:', error);
        }
      },
    },
    {
      id: 'file.save',
      key: 'ctrl+s',
      label: 'Save',
      labelZh: '保存',
      category: 'File',
      action: async () => {
        const activeTab = fileStore.getActiveTab();
        if (!activeTab) return;
        if (!activeTab.filePath) {
          try {
            const path = await bridge.saveFilePicker(activeTab.fileName || 'untitled.md');
            if (path) {
              await bridge.writeFile(path, activeTab.content);
              fileStore.updateTabFilePath(activeTab.id, path);
              fileStore.markTabClean(activeTab.id);
              editorStore.setDirty(false);
            }
          } catch (error) {
            console.error('Failed to save file:', error);
          }
        } else {
          try {
            await bridge.writeFile(activeTab.filePath, activeTab.content);
            fileStore.markTabClean(activeTab.id);
            editorStore.setDirty(false);
          } catch (error) {
            console.error('Failed to save file:', error);
          }
        }
      },
    },
    {
      id: 'file.saveAs',
      key: 'ctrl+shift+s',
      label: 'Save As',
      labelZh: '另存为',
      category: 'File',
      action: async () => {
        const activeTab = fileStore.getActiveTab();
        if (!activeTab) return;
        try {
          const path = await bridge.saveFilePicker(activeTab.fileName || 'untitled.md');
          if (path) {
            await bridge.writeFile(path, activeTab.content);
            fileStore.updateTabFilePath(activeTab.id, path);
            fileStore.markTabClean(activeTab.id);
            editorStore.setDirty(false);
          }
        } catch (error) {
          console.error('Failed to save as:', error);
        }
      },
    },
    {
      id: 'file.closeTab',
      key: 'ctrl+w',
      label: 'Close Tab',
      labelZh: '关闭标签页',
      category: 'File',
      action: () => {
        const activeTab = fileStore.getActiveTab();
        if (activeTab) {
          fileStore.closeTab(activeTab.id);
        }
      },
    },

    // === Edit ===
    {
      id: 'edit.undo',
      key: 'ctrl+z',
      label: 'Undo',
      labelZh: '撤销',
      category: 'Edit',
      action: () => document.execCommand('undo'),
    },
    {
      id: 'edit.redo',
      key: 'ctrl+y',
      label: 'Redo',
      labelZh: '重做',
      category: 'Edit',
      action: () => document.execCommand('redo'),
    },
    {
      id: 'edit.redoAlt',
      key: 'ctrl+shift+z',
      label: 'Redo (Alt)',
      labelZh: '重做 (备选)',
      category: 'Edit',
      action: () => document.execCommand('redo'),
    },
    // Cut/Copy/Paste/SelectAll are handled natively by the browser/editor

    // === View ===
    {
      id: 'view.sourceMode',
      key: 'ctrl+/',
      label: 'Toggle Source Mode',
      labelZh: '切换源码模式',
      category: 'View',
      action: () => editorStore.toggleMode(),
    },
    {
      id: 'view.outline',
      key: 'ctrl+shift+l',
      label: 'Toggle Outline',
      labelZh: '切换大纲',
      category: 'View',
      action: () => {
        uiStore.toggleSidebar();
        uiStore.setSidebarTab('outline');
      },
    },
    {
      id: 'view.focusMode',
      key: 'f8',
      label: 'Focus Mode',
      labelZh: '专注模式',
      category: 'View',
      action: () => editorStore.setFocusMode(!editorStore.isFocusMode),
    },
    {
      id: 'view.sidebar',
      key: 'ctrl+shift+e',
      label: 'Toggle Sidebar',
      labelZh: '切换侧边栏',
      category: 'View',
      action: () => uiStore.toggleSidebar(),
    },
    {
      id: 'view.statusBar',
      key: 'ctrl+shift+b',
      label: 'Toggle Status Bar',
      labelZh: '切换状态栏',
      category: 'View',
      action: () => uiStore.toggleStatusBar(),
    },

    // === Search ===
    {
      id: 'search.find',
      key: 'ctrl+f',
      label: 'Find',
      labelZh: '查找',
      category: 'Search',
      action: () => uiStore.toggleFindReplace(),
    },
    {
      id: 'search.quickOpen',
      key: 'ctrl+p',
      label: 'Quick Open',
      labelZh: '快速打开',
      category: 'Search',
      action: () => uiStore.toggleQuickOpen(),
    },
    {
      id: 'search.commandPalette',
      key: 'ctrl+shift+p',
      label: 'Command Palette',
      labelZh: '命令面板',
      category: 'Search',
      action: () => uiStore.toggleCommandPalette(),
    },

    // === Format ===
    {
      id: 'format.bold',
      key: 'ctrl+b',
      label: 'Bold',
      labelZh: '加粗',
      category: 'Format',
      action: () => document.execCommand('bold'),
    },
    {
      id: 'format.italic',
      key: 'ctrl+i',
      label: 'Italic',
      labelZh: '斜体',
      category: 'Format',
      action: () => document.execCommand('italic'),
    },
    {
      id: 'format.link',
      key: 'ctrl+k',
      label: 'Insert Link',
      labelZh: '插入链接',
      category: 'Format',
      action: () => {
        // Trigger link insertion via command store
        commandStore.executeCommand('format.link');
      },
    },

    // === Paragraph ===
    {
      id: 'paragraph.heading0',
      key: 'ctrl+0',
      label: 'Paragraph',
      labelZh: '正文',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'p'),
    },
    {
      id: 'paragraph.heading1',
      key: 'ctrl+1',
      label: 'Heading 1',
      labelZh: '标题 1',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'h1'),
    },
    {
      id: 'paragraph.heading2',
      key: 'ctrl+2',
      label: 'Heading 2',
      labelZh: '标题 2',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'h2'),
    },
    {
      id: 'paragraph.heading3',
      key: 'ctrl+3',
      label: 'Heading 3',
      labelZh: '标题 3',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'h3'),
    },
    {
      id: 'paragraph.heading4',
      key: 'ctrl+4',
      label: 'Heading 4',
      labelZh: '标题 4',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'h4'),
    },
    {
      id: 'paragraph.heading5',
      key: 'ctrl+5',
      label: 'Heading 5',
      labelZh: '标题 5',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'h5'),
    },
    {
      id: 'paragraph.heading6',
      key: 'ctrl+6',
      label: 'Heading 6',
      labelZh: '标题 6',
      category: 'Paragraph',
      action: () => document.execCommand('formatBlock', false, 'h6'),
    },
    {
      id: 'paragraph.math',
      key: 'ctrl+shift+m',
      label: 'Math Block',
      labelZh: '数学公式',
      category: 'Paragraph',
      action: () => commandStore.executeCommand('paragraph.math'),
    },
    {
      id: 'paragraph.table',
      key: 'ctrl+t',
      label: 'Insert Table',
      labelZh: '插入表格',
      category: 'Paragraph',
      action: () => commandStore.executeCommand('paragraph.table'),
    },

    // === Escape ===
    {
      id: 'general.escape',
      key: 'escape',
      label: 'Close Overlay',
      labelZh: '关闭浮层',
      category: 'General',
      action: () => uiStore.hideAllOverlays(),
    },
  ];
}

// Build a lookup map from shortcut key string -> ShortcutDef
function buildShortcutMap(shortcuts: ShortcutDef[]): Map<string, ShortcutDef> {
  const map = new Map<string, ShortcutDef>();
  for (const s of shortcuts) {
    map.set(s.key.toLowerCase(), s);
  }
  return map;
}

/**
 * Centralized keyboard shortcuts hook.
 * Registers all shortcuts globally and syncs them with the command store.
 */
export function useShortcuts() {
  const registerCommand = useCommandStore((s) => s.registerCommand);
  const unregisterCommand = useCommandStore((s) => s.unregisterCommand);

  const shortcuts = getShortcutDefs();

  // Sync shortcuts to command store
  useEffect(() => {
    for (const s of shortcuts) {
      registerCommand({
        id: s.id,
        label: s.label,
        labelZh: s.labelZh,
        shortcut: formatShortcut(s.key),
        category: s.category,
        action: s.action,
      });
    }
    return () => {
      for (const s of shortcuts) {
        unregisterCommand(s.id);
      }
    };
  }, [registerCommand, unregisterCommand, shortcuts]);

  // Global keydown handler
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Don't intercept when typing in input/textarea unless it's a global shortcut
      const target = e.target as HTMLElement;
      const isInputField =
        target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

      const keyStr = eventToKey(e);
      const shortcutMap = buildShortcutMap(shortcuts);
      const shortcut = shortcutMap.get(keyStr);

      if (!shortcut) return;

      // In input fields, only allow escape and specific global shortcuts
      if (isInputField) {
        const allowedInInput = ['escape', 'ctrl+n', 'ctrl+o', 'ctrl+s', 'ctrl+shift+s', 'ctrl+w'];
        if (!allowedInInput.includes(keyStr)) return;
      }

      e.preventDefault();
      e.stopPropagation();
      shortcut.action();
    },
    [shortcuts]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleKeyDown]);

  return { shortcuts, formatShortcut, findConflicts: () => findConflicts(shortcuts) };
}
