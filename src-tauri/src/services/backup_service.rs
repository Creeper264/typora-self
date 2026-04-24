use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use serde::{Deserialize, Serialize};

/// Information about a backup file
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupInfo {
    pub id: String,
    pub file_path: String,
    pub created_at: u64,
    pub size: u64,
}

/// Maximum number of backups to keep per file
const MAX_BACKUPS_PER_FILE: usize = 10;

/// Get the backups directory for the application
fn get_backups_dir() -> Result<PathBuf, String> {
    let config_dir = dirs::config_dir()
        .ok_or_else(|| "Could not determine config directory")?;
    let backups_dir = config_dir.join("typora-self").join("backups");
    
    if !backups_dir.exists() {
        fs::create_dir_all(&backups_dir)
            .map_err(|e| format!("Failed to create backups directory: {}", e))?;
    }
    
    Ok(backups_dir)
}

/// Generate a unique backup ID
fn generate_backup_id(file_path: &str) -> String {
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    
    // Create a safe filename from the original path
    let safe_name = file_path
        .replace(['/', '\\', ':'], "_")
        .chars()
        .take(50)
        .collect::<String>();
    
    format!("{}_{}", safe_name, timestamp)
}

/// Create a backup of the given file content
/// Returns the backup ID on success
#[tauri::command]
pub fn create_backup(file_path: String, content: String) -> Result<String, String> {
    let backups_dir = get_backups_dir()?;
    let backup_id = generate_backup_id(&file_path);
    let backup_path = backups_dir.join(&backup_id);
    
    // Write backup content
    fs::write(&backup_path, &content)
        .map_err(|e| format!("Failed to write backup: {}", e))?;
    
    // Write metadata file
    let metadata = BackupInfo {
        id: backup_id.clone(),
        file_path: file_path.clone(),
        created_at: SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0),
        size: content.len() as u64,
    };
    
    let metadata_path = format!("{}.meta", backup_path.display());
    let metadata_json = serde_json::to_string(&metadata)
        .map_err(|e| format!("Failed to serialize metadata: {}", e))?;
    
    fs::write(&metadata_path, &metadata_json)
        .map_err(|e| format!("Failed to write metadata: {}", e))?;
    
    // Clean up old backups for this file
    cleanup_old_backups(&file_path)?;
    
    Ok(backup_id)
}

/// List all backups for a given file path
#[tauri::command]
pub fn list_backups(file_path: String) -> Result<Vec<BackupInfo>, String> {
    let backups_dir = get_backups_dir()?;
    let mut backups = Vec::new();
    
    if !backups_dir.exists() {
        return Ok(backups);
    }
    
    // Read all metadata files
    let entries = fs::read_dir(&backups_dir)
        .map_err(|e| format!("Failed to read backups directory: {}", e))?;
    
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().map(|e| e == "meta").unwrap_or(false) {
            if let Ok(content) = fs::read_to_string(&path) {
                if let Ok(info) = serde_json::from_str::<BackupInfo>(&content) {
                    if info.file_path == file_path {
                        backups.push(info);
                    }
                }
            }
        }
    }
    
    // Sort by creation time, newest first
    backups.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    
    Ok(backups)
}

/// Restore content from a backup
#[tauri::command]
pub fn restore_backup(backup_id: String) -> Result<String, String> {
    let backups_dir = get_backups_dir()?;
    let backup_path = backups_dir.join(&backup_id);
    
    if !backup_path.exists() {
        return Err(format!("Backup not found: {}", backup_id));
    }
    
    fs::read_to_string(&backup_path)
        .map_err(|e| format!("Failed to read backup: {}", e))
}

/// List all backups in the system (for crash recovery)
#[tauri::command]
pub fn list_all_backups() -> Result<Vec<BackupInfo>, String> {
    let backups_dir = get_backups_dir()?;
    let mut backups = Vec::new();
    
    if !backups_dir.exists() {
        return Ok(backups);
    }
    
    let entries = fs::read_dir(&backups_dir)
        .map_err(|e| format!("Failed to read backups directory: {}", e))?;
    
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().map(|e| e == "meta").unwrap_or(false) {
            if let Ok(content) = fs::read_to_string(&path) {
                if let Ok(info) = serde_json::from_str::<BackupInfo>(&content) {
                    backups.push(info);
                }
            }
        }
    }
    
    // Sort by creation time, newest first
    backups.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    
    Ok(backups)
}

/// Delete a specific backup
#[tauri::command]
pub fn delete_backup(backup_id: String) -> Result<(), String> {
    let backups_dir = get_backups_dir()?;
    let backup_path = backups_dir.join(&backup_id);
    let meta_path = format!("{}.meta", backup_path.display());
    
    if backup_path.exists() {
        fs::remove_file(&backup_path)
            .map_err(|e| format!("Failed to delete backup: {}", e))?;
    }
    
    if Path::new(&meta_path).exists() {
        fs::remove_file(&meta_path)
            .map_err(|e| format!("Failed to delete backup metadata: {}", e))?;
    }
    
    Ok(())
}

/// Clean up old backups for a file, keeping only the most recent N
fn cleanup_old_backups(file_path: &str) -> Result<(), String> {
    let backups = list_backups(file_path.to_string())?;
    
    // If we have more than MAX_BACKUPS_PER_FILE, delete the oldest ones
    if backups.len() > MAX_BACKUPS_PER_FILE {
        let to_delete = &backups[MAX_BACKUPS_PER_FILE..];
        for backup in to_delete {
            let _ = delete_backup(backup.id.clone());
        }
    }
    
    Ok(())
}

/// Check if there are any unsaved backups (for crash recovery detection)
#[tauri::command]
pub fn has_unsaved_backups() -> Result<bool, String> {
    let backups = list_all_backups()?;
    Ok(!backups.is_empty())
}
