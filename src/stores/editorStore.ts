import { create } from 'zustand';
import type { EditorMode } from '../types/editor';

interface EditorStore {
  mode: EditorMode;
  isDirty: boolean;
  cursorLine: number;
  cursorColumn: number;
  wordCount: number;
  charCount: number;
  selectionCount: number;
  isFocusMode: boolean;
  isTypewriterMode: boolean;

  setMode: (mode: EditorMode) => void;
  toggleMode: () => void;
  setDirty: (dirty: boolean) => void;
  setCursor: (line: number, column: number) => void;
  setCounts: (words: number, chars: number, selection: number) => void;
  setFocusMode: (enabled: boolean) => void;
  setTypewriterMode: (enabled: boolean) => void;
}

export const useEditorStore = create<EditorStore>((set) => ({
  mode: 'wysiwyg',
  isDirty: false,
  cursorLine: 1,
  cursorColumn: 1,
  wordCount: 0,
  charCount: 0,
  selectionCount: 0,
  isFocusMode: false,
  isTypewriterMode: false,

  setMode: (mode) => set({ mode }),
  toggleMode: () => set((state) => ({ mode: state.mode === 'wysiwyg' ? 'source' : 'wysiwyg' })),
  setDirty: (dirty) => set({ isDirty: dirty }),
  setCursor: (line, column) => set({ cursorLine: line, cursorColumn: column }),
  setCounts: (words, chars, selection) => set({ wordCount: words, charCount: chars, selectionCount: selection }),
  setFocusMode: (enabled) => set({ isFocusMode: enabled }),
  setTypewriterMode: (enabled) => set({ isTypewriterMode: enabled }),
}));
