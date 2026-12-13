//! Disk space visualization and exploration

use std::collections::HashSet;
use std::fs;
use std::io::{Read, Write};
use std::os::unix::fs::MetadataExt;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Window};
use rayon::prelude::*;
use tracing::{info, debug};

/// Shared cancellation flag for disk explorer scans.
/// Managed as Tauri state so the frontend can signal cancellation.
pub struct ScanCancelFlag(pub AtomicBool);

#[tauri::command]
pub fn cancel_explorer_scan(cancel_flag: tauri::State<'_, ScanCancelFlag>) {
    cancel_flag.0.store(true, Ordering::Relaxed);
}

/// Get the path for the dev mode cache file
fn get_dev_cache_path(target_path: &Option<String>, max_depth: u32, min_size_mb: f64) -> Option<std::path::PathBuf> {
    // Only cache in dev mode
    if !cfg!(debug_assertions) {
        return None;
    }

    let cache_dir = dirs::cache_dir()?.join("tidyfox-dev");

    // Create cache directory if it doesn't exist
    if !cache_dir.exists() {
        fs::create_dir_all(&cache_dir).ok()?;
    }

    // Include max_depth and min_size_mb in the cache key so changing settings
    // invalidates stale results
    let settings_suffix = format!("_d{}_m{}", max_depth, (min_size_mb * 100.0) as u64);

    // Generate cache filename based on target path + settings
    let cache_name = match target_path.as_deref() {
        None | Some("home") | Some("") => format!("home{}", settings_suffix),
        Some("full-dedup") => format!("full-dedup{}", settings_suffix),
        Some("system") => format!("system{}", settings_suffix),
        Some(path) => {
            // For custom paths, use a hash of the path
            let hash = path.chars().fold(0u64, |acc, c| acc.wrapping_mul(31).wrapping_add(c as u64));
            return Some(cache_dir.join(format!("custom_{}{}.json", hash, settings_suffix)));
        }
    };

    Some(cache_dir.join(format!("{}.json", cache_name)))
}

/// Load cached scan result if available (dev mode only)
fn load_dev_cache(target_path: &Option<String>, max_depth: u32, min_size_mb: f64) -> Option<DiskExplorerResult> {
    let cache_path = get_dev_cache_path(target_path, max_depth, min_size_mb)?;
    
    if !cache_path.exists() {
        debug!("Dev cache not found at {:?}", cache_path);
        return None;
    }
    
    // Check cache age - invalidate after 1 hour
    if let Ok(metadata) = fs::metadata(&cache_path) {
        if let Ok(modified) = metadata.modified() {
            if let Ok(elapsed) = modified.elapsed() {
                if elapsed.as_secs() > 3600 {
                    debug!("Dev cache expired (older than 1 hour)");
                    return None;
                }
            }
        }
    }
    
    let mut file = fs::File::open(&cache_path).ok()?;
    let mut contents = String::new();
    file.read_to_string(&mut contents).ok()?;
    
    let result: DiskExplorerResult = serde_json::from_str(&contents).ok()?;
    info!("Loaded disk explorer result from dev cache: {:?}", cache_path);
    Some(result)
}

/// Save scan result to cache (dev mode only)
fn save_dev_cache(target_path: &Option<String>, max_depth: u32, min_size_mb: f64, result: &DiskExplorerResult) {
    if let Some(cache_path) = get_dev_cache_path(target_path, max_depth, min_size_mb) {
        if let Ok(json) = serde_json::to_string(result) {
            if let Ok(mut file) = fs::File::create(&cache_path) {
                if file.write_all(json.as_bytes()).is_ok() {
                    info!("Saved disk explorer result to dev cache: {:?}", cache_path);
                }
            }
        }
    }
}

// Import shared function from crate root
use crate::format_bytes;

/// Format a number with comma separators (e.g., 1234567 -> "1,234,567")
fn format_number(n: u64) -> String {
    let s = n.to_string();
    let mut result = String::new();
    for (i, c) in s.chars().rev().enumerate() {
        if i > 0 && i % 3 == 0 {
            result.push(',');
        }
        result.push(c);
    }
    result.chars().rev().collect()
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TreemapNode {
    pub name: String,
    pub path: String,
    pub size: u64,
    pub size_formatted: String,
    pub is_dir: bool,
    pub category: String,
    pub children: Option<Vec<TreemapNode>>,
    /// Total number of files contained (recursively). For a file node, this is 1.
    pub total_files: u64,
    /// Total number of folders contained (recursively, including self). For a file node, this is 0.
    pub total_folders: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DiskExplorerResult {
    pub root: TreemapNode,
    pub total_size: u64,
    pub total_files: u64,
    pub total_folders: u64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ScanProgress {
    pub current_folder: String,
    pub current_file: Option<String>,
    pub folders_scanned: u64,
    pub files_scanned: u64,
    pub bytes_scanned: u64,
    pub percent_complete: f64,
    pub estimated_seconds_remaining: Option<f64>,
}

/// Shared state for tracking scan progress with throttling
struct ProgressTracker {
    window: Window,
    current_folder: String,
    folders_scanned: u64,
    files_scanned: u64,
    bytes_scanned: u64,
    percent_complete: f64,
    last_emit: Instant,
    throttle_duration: Duration,
    total_top_level_dirs: usize,
    top_level_completed: usize,
    scan_start_time: Instant,
    // For smoothed ETA calculation
    smoothed_bytes_per_second: f64,
    last_eta_update: Instant,
    last_eta_bytes: u64,
    // For intra-folder progress interpolation
    bytes_at_last_top_level_complete: u64,
}

impl ProgressTracker {
    fn new(window: Window, total_top_level_dirs: usize) -> Self {
        let now = Instant::now();
        Self {
            window,
            current_folder: String::new(),
            folders_scanned: 0,
            files_scanned: 0,
            bytes_scanned: 0,
            percent_complete: 0.0,
            last_emit: now - Duration::from_millis(100), // Allow immediate first emit
            throttle_duration: Duration::from_millis(50), // Emit at most every 50ms
            total_top_level_dirs,
            top_level_completed: 0,
            scan_start_time: now,
            smoothed_bytes_per_second: 0.0,
            last_eta_update: now,
            last_eta_bytes: 0,
            bytes_at_last_top_level_complete: 0,
        }
    }
    
    fn update_top_level_folder(&mut self, folder: &str) {
        self.current_folder = folder.to_string();
        // Always emit on top-level folder change
        self.emit_progress(None);
    }
    
    fn complete_top_level_folder(&mut self) {
        self.top_level_completed += 1;
        self.bytes_at_last_top_level_complete = self.bytes_scanned;
    }
    
    /// Calculate progress percentage with intra-folder interpolation.
    /// Delegates to shared FolderProgress for the interpolation math.
    /// Capped at 99% — 100 only happens on page transition in the frontend.
    fn calculate_progress(&self) -> f64 {
        let fp = crate::scan_progress::FolderProgress {
            total_folders: self.total_top_level_dirs,
            completed_folders: self.top_level_completed,
            bytes_scanned: self.bytes_scanned,
            bytes_at_last_complete: self.bytes_at_last_top_level_complete,
        };
        (fp.fraction() * 100.0).min(99.0)
    }
    
    /// Calculate smoothed estimated time remaining in seconds
    fn calculate_eta(&mut self) -> Option<f64> {
        let elapsed = self.scan_start_time.elapsed().as_secs_f64();
        
        // Need at least 3 seconds and some folders completed for reliable estimate
        if elapsed < 3.0 || self.top_level_completed == 0 {
            return None;
        }
        
        // Update smoothed rate every 2 seconds to reduce jumpiness
        let since_last_update = self.last_eta_update.elapsed().as_secs_f64();
        if since_last_update >= 2.0 && self.bytes_scanned > self.last_eta_bytes {
            let bytes_delta = self.bytes_scanned - self.last_eta_bytes;
            let current_rate = bytes_delta as f64 / since_last_update;
            
            // Exponential smoothing (alpha = 0.3 for stability)
            if self.smoothed_bytes_per_second == 0.0 {
                self.smoothed_bytes_per_second = current_rate;
            } else {
                self.smoothed_bytes_per_second = 0.3 * current_rate + 0.7 * self.smoothed_bytes_per_second;
            }
            
            self.last_eta_update = Instant::now();
            self.last_eta_bytes = self.bytes_scanned;
        }
        
        if self.smoothed_bytes_per_second < 1000.0 {
            return None; // Rate too low to estimate
        }
        
        // Estimate remaining bytes based on folders remaining
        let folders_remaining = self.total_top_level_dirs - self.top_level_completed;
        if folders_remaining == 0 {
            return Some(0.0);
        }
        
        // Average bytes per folder so far
        let avg_bytes_per_folder = self.bytes_scanned as f64 / self.top_level_completed as f64;
        let estimated_remaining_bytes = avg_bytes_per_folder * folders_remaining as f64;
        
        let seconds_remaining = estimated_remaining_bytes / self.smoothed_bytes_per_second;
        
        // Cap at reasonable maximum (1 hour) and round to reduce jumpiness
        Some((seconds_remaining.min(3600.0) / 5.0).round() * 5.0)
    }
    
    fn update_folder(&mut self, folder_path: &str) {
        self.folders_scanned += 1;
        
        // Emit with throttling
        if self.last_emit.elapsed() >= self.throttle_duration {
            self.emit_progress(Some(folder_path.to_string()));
        }
    }
    
    fn update_file(&mut self, file_path: &str, file_size: u64) {
        self.files_scanned += 1;
        self.bytes_scanned += file_size;

        // Only emit if enough time has passed (throttling)
        if self.last_emit.elapsed() >= self.throttle_duration {
            self.emit_progress(Some(file_path.to_string()));
        }
    }

    /// Flush a batch of accumulated file counts/bytes at once (single lock acquisition).
    /// Used by opaque directory walks (.app bundles, max-depth dirs) to avoid per-file locking.
    fn update_files_batch(&mut self, last_file_path: &str, file_count: u64, total_bytes: u64) {
        self.files_scanned += file_count;
        self.bytes_scanned += total_bytes;

        if self.last_emit.elapsed() >= self.throttle_duration {
            self.emit_progress(Some(last_file_path.to_string()));
        }
    }
    
    fn emit_progress(&mut self, current_file: Option<String>) {
        self.percent_complete = self.calculate_progress();
        let progress = ScanProgress {
            current_folder: self.current_folder.clone(),
            current_file,
            folders_scanned: self.folders_scanned,
            files_scanned: self.files_scanned,
            bytes_scanned: self.bytes_scanned,
            percent_complete: self.percent_complete,
            estimated_seconds_remaining: self.calculate_eta(),
        };
        let _ = self.window.emit("scan_progress", &progress);
        self.last_emit = Instant::now();
    }
    
}

#[derive(Debug, Clone, Serialize)]
pub struct DiskVolume {
    pub name: String,
    pub path: String,
    pub total_space: u64,
    pub available_space: u64,
    pub is_home: bool,
}

// Color palette for different folder types - muted tones for dark theme
fn get_folder_category(path: &str) -> String {
    let path_lower = path.to_lowercase();

    if path_lower.contains("/applications") {
        "applications".to_string()
    } else if path_lower.contains("/documents") {
        "documents".to_string()
    } else if path_lower.contains("/downloads") {
        "downloads".to_string()
    } else if path_lower.contains("/desktop") {
        "desktop".to_string()
    } else if path_lower.contains("/pictures") || path_lower.contains("/photos") {
        "pictures".to_string()
    } else if path_lower.contains("/movies") || path_lower.contains("/videos") {
        "movies".to_string()
    } else if path_lower.contains("/music") {
        "music".to_string()
    } else if path_lower.contains("/library") {
        "library".to_string()
    } else if path_lower.contains("/.") || path_lower.contains("/cache") {
        "cache".to_string()
    } else {
        "other".to_string()
    }
}

// Calculate total disk usage of a directory using actual blocks
pub fn get_directory_size_blocks(path: &Path) -> u64 {
    // Skip /System/Volumes entirely (firmlinks cause duplicates)
    if path.to_string_lossy().starts_with("/System/Volumes") {
        return 0;
    }

    let mut total: u64 = 0;

    if let Ok(entries) = fs::read_dir(path) {
        for entry in entries.flatten() {
            let entry_path = entry.path();

            // Skip /System/Volumes
            if entry_path.to_string_lossy().starts_with("/System/Volumes") {
                continue;
            }

            if let Ok(metadata) = fs::symlink_metadata(&entry_path) {
                if metadata.file_type().is_symlink() {
                    continue;
                }
                if metadata.is_file() {
                    total += metadata.blocks() * 512;
                } else if metadata.is_dir() {
                    total += get_directory_size_blocks(&entry_path);
                }
            }
        }
    }

    total
}

/// Like `get_directory_size_blocks`, but periodically flushes progress to the tracker
/// so the UI stays responsive during large .app bundles and max-depth directories.
///
/// Instead of acquiring the mutex per-file (expensive for bundles with 100k+ files),
/// this walks locally and flushes accumulated counts every ~50ms.
fn get_directory_size_blocks_with_progress(
    path: &Path,
    progress: &Arc<Mutex<ProgressTracker>>,
) -> u64 {
    let mut total: u64 = 0;
    let mut batch_bytes: u64 = 0;
    let mut batch_files: u64 = 0;
    let mut last_flush = Instant::now();
    let mut last_path = String::new();
    let flush_interval = Duration::from_millis(50);

    fn walk(
        path: &Path,
        total: &mut u64,
        batch_bytes: &mut u64,
        batch_files: &mut u64,
        last_flush: &mut Instant,
        last_path: &mut String,
        flush_interval: Duration,
        progress: &Arc<Mutex<ProgressTracker>>,
    ) {
        if path.to_string_lossy().starts_with("/System/Volumes") {
            return;
        }

        let entries = match fs::read_dir(path) {
            Ok(e) => e,
            Err(_) => return,
        };

        for entry in entries.flatten() {
            let entry_path = entry.path();

            if entry_path.to_string_lossy().starts_with("/System/Volumes") {
                continue;
            }

            if let Ok(metadata) = fs::symlink_metadata(&entry_path) {
                if metadata.file_type().is_symlink() {
                    continue;
                }
                if metadata.is_file() {
                    let size = metadata.blocks() * 512;
                    *total += size;
                    *batch_bytes += size;
                    *batch_files += 1;

                    // Flush to tracker periodically (avoids per-file mutex acquisition)
                    if last_flush.elapsed() >= flush_interval {
                        *last_path = entry_path.to_string_lossy().to_string();
                        if let Ok(mut tracker) = progress.lock() {
                            tracker.update_files_batch(last_path, *batch_files, *batch_bytes);
                        }
                        *batch_bytes = 0;
                        *batch_files = 0;
                        *last_flush = Instant::now();
                    }
                } else if metadata.is_dir() {
                    walk(&entry_path, total, batch_bytes, batch_files, last_flush, last_path, flush_interval, progress);
                }
            }
        }
    }

    walk(path, &mut total, &mut batch_bytes, &mut batch_files, &mut last_flush, &mut last_path, flush_interval, progress);

    // Flush any remaining accumulated progress
    if batch_files > 0 {
        if last_path.is_empty() {
            last_path = path.to_string_lossy().to_string();
        }
        if let Ok(mut tracker) = progress.lock() {
            tracker.update_files_batch(&last_path, batch_files, batch_bytes);
        }
    }

    total
}


fn scan_directory_recursive(
    path: &Path,
    depth: usize,
    max_depth: usize,
    min_size: u64,
    progress: &Arc<Mutex<ProgressTracker>>,
    cancel_flag: &AtomicBool,
) -> Option<TreemapNode> {
    // Check cancellation before doing any work
    if cancel_flag.load(Ordering::Relaxed) {
        return None;
    }

    // Use symlink_metadata to not follow symlinks
    let metadata = fs::symlink_metadata(path).ok()?;

    // Skip symbolic links entirely to avoid double-counting and infinite loops
    if metadata.file_type().is_symlink() {
        return None;
    }

    let path_str = path.to_string_lossy().to_string();

    let name = path.file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.to_string_lossy().to_string());

    // Skip .DS_Store — macOS metadata, not a user file
    if name == ".DS_Store" {
        return None;
    }

    let category = get_folder_category(&path_str);

    if metadata.is_file() {
        let size = metadata.blocks() * 512;

        // Report file to progress tracker (even small files)
        if let Ok(mut tracker) = progress.lock() {
            tracker.update_file(&path_str, size);
        }

        // Only show individual files if they're above min_size
        if size < min_size {
            return None;
        }
        return Some(TreemapNode {
            name,
            path: path_str,
            size,
            size_formatted: format_bytes(size),
            is_dir: false,
            category,
            children: None,
            total_files: 1,
            total_folders: 0,
        });
    }

    if metadata.is_dir() {
        // Report folder to progress tracker
        if let Ok(mut tracker) = progress.lock() {
            tracker.update_folder(&path_str);
        }

        // Treat .app bundles as single files (don't recurse into them)
        if name.ends_with(".app") {
            // Progress-aware walk so the UI stays responsive for large bundles
            let size = get_directory_size_blocks_with_progress(path, progress);

            if size < min_size {
                return None;
            }
            return Some(TreemapNode {
                name,
                path: path_str,
                size,
                size_formatted: format_bytes(size),
                is_dir: false, // Treat as a file
                category,
                children: None,
                total_files: 1,
                total_folders: 0,
            });
        }

        // At max depth, compute size as a leaf node instead of returning None
        if depth > max_depth {
            let size = get_directory_size_blocks_with_progress(path, progress);
            if size == 0 {
                return None;
            }
            return Some(TreemapNode {
                name,
                path: path_str,
                size,
                size_formatted: format_bytes(size),
                is_dir: true,
                category,
                children: None,
                total_files: 0,
                total_folders: 1,
            });
        }

        let entries = match fs::read_dir(path) {
            Ok(e) => e,
            Err(_) => return None,
        };

        let mut children: Vec<TreemapNode> = Vec::new();
        let mut visible_size: u64 = 0;
        let mut hidden_size: u64 = 0;
        let mut small_item_count: u64 = 0;

        for entry in entries.flatten() {
            let entry_path = entry.path();
            let entry_path_str = entry_path.to_string_lossy();

            // Skip /System/Volumes (firmlinks cause duplicates)
            if entry_path_str.starts_with("/System/Volumes") {
                continue;
            }

            // Skip .DS_Store files in directory listings
            if entry_path.file_name().map_or(false, |n| n == ".DS_Store") {
                continue;
            }

            let entry_meta = match fs::symlink_metadata(&entry_path) {
                Ok(m) => m,
                Err(_) => continue,
            };

            if entry_meta.file_type().is_symlink() {
                continue;
            }

            if entry_meta.is_file() {
                let size = entry_meta.blocks() * 512;

                // Report file to progress tracker
                if let Ok(mut tracker) = progress.lock() {
                    tracker.update_file(&entry_path_str, size);
                }

                if size == 0 {
                    continue;
                }

                if size >= min_size {
                    let child_name = entry_path.file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();
                    visible_size += size;
                    children.push(TreemapNode {
                        name: child_name,
                        path: entry_path_str.to_string(),
                        size,
                        size_formatted: format_bytes(size),
                        is_dir: false,
                        category: get_folder_category(&entry_path_str),
                        children: None,
                        total_files: 1,
                        total_folders: 0,
                    });
                } else {
                    hidden_size += size;
                    small_item_count += 1;
                }
            } else if entry_meta.is_dir() {
                // Always recurse — decide visibility after based on returned size
                if let Some(child) = scan_directory_recursive(
                    &entry_path,
                    depth + 1,
                    max_depth,
                    min_size,
                    progress,
                    cancel_flag,
                ) {
                    if child.size >= min_size {
                        visible_size += child.size;
                        children.push(child);
                    } else {
                        hidden_size += child.size;
                        small_item_count += 1;
                    }
                }
            }
        }

        // Check cancellation before building the result
        if cancel_flag.load(Ordering::Relaxed) {
            return None;
        }

        let total_size = visible_size + hidden_size;

        // Sort children by size (largest first)
        children.sort_by(|a, b| b.size.cmp(&a.size));

        // Add "X small items" bucket if there's hidden content (not drillable)
        let small_items_in_bucket = if hidden_size > 0 && hidden_size >= min_size / 2 {
            children.push(TreemapNode {
                name: format!("{} small items", format_number(small_item_count)),
                path: format!("{}/[small items]", path_str),
                size: hidden_size,
                size_formatted: format_bytes(hidden_size),
                is_dir: false,
                category: "small_items".to_string(),
                children: None,
                total_files: small_item_count,
                total_folders: 0,
            });
            true
        } else {
            false
        };

        if total_size == 0 {
            return None;
        }

        let child_total_files: u64 = children.iter().map(|c| c.total_files).sum();
        let child_total_folders: u64 = children.iter().map(|c| c.total_folders).sum();

        return Some(TreemapNode {
            name,
            path: path_str,
            size: total_size, // Use the TRUE total size
            size_formatted: format_bytes(total_size),
            is_dir: true,
            category,
            children: if children.is_empty() { None } else { Some(children) },
            // When the small items bucket is added, child_total_files already
            // includes small_item_count. When it's not added, we must add it here.
            total_files: child_total_files + if small_items_in_bucket { 0 } else { small_item_count },
            total_folders: child_total_folders + 1,
        });
    }

    None
}

/// Deduplicated version that tracks inodes to avoid counting firmlinked paths twice
/// Uses a HashSet of (device_id, inode) to track seen files/directories
fn scan_directory_recursive_dedup(
    path: &Path,
    depth: usize,
    max_depth: usize,
    min_size: u64,
    seen_inodes: &Arc<Mutex<HashSet<(u64, u64)>>>,
    progress: &Arc<Mutex<ProgressTracker>>,
    cancel_flag: &AtomicBool,
) -> Option<TreemapNode> {
    // Check cancellation before doing any work
    if cancel_flag.load(Ordering::Relaxed) {
        return None;
    }

    let path_str = path.to_string_lossy().to_string();

    // Skip /System/Volumes entirely - its contents are exposed via firmlinks at root level
    if path_str.starts_with("/System/Volumes") {
        return None;
    }

    let metadata = fs::symlink_metadata(path).ok()?;

    // Skip symbolic links
    if metadata.file_type().is_symlink() {
        return None;
    }

    // Check if we've already seen this inode (handles hardlinks)
    let inode = metadata.ino();
    let dev = metadata.dev();
    let inode_key = (dev, inode);

    // Check/insert inode in a single lock acquisition
    if metadata.is_dir() {
        if !seen_inodes.lock().unwrap().insert(inode_key) {
            return None; // Already scanned this directory via another path
        }
    } else {
        seen_inodes.lock().unwrap().insert(inode_key);
    }
    let name = path.file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path.to_string_lossy().to_string());

    // Skip .DS_Store — macOS metadata, not a user file
    if name == ".DS_Store" {
        return None;
    }

    let category = get_folder_category(&path_str);

    if metadata.is_file() {
        let size = metadata.blocks() * 512;

        // Report file to progress tracker (even small files)
        if let Ok(mut tracker) = progress.lock() {
            tracker.update_file(&path_str, size);
        }

        if size < min_size {
            return None;
        }
        return Some(TreemapNode {
            name,
            path: path_str,
            size,
            size_formatted: format_bytes(size),
            is_dir: false,
            category,
            children: None,
            total_files: 1,
            total_folders: 0,
        });
    }

    if metadata.is_dir() {
        // Report folder to progress tracker
        if let Ok(mut tracker) = progress.lock() {
            tracker.update_folder(&path_str);
        }

        // Treat .app bundles as single files
        if name.ends_with(".app") {
            // Progress-aware walk so the UI stays responsive for large bundles
            let size = get_directory_size_blocks_with_progress(path, progress);

            if size < min_size {
                return None;
            }
            return Some(TreemapNode {
                name,
                path: path_str,
                size,
                size_formatted: format_bytes(size),
                is_dir: false,
                category,
                children: None,
                total_files: 1,
                total_folders: 0,
            });
        }

        // At max depth, compute size as a leaf node instead of returning None
        if depth > max_depth {
            let size = get_directory_size_blocks_with_progress(path, progress);
            if size == 0 {
                return None;
            }
            return Some(TreemapNode {
                name,
                path: path_str,
                size,
                size_formatted: format_bytes(size),
                is_dir: true,
                category,
                children: None,
                total_files: 0,
                total_folders: 1,
            });
        }

        let entries = match fs::read_dir(path) {
            Ok(e) => e,
            Err(_) => return None,
        };

        let mut children: Vec<TreemapNode> = Vec::new();
        let mut visible_size: u64 = 0;
        let mut hidden_size: u64 = 0;
        let mut small_item_count: u64 = 0;

        for entry in entries.flatten() {
            let entry_path = entry.path();
            let entry_path_str = entry_path.to_string_lossy();

            // Skip /System/Volumes (firmlinks cause duplicates)
            if entry_path_str.starts_with("/System/Volumes") {
                continue;
            }

            // Skip .DS_Store files in directory listings
            if entry_path.file_name().map_or(false, |n| n == ".DS_Store") {
                continue;
            }

            let entry_meta = match fs::symlink_metadata(&entry_path) {
                Ok(m) => m,
                Err(_) => continue,
            };

            if entry_meta.file_type().is_symlink() {
                continue;
            }

            // Check inode dedup for this entry
            let entry_inode = entry_meta.ino();
            let entry_dev = entry_meta.dev();
            let entry_inode_key = (entry_dev, entry_inode);

            if entry_meta.is_file() {
                // For files, check if we've already counted this inode (single lock)
                if !seen_inodes.lock().unwrap().insert(entry_inode_key) {
                    continue;
                }

                let size = entry_meta.blocks() * 512;

                // Report file to progress tracker
                if let Ok(mut tracker) = progress.lock() {
                    tracker.update_file(&entry_path_str, size);
                }

                if size == 0 {
                    continue;
                }

                if size >= min_size {
                    let child_name = entry_path.file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();
                    visible_size += size;
                    children.push(TreemapNode {
                        name: child_name,
                        path: entry_path_str.to_string(),
                        size,
                        size_formatted: format_bytes(size),
                        is_dir: false,
                        category: get_folder_category(&entry_path_str),
                        children: None,
                        total_files: 1,
                        total_folders: 0,
                    });
                } else {
                    hidden_size += size;
                    small_item_count += 1;
                }
            } else if entry_meta.is_dir() {
                // Always recurse — decide visibility after based on returned size
                if let Some(child) = scan_directory_recursive_dedup(
                    &entry_path,
                    depth + 1,
                    max_depth,
                    min_size,
                    seen_inodes,
                    progress,
                    cancel_flag,
                ) {
                    if child.size >= min_size {
                        visible_size += child.size;
                        children.push(child);
                    } else {
                        hidden_size += child.size;
                        small_item_count += 1;
                    }
                }
            }
        }

        // Check cancellation before building the result
        if cancel_flag.load(Ordering::Relaxed) {
            return None;
        }

        let total_size = visible_size + hidden_size;

        children.sort_by(|a, b| b.size.cmp(&a.size));

        let small_items_in_bucket = if hidden_size > 0 && hidden_size >= min_size / 2 {
            children.push(TreemapNode {
                name: format!("{} small items", format_number(small_item_count)),
                path: format!("{}/[small items]", path_str),
                is_dir: false,
                size: hidden_size,
                size_formatted: format_bytes(hidden_size),
                category: "small_items".to_string(),
                children: None,
                total_files: small_item_count,
                total_folders: 0,
            });
            true
        } else {
            false
        };

        if total_size == 0 {
            return None;
        }

        let child_total_files: u64 = children.iter().map(|c| c.total_files).sum();
        let child_total_folders: u64 = children.iter().map(|c| c.total_folders).sum();

        return Some(TreemapNode {
            name,
            path: path_str,
            size: total_size,
            size_formatted: format_bytes(total_size),
            is_dir: true,
            category,
            children: if children.is_empty() { None } else { Some(children) },
            // When the small items bucket is added, child_total_files already
            // includes small_item_count. When it's not added, we must add it here.
            total_files: child_total_files + if small_items_in_bucket { 0 } else { small_item_count },
            total_folders: child_total_folders + 1,
        });
    }

    None
}

/// Returns mount points of all currently attached disk images (DMGs).
/// Uses `hdiutil info -plist` to reliably identify disk image mounts.
fn get_disk_image_mount_points() -> Vec<String> {
    let output = match std::process::Command::new("hdiutil")
        .args(["info", "-plist"])
        .output()
    {
        Ok(o) if o.status.success() => o.stdout,
        _ => return Vec::new(),
    };

    // Parse the plist XML to extract mount-point values from system-entities.
    // Rather than pulling in a plist crate, we do a simple line-based scan:
    // each mount-point appears as:
    //   <key>mount-point</key>
    //   <string>/Volumes/SomeName</string>
    let text = String::from_utf8_lossy(&output);
    let mut mount_points = Vec::new();
    let mut saw_mount_key = false;
    for line in text.lines() {
        let trimmed = line.trim();
        if trimmed == "<key>mount-point</key>" {
            saw_mount_key = true;
        } else if saw_mount_key {
            if let Some(value) = trimmed.strip_prefix("<string>") {
                if let Some(value) = value.strip_suffix("</string>") {
                    mount_points.push(value.to_string());
                }
            }
            saw_mount_key = false;
        }
    }
    mount_points
}

#[tauri::command]
pub fn list_volumes() -> Vec<DiskVolume> {
    let mut volumes: Vec<DiskVolume> = Vec::new();
    let home_dir = dirs::home_dir();
    
    // Add Home directory as a special option (default)
    if let Some(ref home) = home_dir {
        if fs::metadata(home).is_ok() {
            let home_path = home.to_string_lossy().to_string();
            volumes.push(DiskVolume {
                name: "Home Directory".to_string(),
                path: home_path,
                total_space: 0,
                available_space: 0,
                is_home: true,
            });
        }
    }
    
    // Find the boot volume name from /Volumes (it's the symlink pointing to /)
    let mut boot_volume_name = "Macintosh HD".to_string();
    if let Ok(entries) = fs::read_dir("/Volumes") {
        for entry in entries.flatten() {
            let path = entry.path();
            if let Ok(metadata) = fs::symlink_metadata(&path) {
                // The boot volume appears as a symlink in /Volumes pointing to /
                if metadata.file_type().is_symlink() {
                    if let Ok(target) = fs::read_link(&path) {
                        if target == Path::new("/") {
                            if let Some(name) = path.file_name() {
                                boot_volume_name = name.to_string_lossy().to_string();
                            }
                        }
                    }
                }
            }
        }
    }
    
    // Add main disk option with smart deduplication
    volumes.push(DiskVolume {
        name: boot_volume_name,
        path: "full-dedup".to_string(), // Special marker for deduplicated full scan
        total_space: 0,
        available_space: 0,
        is_home: false,
    });
    
    // Collect mount points of disk images so we can exclude them
    let dmg_mount_points = get_disk_image_mount_points();

    // List other volumes in /Volumes (external drives, etc.)
    if let Ok(entries) = fs::read_dir("/Volumes") {
        for entry in entries.flatten() {
            let path = entry.path();
            if let Ok(metadata) = fs::symlink_metadata(&path) {
                // Skip symlinks (macOS creates a symlink for the boot volume)
                if metadata.file_type().is_symlink() {
                    continue;
                }
                if metadata.is_dir() {
                    let path_str = path.to_string_lossy().to_string();

                    // Skip mounted disk images (DMGs)
                    if dmg_mount_points.contains(&path_str) {
                        continue;
                    }

                    let name = path.file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_default();

                    volumes.push(DiskVolume {
                        name,
                        path: path_str,
                        total_space: 0,
                        available_space: 0,
                        is_home: false,
                    });
                }
            }
        }
    }
    
    volumes
}

#[tauri::command]
pub async fn scan_disk_for_explorer(
    window: tauri::Window,
    cancel_flag: tauri::State<'_, ScanCancelFlag>,
    target_path: Option<String>,
    min_size_mb: Option<f64>,
    max_depth: Option<u32>,
    force_rescan: Option<bool>,
) -> Result<DiskExplorerResult, String> {
    // Reset cancellation flag at the start of each scan
    cancel_flag.0.store(false, Ordering::Relaxed);
    let min_mb = min_size_mb.unwrap_or(1.0);
    let depth = max_depth.unwrap_or(24);
    let force = force_rescan.unwrap_or(false);
    
    info!(
        target_path = ?target_path,
        min_size_mb = min_mb,
        max_depth = depth,
        force_rescan = force,
        "Starting disk explorer scan"
    );
    
    // In dev mode, try to load from cache first (unless force_rescan is true)
    if cfg!(debug_assertions) && !force {
        if let Some(cached_result) = load_dev_cache(&target_path, depth, min_mb) {
            info!("Using cached disk explorer result (dev mode)");
            // Emit a quick progress update so the UI knows we're done
            let progress = ScanProgress {
                current_folder: "Complete (cached)".to_string(),
                current_file: None,
                folders_scanned: cached_result.total_folders,
                files_scanned: cached_result.total_files,
                bytes_scanned: cached_result.total_size,
                percent_complete: 100.0,
                estimated_seconds_remaining: Some(0.0),
            };
            let _ = window.emit("scan_progress", &progress);
            return Ok(cached_result);
        }
    }
    
    // Use settings or defaults
    let min_size: u64 = ((min_mb * 1_000_000.0) as u64).max(1);
    let max_depth = depth as usize;
    
    let is_home_scan = target_path.is_none() || target_path.as_deref() == Some("home");
    let is_system_scan = target_path.as_deref() == Some("system");
    let is_data_volume_scan = target_path.as_deref() == Some("/System/Volumes/Data");
    let is_full_dedup_scan = target_path.as_deref() == Some("full-dedup");
    
    debug!(
        is_home_scan = is_home_scan,
        is_system_scan = is_system_scan,
        is_full_dedup_scan = is_full_dedup_scan,
        "Scan type determined"
    );
    
    let scan_root = if let Some(ref path) = target_path {
        if path == "home" || path.is_empty() {
            dirs::home_dir().ok_or("Could not find home directory")?
        } else if path == "system" || path == "full-dedup" {
            // System scan or full dedup scan - start from root
            Path::new("/").to_path_buf()
        } else {
            Path::new(path).to_path_buf()
        }
    } else {
        dirs::home_dir().ok_or("Could not find home directory")?
    };
    
    // Scan all directories in the target path
    let mut scan_dirs: Vec<(String, String)> = Vec::new();
    
    if is_full_dedup_scan {
        // For full dedup scan, scan everything from root
        // IMPORTANT: We scan user-facing paths FIRST so their inodes get recorded,
        // then /System/Volumes paths are skipped as duplicates (firmlinks share inodes)
        
        // Priority 1: User-facing paths (these are firmlinks to /System/Volumes/Data/*)
        let priority_paths = [
            "/Users",
            "/Applications", 
            "/Library",
            "/private",
            "/usr",
            "/bin",
            "/sbin",
            "/tmp",
            "/var",
            "/opt",
            "/cores",
        ];
        
        for dir in priority_paths {
            if fs::metadata(dir).is_ok() {
                let name = Path::new(dir).file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_else(|| dir.trim_start_matches('/').to_string());
                scan_dirs.push((name, dir.to_string()));
            }
        }
        
        // Priority 2: Other root directories (excluding special ones)
        if let Ok(entries) = fs::read_dir("/") {
            for entry in entries.flatten() {
                let path = entry.path();
                if let Ok(metadata) = fs::symlink_metadata(&path) {
                    if metadata.file_type().is_symlink() {
                        continue;
                    }
                    if metadata.is_dir() {
                        if let Some(name) = path.file_name() {
                            let name_str = name.to_string_lossy().to_string();
                            let path_str = path.to_string_lossy().to_string();
                            
                            // Skip if already added in priority paths
                            if scan_dirs.iter().any(|(_, p)| p == &path_str) {
                                continue;
                            }
                            
                            // Skip virtual/special directories
                            if name_str == "dev" || name_str == ".fseventsd" || name_str == ".Spotlight-V100" || name_str == "Volumes" {
                                continue;
                            }
                            
                            scan_dirs.push((name_str, path_str));
                        }
                    }
                }
            }
        }
        
        // Priority 3 (LAST): /System - this contains /System/Volumes/Data which has
        // firmlinked duplicates. Since we scanned /Users etc. first, those inodes
        // are already recorded, so /System/Volumes/Data/* will be skipped as duplicates
        if fs::metadata("/System").is_ok() {
            scan_dirs.push(("System".to_string(), "/System".to_string()));
        }
    } else if is_system_scan {
        // For system volume scan, only scan the read-only macOS system directories
        // These are the directories that are NOT firmlinked from Data volume
        let system_dirs = [
            "/System/Applications",
            "/System/Library", 
            "/usr",
            "/bin",
            "/sbin",
        ];
        for dir in system_dirs {
            if fs::metadata(dir).is_ok() {
                let name = Path::new(dir).file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_else(|| dir.to_string());
                scan_dirs.push((name, dir.to_string()));
            }
        }
    } else if is_home_scan {
        // For home directory, also include /Applications
        scan_dirs.push(("Applications".to_string(), "/Applications".to_string()));
        
        // Read all entries in home directory
        if let Ok(entries) = fs::read_dir(&scan_root) {
            for entry in entries.flatten() {
                let path = entry.path();
                if let Ok(metadata) = fs::symlink_metadata(&path) {
                    if metadata.file_type().is_symlink() {
                        continue;
                    }
                    if metadata.is_dir() {
                        if let Some(name) = path.file_name() {
                            let name_str = name.to_string_lossy().to_string();
                            scan_dirs.push((name_str, path.to_string_lossy().to_string()));
                        }
                    }
                }
            }
        }
    } else {
        // For other scans (Data volume, external drives), scan all directories
        if let Ok(entries) = fs::read_dir(&scan_root) {
            for entry in entries.flatten() {
                let path = entry.path();
                if let Ok(metadata) = fs::symlink_metadata(&path) {
                    if metadata.file_type().is_symlink() {
                        continue;
                    }
                    if metadata.is_dir() {
                        if let Some(name) = path.file_name() {
                            let name_str = name.to_string_lossy().to_string();
                            
                            // Skip system volume paths when scanning Data volume
                            if is_data_volume_scan && (name_str == "System" || name_str == "Volumes") {
                                continue;
                            }
                            
                            scan_dirs.push((name_str, path.to_string_lossy().to_string()));
                        }
                    }
                }
            }
        }
    }
    
    // Sort directories alphabetically (but keep Applications first if present)
    if is_home_scan && !scan_dirs.is_empty() && scan_dirs.len() > 1 {
        scan_dirs[1..].sort_by(|a, b| a.0.to_lowercase().cmp(&b.0.to_lowercase()));
    } else {
        scan_dirs.sort_by(|a, b| a.0.to_lowercase().cmp(&b.0.to_lowercase()));
    }
    
    let total_dirs = scan_dirs.len();

    // Create shared progress tracker
    let progress_tracker = Arc::new(Mutex::new(ProgressTracker::new(window.clone(), total_dirs)));

    // Borrow the cancel flag for use in closures (AtomicBool is Sync so &-refs work across threads)
    let cancel = &cancel_flag.0;

    // Parallelize scanning of top-level directories using rayon.
    // Each subtree is independent (no shared mutable state beyond the progress tracker).
    let mut children: Vec<TreemapNode> = if is_full_dedup_scan {
        // Dedup scan: shared inode set requires Arc<Mutex<>>. Partition /System out
        // so it runs last — its /System/Volumes/Data has firmlinked duplicates of
        // /Users, /Applications, etc. that we need to have already recorded.
        let seen_inodes = Arc::new(Mutex::new(HashSet::<(u64, u64)>::new()));
        let (system_dirs, parallel_dirs): (Vec<_>, Vec<_>) = scan_dirs
            .into_iter()
            .partition(|(_, path)| path == "/System");

        // Phase 1: parallel scan of all non-/System dirs
        let mut children: Vec<TreemapNode> = parallel_dirs
            .par_iter()
            .filter_map(|(_name, dir_path)| {
                if cancel.load(Ordering::Relaxed) {
                    return None;
                }
                let path = Path::new(dir_path);
                if let Ok(mut tracker) = progress_tracker.lock() {
                    tracker.update_top_level_folder(dir_path);
                }
                if !path.exists() {
                    if let Ok(mut tracker) = progress_tracker.lock() {
                        tracker.complete_top_level_folder();
                    }
                    return None;
                }
                let node = scan_directory_recursive_dedup(
                    path, 0, max_depth, min_size, &seen_inodes, &progress_tracker, cancel,
                );
                if let Ok(mut tracker) = progress_tracker.lock() {
                    tracker.complete_top_level_folder();
                }
                node
            })
            .collect();

        // Phase 2: sequential /System scan (most of /System/Volumes/Data is quickly
        // skipped because its inodes were already recorded in phase 1)
        for (_name, dir_path) in &system_dirs {
            if cancel.load(Ordering::Relaxed) {
                break;
            }
            let path = Path::new(dir_path);
            if let Ok(mut tracker) = progress_tracker.lock() {
                tracker.update_top_level_folder(dir_path);
            }
            if !path.exists() {
                if let Ok(mut tracker) = progress_tracker.lock() {
                    tracker.complete_top_level_folder();
                }
                continue;
            }
            let node = scan_directory_recursive_dedup(
                path, 0, max_depth, min_size, &seen_inodes, &progress_tracker, cancel,
            );
            if let Ok(mut tracker) = progress_tracker.lock() {
                tracker.complete_top_level_folder();
            }
            if let Some(node) = node {
                children.push(node);
            }
        }

        children
    } else {
        // Non-dedup (home dir, external drives): fully parallel, no shared state
        scan_dirs
            .par_iter()
            .filter_map(|(_name, dir_path)| {
                if cancel.load(Ordering::Relaxed) {
                    return None;
                }
                let path = Path::new(dir_path);
                if let Ok(mut tracker) = progress_tracker.lock() {
                    tracker.update_top_level_folder(dir_path);
                }
                if !path.exists() {
                    if let Ok(mut tracker) = progress_tracker.lock() {
                        tracker.complete_top_level_folder();
                    }
                    return None;
                }
                let node = scan_directory_recursive(
                    path, 0, max_depth, min_size, &progress_tracker, cancel,
                );
                if let Ok(mut tracker) = progress_tracker.lock() {
                    tracker.complete_top_level_folder();
                }
                node
            })
            .collect()
    };

    // Check if scan was cancelled before building the large result
    if cancel.load(Ordering::Relaxed) {
        info!("Disk explorer scan cancelled by user");
        return Err("Scan cancelled".to_string());
    }

    // Sort by size
    children.sort_by(|a, b| b.size.cmp(&a.size));

    // Calculate visible size (sum of children for treemap rendering)
    let visible_size: u64 = children.iter().map(|c| c.size).sum();
    
    // Get final counts from progress tracker (more accurate than counting treemap nodes)
    // Note: We intentionally do NOT emit a 100% progress event here.
    // The frontend transitions directly from ≤99% loading screen to the treemap page
    // when the invoke promise resolves, avoiding a premature "100% Complete" flash.
    let (final_files, final_folders, final_bytes) = if let Ok(tracker) = progress_tracker.lock() {
        (tracker.files_scanned, tracker.folders_scanned, tracker.bytes_scanned)
    } else {
        (0, 0, 0) // Fallback if lock fails (shouldn't happen)
    };
    
    let root_name = if is_home_scan {
        "Home".to_string()
    } else if is_full_dedup_scan {
        // Find the boot volume name from /Volumes
        let mut boot_name = "Macintosh HD".to_string();
        if let Ok(entries) = fs::read_dir("/Volumes") {
            for entry in entries.flatten() {
                let path = entry.path();
                if let Ok(metadata) = fs::symlink_metadata(&path) {
                    if metadata.file_type().is_symlink() {
                        if let Ok(target) = fs::read_link(&path) {
                            if target == Path::new("/") {
                                if let Some(name) = path.file_name() {
                                    boot_name = name.to_string_lossy().to_string();
                                }
                            }
                        }
                    }
                }
            }
        }
        boot_name
    } else if is_system_scan {
        "System Volume".to_string()
    } else if is_data_volume_scan {
        "Data Volume".to_string()
    } else {
        scan_root.file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_else(|| scan_root.to_string_lossy().to_string())
    };
    
    let child_total_files: u64 = children.iter().map(|c| c.total_files).sum();
    let child_total_folders: u64 = children.iter().map(|c| c.total_folders).sum();

    let root = TreemapNode {
        name: root_name,
        path: scan_root.to_string_lossy().to_string(),
        size: visible_size,  // Use visible size for treemap rendering
        size_formatted: format_bytes(visible_size),
        is_dir: true,
        category: "other".to_string(),
        children: Some(children),
        total_files: child_total_files,
        total_folders: child_total_folders + 1,
    };
    
    let result = DiskExplorerResult {
        total_size: root.size,
        total_files: final_files,
        total_folders: final_folders,
        root,
    };
    
    info!(
        total_size_bytes = final_bytes,
        total_files = final_files,
        total_folders = final_folders,
        "Disk explorer scan complete"
    );
    
    // In dev mode, save the result to cache for faster subsequent loads
    if cfg!(debug_assertions) {
        save_dev_cache(&target_path, depth, min_mb, &result);
    }
    
    Ok(result)
}

/// Scan a single subtree on demand (lazy loading for depth-truncated directories).
/// Returns just the TreemapNode for the given path — no caching, no progress events.
#[tauri::command]
pub async fn scan_subtree_for_explorer(
    path: String,
    min_size_mb: Option<f64>,
    max_depth: Option<u32>,
) -> Result<TreemapNode, String> {
    {
        let scan_path = Path::new(&path);
        if !scan_path.exists() {
            return Err(format!("Path does not exist: {}", path));
        }
        if !scan_path.is_dir() {
            return Err(format!("Path is not a directory: {}", path));
        }
    }

    let min_size = ((min_size_mb.unwrap_or(1.0)) * 1_000_000.0) as u64;
    let depth = max_depth.unwrap_or(24) as usize;

    info!(path = %path, max_depth = depth, "Scanning subtree for lazy load");

    let result = tokio::task::spawn_blocking(move || {
        let scan_path = Path::new(&path);
        let cancel_flag = AtomicBool::new(false);
        scan_subtree_recursive(scan_path, 0, depth, min_size, &cancel_flag)
    })
    .await
    .map_err(|e| format!("Subtree scan failed: {}", e))?;

    result.ok_or_else(|| "Could not scan directory".to_string())
}

/// Lightweight recursive scan for subtree lazy loading.
/// Same logic as scan_directory_recursive but without progress tracking.
fn scan_subtree_recursive(
    path: &Path,
    depth: usize,
    max_depth: usize,
    min_size: u64,
    cancel_flag: &AtomicBool,
) -> Option<TreemapNode> {
    if cancel_flag.load(Ordering::Relaxed) {
        return None;
    }

    let metadata = fs::symlink_metadata(path).ok()?;
    if metadata.file_type().is_symlink() {
        return None;
    }

    let path_str = path.to_string_lossy().to_string();
    let name = path.file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| path_str.clone());

    if name == ".DS_Store" {
        return None;
    }

    let category = get_folder_category(&path_str);

    if metadata.is_file() {
        let size = metadata.blocks() * 512;
        if size < min_size {
            return None;
        }
        return Some(TreemapNode {
            name,
            path: path_str,
            size,
            size_formatted: format_bytes(size),
            is_dir: false,
            category,
            children: None,
            total_files: 1,
            total_folders: 0,
        });
    }

    if metadata.is_dir() {
        if name.ends_with(".app") {
            let size = get_directory_size_blocks(path);
            if size < min_size {
                return None;
            }
            return Some(TreemapNode {
                name,
                path: path_str,
                size,
                size_formatted: format_bytes(size),
                is_dir: false,
                category,
                children: None,
                total_files: 1,
                total_folders: 0,
            });
        }

        if depth > max_depth {
            let size = get_directory_size_blocks(path);
            if size == 0 {
                return None;
            }
            return Some(TreemapNode {
                name,
                path: path_str,
                size,
                size_formatted: format_bytes(size),
                is_dir: true,
                category,
                children: None,
                total_files: 0,
                total_folders: 1,
            });
        }

        let entries = match fs::read_dir(path) {
            Ok(e) => e,
            Err(_) => return None,
        };

        let mut children: Vec<TreemapNode> = Vec::new();
        let mut total_size: u64 = 0;
        let mut total_files: u64 = 0;
        let mut total_folders: u64 = 1; // count self

        for entry in entries.flatten() {
            let entry_path = entry.path();
            if entry_path.file_name().map_or(false, |n| n == ".DS_Store") {
                continue;
            }
            if let Some(child) = scan_subtree_recursive(
                &entry_path, depth + 1, max_depth, min_size, cancel_flag,
            ) {
                total_size += child.size;
                total_files += child.total_files;
                total_folders += child.total_folders;
                children.push(child);
            }
        }

        children.sort_by(|a, b| b.size.cmp(&a.size));
        if total_size == 0 && children.is_empty() {
            return None;
        }

        return Some(TreemapNode {
            name,
            path: path_str,
            size: total_size,
            size_formatted: format_bytes(total_size),
            is_dir: true,
            category,
            children: if children.is_empty() { None } else { Some(children) },
            total_files,
            total_folders,
        });
    }

    None
}
