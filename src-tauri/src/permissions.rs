//! Full Disk Access permission handling

use std::fs;
use std::process::Command;
use tracing::{info, debug, instrument};

/// Check if Full Disk Access is granted by testing access to protected directories.
/// These directories ONLY require FDA, not individual folder permissions
#[tauri::command]
#[instrument]
pub fn check_full_disk_access() -> bool {
    debug!("Checking Full Disk Access permissions");
    if let Some(home) = dirs::home_dir() {
        // These directories require FDA specifically (not folder-specific permissions)
        // They won't trigger "allow access to Documents/Desktop/etc" prompts
        let fda_only_paths = [
            home.join("Library/Mail"),
            home.join("Library/Safari"),
            home.join("Library/Cookies"),
            home.join("Library/HomeKit"),
        ];
        
        for path in &fda_only_paths {
            if path.exists() {
                // If we can read any of these, we have FDA
                if fs::read_dir(&path).is_ok() {
                    info!(path = %path.display(), "Full Disk Access confirmed");
                    return true;
                }
                // If we can't read an existing path, we don't have FDA
                return false;
            }
        }
        
        // If none of the test paths exist, try an alternative check
        // Check if we can read inside Library/Application Support/com.apple.TCC
        let tcc_path = home.join("Library/Application Support/com.apple.TCC");
        if tcc_path.exists() {
            return fs::read_dir(&tcc_path).is_ok();
        }
    }
    
    // If we can't determine, assume no access to be safe
    false
}

/// Request Full Disk Access by attempting to access protected directories
/// This makes the app appear in the System Preferences FDA list
#[tauri::command]
pub fn request_full_disk_access() {
    if let Some(home) = dirs::home_dir() {
        // Attempt to access FDA-protected directories to trigger macOS to add us to the list
        // These don't trigger individual folder permission prompts
        let fda_only_paths = [
            home.join("Library/Mail"),
            home.join("Library/Safari"),
            home.join("Library/Cookies"),
        ];
        
        for path in &fda_only_paths {
            if path.exists() {
                // Just attempt to read - this triggers macOS to add the app to the FDA list
                let _ = fs::read_dir(&path);
            }
        }
    }
}

/// Open System Preferences to the Full Disk Access pane
#[tauri::command]
pub fn open_full_disk_access_preferences() -> Result<(), String> {
    Command::new("open")
        .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles")
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}
