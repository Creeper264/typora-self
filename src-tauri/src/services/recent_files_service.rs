use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

use crate::utils::paths::get_recent_files_path;

/// Recent file entry
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecentFile {
    pub path: String,
    pub name: String,
    pub last_opened_at: u64,
}

/// Recent files state (thread-safe)
pub struct RecentFilesState {
    files: Mutex<Vec<RecentFile>>,
}

impl RecentFilesState {
    pub fn new() -> Self {
        let files = load_recent_files().unwrap_or_default();
        Self {
            files: Mutex::new(files),
        }
    }

    pub fn add(&self, path: String, name: String) {
        let mut files = self.files.lock().unwrap();
        
        // Remove existing entry for same path
        files.retain(|f| f.path != path);
        
        // Add new entry at front
        let new_file = RecentFile {
            path,
            name,
            last_opened_at: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs(),
        };
        files.insert(0, new_file);
        
        // Keep max 50 entries
        files.truncate(50);
        
        // Persist
        let _ = save_recent_files(&files);
    }

    pub fn get(&self) -> Vec<RecentFile> {
        self.files.lock().unwrap().clone()
    }

    pub fn clear(&self) {
        let mut files = self.files.lock().unwrap();
        files.clear();
        let _ = save_recent_files(&files);
    }
}

impl Default for RecentFilesState {
    fn default() -> Self {
        Self::new()
    }
}

fn load_recent_files() -> Result<Vec<RecentFile>, String> {
    let path = get_recent_files_path();
    
    if !path.exists() {
        return Ok(Vec::new());
    }
    
    let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let files: Vec<RecentFile> = serde_json::from_str(&content).unwrap_or_default();
    
    Ok(files)
}

fn save_recent_files(files: &[RecentFile]) -> Result<(), String> {
    let path = get_recent_files_path();
    
    // Ensure parent directory exists
    if let Some(parent) = path.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }
    
    let content = serde_json::to_string_pretty(files).map_err(|e| e.to_string())?;
    fs::write(&path, content).map_err(|e| e.to_string())?;
    
    Ok(())
}

// Tauri command wrappers
#[tauri::command]
pub fn add_recent_file(path: String, name: String, state: tauri::State<'_, RecentFilesState>) -> Result<(), String> {
    state.add(path, name);
    Ok(())
}

#[tauri::command]
pub fn get_recent_files(state: tauri::State<'_, RecentFilesState>) -> Result<Vec<RecentFile>, String> {
    Ok(state.get())
}

#[tauri::command]
pub fn clear_recent_files(state: tauri::State<'_, RecentFilesState>) -> Result<(), String> {
    state.clear();
    Ok(())
}
