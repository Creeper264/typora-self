mod commands;
mod utils;

use commands::{read_file, write_file, file_exists, delete_file, list_directory, get_home_dir, get_documents_dir, get_app_data_dir, get_backups_dir};
use commands::{open_file_picker, save_file_picker, open_folder_picker};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Plugins
        .plugin(tauri_plugin_log::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        // Register commands
        .invoke_handler(tauri::generate_handler![
            // File operations
            read_file,
            write_file,
            file_exists,
            delete_file,
            list_directory,
            get_home_dir,
            get_documents_dir,
            get_app_data_dir,
            get_backups_dir,
            // Dialogs
            open_file_picker,
            save_file_picker,
            open_folder_picker,
        ])
        .setup(|app| {
            // Log in development mode
            #[cfg(debug_assertions)]
            {
                let handle = app.handle();
                handle.plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
