import { describe, it, expect, beforeEach } from 'vitest';
import { useFileStore } from '../fileStore';

describe('fileStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useFileStore.setState({
      openTabs: [],
      activeTabId: null,
      recentFiles: [],
    });
  });

  describe('openTab', () => {
    it('should create a new tab and set it as active', () => {
      const id = useFileStore.getState().openTab('', '# Hello\n');
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(1);
      expect(state.activeTabId).toBe(id);
      expect(state.openTabs[0].content).toBe('# Hello\n');
      expect(state.openTabs[0].filePath).toBe('');
      expect(state.openTabs[0].isDirty).toBe(false);
    });

    it('should create a tab with a file path', () => {
      useFileStore.getState().openTab('/path/to/file.md', 'content');
      const state = useFileStore.getState();

      expect(state.openTabs[0].filePath).toBe('/path/to/file.md');
      expect(state.openTabs[0].fileName).toBe('file.md');
    });

    it('should create multiple tabs', () => {
      useFileStore.getState().openTab('', 'first');
      useFileStore.getState().openTab('', 'second');
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(2);
      expect(state.openTabs[0].content).toBe('first');
      expect(state.openTabs[1].content).toBe('second');
    });

    it('should add to recent files', () => {
      useFileStore.getState().openTab('/path/to/file.md', 'content');
      const state = useFileStore.getState();

      expect(state.recentFiles).toHaveLength(1);
      expect(state.recentFiles[0].path).toBe('/path/to/file.md');
    });
  });

  describe('closeTab', () => {
    it('should close a tab', () => {
      const id = useFileStore.getState().openTab('', 'content');
      useFileStore.getState().closeTab(id);
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(0);
      expect(state.activeTabId).toBeNull();
    });

    it('should switch to adjacent tab when closing active tab', () => {
      const id1 = useFileStore.getState().openTab('', 'first');
      useFileStore.getState().openTab('', 'second');
      // Close the second (active) tab, should switch back to first
      const tabs = useFileStore.getState().openTabs;
      useFileStore.getState().closeTab(tabs[1].id);
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(1);
      expect(state.activeTabId).toBe(id1);
    });

    it('should not affect other tabs when closing non-active tab', () => {
      const id1 = useFileStore.getState().openTab('', 'first');
      const id2 = useFileStore.getState().openTab('', 'second');
      useFileStore.getState().closeTab(id1);
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(1);
      expect(state.activeTabId).toBe(id2);
    });
  });

  describe('switchTab', () => {
    it('should switch to the specified tab', () => {
      const id1 = useFileStore.getState().openTab('', 'first');
      useFileStore.getState().openTab('', 'second');
      useFileStore.getState().switchTab(id1);

      expect(useFileStore.getState().activeTabId).toBe(id1);
    });
  });

  describe('updateTabContent', () => {
    it('should update content and mark as dirty', () => {
      const id = useFileStore.getState().openTab('', 'original');
      useFileStore.getState().updateTabContent(id, 'modified');
      const tab = useFileStore.getState().openTabs[0];

      expect(tab.content).toBe('modified');
      expect(tab.isDirty).toBe(true);
    });
  });

  describe('markTabClean', () => {
    it('should mark a dirty tab as clean', () => {
      const id = useFileStore.getState().openTab('', 'content');
      useFileStore.getState().updateTabContent(id, 'modified');
      expect(useFileStore.getState().openTabs[0].isDirty).toBe(true);

      useFileStore.getState().markTabClean(id);
      expect(useFileStore.getState().openTabs[0].isDirty).toBe(false);
    });
  });

  describe('updateTabFilePath', () => {
    it('should update the file path and name', () => {
      const id = useFileStore.getState().openTab('', 'content');
      useFileStore.getState().updateTabFilePath(id, '/new/path/doc.md');
      const tab = useFileStore.getState().openTabs[0];

      expect(tab.filePath).toBe('/new/path/doc.md');
      expect(tab.fileName).toBe('doc.md');
    });
  });

  describe('closeOtherTabs', () => {
    it('should close all tabs except the specified one', () => {
      useFileStore.getState().openTab('', 'first');
      const id2 = useFileStore.getState().openTab('', 'second');
      useFileStore.getState().openTab('', 'third');
      useFileStore.getState().closeOtherTabs(id2);
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(1);
      expect(state.openTabs[0].id).toBe(id2);
      expect(state.activeTabId).toBe(id2);
    });
  });

  describe('closeAllTabs', () => {
    it('should close all tabs', () => {
      useFileStore.getState().openTab('', 'first');
      useFileStore.getState().openTab('', 'second');
      useFileStore.getState().closeAllTabs();
      const state = useFileStore.getState();

      expect(state.openTabs).toHaveLength(0);
      expect(state.activeTabId).toBeNull();
    });
  });

  describe('getActiveTab', () => {
    it('should return the active tab', () => {
      useFileStore.getState().openTab('', 'first');
      const id2 = useFileStore.getState().openTab('', 'second');
      const active = useFileStore.getState().getActiveTab();

      expect(active).toBeDefined();
      expect(active!.id).toBe(id2);
    });

    it('should return undefined when no tabs are open', () => {
      const active = useFileStore.getState().getActiveTab();
      expect(active).toBeUndefined();
    });
  });

  describe('recentFiles', () => {
    it('should deduplicate recent files by path', () => {
      useFileStore.getState().openTab('/path/file.md', 'first');
      useFileStore.getState().openTab('/path/file.md', 'second');
      const state = useFileStore.getState();

      expect(state.recentFiles).toHaveLength(1);
    });

    it('should limit recent files to 50', () => {
      for (let i = 0; i < 55; i++) {
        useFileStore.getState().openTab(`/path/file${i}.md`, 'content');
      }
      const state = useFileStore.getState();

      expect(state.recentFiles.length).toBeLessThanOrEqual(50);
    });

    it('should clear recent files', () => {
      useFileStore.getState().openTab('/path/file.md', 'content');
      useFileStore.getState().clearRecentFiles();

      expect(useFileStore.getState().recentFiles).toHaveLength(0);
    });
  });
});
