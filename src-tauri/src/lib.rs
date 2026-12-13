pub mod logging;
pub mod permissions;
pub mod junk;
pub mod large_files;
pub mod duplicates;
pub mod disk_explorer;
pub mod scan_progress;

use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;
#[cfg(not(test))]
use std::sync::atomic::AtomicBool;
use sysinfo::Disks;
use walkdir::WalkDir;
use tauri::Emitter;
use tracing::{info, warn, debug, error, instrument};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DiskInfo {
    pub name: String,
    pub mount_point: String,
    pub total_space: u64,
    pub available_space: u64,
    pub used_space: u64,
    pub usage_percent: f64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CategoryBreakdown {
    pub name: String,
    pub size: u64,
    pub file_count: u64,
    pub color: String,
    pub icon: String,
    pub path: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DirectoryInfo {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub file_count: u64,
    pub is_dir: bool,
    pub children: Vec<DirectoryInfo>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DiskAnalysis {
    pub disk_info: DiskInfo,
    pub categories: Vec<CategoryBreakdown>,
    pub top_directories: Vec<DirectoryInfo>,
}

// Re-export junk types for backward compatibility
pub use junk::{JunkItem, JunkCategory, JunkScanResult};

pub fn format_bytes(bytes: u64) -> String {
    const KB: u64 = 1000;
    const MB: u64 = KB * 1000;
    const GB: u64 = MB * 1000;
    const TB: u64 = GB * 1000;

    if bytes >= TB {
        format!("{:.2} TB", bytes as f64 / TB as f64)
    } else if bytes >= GB {
        format!("{:.2} GB", bytes as f64 / GB as f64)
    } else if bytes >= MB {
        format!("{:.2} MB", bytes as f64 / MB as f64)
    } else if bytes >= KB {
        format!("{:.2} KB", bytes as f64 / KB as f64)
    } else {
        format!("{} B", bytes)
    }
}

pub fn get_directory_size(path: &Path) -> (u64, u64) {
    let mut total_size: u64 = 0;
    let mut file_count: u64 = 0;

    for entry in WalkDir::new(path)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        if let Ok(metadata) = entry.metadata() {
            if metadata.is_file() {
                total_size += metadata.len();
                file_count += 1;
            }
        }
    }

    (total_size, file_count)
}

fn get_category_for_path(path: &str) -> Option<(&'static str, &'static str, &'static str)> {
    // Returns (category_name, color, icon)
    let path_lower = path.to_lowercase();
    
    if path_lower.contains("/applications") {
        Some(("Applications", "#FF6B6B", "📦"))
    } else if path_lower.contains("/library/caches") || path_lower.contains("/caches") {
        Some(("Caches", "#4ECDC4", "🗄️"))
    } else if path_lower.contains("/downloads") {
        Some(("Downloads", "#45B7D1", "⬇️"))
    } else if path_lower.contains("/documents") {
        Some(("Documents", "#96CEB4", "📄"))
    } else if path_lower.contains("/desktop") {
        Some(("Desktop", "#FFEAA7", "🖥️"))
    } else if path_lower.contains("/movies") || path_lower.contains("/videos") {
        Some(("Videos", "#DDA0DD", "🎬"))
    } else if path_lower.contains("/music") {
        Some(("Music", "#98D8C8", "🎵"))
    } else if path_lower.contains("/pictures") || path_lower.contains("/photos") {
        Some(("Photos", "#F7DC6F", "📷"))
    } else if path_lower.contains("/library/logs") || path_lower.contains("/logs") {
        Some(("Logs", "#BB8FCE", "📋"))
    } else if path_lower.contains("/library") {
        Some(("System & Library", "#85C1E9", "⚙️"))
    } else if path_lower.contains("/.trash") {
        Some(("Trash", "#E74C3C", "🗑️"))
    } else if path_lower.contains("/node_modules") || path_lower.contains("/.npm") || path_lower.contains("/.cargo") {
        Some(("Package Managers", "#9B59B6", "📚"))
    } else {
        None
    }
}

#[tauri::command]
fn get_disk_info() -> Result<Vec<DiskInfo>, String> {
    info!("Getting disk info");
    let disks = Disks::new_with_refreshed_list();
    
    let disk_info: Vec<DiskInfo> = disks
        .iter()
        .map(|disk| {
            let total = disk.total_space();
            let available = disk.available_space();
            let used = total.saturating_sub(available);
            let usage_percent = if total > 0 {
                (used as f64 / total as f64) * 100.0
            } else {
                0.0
            };

            DiskInfo {
                name: disk.name().to_string_lossy().to_string(),
                mount_point: disk.mount_point().to_string_lossy().to_string(),
                total_space: total,
                available_space: available,
                used_space: used,
                usage_percent,
            }
        })
        .collect();

    info!("Found {} disks", disk_info.len());
    Ok(disk_info)
}

#[tauri::command]
fn analyze_home_directory() -> Result<DiskAnalysis, String> {
    info!("Analyzing home directory");
    let home_dir = dirs::home_dir().ok_or("Could not find home directory")?;
    let home_path = home_dir.to_string_lossy().to_string();
    debug!("Home directory: {}", home_path);

    // Get disk info for the home directory's disk
    let disks = Disks::new_with_refreshed_list();
    let disk_info = disks
        .iter()
        .find(|d| home_dir.starts_with(d.mount_point()))
        .map(|disk| {
            let total = disk.total_space();
            let available = disk.available_space();
            let used = total.saturating_sub(available);
            let usage_percent = if total > 0 {
                (used as f64 / total as f64) * 100.0
            } else {
                0.0
            };
            DiskInfo {
                name: disk.name().to_string_lossy().to_string(),
                mount_point: disk.mount_point().to_string_lossy().to_string(),
                total_space: total,
                available_space: available,
                used_space: used,
                usage_percent,
            }
        })
        .unwrap_or(DiskInfo {
            name: "Unknown".to_string(),
            mount_point: "/".to_string(),
            total_space: 0,
            available_space: 0,
            used_space: 0,
            usage_percent: 0.0,
        });

    // Analyze common directories
    let directories_to_scan: Vec<(&str, String)> = vec![
        ("Applications", "/Applications".to_string()),
        ("Downloads", format!("{}/Downloads", home_path)),
        ("Documents", format!("{}/Documents", home_path)),
        ("Desktop", format!("{}/Desktop", home_path)),
        ("Movies", format!("{}/Movies", home_path)),
        ("Music", format!("{}/Music", home_path)),
        ("Pictures", format!("{}/Pictures", home_path)),
        ("Library", format!("{}/Library", home_path)),
        ("Developer", format!("{}/Developer", home_path)),
    ];

    let mut categories: HashMap<String, CategoryBreakdown> = HashMap::new();
    let mut top_directories: Vec<DirectoryInfo> = Vec::new();

    for (name, path) in &directories_to_scan {
        let path_obj = Path::new(path);
        if path_obj.exists() {
            let (size, file_count) = get_directory_size(path_obj);
            
            let (category_name, color, icon) = get_category_for_path(path)
                .unwrap_or(("Other", "#95A5A6", "📁"));

            let entry = categories.entry(category_name.to_string()).or_insert(CategoryBreakdown {
                name: category_name.to_string(),
                size: 0,
                file_count: 0,
                color: color.to_string(),
                icon: icon.to_string(),
                path: path.to_string(),
            });
            entry.size += size;
            entry.file_count += file_count;

            top_directories.push(DirectoryInfo {
                path: path.to_string(),
                name: name.to_string(),
                size,
                file_count,
                is_dir: true,
                children: Vec::new(),
            });
        }
    }

    // Check for caches
    let cache_paths = vec![
        format!("{}/Library/Caches", home_path),
        "/Library/Caches".to_string(),
    ];

    for cache_path in cache_paths {
        let path_obj = Path::new(&cache_path);
        if path_obj.exists() {
            let (size, file_count) = get_directory_size(path_obj);
            let entry = categories.entry("Caches".to_string()).or_insert(CategoryBreakdown {
                name: "Caches".to_string(),
                size: 0,
                file_count: 0,
                color: "#4ECDC4".to_string(),
                icon: "🗄️".to_string(),
                path: cache_path.clone(),
            });
            entry.size += size;
            entry.file_count += file_count;
        }
    }

    // Check for logs
    let log_paths = vec![
        format!("{}/Library/Logs", home_path),
        "/Library/Logs".to_string(),
        "/var/log".to_string(),
    ];

    for log_path in log_paths {
        let path_obj = Path::new(&log_path);
        if path_obj.exists() {
            let (size, file_count) = get_directory_size(path_obj);
            let entry = categories.entry("Logs".to_string()).or_insert(CategoryBreakdown {
                name: "Logs".to_string(),
                size: 0,
                file_count: 0,
                color: "#BB8FCE".to_string(),
                icon: "📋".to_string(),
                path: log_path.clone(),
            });
            entry.size += size;
            entry.file_count += file_count;
        }
    }

    // Check for Trash
    let trash_path = format!("{}/.Trash", home_path);
    if Path::new(&trash_path).exists() {
        let (size, file_count) = get_directory_size(Path::new(&trash_path));
        categories.insert("Trash".to_string(), CategoryBreakdown {
            name: "Trash".to_string(),
            size,
            file_count,
            color: "#E74C3C".to_string(),
            icon: "🗑️".to_string(),
            path: trash_path,
        });
    }

    // Sort categories by size
    let mut categories_vec: Vec<CategoryBreakdown> = categories.into_values().collect();
    categories_vec.sort_by(|a, b| b.size.cmp(&a.size));

    // Sort top directories by size
    top_directories.sort_by(|a, b| b.size.cmp(&a.size));

    info!("Home directory analysis complete: {} categories, {} top directories", 
          categories_vec.len(), top_directories.len());
    
    Ok(DiskAnalysis {
        disk_info,
        categories: categories_vec,
        top_directories,
    })
}

#[tauri::command]
fn scan_directory(path: String, depth: u32) -> Result<DirectoryInfo, String> {
    info!("Scanning directory: {} (depth: {})", path, depth);
    let path_obj = Path::new(&path);
    
    if !path_obj.exists() {
        warn!("Path does not exist: {}", path);
        return Err(format!("Path does not exist: {}", path));
    }

    fn scan_recursive(path: &Path, current_depth: u32, max_depth: u32) -> DirectoryInfo {
        let name = path
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_else(|| path.to_string_lossy().to_string());

        let metadata = fs::metadata(path).ok();
        let is_dir = metadata.as_ref().map(|m| m.is_dir()).unwrap_or(false);

        if !is_dir {
            let size = metadata.map(|m| m.len()).unwrap_or(0);
            return DirectoryInfo {
                path: path.to_string_lossy().to_string(),
                name,
                size,
                file_count: 1,
                is_dir: false,
                children: Vec::new(),
            };
        }

        let mut children: Vec<DirectoryInfo> = Vec::new();
        let mut total_size: u64 = 0;
        let mut total_files: u64 = 0;

        if current_depth < max_depth {
            if let Ok(entries) = fs::read_dir(path) {
                let entries: Vec<_> = entries.filter_map(|e| e.ok()).collect();
                
                children = entries
                    .par_iter()
                    .map(|entry| {
                        let child_path = entry.path();
                        scan_recursive(&child_path, current_depth + 1, max_depth)
                    })
                    .collect();

                // Sort children by size
                children.sort_by(|a, b| b.size.cmp(&a.size));

                for child in &children {
                    total_size += child.size;
                    total_files += child.file_count;
                }
            }
        } else {
            // Just calculate size without storing children
            let (size, count) = get_directory_size(path);
            total_size = size;
            total_files = count;
        }

        DirectoryInfo {
            path: path.to_string_lossy().to_string(),
            name,
            size: total_size,
            file_count: total_files,
            is_dir: true,
            children,
        }
    }

    let result = scan_recursive(path_obj, 0, depth);
    info!("Directory scan complete: {} ({} bytes)", result.name, result.size);
    Ok(result)
}

#[tauri::command]
fn format_size(bytes: u64) -> String {
    format_bytes(bytes)
}

/// Check if we're running in development mode
#[tauri::command]
fn is_dev_mode() -> bool {
    cfg!(debug_assertions)
}

/// Delete specified junk files
// ==================== LARGE FILES ====================

// Re-export large_files types for backward compatibility
pub use large_files::{LargeFile, LargeFilesResult, get_file_icon};

#[tauri::command]
fn reveal_in_finder(path: String) -> Result<(), String> {
    use std::process::Command;
    
    debug!("Revealing in Finder: {}", path);
    let path_obj = Path::new(&path);
    if !path_obj.exists() {
        warn!("Cannot reveal - path does not exist: {}", path);
        return Err(format!("Path does not exist: {}", path));
    }
    
    // Use 'open -R' to reveal the file/folder in Finder
    Command::new("open")
        .arg("-R")
        .arg(&path)
        .spawn()
        .map_err(|e| {
            warn!("Failed to open Finder: {}", e);
            format!("Failed to open Finder: {}", e)
        })?;
    
    Ok(())
}

#[tauri::command]
fn read_image_base64(path: String) -> Result<String, String> {
    use base64::{Engine as _, engine::general_purpose::STANDARD};
    
    debug!("Reading image as base64: {}", path);
    let path_obj = Path::new(&path);
    if !path_obj.exists() {
        warn!("Image file does not exist: {}", path);
        return Err(format!("File does not exist: {}", path));
    }
    
    let bytes = std::fs::read(&path)
        .map_err(|e| {
            warn!("Failed to read image file {}: {}", path, e);
            format!("Failed to read file: {}", e)
        })?;
    
    // Determine MIME type from extension
    let ext = path_obj.extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    
    let mime = match ext.as_str() {
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "bmp" => "image/bmp",
        "tiff" | "tif" => "image/tiff",
        "heic" | "heif" => "image/heic",
        _ => "application/octet-stream",
    };
    
    let base64_data = STANDARD.encode(&bytes);
    Ok(format!("data:{};base64,{}", mime, base64_data))
}

#[tauri::command]
#[instrument(skip(paths), fields(path_count = paths.len()))]
async fn delete_files(paths: Vec<String>) -> Result<DeleteResult, String> {
    tokio::task::spawn_blocking(move || delete_files_sync(paths))
        .await
        .map_err(|e| format!("Task join error: {}", e))?
}

fn delete_files_sync(paths: Vec<String>) -> Result<DeleteResult, String> {
    // Log with hashed paths for privacy (correlatable but not revealing)
    let hashed_summary = logging::hash_paths(&paths);
    info!(count = paths.len(), paths = %hashed_summary, "Starting deletion of files");
    
    let mut deleted_count: u64 = 0;
    let mut deleted_size: u64 = 0;
    let mut failed: Vec<String> = Vec::new();
    
    // Protected paths that should NEVER be deleted
    // This is a safety layer to prevent catastrophic data loss
    const PROTECTED_PATHS: &[&str] = &[
        "/",
        "/System",
        "/Library",
        "/Applications",
        "/Users",
        "/usr",
        "/bin",
        "/sbin",
        "/etc",
        "/var",
        "/private",
        "/cores",
        "/opt",
        "/tmp",
        "/Volumes",
    ];
    
    // Check for protected paths and reject them
    for path_str in &paths {
        if path_str.starts_with("docker:") {
            continue; // Docker paths are handled separately
        }
        
        // Normalize path for comparison (remove trailing slashes)
        let normalized = path_str.trim_end_matches('/');
        
        // Check if path exactly matches a protected path
        if PROTECTED_PATHS.contains(&normalized) {
            let hashed = logging::hash_path(path_str);
            error!(path_hash = %hashed, "BLOCKED: Attempted to delete protected system path");
            return Err(format!("Cannot delete protected system path: {}", path_str));
        }
        
        // Check if path is a direct child of /Users (user home directories)
        // e.g., /Users/john should be protected, but /Users/john/Downloads is OK
        if normalized.starts_with("/Users/") {
            let parts: Vec<&str> = normalized.split('/').collect();
            // /Users/username = 3 parts: ["", "Users", "username"]
            if parts.len() == 3 && !parts[2].is_empty() {
                let hashed = logging::hash_path(path_str);
                error!(path_hash = %hashed, "BLOCKED: Attempted to delete user home directory");
                return Err(format!("Cannot delete user home directory: {}", path_str));
            }
        }
    }
    
    // Log all paths for debugging
    let docker_paths: Vec<&String> = paths.iter().filter(|p| p.starts_with("docker:")).collect();
    info!(docker_count = docker_paths.len(), "Docker items in deletion request: {:?}", docker_paths);
    
    // Check if any Docker items are selected
    let has_docker_items = !docker_paths.is_empty();
    
    if has_docker_items {
        // Run Docker cleanup (containers, images, build cache - NOT volumes)
        info!("Running Docker cleanup sequence");
        
        // Step 1: Remove all stopped containers (they hold references to images)
        info!("Step 1: Removing stopped containers");
        if let Ok(output) = std::process::Command::new("docker")
            .args(["container", "prune", "-f"])
            .output()
        {
            let stdout = String::from_utf8_lossy(&output.stdout);
            info!("Container prune output: {}", stdout.trim());
        }
        
        // Step 2: Remove unused images (including tagged ones not used by running containers)
        info!("Step 2: Removing unused images");
        if let Ok(output) = std::process::Command::new("docker")
            .args(["image", "prune", "-af"])
            .output()
        {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let stderr = String::from_utf8_lossy(&output.stderr);
            info!("Image prune output: {}", stdout.trim());
            if !stderr.is_empty() {
                info!("Image prune stderr: {}", stderr.trim());
            }
        }
        
        // Step 3: Remove build cache
        info!("Step 3: Removing build cache");
        if let Ok(output) = std::process::Command::new("docker")
            .args(["builder", "prune", "-af"])
            .output()
        {
            let stdout = String::from_utf8_lossy(&output.stdout);
            info!("Builder prune output: {}", stdout.trim());
        }
        
        info!("Docker cleanup completed");
        deleted_count += docker_paths.len() as u64;
    }

    // Process regular file paths (skip docker: prefixed paths)
    for path_str in &paths {
        if path_str.starts_with("docker:") {
            continue; // Already handled above
        }
        
        let path = Path::new(path_str);
        
        if !path.exists() {
            debug!(path = %path_str, "Path does not exist, skipping");
            continue;
        }
        
        // Special handling for TidyFox logs - only delete rotated logs, keep current
        if path_str.ends_with("Library/Logs/TidyFox") {
            info!("Deleting TidyFox rotated logs only (keeping current log)");
            if let Ok(entries) = fs::read_dir(path) {
                for entry in entries.filter_map(|e| e.ok()) {
                    let file_name = entry.file_name();
                    let file_name_str = file_name.to_string_lossy();
                    
                    // Only delete rotated logs (tidyfox.log.YYYY-MM-DD format)
                    if file_name_str.starts_with("tidyfox.log.") {
                        if let Ok(metadata) = entry.metadata() {
                            let size = metadata.len();
                            if fs::remove_file(entry.path()).is_ok() {
                                deleted_count += 1;
                                deleted_size += size;
                                debug!(file = %file_name_str, "Deleted rotated log");
                            }
                        }
                    }
                }
            }
            continue;
        }

        // Get size before deletion
        let size = if path.is_dir() {
            disk_explorer::get_directory_size_blocks(path)
        } else {
            fs::metadata(path).map(|m| m.len()).unwrap_or(0)
        };

        // Attempt deletion
        let result = if path.is_dir() {
            fs::remove_dir_all(path)
        } else {
            fs::remove_file(path)
        };

        match result {
            Ok(_) => {
                let hashed = logging::hash_path(path_str);
                info!(
                    path_hash = %hashed,
                    size_bytes = size,
                    is_dir = path.is_dir(),
                    "Deleted item"
                );
                deleted_count += 1;
                deleted_size += size;
            }
            Err(e) => {
                let hashed = logging::hash_path(path_str);
                warn!(path_hash = %hashed, error = %e, "Failed to delete item");
                failed.push(format!("{}: {}", path_str, e));
            }
        }
    }

    info!(
        deleted_count = deleted_count,
        deleted_size_bytes = deleted_size,
        failed_count = failed.len(),
        "Deletion complete"
    );

    Ok(DeleteResult {
        deleted_count,
        deleted_size,
        failed,
    })
}

// Re-export duplicates types for backward compatibility
pub use duplicates::{DuplicateFile, DuplicateGroup, DuplicateScanResult};

#[derive(Debug, Serialize, Deserialize)]
pub struct DeleteResult {
    pub deleted_count: u64,
    pub deleted_size: u64,
    pub failed: Vec<String>,
}


#[derive(Debug, Serialize, Deserialize)]
pub struct FileInfo {
    name: String,
    path: String,
    size: u64,
    size_formatted: String,
    is_dir: bool,
    file_type: String,
    modified: Option<String>,
    created: Option<String>,
    last_accessed: Option<String>,
    item_count: Option<u64>,
}

#[tauri::command]
fn get_file_info(path: String) -> Result<FileInfo, String> {
    let path_obj = Path::new(&path);
    if !path_obj.exists() {
        return Err(format!("Path does not exist: {}", path));
    }

    let metadata = fs::metadata(&path).map_err(|e| format!("Failed to read metadata: {}", e))?;
    let size = if metadata.is_dir() {
        0 // Size is overridden by the frontend with the treemap node's precomputed value
    } else {
        metadata.len()
    };
    let name = path_obj
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());
    let file_type = if metadata.is_dir() {
        "Folder".to_string()
    } else {
        let ext = path_obj.extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_lowercase();
        let label = match ext.as_str() {
            "mp4" | "mov" | "avi" | "mkv" | "wmv" | "flv" | "webm" | "m4v" => "Video",
            "jpg" | "jpeg" | "png" | "gif" | "bmp" | "tiff" | "webp" | "heic" | "raw" => "Image",
            "mp3" | "wav" | "aac" | "flac" | "ogg" | "m4a" | "wma" => "Audio",
            "zip" | "rar" | "7z" | "tar" | "gz" | "bz2" | "xz" => "Archive",
            "pdf" => "PDF",
            "doc" | "docx" => "Word Document",
            "xls" | "xlsx" => "Spreadsheet",
            "ppt" | "pptx" => "Presentation",
            "dmg" => "Disk Image",
            "pkg" => "Installer",
            "app" => "Application",
            "iso" => "ISO Image",
            "sql" | "db" | "sqlite" => "Database",
            "vmdk" | "vdi" | "vhd" => "Virtual Machine",
            "js" | "ts" | "jsx" | "tsx" | "py" | "rs" | "go" | "java" | "c" | "cpp" | "h" | "rb" | "swift" => "Source Code",
            "json" | "yaml" | "yml" | "toml" | "xml" | "csv" => "Data File",
            "html" | "css" | "scss" | "less" => "Web File",
            "txt" | "md" | "rtf" | "log" => "Text File",
            _ => "",
        };
        if ext.is_empty() {
            "File".to_string()
        } else if label.is_empty() {
            format!(".{}", ext)
        } else {
            format!("{} (.{})", label, ext)
        }
    };
    let modified = metadata.modified().ok().map(|t| {
        let datetime: chrono::DateTime<chrono::Local> = t.into();
        datetime.format("%b %d, %Y %H:%M").to_string()
    });
    let created = metadata.created().ok().map(|t| {
        let datetime: chrono::DateTime<chrono::Local> = t.into();
        datetime.format("%b %d, %Y %H:%M").to_string()
    });
    let last_accessed = metadata.accessed().ok().map(|t| {
        let datetime: chrono::DateTime<chrono::Local> = t.into();
        datetime.format("%b %d, %Y %H:%M").to_string()
    });
    let item_count = if metadata.is_dir() {
        fs::read_dir(&path).ok().map(|entries| entries.count() as u64)
    } else {
        None
    };

    Ok(FileInfo {
        name,
        path,
        size,
        size_formatted: format_bytes(size),
        is_dir: metadata.is_dir(),
        file_type,
        modified,
        created,
        last_accessed,
        item_count,
    })
}

// Re-export disk_explorer types for backward compatibility
pub use disk_explorer::{TreemapNode, DiskExplorerResult, ScanProgress, DiskVolume};

#[cfg(not(test))]
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Initialize logging first - check if debug mode is enabled
    let debug_logging = logging::should_enable_debug_logging();
    logging::init_logging_with_level(debug_logging);
    
    // Get macOS version for logging
    let os_version = sysinfo::System::os_version()
        .unwrap_or_else(|| "unknown".to_string());
    let os_name = sysinfo::System::name()
        .unwrap_or_else(|| "macOS".to_string());
    
    info!(
        version = env!("CARGO_PKG_VERSION"),
        os = %os_name,
        os_version = %os_version,
        debug_logging = debug_logging,
        "TidyFox application starting"
    );
    
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(disk_explorer::ScanCancelFlag(AtomicBool::new(false)))
        .invoke_handler(tauri::generate_handler![
            get_disk_info,
            analyze_home_directory,
            scan_directory,
            format_size,
            permissions::check_full_disk_access,
            permissions::request_full_disk_access,
            permissions::open_full_disk_access_preferences,
            junk::scan_junk_files,
            large_files::scan_large_files,
            delete_files,
            reveal_in_finder,
            get_file_info,
            read_image_base64,
            duplicates::scan_duplicate_files,
            disk_explorer::list_volumes,
            disk_explorer::scan_disk_for_explorer,
            disk_explorer::cancel_explorer_scan,
            disk_explorer::scan_subtree_for_explorer,
            logging::log_frontend,
            logging::get_log_path,
            logging::open_log_folder,
            logging::is_debug_logging_enabled,
            logging::set_debug_logging,
            is_dev_mode
        ])
        .setup(|app| {
            use tauri::menu::{MenuBuilder, SubmenuBuilder, MenuItemBuilder, PredefinedMenuItem, AboutMetadata};

            // Load app icon for About dialog
            let icon = tauri::include_image!("icons/128x128.png");
            
            // About metadata
            // Note: macOS About panel shows icon, name, version, copyright and credits (muda passes NSAboutPanelOptionCredits)
            // short_version = marketing version (e.g., "1.0")
            // version = build number (e.g., "1" or omit to avoid duplication)
            let about_metadata = AboutMetadata {
                name: Some("TidyFox".to_string()),
                version: None,  // Omit build number to avoid duplication
                short_version: Some(env!("CARGO_PKG_VERSION").to_string()),
                authors: None,
                comments: None,
                copyright: Some("© 2026 Tim Fogarty".to_string()),
                license: None,
                website: None,
                website_label: None,
                credits: Some("TidyFox is free and open source under the MIT License and comes with no warranty. Source and license: https://github.com/tfogo/tidyfox".to_string()),
                icon: Some(icon),
            };
            
            // Build the app menu with Settings
            let app_menu = SubmenuBuilder::new(app, "TidyFox")
                .item(&PredefinedMenuItem::about(app, Some("About TidyFox"), Some(about_metadata))?)
                .separator()
                .item(&MenuItemBuilder::with_id("settings", "Settings...")
                    .accelerator("CmdOrCtrl+,")
                    .build(app)?)
                .separator()
                .item(&PredefinedMenuItem::services(app, None)?)
                .separator()
                .item(&PredefinedMenuItem::hide(app, None)?)
                .item(&PredefinedMenuItem::hide_others(app, None)?)
                .item(&PredefinedMenuItem::show_all(app, None)?)
                .separator()
                .item(&PredefinedMenuItem::quit(app, None)?)
                .build()?;
            
            let edit_menu = SubmenuBuilder::new(app, "Edit")
                .item(&PredefinedMenuItem::undo(app, None)?)
                .item(&PredefinedMenuItem::redo(app, None)?)
                .separator()
                .item(&PredefinedMenuItem::cut(app, None)?)
                .item(&PredefinedMenuItem::copy(app, None)?)
                .item(&PredefinedMenuItem::paste(app, None)?)
                .item(&PredefinedMenuItem::select_all(app, None)?)
                .build()?;
            
            let view_menu = SubmenuBuilder::new(app, "View")
                .item(&PredefinedMenuItem::fullscreen(app, Some("Enter Full Screen"))?)
                .build()?;
            
            let window_menu = SubmenuBuilder::new(app, "Window")
                .item(&PredefinedMenuItem::minimize(app, None)?)
                .item(&PredefinedMenuItem::maximize(app, Some("Zoom"))?)
                .separator()
                .item(&PredefinedMenuItem::fullscreen(app, Some("Enter Full Screen"))?)
                .separator()
                .item(&PredefinedMenuItem::close_window(app, None)?)
                .build()?;
            
            let menu = MenuBuilder::new(app)
                .item(&app_menu)
                .item(&edit_menu)
                .item(&view_menu)
                .item(&window_menu)
                .build()?;
            
            app.set_menu(menu)?;
            
            // Handle menu events
            app.on_menu_event(move |app_handle, event| {
                match event.id().as_ref() {
                    "settings" => {
                        use tauri::Manager;
                        
                        // Emit event to main window to show integrated settings
                        if let Some(main_window) = app_handle.get_webview_window("main") {
                            let _ = main_window.emit("show-settings", ());
                        }
                    }
                    _ => {}
                }
            });
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

// Stub for tests: the real run() (app setup, menus, window) is not compiled into the test build
#[cfg(test)]
pub fn run() {}

// ==================== Unit Tests ====================
#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::File;
    use std::io::Write;
    use tempfile::tempdir;

    // format_bytes tests
    #[test]
    fn test_format_bytes_zero() {
        assert_eq!(format_bytes(0), "0 B");
    }

    #[test]
    fn test_format_bytes_bytes() {
        assert_eq!(format_bytes(500), "500 B");
        assert_eq!(format_bytes(999), "999 B");
    }

    #[test]
    fn test_format_bytes_kilobytes() {
        assert_eq!(format_bytes(1000), "1.00 KB");
        assert_eq!(format_bytes(1500), "1.50 KB");
        assert_eq!(format_bytes(999_999), "1000.00 KB");
    }

    #[test]
    fn test_format_bytes_megabytes() {
        assert_eq!(format_bytes(1_000_000), "1.00 MB");
        assert_eq!(format_bytes(500_000_000), "500.00 MB");
    }

    #[test]
    fn test_format_bytes_gigabytes() {
        assert_eq!(format_bytes(1_000_000_000), "1.00 GB");
        assert_eq!(format_bytes(85_000_000_000), "85.00 GB");
    }

    #[test]
    fn test_format_bytes_terabytes() {
        assert_eq!(format_bytes(1_000_000_000_000), "1.00 TB");
        assert_eq!(format_bytes(2_500_000_000_000), "2.50 TB");
    }

    // get_directory_size tests
    #[test]
    fn test_directory_size_empty() {
        let dir = tempdir().unwrap();
        let (size, count) = get_directory_size(dir.path());
        assert_eq!(size, 0);
        assert_eq!(count, 0);
    }

    #[test]
    fn test_directory_size_single_file() {
        let dir = tempdir().unwrap();
        let file = dir.path().join("test.txt");
        File::create(&file).unwrap().write_all(b"Hello, World!").unwrap();
        
        let (size, count) = get_directory_size(dir.path());
        assert_eq!(size, 13);
        assert_eq!(count, 1);
    }

    #[test]
    fn test_directory_size_nested() {
        let dir = tempdir().unwrap();
        let subdir = dir.path().join("subdir");
        fs::create_dir(&subdir).unwrap();
        
        File::create(dir.path().join("file1.txt")).unwrap().write_all(b"111").unwrap();
        File::create(subdir.join("file2.txt")).unwrap().write_all(b"2222").unwrap();
        
        let (size, count) = get_directory_size(dir.path());
        assert_eq!(size, 7);
        assert_eq!(count, 2);
    }

    #[test]
    fn test_directory_size_multiple_files() {
        let dir = tempdir().unwrap();
        
        File::create(dir.path().join("a.txt")).unwrap().write_all(b"a").unwrap();
        File::create(dir.path().join("b.txt")).unwrap().write_all(b"bb").unwrap();
        File::create(dir.path().join("c.txt")).unwrap().write_all(b"ccc").unwrap();
        
        let (size, count) = get_directory_size(dir.path());
        assert_eq!(size, 6);
        assert_eq!(count, 3);
    }

    // get_category_for_path tests
    #[test]
    fn test_category_for_applications() {
        assert_eq!(get_category_for_path("/Applications/Safari.app").map(|c| c.0), Some("Applications"));
    }

    #[test]
    fn test_category_for_caches() {
        assert_eq!(get_category_for_path("/Users/test/Library/Caches/com.apple.Safari").map(|c| c.0), Some("Caches"));
    }

    #[test]
    fn test_category_for_downloads() {
        assert_eq!(get_category_for_path("/Users/test/Downloads/file.zip").map(|c| c.0), Some("Downloads"));
    }

    #[test]
    fn test_category_for_trash() {
        assert_eq!(get_category_for_path("/Users/test/.Trash/deleted_file").map(|c| c.0), Some("Trash"));
    }

    #[test]
    fn test_category_case_insensitive() {
        assert_eq!(get_category_for_path("/APPLICATIONS/app").map(|c| c.0), Some("Applications"));
        assert_eq!(get_category_for_path("/applications/app").map(|c| c.0), Some("Applications"));
    }

    #[test]
    fn test_category_returns_none_for_unknown() {
        assert_eq!(get_category_for_path("/some/random/path"), None);
    }

    #[test]
    fn test_is_dev_mode_matches_debug_assertions() {
        assert_eq!(is_dev_mode(), cfg!(debug_assertions));
    }

    // delete_files_sync characterization tests (pin current behavior, change nothing).
    // These call the real deletion function, so they only pass tempdir paths and
    // paths that don't exist. Never pass real system or home paths ("/System",
    // "/Applications", ...), "/", "//" or "docker:" paths here: if a protected-path
    // entry were ever removed, running the tests on a Mac would delete real data.
    // "/" normalizes to "" and is not blocked by the backend.
    #[test]
    fn test_delete_files_rejects_protected_paths_before_deleting() {
        let dir = tempdir().unwrap();
        let keep = dir.path().join("keep.txt");
        File::create(&keep).unwrap().write_all(b"keep").unwrap();
        let keep_str = keep.to_string_lossy().to_string();

        // Home directory rule, using a name that doesn't exist
        let err = delete_files_sync(vec!["/Users/nonexistent-tidyfox-test".to_string()]).unwrap_err();
        assert!(err.contains("user home directory"), "unexpected error: {}", err);
        let err = delete_files_sync(vec!["/Users/nonexistent-tidyfox-test/".to_string()]).unwrap_err();
        assert!(err.contains("user home directory"), "unexpected error: {}", err);

        // The whole request is rejected before any deletion.
        assert!(delete_files_sync(vec![keep_str, "/Users/nonexistent-tidyfox-test".to_string()]).is_err());
        assert!(keep.exists(), "temp file was deleted although the request was rejected");
    }

    #[test]
    fn test_delete_files_removes_directory_with_contents() {
        let dir = tempdir().unwrap();
        let target = dir.path().join("folder");
        fs::create_dir(&target).unwrap();
        File::create(target.join("file.txt")).unwrap().write_all(b"data").unwrap();

        let result = delete_files_sync(vec![target.to_string_lossy().to_string()]).unwrap();
        assert_eq!(result.deleted_count, 1);
        assert!(result.failed.is_empty(), "failed: {:?}", result.failed);
        assert!(!target.exists());
    }

    #[test]
    fn test_delete_files_skips_nonexistent_path() {
        let dir = tempdir().unwrap();
        let missing = dir.path().join("does-not-exist");

        let result = delete_files_sync(vec![missing.to_string_lossy().to_string()]).unwrap();
        assert_eq!(result.deleted_count, 0);
        assert_eq!(result.deleted_size, 0);
        assert!(result.failed.is_empty(), "failed: {:?}", result.failed);
    }

    #[test]
    fn test_delete_files_tidyfox_logs_only_removes_rotated_logs() {
        let dir = tempdir().unwrap();
        let logs = dir.path().join("Library").join("Logs").join("TidyFox");
        fs::create_dir_all(&logs).unwrap();
        let current = logs.join("tidyfox.log");
        let rotated = logs.join("tidyfox.log.2026-01-01");
        File::create(&current).unwrap().write_all(b"current").unwrap();
        File::create(&rotated).unwrap().write_all(b"rotated").unwrap();

        let result = delete_files_sync(vec![logs.to_string_lossy().to_string()]).unwrap();
        assert_eq!(result.deleted_count, 1);
        assert_eq!(result.deleted_size, 7);
        assert!(result.failed.is_empty(), "failed: {:?}", result.failed);
        assert!(current.exists(), "current log must be kept");
        assert!(!rotated.exists(), "rotated log should be deleted");
        assert!(logs.exists(), "logs directory must be kept");
    }
}
