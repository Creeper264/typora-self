import { invoke } from '@tauri-apps/api/core';

// File operations
export async function readFile(path: string): Promise<string> {
  return invoke<string>('read_file', { path });
}

export async function writeFile(path: string, content: string): Promise<void> {
  return invoke('write_file', { path, content });
}

export async function fileExists(path: string): Promise<boolean> {
  return invoke<boolean>('file_exists', { path });
}

export async function deleteFile(path: string): Promise<void> {
  return invoke('delete_file', { path });
}

// File management
export async function createNewFile(path: string): Promise<string> {
  return invoke<string>('create_new_file', { path });
}

export async function createNewFolder(path: string): Promise<string> {
  return invoke<string>('create_new_folder', { path });
}

export async function renamePath(oldPath: string, newPath: string): Promise<string> {
  return invoke<string>('rename_path', { oldPath, newPath });
}

export async function deletePath(path: string): Promise<void> {
  return invoke('delete_path', { path });
}

export async function revealInExplorer(path: string): Promise<void> {
  return invoke('reveal_in_explorer', { path });
}

export async function listDirectory(path: string): Promise<DirEntry[]> {
  return invoke<DirEntry[]>('list_directory', { path });
}

// Dialogs
export async function openFilePicker(): Promise<string | null> {
  return invoke<string | null>('open_file_picker');
}

export async function saveFilePicker(defaultName?: string): Promise<string | null> {
  return invoke<string | null>('save_file_picker', { defaultName });
}

export async function openFolderPicker(): Promise<string | null> {
  return invoke<string | null>('open_folder_picker');
}

// Backup
export async function restoreBackup(backupId: string): Promise<string> {
  return invoke<string>('restore_backup', { backupId });
}

export async function listAllBackups(): Promise<BackupInfo[]> {
  return invoke<BackupInfo[]>('list_all_backups');
}

export async function deleteBackup(backupId: string): Promise<void> {
  return invoke('delete_backup', { backupId });
}

export async function hasUnsavedBackups(): Promise<boolean> {
  return invoke<boolean>('has_unsaved_backups');
}

// Export
export async function saveHtmlFile(html: string, path: string): Promise<void> {
  return invoke('save_html_file', { html, path });
}

// Types
export interface DirEntry {
  name: string;
  path: string;
  is_directory: boolean;
  is_file: boolean;
}

export interface BackupInfo {
  id: string;
  file_path: string;
  created_at: number;
  size: number;
}
