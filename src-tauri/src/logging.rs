//! Logging initialization and frontend logging commands

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Once, atomic::{AtomicBool, Ordering}};
use sha2::{Sha256, Digest};
use tracing::{info, warn, error, debug};
use tracing_subscriber::{fmt, layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};
use tracing_appender::rolling::{RollingFileAppender, Rotation};

static INIT_LOGGING: Once = Once::new();
static DEBUG_MODE: AtomicBool = AtomicBool::new(false);

/// Initialize logging with file output and rotation
/// debug_enabled: if true, enables DEBUG level logging and uses "tidyfox-debug.log" filename
pub fn init_logging_with_level(debug_enabled: bool) {
    DEBUG_MODE.store(debug_enabled, Ordering::SeqCst);
    
    INIT_LOGGING.call_once(|| {
        // Get log directory: ~/Library/Logs/TidyFox/
        let log_dir = dirs::home_dir()
            .map(|h| h.join("Library/Logs/TidyFox"))
            .unwrap_or_else(|| PathBuf::from("/tmp/tidyfox-logs"));
        
        // Create log directory if it doesn't exist
        let _ = fs::create_dir_all(&log_dir);
        
        // Use different log filename based on debug mode
        // This helps users identify which logs contain debug info
        let log_filename = if debug_enabled {
            "tidyfox-debug.log"
        } else {
            "tidyfox.log"
        };
        
        // Set up rolling file appender - rotates daily
        let file_appender = RollingFileAppender::new(
            Rotation::DAILY,
            &log_dir,
            log_filename,
        );
        
        // Create a non-blocking writer for the file
        let (non_blocking, _guard) = tracing_appender::non_blocking(file_appender);
        
        // Keep the guard alive for the lifetime of the app
        // We leak it intentionally since we want logging for the entire app lifetime
        std::mem::forget(_guard);
        
        // Set up log level based on debug mode
        // DEBUG mode: logs file paths and detailed info (privacy-sensitive)
        // INFO mode: logs only high-level operations (privacy-friendly)
        let filter_str = if debug_enabled {
            "tidyfox=debug,info"
        } else {
            "info"
        };
        
        let env_filter = EnvFilter::try_from_default_env()
            .unwrap_or_else(|_| EnvFilter::new(filter_str));
        
        let fmt_layer = fmt::layer()
            .with_target(true)
            .with_thread_ids(true)
            .with_file(true)
            .with_line_number(true);
        
        let file_layer = fmt::layer()
            .with_target(true)
            .with_thread_ids(true)
            .with_file(true)
            .with_line_number(true)
            .with_ansi(false)
            .with_writer(non_blocking);
        
        tracing_subscriber::registry()
            .with(env_filter)
            .with(fmt_layer)
            .with(file_layer)
            .init();
        
        if debug_enabled {
            info!(log_dir = %log_dir.display(), "TidyFox DEBUG logging initialized - file paths will be logged");
        } else {
            info!(log_dir = %log_dir.display(), "TidyFox logging initialized");
        }
    });
}

/// Initialize logging with default (INFO) level
pub fn init_logging() {
    init_logging_with_level(false);
}

/// Check if debug logging is enabled
#[tauri::command]
pub fn is_debug_logging_enabled() -> bool {
    DEBUG_MODE.load(Ordering::SeqCst)
}

/// Get the path to the debug logging config file
fn get_debug_config_path() -> PathBuf {
    dirs::home_dir()
        .map(|h| h.join(".config/tidyfox/debug_logging"))
        .unwrap_or_else(|| PathBuf::from("/tmp/tidyfox-debug-logging"))
}

/// Check if debug logging should be enabled (based on config file)
pub fn should_enable_debug_logging() -> bool {
    get_debug_config_path().exists()
}

/// Set debug logging preference (takes effect on next app launch)
#[tauri::command]
pub fn set_debug_logging(enabled: bool) -> Result<(), String> {
    let config_path = get_debug_config_path();
    
    if enabled {
        // Create the config directory if needed
        if let Some(parent) = config_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create config directory: {}", e))?;
        }
        // Create the marker file
        fs::write(&config_path, "enabled")
            .map_err(|e| format!("Failed to enable debug logging: {}", e))?;
        info!("Debug logging enabled - will take effect on next launch");
    } else {
        // Remove the marker file
        if config_path.exists() {
            fs::remove_file(&config_path)
                .map_err(|e| format!("Failed to disable debug logging: {}", e))?;
        }
        info!("Debug logging disabled - will take effect on next launch");
    }
    
    Ok(())
}

/// Log a message from the frontend
#[tauri::command]
pub fn log_frontend(level: String, message: String, context: Option<String>) {
    let ctx = context.unwrap_or_default();
    match level.to_lowercase().as_str() {
        "error" => error!(target: "frontend", context = %ctx, "{}", message),
        "warn" => warn!(target: "frontend", context = %ctx, "{}", message),
        "debug" => debug!(target: "frontend", context = %ctx, "{}", message),
        _ => info!(target: "frontend", context = %ctx, "{}", message),
    }
}

/// Get the log file path
#[tauri::command]
pub fn get_log_path() -> String {
    dirs::home_dir()
        .map(|h| h.join("Library/Logs/TidyFox"))
        .unwrap_or_else(|| PathBuf::from("/tmp/tidyfox-logs"))
        .to_string_lossy()
        .to_string()
}

/// Open the log folder in Finder
#[tauri::command]
pub fn open_log_folder() -> Result<(), String> {
    let log_path = dirs::home_dir()
        .map(|h| h.join("Library/Logs/TidyFox"))
        .unwrap_or_else(|| PathBuf::from("/tmp/tidyfox-logs"));
    
    info!(path = %log_path.display(), "Opening log folder");
    
    Command::new("open")
        .arg(&log_path)
        .spawn()
        .map_err(|e| e.to_string())?;
    
    Ok(())
}

/// Hash a file path for privacy-safe logging
/// Returns a short hash (8 chars) that can be used to correlate files across log entries
/// without revealing the actual file path
/// 
/// Example: "/Users/john/Documents/secret.txt" -> "path:a3f2b1c9"
pub fn hash_path<P: AsRef<Path>>(path: P) -> String {
    let path_str = path.as_ref().to_string_lossy();
    let mut hasher = Sha256::new();
    hasher.update(path_str.as_bytes());
    let result = hasher.finalize();
    format!("path:{}", hex::encode(&result[..4])) // First 4 bytes = 8 hex chars
}

/// Hash multiple paths for logging, returns a summary
/// Example: ["path:a3f2b1c9", "path:def45678", ...] (truncated if many)
pub fn hash_paths<P: AsRef<Path>>(paths: &[P]) -> String {
    if paths.is_empty() {
        return "[]".to_string();
    }
    
    let hashed: Vec<String> = paths.iter()
        .take(5) // Only show first 5 hashes
        .map(|p| hash_path(p))
        .collect();
    
    if paths.len() > 5 {
        format!("[{}, ... and {} more]", hashed.join(", "), paths.len() - 5)
    } else {
        format!("[{}]", hashed.join(", "))
    }
}
