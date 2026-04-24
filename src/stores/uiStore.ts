import { create } from 'zustand';

interface UIStore {
  showSidebar: boolean;
  showStatusBar: boolean;
  showOutline: boolean;
  showFindReplace: boolean;
  showCommandPalette: boolean;
  showQuickOpen: boolean;
  showSettingsDialog: boolean;
  sidebarWidth: number;
  sidebarTab: 'files' | 'outline';

  toggleSidebar: () => void;
  toggleStatusBar: () => void;
  toggleOutline: () => void;
  toggleFindReplace: () => void;
  toggleCommandPalette: () => void;
  toggleQuickOpen: () => void;
  toggleSettingsDialog: () => void;
  setSidebarWidth: (width: number) => void;
  setSidebarTab: (tab: 'files' | 'outline') => void;
  hideAllOverlays: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  showSidebar: false,
  showStatusBar: false,
  showOutline: false,
  showFindReplace: false,
  showCommandPalette: false,
  showQuickOpen: false,
  showSettingsDialog: false,
  sidebarWidth: 240,
  sidebarTab: 'files',

  toggleSidebar: () => set((s) => ({ showSidebar: !s.showSidebar })),
  toggleStatusBar: () => set((s) => ({ showStatusBar: !s.showStatusBar })),
  toggleOutline: () => set((s) => ({ showOutline: !s.showOutline })),
  toggleFindReplace: () => set((s) => ({ showFindReplace: !s.showFindReplace })),
  toggleCommandPalette: () => set((s) => ({ showCommandPalette: !s.showCommandPalette })),
  toggleQuickOpen: () => set((s) => ({ showQuickOpen: !s.showQuickOpen })),
  toggleSettingsDialog: () => set((s) => ({ showSettingsDialog: !s.showSettingsDialog })),
  setSidebarWidth: (width) => set({ sidebarWidth: width }),
  setSidebarTab: (tab) => set({ sidebarTab: tab }),
  hideAllOverlays: () => set({
    showFindReplace: false,
    showCommandPalette: false,
    showQuickOpen: false,
    showSettingsDialog: false,
  }),
}));
