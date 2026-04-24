use tauri_plugin_dialog::DialogExt;

/// Open file picker dialog
#[tauri::command]
pub fn open_file_picker(app: tauri::AppHandle) -> Option<String> {
    let file_path = app.dialog()
        .file()
        .add_filter("Markdown", &["md", "markdown", "txt"])
        .blocking_pick_file();
    
    file_path.map(|p| p.to_string())
}

/// Save file picker dialog
#[tauri::command]
pub fn save_file_picker(app: tauri::AppHandle, default_name: Option<String>) -> Option<String> {
    let mut dialog = app.dialog().file().add_filter("Markdown", &["md"]);
    
    if let Some(name) = default_name {
        dialog = dialog.set_file_name(&name);
    }
    
    let file_path = dialog.blocking_save_file();
    file_path.map(|p| p.to_string())
}

/// Open folder picker dialog
#[tauri::command]
pub fn open_folder_picker(app: tauri::AppHandle) -> Option<String> {
    let folder_path = app.dialog()
        .file()
        .blocking_pick_folder();
    folder_path.map(|p| p.to_string())
}
