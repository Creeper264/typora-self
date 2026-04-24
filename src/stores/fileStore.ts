import { create } from 'zustand';
import type { TabState, RecentFile } from '../types/file';

interface FileStore {
  openTabs: TabState[];
  activeTabId: string | null;
  recentFiles: RecentFile[];

  // Tab actions
  openTab: (filePath: string, content: string) => string;
  closeTab: (id: string) => void;
  switchTab: (id: string) => void;
  updateTabContent: (id: string, content: string) => void;
  updateTabFilePath: (id: string, filePath: string) => void;
  markTabClean: (id: string) => void;
  closeOtherTabs: (id: string) => void;
  closeAllTabs: () => void;

  // Recent files
  addRecentFile: (path: string, name: string) => void;
  clearRecentFiles: () => void;

  // Helpers
  getActiveTab: () => TabState | undefined;
}

let tabIdCounter = 0;

export const useFileStore = create<FileStore>((set, get) => ({
  openTabs: [],
  activeTabId: null,
  recentFiles: [],

  openTab: (filePath, content) => {
    const id = `tab-${++tabIdCounter}`;
    const fileName = filePath.split(/[\\/]/).pop() || 'Untitled';
    const tab: TabState = {
      id,
      filePath,
      fileName,
      content,
      isDirty: false,
      cursorPos: 0,
      scrollTop: 0,
      editorMode: 'wysiwyg',
      lastModifiedAt: Date.now(),
    };
    set((state) => ({
      openTabs: [...state.openTabs, tab],
      activeTabId: id,
    }));
    get().addRecentFile(filePath, fileName);
    return id;
  },

  closeTab: (id) => {
    set((state) => {
      const tabIndex = state.openTabs.findIndex((t) => t.id === id);
      const newTabs = state.openTabs.filter((t) => t.id !== id);
      let newActiveId = state.activeTabId;

      if (state.activeTabId === id) {
        // Switch to adjacent tab
        if (newTabs.length > 0) {
          const newIndex = Math.min(tabIndex, newTabs.length - 1);
          newActiveId = newTabs[newIndex].id;
        } else {
          newActiveId = null;
        }
      }

      return { openTabs: newTabs, activeTabId: newActiveId };
    });
  },

  switchTab: (id) => set({ activeTabId: id }),

  updateTabContent: (id, content) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.id === id
          ? { ...tab, content, isDirty: true, lastModifiedAt: Date.now() }
          : tab
      ),
    }));
  },

  updateTabFilePath: (id, filePath) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.id === id
          ? { ...tab, filePath, fileName: filePath.split(/[\\/]/).pop() || 'Untitled' }
          : tab
      ),
    }));
  },

  markTabClean: (id) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.id === id ? { ...tab, isDirty: false } : tab
      ),
    }));
  },

  closeOtherTabs: (id) => {
    set((state) => ({
      openTabs: state.openTabs.filter((t) => t.id === id),
      activeTabId: id,
    }));
  },

  closeAllTabs: () => set({ openTabs: [], activeTabId: null }),

  addRecentFile: (path, name) => {
    set((state) => {
      const filtered = state.recentFiles.filter((f) => f.path !== path);
      const newRecent: RecentFile = { path, name, lastOpenedAt: Date.now() };
      return {
        recentFiles: [newRecent, ...filtered].slice(0, 50),
      };
    });
  },

  clearRecentFiles: () => set({ recentFiles: [] }),

  getActiveTab: () => {
    const state = get();
    return state.openTabs.find((t) => t.id === state.activeTabId);
  },
}));
