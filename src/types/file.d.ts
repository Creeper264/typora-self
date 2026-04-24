export interface FileMetadata {
  name: string;
  path: string;
  size: number;
  modifiedAt: number;
  createdAt: number;
  isDirectory: boolean;
  isFile: boolean;
  extension: string;
}

export interface TabState {
  id: string;
  filePath: string | null;
  fileName: string;
  content: string;
  isDirty: boolean;
  cursorPos: number;
  scrollTop: number;
  editorMode: 'wysiwyg' | 'source';
  lastModifiedAt: number;
}

export interface RecentFile {
  path: string;
  name: string;
  lastOpenedAt: number;
}

export interface DirEntry {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
  children?: DirEntry[];
}
