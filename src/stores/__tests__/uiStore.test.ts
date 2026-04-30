import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from '../uiStore';

describe('uiStore', () => {
  beforeEach(() => {
    useUIStore.setState({
      showSidebar: false,
      showStatusBar: false,
      showOutline: false,
      showFindReplace: false,
      showCommandPalette: false,
      showQuickOpen: false,
      showSettingsDialog: false,
      sidebarWidth: 240,
      sidebarTab: 'files',
    });
  });

  describe('toggle functions', () => {
    it('should toggle sidebar', () => {
      useUIStore.getState().toggleSidebar();
      expect(useUIStore.getState().showSidebar).toBe(true);
      useUIStore.getState().toggleSidebar();
      expect(useUIStore.getState().showSidebar).toBe(false);
    });

    it('should toggle status bar', () => {
      useUIStore.getState().toggleStatusBar();
      expect(useUIStore.getState().showStatusBar).toBe(true);
    });

    it('should toggle find replace', () => {
      useUIStore.getState().toggleFindReplace();
      expect(useUIStore.getState().showFindReplace).toBe(true);
    });

    it('should toggle command palette', () => {
      useUIStore.getState().toggleCommandPalette();
      expect(useUIStore.getState().showCommandPalette).toBe(true);
    });

    it('should toggle quick open', () => {
      useUIStore.getState().toggleQuickOpen();
      expect(useUIStore.getState().showQuickOpen).toBe(true);
    });

    it('should toggle settings dialog', () => {
      useUIStore.getState().toggleSettingsDialog();
      expect(useUIStore.getState().showSettingsDialog).toBe(true);
    });
  });

  describe('setSidebarWidth', () => {
    it('should update sidebar width', () => {
      useUIStore.getState().setSidebarWidth(300);
      expect(useUIStore.getState().sidebarWidth).toBe(300);
    });
  });

  describe('setSidebarTab', () => {
    it('should switch to outline tab', () => {
      useUIStore.getState().setSidebarTab('outline');
      expect(useUIStore.getState().sidebarTab).toBe('outline');
    });

    it('should switch to files tab', () => {
      useUIStore.setState({ sidebarTab: 'outline' });
      useUIStore.getState().setSidebarTab('files');
      expect(useUIStore.getState().sidebarTab).toBe('files');
    });
  });

  describe('hideAllOverlays', () => {
    it('should hide all overlay states', () => {
      useUIStore.setState({
        showFindReplace: true,
        showCommandPalette: true,
        showQuickOpen: true,
        showSettingsDialog: true,
      });

      useUIStore.getState().hideAllOverlays();
      const state = useUIStore.getState();

      expect(state.showFindReplace).toBe(false);
      expect(state.showCommandPalette).toBe(false);
      expect(state.showQuickOpen).toBe(false);
      expect(state.showSettingsDialog).toBe(false);
    });

    it('should not affect sidebar or status bar', () => {
      useUIStore.setState({
        showSidebar: true,
        showStatusBar: true,
        showFindReplace: true,
      });

      useUIStore.getState().hideAllOverlays();
      const state = useUIStore.getState();

      expect(state.showSidebar).toBe(true);
      expect(state.showStatusBar).toBe(true);
      expect(state.showFindReplace).toBe(false);
    });
  });
});
