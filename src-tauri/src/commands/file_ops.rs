use std::fs;
use std::path::Path;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct FileMetadata {
    pub name: String,
    pub path: String,
    pub size: u64,
    pub modified_at: u64,
    pub created_at: u64,
    pub is_directory: bool,
    pub is_file: bool,
    pub extension: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DirEntry {
    pub name: String,
    pub path: String,
    pub is_directory: bool,
    pub is_file: bool,
}

/// Read file content as string
#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

/// Write content to file (atomic write with cross-device fallback)
#[tauri::command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    let temp_path = format!("{}.tmp", path);
    
    // Write to temp file first
    fs::write(&temp_path, &content).map_err(|e| {
        let _ = fs::remove_file(&temp_path);
        format!("Failed to write temp file: {}", e)
    })?;
    
    // Try atomic rename first (works on same filesystem)
    if let Err(e) = fs::rename(&temp_path, &path) {
        // Cross-device rename fallback: copy content then delete temp
        fs::copy(&temp_path, &path).map_err(|copy_err| {
            let _ = fs::remove_file(&temp_path);
            format!("Failed to copy file (rename failed: {}, copy failed: {})", e, copy_err)
        })?;
        
        // Remove temp file after successful copy
        let _ = fs::remove_file(&temp_path);
    }
    
    Ok(())
}

/// Check if file exists
#[tauri::command]
pub fn file_exists(path: String) -> Result<bool, String> {
    Ok(Path::new(&path).exists())
}

/// Delete a file
#[tauri::command]
pub fn delete_file(path: String) -> Result<(), String> {
    fs::remove_file(&path).map_err(|e| e.to_string())
}

/// Get file metadata
#[tauri::command]
pub fn get_file_metadata(path: String) -> Result<FileMetadata, String> {
    let metadata = fs::metadata(&path).map_err(|e| e.to_string())?;
    let p = Path::new(&path);
    
    Ok(FileMetadata {
        name: p.file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_default(),
        path: path.clone(),
        size: metadata.len(),
        modified_at: metadata.modified()
            .map(|t| t.duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs())
            .unwrap_or(0),
        created_at: metadata.created()
            .map(|t| t.duration_since(std::time::UNIX_EPOCH).unwrap_or_default().as_secs())
            .unwrap_or(0),
        is_directory: metadata.is_dir(),
        is_file: metadata.is_file(),
        extension: p.extension()
            .map(|e| e.to_string_lossy().to_string())
            .unwrap_or_default(),
    })
}

/// List directory contents
#[tauri::command]
pub fn list_directory(path: String) -> Result<Vec<DirEntry>, String> {
    let entries: Vec<DirEntry> = fs::read_dir(&path)
        .map_err(|e| e.to_string())?
        .filter_map(|entry| entry.ok())
        .map(|entry| {
            let metadata = entry.metadata().ok();
            DirEntry {
                name: entry.file_name().to_string_lossy().to_string(),
                path: entry.path().to_string_lossy().to_string(),
                is_directory: metadata.as_ref().map(|m| m.is_dir()).unwrap_or(false),
                is_file: metadata.as_ref().map(|m| m.is_file()).unwrap_or(false),
            }
        })
        .collect();
    
    Ok(entries)
}

/// Get home directory
#[tauri::command]
pub fn get_home_dir() -> Result<String, String> {
    dirs::home_dir()
        .map(|p| p.to_string_lossy().to_string())
        .ok_or_else(|| "Could not determine home directory".to_string())
}

/// Get documents directory
#[tauri::command]
pub fn get_documents_dir() -> Result<String, String> {
    dirs::document_dir()
        .map(|p| p.to_string_lossy().to_string())
        .ok_or_else(|| "Could not determine documents directory".to_string())
}

/// Get app data directory
#[tauri::command]
pub fn get_app_data_dir() -> Result<String, String> {
    dirs::config_dir()
        .map(|p| {
            let app_dir = p.join("typora-self");
            if !app_dir.exists() {
                let _ = fs::create_dir_all(&app_dir);
            }
            app_dir.to_string_lossy().to_string()
        })
        .ok_or_else(|| "Could not determine app data directory".to_string())
}

/// Get backups directory
#[tauri::command]
pub fn get_backups_dir() -> Result<String, String> {
    dirs::config_dir()
        .map(|p| {
            let backups_dir = p.join("typora-self").join("backups");
            if !backups_dir.exists() {
                let _ = fs::create_dir_all(&backups_dir);
            }
            backups_dir.to_string_lossy().to_string()
        })
        .ok_or_else(|| "Could not determine backups directory".to_string())
}

/// Create a new empty file
#[tauri::command]
pub fn create_new_file(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    if p.exists() {
        return Err(format!("File already exists: {}", path));
    }
    fs::write(&p, "").map_err(|e| e.to_string())?;
    Ok(p.to_string_lossy().to_string())
}

/// Create a new directory
#[tauri::command]
pub fn create_new_folder(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    if p.exists() {
        return Err(format!("Directory already exists: {}", path));
    }
    fs::create_dir(&p).map_err(|e| e.to_string())?;
    Ok(p.to_string_lossy().to_string())
}

/// Rename a file or directory
#[tauri::command]
pub fn rename_path(old_path: String, new_path: String) -> Result<String, String> {
    let old = Path::new(&old_path);
    let new = Path::new(&new_path);
    if !old.exists() {
        return Err(format!("Path does not exist: {}", old_path));
    }
    if new.exists() {
        return Err(format!("Target already exists: {}", new_path));
    }
    fs::rename(old, new).map_err(|e| e.to_string())?;
    Ok(new_path)
}

/// Delete a file or directory (recursively)
#[tauri::command]
pub fn delete_path(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Err(format!("Path does not exist: {}", path));
    }
    if p.is_dir() {
        fs::remove_dir_all(p).map_err(|e| e.to_string())
    } else {
        fs::remove_file(p).map_err(|e| e.to_string())
    }
}

/// Reveal a path in the system file explorer
#[tauri::command]
pub fn reveal_in_explorer(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Err(format!("Path does not exist: {}", path));
    }
    
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .args(["/select,", &path])
            .spawn()
            .map_err(|e| format!("Failed to open explorer: {}", e))?;
    }
    
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .args(["-R", &path])
            .spawn()
            .map_err(|e| format!("Failed to open finder: {}", e))?;
    }
    
    #[cfg(target_os = "linux")]
    {
        let parent = p.parent().map(|p| p.to_string_lossy().to_string()).unwrap_or(path.clone());
        std::process::Command::new("xdg-open")
            .arg(&parent)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {}", e))?;
    }
    
    Ok(())
}
