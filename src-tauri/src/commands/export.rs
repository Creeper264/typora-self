use std::fs;

/// Export markdown content as standalone HTML.
/// This is a simple pass-through; the actual HTML generation
/// happens on the frontend in TypeScript. The Rust side simply
/// validates and returns the content, or the frontend can call
/// save_html_file directly.
#[tauri::command]
pub fn export_html(content: String, theme: String) -> Result<String, String> {
    if content.trim().is_empty() {
        return Err("Content is empty".to_string());
    }

    let valid_themes = ["github", "newsprint", "pixyll"];
    if !valid_themes.contains(&theme.as_str()) {
        return Err(format!(
            "Invalid theme '{}'. Must be one of: {}",
            theme,
            valid_themes.join(", ")
        ));
    }

    // Return the content as-is; the frontend generateHtml() handles the conversion.
    // This command exists so the Rust backend can be extended later for
    // server-side rendering or more advanced export features.
    Ok(content)
}

/// Save HTML content to a file at the given path.
#[tauri::command]
pub fn save_html_file(html: String, path: String) -> Result<(), String> {
    // Validate path has .html or .htm extension
    let path_lower = path.to_lowercase();
    if !path_lower.ends_with(".html") && !path_lower.ends_with(".htm") {
        return Err("File must have .html or .htm extension".to_string());
    }

    // Create parent directories if they don't exist
    if let Some(parent) = std::path::Path::new(&path).parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
    }

    fs::write(&path, &html).map_err(|e| format!("Failed to save HTML file: {}", e))
}
