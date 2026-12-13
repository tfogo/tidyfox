//! Large file scanning

use std::collections::HashMap;
use std::collections::hash_map::Entry;
use std::path::Path;
use std::process::Command;
use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use walkdir::WalkDir;
use lazy_static::lazy_static;
use tracing::{info, instrument};

// Import shared function from crate root
use crate::format_bytes;
use crate::scan_progress::{FolderProgress, ProgressEmitter};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LargeFile {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub size_formatted: String,
    pub last_accessed: String,
    pub created: String,
    pub file_type: String,
    pub icon: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LargeFilesResult {
    pub files: Vec<LargeFile>,
    pub total_size: u64,
    pub total_count: u64,
}

// Cache for file icons by extension
lazy_static! {
    static ref ICON_CACHE: Mutex<HashMap<String, String>> = Mutex::new(HashMap::new());
}

#[cfg(target_os = "macos")]
pub fn get_file_icon(path: &Path) -> String {
    let extension = path.extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    
    let cache_key = if extension == "app" {
        path.to_string_lossy().to_string()
    } else if extension.is_empty() {
        if path.is_dir() { "_dir_".to_string() } else { "_file_".to_string() }
    } else {
        extension.clone()
    };
    
    {
        let cache = ICON_CACHE.lock().unwrap();
        if let Some(icon) = cache.get(&cache_key) {
            return icon.clone();
        }
    }
    
    let icon = get_macos_icon(path);
    
    {
        let mut cache = ICON_CACHE.lock().unwrap();
        if let Entry::Vacant(e) = cache.entry(cache_key) {
            e.insert(icon.clone());
        }
    }
    
    icon
}

#[cfg(target_os = "macos")]
fn get_macos_icon(path: &Path) -> String {
    let path_str = path.to_string_lossy();
    
    let swift_code = format!(r#"
import Cocoa
let path = "{}"
let icon = NSWorkspace.shared.icon(forFile: path)
icon.size = NSSize(width: 32, height: 32)
if let tiffData = icon.tiffRepresentation,
   let bitmap = NSBitmapImageRep(data: tiffData),
   let pngData = bitmap.representation(using: .png, properties: [:]) {{
    print(pngData.base64EncodedString())
}}
"#, path_str.replace("\\", "\\\\").replace("\"", "\\\""));
    
    let output = Command::new("swift")
        .arg("-e")
        .arg(&swift_code)
        .output();
    
    if let Ok(output) = output {
        if output.status.success() {
            let base64 = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if !base64.is_empty() {
                return format!("data:image/png;base64,{}", base64);
            }
        }
    }
    
    get_fallback_icon(path)
}

#[cfg(not(target_os = "macos"))]
pub fn get_file_icon(path: &Path) -> String {
    get_fallback_icon(path)
}

pub fn get_fallback_icon(path: &Path) -> String {
    let extension = path.extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    
    match extension.as_str() {
        "mp4" | "mov" | "avi" | "mkv" | "wmv" | "flv" | "webm" | "m4v" => "🎬".to_string(),
        "jpg" | "jpeg" | "png" | "gif" | "bmp" | "tiff" | "webp" | "heic" | "raw" => "🖼️".to_string(),
        "mp3" | "wav" | "aac" | "flac" | "ogg" | "m4a" | "wma" => "🎵".to_string(),
        "zip" | "rar" | "7z" | "tar" | "gz" | "bz2" | "xz" => "📦".to_string(),
        "pdf" => "📕".to_string(),
        "doc" | "docx" => "📘".to_string(),
        "xls" | "xlsx" => "📗".to_string(),
        "ppt" | "pptx" => "📙".to_string(),
        "dmg" | "pkg" | "app" => "💿".to_string(),
        "iso" => "💿".to_string(),
        "sql" | "db" | "sqlite" => "🗄️".to_string(),
        "vmdk" | "vdi" | "vhd" => "🖥️".to_string(),
        _ => if path.is_dir() { "📁".to_string() } else { "📄".to_string() }
    }
}

fn get_file_type(path: &Path) -> String {
    if path.is_dir() {
        return "Folder".to_string();
    }
    
    let extension = path.extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    
    match extension.as_str() {
        "mp4" | "mov" | "avi" | "mkv" | "wmv" | "flv" | "webm" | "m4v" => "Video".to_string(),
        "jpg" | "jpeg" | "png" | "gif" | "bmp" | "tiff" | "webp" | "heic" | "raw" => "Image".to_string(),
        "mp3" | "wav" | "aac" | "flac" | "ogg" | "m4a" | "wma" => "Audio".to_string(),
        "zip" | "rar" | "7z" | "tar" | "gz" | "bz2" | "xz" => "Archive".to_string(),
        "pdf" => "PDF".to_string(),
        "doc" | "docx" => "Word Document".to_string(),
        "xls" | "xlsx" => "Spreadsheet".to_string(),
        "ppt" | "pptx" => "Presentation".to_string(),
        "dmg" => "Disk Image".to_string(),
        "pkg" => "Installer".to_string(),
        "app" => "Application".to_string(),
        "iso" => "ISO Image".to_string(),
        "sql" | "db" | "sqlite" => "Database".to_string(),
        "vmdk" | "vdi" | "vhd" => "Virtual Machine".to_string(),
        _ => extension.to_uppercase()
    }
}

fn format_timestamp(time: std::time::SystemTime) -> String {
    let datetime: chrono::DateTime<chrono::Local> = time.into();
    datetime.format("%Y-%m-%d").to_string()
}

#[tauri::command]
#[instrument(skip(window))]
pub async fn scan_large_files(window: tauri::Window, min_size_mb: Option<u64>) -> Result<LargeFilesResult, String> {
    let min_mb = min_size_mb.unwrap_or(100);
    info!(min_size_mb = min_mb, "Starting large files scan");

    // Offload heavy I/O work to a blocking thread to keep UI responsive
    tokio::task::spawn_blocking(move || {
        scan_large_files_sync(min_mb, window)
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

fn scan_large_files_sync(min_mb: u64, window: tauri::Window) -> Result<LargeFilesResult, String> {
    let home_dir = dirs::home_dir().ok_or("Could not find home directory")?;
    let min_size = min_mb * 1024 * 1024;

    let mut emitter = ProgressEmitter::new(window, "large_files_scan_progress");
    emitter.emit_force("Scanning home directory...", 0.0);

    // Pre-enumerate top-level dirs under $HOME for progress tracking
    let top_level_dirs: Vec<String> = std::fs::read_dir(&home_dir)
        .map(|entries| {
            entries
                .filter_map(|e| e.ok())
                .filter(|e| {
                    let name = e.file_name();
                    let name_str = name.to_string_lossy();
                    !name_str.starts_with('.')
                        && !matches!(name_str.as_ref(), "Library" | "node_modules")
                        && e.file_type().map(|t| t.is_dir()).unwrap_or(false)
                })
                .map(|e| e.path().to_string_lossy().to_string())
                .collect()
        })
        .unwrap_or_default();
    let total_top_dirs = top_level_dirs.len();

    let mut files: Vec<LargeFile> = Vec::new();
    let mut total_size: u64 = 0;

    let scan_dirs = vec![home_dir.clone()];

    // Track which top-level dir we're inside for progress
    let mut completed_top_dirs = 0usize;
    let mut current_top_dir = String::new();
    let mut bytes_scanned: u64 = 0;
    let mut bytes_at_last_complete: u64 = 0;

    for scan_dir in scan_dirs {
        for entry in WalkDir::new(&scan_dir)
            .follow_links(false)
            .into_iter()
            .filter_entry(|e| {
                let path = e.path();
                if path == scan_dir { return true; }
                if let Some(name) = path.file_name() {
                    let name_str = name.to_string_lossy();
                    // Skip all hidden dirs/files (covers .Trash, .git, .npm, .cargo, etc.)
                    if name_str.starts_with('.') {
                        return false;
                    }
                    // Skip known unproductive directories by exact name
                    if matches!(name_str.as_ref(),
                        "Library" | "node_modules"
                    ) {
                        return false;
                    }
                }
                true
            })
            .filter_map(|e| e.ok())
        {
            // Track top-level directory changes for progress
            if entry.depth() == 1 && entry.file_type().is_dir() {
                let dir_path = entry.path().to_string_lossy().to_string();
                if dir_path != current_top_dir {
                    if !current_top_dir.is_empty() {
                        completed_top_dirs += 1;
                        bytes_at_last_complete = bytes_scanned;
                    }
                    current_top_dir = dir_path;
                }
            }

            if !entry.file_type().is_file() {
                continue;
            }

            if let Ok(metadata) = entry.metadata() {
                let size = metadata.len();
                bytes_scanned += size;

                // Emit per-file progress using FolderProgress (throttled to 50ms)
                let current_pct = if total_top_dirs > 0 {
                    let progress = FolderProgress {
                        total_folders: total_top_dirs,
                        completed_folders: completed_top_dirs,
                        bytes_scanned,
                        bytes_at_last_complete,
                    };
                    progress.fraction() * 100.0
                } else {
                    50.0
                };
                emitter.emit(&entry.path().to_string_lossy(), current_pct);

                if size >= min_size {
                    let path = entry.path();
                    let name = path.file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_else(|| "Unknown".to_string());

                    let last_accessed = metadata.accessed()
                        .map(|t| format_timestamp(t))
                        .unwrap_or_else(|_| "Unknown".to_string());

                    let created = metadata.created()
                        .map(|t| format_timestamp(t))
                        .unwrap_or_else(|_| "Unknown".to_string());

                    let path_str = path.to_string_lossy().to_string();

                    files.push(LargeFile {
                        path: path_str,
                        name,
                        size,
                        size_formatted: format_bytes(size),
                        last_accessed,
                        created,
                        file_type: get_file_type(path),
                        icon: get_fallback_icon(path),
                    });

                    total_size += size;
                }
            }
        }
    }

    files.sort_by(|a, b| b.size.cmp(&a.size));

    // Resolve native icons post-scan. Each unique extension spawns a Swift process
    // which can take a few seconds total — keep showing file paths so UI doesn't stall.
    for file in &mut files {
        emitter.emit(&file.path, 99.0);
        file.icon = get_file_icon(Path::new(&file.path));
    }

    let total_count = files.len() as u64;
    
    info!(
        files_found = total_count,
        total_size_bytes = total_size,
        "Large files scan complete"
    );
    
    Ok(LargeFilesResult {
        files,
        total_size,
        total_count,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_get_fallback_icon_video() {
        assert_eq!(get_fallback_icon(Path::new("movie.mp4")), "🎬");
        assert_eq!(get_fallback_icon(Path::new("video.mov")), "🎬");
        assert_eq!(get_fallback_icon(Path::new("clip.avi")), "🎬");
        assert_eq!(get_fallback_icon(Path::new("video.mkv")), "🎬");
        assert_eq!(get_fallback_icon(Path::new("video.webm")), "🎬");
    }

    #[test]
    fn test_get_fallback_icon_audio() {
        assert_eq!(get_fallback_icon(Path::new("song.mp3")), "🎵");
        assert_eq!(get_fallback_icon(Path::new("audio.wav")), "🎵");
        assert_eq!(get_fallback_icon(Path::new("music.flac")), "🎵");
        assert_eq!(get_fallback_icon(Path::new("sound.aac")), "🎵");
        assert_eq!(get_fallback_icon(Path::new("track.ogg")), "🎵");
    }

    #[test]
    fn test_get_fallback_icon_image() {
        assert_eq!(get_fallback_icon(Path::new("photo.jpg")), "🖼️");
        assert_eq!(get_fallback_icon(Path::new("image.png")), "🖼️");
        assert_eq!(get_fallback_icon(Path::new("picture.heic")), "🖼️");
        assert_eq!(get_fallback_icon(Path::new("graphic.gif")), "🖼️");
        assert_eq!(get_fallback_icon(Path::new("pic.webp")), "🖼️");
    }

    #[test]
    fn test_get_fallback_icon_archive() {
        assert_eq!(get_fallback_icon(Path::new("file.zip")), "📦");
        assert_eq!(get_fallback_icon(Path::new("archive.tar")), "📦");
        assert_eq!(get_fallback_icon(Path::new("compressed.gz")), "📦");
        assert_eq!(get_fallback_icon(Path::new("file.7z")), "📦");
        assert_eq!(get_fallback_icon(Path::new("file.rar")), "📦");
    }

    #[test]
    fn test_get_fallback_icon_document() {
        assert_eq!(get_fallback_icon(Path::new("doc.pdf")), "📕");
        assert_eq!(get_fallback_icon(Path::new("document.docx")), "📘");
        assert_eq!(get_fallback_icon(Path::new("sheet.xlsx")), "📗");
        assert_eq!(get_fallback_icon(Path::new("slides.pptx")), "📙");
    }

    #[test]
    fn test_get_fallback_icon_disk_image() {
        assert_eq!(get_fallback_icon(Path::new("installer.dmg")), "💿");
        assert_eq!(get_fallback_icon(Path::new("disk.iso")), "💿");
        assert_eq!(get_fallback_icon(Path::new("package.pkg")), "💿");
    }

    #[test]
    fn test_get_fallback_icon_database() {
        assert_eq!(get_fallback_icon(Path::new("data.db")), "🗄️");
        assert_eq!(get_fallback_icon(Path::new("database.sqlite")), "🗄️");
        assert_eq!(get_fallback_icon(Path::new("query.sql")), "🗄️");
    }

    #[test]
    fn test_get_fallback_icon_virtual_machine() {
        assert_eq!(get_fallback_icon(Path::new("vm.vmdk")), "🖥️");
        assert_eq!(get_fallback_icon(Path::new("disk.vdi")), "🖥️");
        assert_eq!(get_fallback_icon(Path::new("drive.vhd")), "🖥️");
    }

    #[test]
    fn test_get_fallback_icon_unknown() {
        assert_eq!(get_fallback_icon(Path::new("unknown.xyz")), "📄");
        assert_eq!(get_fallback_icon(Path::new("file.randomext")), "📄");
    }

    #[test]
    fn test_get_fallback_icon_case_insensitive() {
        assert_eq!(get_fallback_icon(Path::new("VIDEO.MP4")), "🎬");
        assert_eq!(get_fallback_icon(Path::new("Photo.JPG")), "🖼️");
        assert_eq!(get_fallback_icon(Path::new("MUSIC.MP3")), "🎵");
    }
    
    #[test]
    fn test_get_file_type_video() {
        assert_eq!(get_file_type(Path::new("movie.mp4")), "Video");
        assert_eq!(get_file_type(Path::new("video.mov")), "Video");
    }

    #[test]
    fn test_get_file_type_image() {
        assert_eq!(get_file_type(Path::new("photo.jpg")), "Image");
        assert_eq!(get_file_type(Path::new("image.png")), "Image");
    }

    #[test]
    fn test_get_file_type_audio() {
        assert_eq!(get_file_type(Path::new("song.mp3")), "Audio");
        assert_eq!(get_file_type(Path::new("music.flac")), "Audio");
    }

    #[test]
    fn test_get_file_type_archive() {
        assert_eq!(get_file_type(Path::new("file.zip")), "Archive");
        assert_eq!(get_file_type(Path::new("archive.tar")), "Archive");
    }

    #[test]
    fn test_get_file_type_documents() {
        assert_eq!(get_file_type(Path::new("doc.pdf")), "PDF");
        assert_eq!(get_file_type(Path::new("document.docx")), "Word Document");
        assert_eq!(get_file_type(Path::new("sheet.xlsx")), "Spreadsheet");
        assert_eq!(get_file_type(Path::new("slides.pptx")), "Presentation");
    }

    #[test]
    fn test_get_file_type_disk_images() {
        assert_eq!(get_file_type(Path::new("installer.dmg")), "Disk Image");
        assert_eq!(get_file_type(Path::new("disk.iso")), "ISO Image");
    }
}
