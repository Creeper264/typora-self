export type EditorMode = 'wysiwyg' | 'source';

export interface EditorState {
  mode: EditorMode;
  isDirty: boolean;
  cursorLine: number;
  cursorColumn: number;
  wordCount: number;
  charCount: number;
  selectionCount: number;
}

export interface HeadingItem {
  id: string;
  level: number;
  text: string;
  position: number;
}

export interface SearchState {
  query: string;
  replaceQuery: string;
  isCaseSensitive: boolean;
  isWholeWord: boolean;
  isRegex: boolean;
  matchCount: number;
  currentMatchIndex: number;
}

export interface SearchResult {
  start: number;
  end: number;
  text: string;
  line: number;
}
