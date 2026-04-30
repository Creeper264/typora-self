import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../editorStore';

describe('editorStore', () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useEditorStore.setState({
      mode: 'wysiwyg',
      isDirty: false,
      cursorLine: 1,
      cursorColumn: 1,
      wordCount: 0,
      charCount: 0,
      selectionCount: 0,
      isFocusMode: false,
      isTypewriterMode: false,
    });
  });

  describe('initial state', () => {
    it('should have correct default values', () => {
      const state = useEditorStore.getState();
      expect(state.mode).toBe('wysiwyg');
      expect(state.isDirty).toBe(false);
      expect(state.cursorLine).toBe(1);
      expect(state.cursorColumn).toBe(1);
      expect(state.wordCount).toBe(0);
      expect(state.charCount).toBe(0);
      expect(state.selectionCount).toBe(0);
      expect(state.isFocusMode).toBe(false);
      expect(state.isTypewriterMode).toBe(false);
    });
  });

  describe('setMode', () => {
    it('should set editor mode to source', () => {
      useEditorStore.getState().setMode('source');
      expect(useEditorStore.getState().mode).toBe('source');
    });

    it('should set editor mode to wysiwyg', () => {
      useEditorStore.setState({ mode: 'source' });
      useEditorStore.getState().setMode('wysiwyg');
      expect(useEditorStore.getState().mode).toBe('wysiwyg');
    });
  });

  describe('toggleMode', () => {
    it('should toggle from wysiwyg to source', () => {
      useEditorStore.getState().toggleMode();
      expect(useEditorStore.getState().mode).toBe('source');
    });

    it('should toggle from source to wysiwyg', () => {
      useEditorStore.setState({ mode: 'source' });
      useEditorStore.getState().toggleMode();
      expect(useEditorStore.getState().mode).toBe('wysiwyg');
    });

    it('should toggle back and forth', () => {
      const { toggleMode } = useEditorStore.getState();
      toggleMode();
      expect(useEditorStore.getState().mode).toBe('source');
      toggleMode();
      expect(useEditorStore.getState().mode).toBe('wysiwyg');
    });
  });

  describe('setDirty', () => {
    it('should set dirty state to true', () => {
      useEditorStore.getState().setDirty(true);
      expect(useEditorStore.getState().isDirty).toBe(true);
    });

    it('should set dirty state to false', () => {
      useEditorStore.setState({ isDirty: true });
      useEditorStore.getState().setDirty(false);
      expect(useEditorStore.getState().isDirty).toBe(false);
    });
  });

  describe('setCursor', () => {
    it('should update cursor position', () => {
      useEditorStore.getState().setCursor(10, 5);
      expect(useEditorStore.getState().cursorLine).toBe(10);
      expect(useEditorStore.getState().cursorColumn).toBe(5);
    });
  });

  describe('setCounts', () => {
    it('should update word, char, and selection counts', () => {
      useEditorStore.getState().setCounts(100, 500, 10);
      expect(useEditorStore.getState().wordCount).toBe(100);
      expect(useEditorStore.getState().charCount).toBe(500);
      expect(useEditorStore.getState().selectionCount).toBe(10);
    });
  });

  describe('setFocusMode', () => {
    it('should enable focus mode', () => {
      useEditorStore.getState().setFocusMode(true);
      expect(useEditorStore.getState().isFocusMode).toBe(true);
    });

    it('should disable focus mode', () => {
      useEditorStore.setState({ isFocusMode: true });
      useEditorStore.getState().setFocusMode(false);
      expect(useEditorStore.getState().isFocusMode).toBe(false);
    });
  });

  describe('setTypewriterMode', () => {
    it('should enable typewriter mode', () => {
      useEditorStore.getState().setTypewriterMode(true);
      expect(useEditorStore.getState().isTypewriterMode).toBe(true);
    });
  });
});
