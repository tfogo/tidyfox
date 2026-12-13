//! Duplicate file detection

use std::collections::HashMap;
use std::fs::File;
use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use xxhash_rust::xxh3::Xxh3;
use walkdir::WalkDir;
use rayon::prelude::*;
use tracing::{info, instrument};
#[cfg(unix)]
use std::os::unix::fs::MetadataExt;

// Import shared functions from crate root
use crate::{format_bytes, get_file_icon};
use crate::scan_progress::{FolderProgress, ProgressEmitter};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DuplicateFile {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub size_formatted: String,
    pub modified: String,
    pub modified_timestamp: u64,
    pub created: String,
    pub last_accessed: String,
    /// Inode change time (ctime) — reflects when the file was actually placed on disk.
    /// On macOS, copied files preserve birthtime/mtime but get a new ctime,
    /// making this reliable for distinguishing originals from copies.
    pub date_added: String,
    pub date_added_timestamp: u64,
    pub icon: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DuplicateGroup {
    pub id: String,
    pub hash: String,
    pub size: u64,
    pub size_formatted: String,
    pub file_count: u64,
    pub wasted_space: u64,
    pub wasted_space_formatted: String,
    pub files: Vec<DuplicateFile>,
    pub preview_name: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DuplicateScanResult {
    pub groups: Vec<DuplicateGroup>,
    pub total_duplicates: u64,
    pub total_wasted_space: u64,
    pub total_groups: u64,
}

/// Hash the entire file using xxHash3-128 for accurate duplicate detection.
#[cfg(test)]
fn compute_file_hash(path: &Path) -> Option<String> {
    let file = File::open(path).ok()?;
    let mut reader = BufReader::new(file);
    let mut hasher = Xxh3::new();
    let mut buffer = [0u8; 65536]; // 64KB buffer
    loop {
        let bytes_read = reader.read(&mut buffer).ok()?;
        if bytes_read == 0 { break; }
        hasher.update(&buffer[..bytes_read]);
    }
    Some(format!("{:032x}", hasher.digest128()))
}

/// Hash the entire file with a per-chunk progress callback.
/// Calls `on_chunk(bytes_read)` after each 64KB buffer read.
fn compute_file_hash_with_progress(
    path: &Path,
    mut on_chunk: impl FnMut(u64),
) -> Option<String> {
    let file = File::open(path).ok()?;
    let mut reader = BufReader::new(file);
    let mut hasher = Xxh3::new();
    let mut buffer = [0u8; 65536]; // 64KB
    loop {
        let bytes_read = reader.read(&mut buffer).ok()?;
        if bytes_read == 0 { break; }
        hasher.update(&buffer[..bytes_read]);
        on_chunk(bytes_read as u64);
    }
    Some(format!("{:032x}", hasher.digest128()))
}

/// Hash only the first 4KB of a file for quick pre-filtering.
fn compute_quick_hash(path: &Path) -> Option<String> {
    let file = File::open(path).ok()?;
    let mut reader = BufReader::new(file);
    let mut hasher = Xxh3::new();
    let mut buffer = [0u8; 4096];
    let bytes_read = reader.read(&mut buffer).ok()?;
    if bytes_read == 0 { return None; }
    hasher.update(&buffer[..bytes_read]);
    Some(format!("{:032x}", hasher.digest128()))
}

/// Compare two files byte-by-byte with early exit on first difference.
#[cfg(test)]
fn files_are_identical(path1: &Path, path2: &Path) -> bool {
    let (f1, f2) = match (File::open(path1), File::open(path2)) {
        (Ok(a), Ok(b)) => (a, b),
        _ => return false,
    };
    let mut r1 = BufReader::new(f1);
    let mut r2 = BufReader::new(f2);
    let mut buf1 = [0u8; 65536];
    let mut buf2 = [0u8; 65536];
    loop {
        let n1 = r1.read(&mut buf1).unwrap_or(0);
        let n2 = r2.read(&mut buf2).unwrap_or(0);
        if n1 != n2 || buf1[..n1] != buf2[..n2] { return false; }
        if n1 == 0 { return true; }
    }
}

fn format_timestamp_from_secs(secs: u64) -> String {
    let datetime = chrono::DateTime::from_timestamp(secs as i64, 0)
        .unwrap_or_default()
        .with_timezone(&chrono::Local);
    datetime.format("%Y-%m-%d").to_string()
}

#[tauri::command]
#[instrument(skip(window))]
pub async fn scan_duplicate_files(window: tauri::Window, min_size_kb: Option<u64>) -> Result<DuplicateScanResult, String> {
    let min_kb = min_size_kb.unwrap_or(1);
    info!(min_size_kb = min_kb, "Starting duplicate files scan");

    // Offload heavy I/O work to a blocking thread to keep UI responsive
    tokio::task::spawn_blocking(move || {
        scan_duplicate_files_sync(min_kb, window)
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

fn scan_duplicate_files_sync(min_kb: u64, window: tauri::Window) -> Result<DuplicateScanResult, String> {
    let home_dir = dirs::home_dir().ok_or("Could not find home directory")?;
    let home_path = home_dir.to_string_lossy().to_string();
    let min_size = min_kb * 1024;

    let emitter = Mutex::new(ProgressEmitter::new(window, "duplicates_scan_progress"));

    // Emit initial progress
    if let Ok(mut em) = emitter.lock() {
        em.emit_force("Discovering files...", 0.0);
    }

    // Only scan common user folders where duplicates are likely
    let scan_folders = vec![
        format!("{}/Downloads", home_path),
        format!("{}/Documents", home_path),
        format!("{}/Desktop", home_path),
        format!("{}/Pictures", home_path),
        format!("{}/Movies", home_path),
        format!("{}/Music", home_path),
    ];

    let total_folders = scan_folders.len();

    // Directories to skip within scanned folders
    let skip_patterns: Vec<&str> = vec![
        "/.git",
        "/node_modules",
        "/.npm",
    ];

    // Phase 1: Parallel directory walk — group files by size (0-50%)
    let folders_completed = std::sync::atomic::AtomicUsize::new(0);
    let bytes_scanned = std::sync::atomic::AtomicU64::new(0);
    let bytes_at_last_complete = Mutex::new(0u64);
    let per_folder_maps: Vec<HashMap<u64, Vec<PathBuf>>> = scan_folders
        .par_iter()
        .filter_map(|folder| {
            let folder_path = Path::new(folder);
            if !folder_path.exists() {
                let done = folders_completed.fetch_add(1, std::sync::atomic::Ordering::Relaxed) + 1;
                *bytes_at_last_complete.lock().unwrap() = bytes_scanned.load(std::sync::atomic::Ordering::Relaxed);
                let fp = FolderProgress {
                    total_folders,
                    completed_folders: done,
                    bytes_scanned: bytes_scanned.load(std::sync::atomic::Ordering::Relaxed),
                    bytes_at_last_complete: *bytes_at_last_complete.lock().unwrap(),
                };
                if let Ok(mut em) = emitter.lock() {
                    em.emit(folder, fp.fraction() * 50.0);
                }
                return None;
            }

            if let Ok(mut em) = emitter.lock() {
                let fp = FolderProgress {
                    total_folders,
                    completed_folders: folders_completed.load(std::sync::atomic::Ordering::Relaxed),
                    bytes_scanned: bytes_scanned.load(std::sync::atomic::Ordering::Relaxed),
                    bytes_at_last_complete: *bytes_at_last_complete.lock().unwrap(),
                };
                em.emit(folder, fp.fraction() * 50.0);
            }

            let mut local_size_groups: HashMap<u64, Vec<PathBuf>> = HashMap::new();

            for entry in WalkDir::new(folder_path)
                .follow_links(false)
                .into_iter()
                .filter_entry(|e| {
                    let path = e.path();
                    // Skip hidden directories
                    if let Some(name) = path.file_name() {
                        let name_str = name.to_string_lossy();
                        if name_str.starts_with('.') {
                            return false;
                        }
                    }
                    // Skip specific directories
                    let path_str = path.to_string_lossy();
                    for skip in &skip_patterns {
                        if path_str.contains(skip) {
                            return false;
                        }
                    }
                    true
                })
                .filter_map(|e| e.ok())
            {
                // Use WalkDir's cached file_type instead of extra stat via path.is_file()
                if !entry.file_type().is_file() {
                    continue;
                }

                // Use WalkDir's cached metadata instead of extra fs::metadata() call
                if let Ok(metadata) = entry.metadata() {
                    let size = metadata.len();
                    bytes_scanned.fetch_add(size, std::sync::atomic::Ordering::Relaxed);

                    // Emit per-file progress with intra-folder interpolation
                    if let Ok(mut em) = emitter.lock() {
                        let fp = FolderProgress {
                            total_folders,
                            completed_folders: folders_completed.load(std::sync::atomic::Ordering::Relaxed),
                            bytes_scanned: bytes_scanned.load(std::sync::atomic::Ordering::Relaxed),
                            bytes_at_last_complete: *bytes_at_last_complete.lock().unwrap(),
                        };
                        em.emit(&entry.path().to_string_lossy(), fp.fraction() * 50.0);
                    }

                    if size >= min_size {
                        local_size_groups.entry(size).or_default().push(entry.into_path());
                    }
                }
            }

            let done = folders_completed.fetch_add(1, std::sync::atomic::Ordering::Relaxed) + 1;
            *bytes_at_last_complete.lock().unwrap() = bytes_scanned.load(std::sync::atomic::Ordering::Relaxed);
            let fp = FolderProgress {
                total_folders,
                completed_folders: done,
                bytes_scanned: bytes_scanned.load(std::sync::atomic::Ordering::Relaxed),
                bytes_at_last_complete: *bytes_at_last_complete.lock().unwrap(),
            };
            if let Ok(mut em) = emitter.lock() {
                em.emit(folder, fp.fraction() * 50.0);
            }

            Some(local_size_groups)
        })
        .collect();

    // Merge per-folder maps into a single size_groups map
    let mut size_groups: HashMap<u64, Vec<PathBuf>> = HashMap::new();
    for map in per_folder_maps {
        for (size, paths) in map {
            size_groups.entry(size).or_default().extend(paths);
        }
    }

    if let Ok(mut em) = emitter.lock() {
        em.emit_force("Comparing files...", 50.0);
    }

    // Phase 2a: Quick hash (first 4KB) for same-size groups (50-70%)
    let candidates_with_size: Vec<(u64, &PathBuf)> = size_groups
        .iter()
        .filter(|(_, paths)| paths.len() > 1)
        .flat_map(|(size, paths)| paths.iter().map(move |p| (*size, p)))
        .collect();

    let total_quick_files = candidates_with_size.len();
    let quick_hashed_count = std::sync::atomic::AtomicUsize::new(0);

    let quick_hashed: Vec<(u64, String, PathBuf)> = candidates_with_size
        .par_iter()
        .filter_map(|(size, path)| {
            let quick_hash = compute_quick_hash(path)?;
            let done = quick_hashed_count.fetch_add(1, std::sync::atomic::Ordering::Relaxed) + 1;
            let pct = 50.0 + (done as f64 / total_quick_files.max(1) as f64) * 20.0;
            if let Ok(mut em) = emitter.lock() {
                em.emit(&path.to_string_lossy(), pct.min(69.0));
            }
            Some((*size, quick_hash, (*path).clone()))
        })
        .collect();

    let mut quick_groups: HashMap<(u64, String), Vec<PathBuf>> = HashMap::new();
    for (size, quick_hash, path) in quick_hashed {
        quick_groups.entry((size, quick_hash)).or_default().push(path);
    }

    // Phase 2b: Full-hash all remaining candidates in a single parallel pass.
    // Flatten every group into (file_size, path) so rayon distributes work across
    // all files at once — no sequential per-group bottleneck.
    let quick_candidates: Vec<_> = quick_groups.into_iter().filter(|(_, p)| p.len() > 1).collect();

    let all_files: Vec<(u64, PathBuf)> = quick_candidates
        .into_iter()
        .flat_map(|((size, _), paths)| paths.into_iter().map(move |p| (size, p)))
        .collect();

    let total_verify_bytes: u64 = all_files.iter().map(|(size, _)| size).sum();
    let verified_bytes = std::sync::atomic::AtomicU64::new(0);

    if let Ok(mut em) = emitter.lock() {
        let path_text = all_files.first()
            .map(|(_, p)| p.to_string_lossy().to_string())
            .unwrap_or_default();
        em.emit_force(&path_text, 70.0);
    }

    let hashed_files: Vec<(String, PathBuf)> = all_files
        .into_par_iter()
        .filter_map(|(_, path)| {
            let path_str = path.to_string_lossy().to_string();
            let hash = compute_file_hash_with_progress(&path, |bytes| {
                let done = verified_bytes.fetch_add(bytes, std::sync::atomic::Ordering::Relaxed) + bytes;
                let verify_pct = done as f64 / total_verify_bytes.max(1) as f64;
                let pct = 70.0 + verify_pct * 29.0;
                if let Ok(mut em) = emitter.lock() {
                    em.emit(&path_str, pct.min(99.0));
                }
            })?;
            Some((hash, path))
        })
        .collect();

    let mut hash_groups: HashMap<String, Vec<PathBuf>> = HashMap::new();
    for (hash, path) in hashed_files {
        hash_groups.entry(hash).or_default().push(path);
    }

    // Pre-warm icon cache: collect unique extensions from confirmed duplicates
    let mut ext_to_path: HashMap<String, &PathBuf> = HashMap::new();
    for paths in hash_groups.values().filter(|p| p.len() > 1) {
        for path in paths {
            if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
                ext_to_path.entry(ext.to_lowercase()).or_insert(path);
            }
        }
    }
    for path in ext_to_path.values() {
        if let Ok(mut em) = emitter.lock() {
            em.emit(&path.to_string_lossy(), 99.0);
        }
        get_file_icon(path);
    }

    // Phase 3: Build results — only fetch metadata for confirmed duplicates
    let mut groups: Vec<DuplicateGroup> = Vec::new();
    let mut total_duplicates: u64 = 0;
    let mut total_wasted_space: u64 = 0;

    for (hash, paths) in hash_groups.iter().filter(|(_, paths)| paths.len() > 1) {
        // Collect metadata for each confirmed duplicate file
        let mut files_with_meta: Vec<(&PathBuf, std::fs::Metadata)> = paths
            .iter()
            .filter_map(|path| {
                std::fs::metadata(path).ok().map(|m| (path, m))
            })
            .collect();

        if files_with_meta.len() < 2 {
            continue; // Skip if we can't read metadata for enough files
        }

        let file_size = files_with_meta[0].1.len();
        let file_count = files_with_meta.len() as u64;
        let wasted_space = file_size * (file_count - 1);

        // Sort files by ctime (inode change time) — oldest first.
        // On macOS, copied files preserve birthtime/mtime but always get a new ctime,
        // so the file with the oldest ctime is the original.
        #[cfg(unix)]
        files_with_meta.sort_by(|a, b| {
            let a_ctime = a.1.ctime() as u64;
            let b_ctime = b.1.ctime() as u64;
            a_ctime.cmp(&b_ctime)
        });
        #[cfg(not(unix))]
        files_with_meta.sort_by(|a, b| {
            let a_time = a.1.created().ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_secs()).unwrap_or(0);
            let b_time = b.1.created().ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_secs()).unwrap_or(0);
            a_time.cmp(&b_time)
        });

        let duplicate_files: Vec<DuplicateFile> = files_with_meta.iter().map(|(path, metadata)| {
            let name = path.file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_else(|| "Unknown".to_string());

            let modified_timestamp = metadata.modified()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);

            let modified = format_timestamp_from_secs(modified_timestamp);

            let created = metadata.created()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| format_timestamp_from_secs(d.as_secs()))
                .unwrap_or_else(|| "Unknown".to_string());

            let last_accessed = metadata.accessed()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| format_timestamp_from_secs(d.as_secs()))
                .unwrap_or_else(|| "Unknown".to_string());

            // ctime (inode change time) — set when file is created/copied on disk
            #[cfg(unix)]
            let date_added_timestamp = metadata.ctime() as u64;
            #[cfg(not(unix))]
            let date_added_timestamp = metadata.created()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);
            let date_added = format_timestamp_from_secs(date_added_timestamp);

            DuplicateFile {
                path: path.to_string_lossy().to_string(),
                name,
                size: file_size,
                size_formatted: format_bytes(file_size),
                modified,
                modified_timestamp,
                created,
                last_accessed,
                date_added,
                date_added_timestamp,
                icon: get_file_icon(path),
            }
        }).collect();

        let preview_name = duplicate_files.first()
            .map(|f| f.name.clone())
            .unwrap_or_else(|| "Unknown".to_string());

        total_duplicates += file_count;
        total_wasted_space += wasted_space;

        groups.push(DuplicateGroup {
            id: hash[..16].to_string(),
            hash: hash.clone(),
            size: file_size,
            size_formatted: format_bytes(file_size),
            file_count,
            wasted_space,
            wasted_space_formatted: format_bytes(wasted_space),
            files: duplicate_files,
            preview_name,
        });
    }

    // Sort groups by wasted space (most wasted first)
    groups.sort_by(|a, b| b.wasted_space.cmp(&a.wasted_space));

    let total_groups = groups.len() as u64;

    info!(
        groups = total_groups,
        duplicates = total_duplicates,
        wasted_space_bytes = total_wasted_space,
        "Duplicate scan complete"
    );

    Ok(DuplicateScanResult {
        groups,
        total_duplicates,
        total_wasted_space,
        total_groups,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;

    fn create_temp_file(dir: &Path, name: &str, content: &[u8]) -> PathBuf {
        let path = dir.join(name);
        let mut file = File::create(&path).unwrap();
        file.write_all(content).unwrap();
        path
    }

    #[test]
    fn test_compute_quick_hash_determinism() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(dir.path(), "test.txt", b"hello world");
        let hash1 = compute_quick_hash(&path).unwrap();
        let hash2 = compute_quick_hash(&path).unwrap();
        assert_eq!(hash1, hash2);
    }

    #[test]
    fn test_compute_file_hash_determinism() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(dir.path(), "test.txt", b"hello world");
        let hash1 = compute_file_hash(&path).unwrap();
        let hash2 = compute_file_hash(&path).unwrap();
        assert_eq!(hash1, hash2);
    }

    #[test]
    fn test_identical_files_same_hashes() {
        let dir = TempDir::new().unwrap();
        let content = b"identical content here";
        let path1 = create_temp_file(dir.path(), "file1.txt", content);
        let path2 = create_temp_file(dir.path(), "file2.txt", content);

        assert_eq!(compute_quick_hash(&path1), compute_quick_hash(&path2));
        assert_eq!(compute_file_hash(&path1), compute_file_hash(&path2));
    }

    #[test]
    fn test_different_files_different_hashes() {
        let dir = TempDir::new().unwrap();
        let path1 = create_temp_file(dir.path(), "file1.txt", b"content A");
        let path2 = create_temp_file(dir.path(), "file2.txt", b"content B");

        assert_ne!(compute_quick_hash(&path1), compute_quick_hash(&path2));
        assert_ne!(compute_file_hash(&path1), compute_file_hash(&path2));
    }

    #[test]
    fn test_quick_hash_catches_early_differences() {
        let dir = TempDir::new().unwrap();
        // Files differ in first byte
        let path1 = create_temp_file(dir.path(), "file1.bin", &[0u8; 100]);
        let path2 = create_temp_file(dir.path(), "file2.bin", &{
            let mut data = [0u8; 100];
            data[0] = 1;
            data
        });

        assert_ne!(compute_quick_hash(&path1), compute_quick_hash(&path2));
    }

    #[test]
    fn test_quick_hash_misses_late_differences() {
        let dir = TempDir::new().unwrap();
        // Files are identical in first 4KB but differ after
        let data1 = vec![0u8; 8192];
        let mut data2 = vec![0u8; 8192];
        data2[5000] = 1; // Difference after 4KB

        let path1 = create_temp_file(dir.path(), "file1.bin", &data1);
        let path2 = create_temp_file(dir.path(), "file2.bin", &data2);

        // Quick hash should be the same (only reads first 4KB)
        assert_eq!(compute_quick_hash(&path1), compute_quick_hash(&path2));
        // Full hash should catch the difference
        assert_ne!(compute_file_hash(&path1), compute_file_hash(&path2));
    }

    #[test]
    fn test_files_are_identical_true() {
        let dir = TempDir::new().unwrap();
        let content = b"same content";
        let path1 = create_temp_file(dir.path(), "file1.txt", content);
        let path2 = create_temp_file(dir.path(), "file2.txt", content);

        assert!(files_are_identical(&path1, &path2));
    }

    #[test]
    fn test_files_are_identical_false() {
        let dir = TempDir::new().unwrap();
        let path1 = create_temp_file(dir.path(), "file1.txt", b"content A");
        let path2 = create_temp_file(dir.path(), "file2.txt", b"content B");

        assert!(!files_are_identical(&path1, &path2));
    }

    #[test]
    fn test_files_are_identical_different_lengths() {
        let dir = TempDir::new().unwrap();
        let path1 = create_temp_file(dir.path(), "file1.txt", b"short");
        let path2 = create_temp_file(dir.path(), "file2.txt", b"longer content");

        assert!(!files_are_identical(&path1, &path2));
    }

    #[test]
    fn test_empty_file_hash() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(dir.path(), "empty.txt", b"");

        // Empty file should return None for quick hash (0 bytes read)
        assert!(compute_quick_hash(&path).is_none());
        // Full hash of empty file is valid (hash of empty input)
        assert!(compute_file_hash(&path).is_some());
    }

    #[test]
    fn test_hash_output_format() {
        let dir = TempDir::new().unwrap();
        let path = create_temp_file(dir.path(), "test.txt", b"test data");

        let quick = compute_quick_hash(&path).unwrap();
        let full = compute_file_hash(&path).unwrap();

        // xxHash3-128 produces 32 hex chars
        assert_eq!(quick.len(), 32);
        assert_eq!(full.len(), 32);
        // All hex chars
        assert!(quick.chars().all(|c| c.is_ascii_hexdigit()));
        assert!(full.chars().all(|c| c.is_ascii_hexdigit()));
    }
}
