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

/// Get the recent files path
pub fn get_recent_files_path() -> PathBuf {
    get_app_data_path().join("recent_files.json")
}
