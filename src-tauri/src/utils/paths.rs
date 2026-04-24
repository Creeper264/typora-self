use std::path::PathBuf;

/// Get the application data directory
pub fn get_app_data_path() -> PathBuf {
    let config_dir = dirs::config_dir().expect("Could not find config directory");
    let app_dir = config_dir.join("typora-self");
    
    if !app_dir.exists() {
        std::fs::create_dir_all(&app_dir).expect("Could not create app data directory");
    }
    
    app_dir
}

/// Get the backups directory
pub fn get_backups_path() -> PathBuf {
    let app_dir = get_app_data_path();
    let backups_dir = app_dir.join("backups");
    
    if !backups_dir.exists() {
        std::fs::create_dir_all(&backups_dir).expect("Could not create backups directory");
    }
    
    backups_dir
}

/// Get the settings file path
pub fn get_settings_path() -> PathBuf {
    get_app_data_path().join("settings.json")
}

/// Get the recent files path
pub fn get_recent_files_path() -> PathBuf {
    get_app_data_path().join("recent_files.json")
}
