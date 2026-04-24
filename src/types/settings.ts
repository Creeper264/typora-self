export type AppTheme = 'light' | 'dark' | 'system';
export type ContentTheme = 'github' | 'newsprint' | 'pixyll';

export interface AppSettings {
  // Appearance
  appTheme: AppTheme;
  contentTheme: ContentTheme;
  fontSize: number;
  fontFamily: string;
  showLineNumber: boolean;

  // Editor
  autoSave: boolean;
  autoSaveInterval: number; // seconds
  spellCheck: boolean;
  wordWrap: boolean;

  // Window
  showSidebar: boolean;
  showStatusBar: boolean;
  showOutline: boolean;
  sidebarWidth: number;

  // Language
  locale: string;

  // Advanced
  maxBackups: number;
  maxRecentFiles: number;
}

export const defaultSettings: AppSettings = {
  appTheme: 'system',
  contentTheme: 'github',
  fontSize: 16,
  fontFamily: 'Source Serif Pro',
  showLineNumber: true,

  autoSave: true,
  autoSaveInterval: 5,
  spellCheck: true,
  wordWrap: true,

  showSidebar: false,
  showStatusBar: false,
  showOutline: false,
  sidebarWidth: 240,

  locale: 'system',

  maxBackups: 20,
  maxRecentFiles: 50,
};
