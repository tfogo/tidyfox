//! Junk file scanning and cleanup

use std::path::Path;
use std::process::Command;
use std::sync::{Arc, Mutex};
use std::sync::atomic::{AtomicUsize, Ordering};
use walkdir::WalkDir;
use serde::{Deserialize, Serialize};
use rayon::prelude::*;
use tracing::{info, debug, instrument};

// Import shared function from crate root
use crate::get_directory_size;
use crate::scan_progress::ProgressEmitter;

/// Check if a path should be excluded from junk scanning
fn is_protected_path(path: &Path) -> bool {
    let path_str = path.to_string_lossy();
    
    // Don't touch TidyFox's own app data (settings, legacy license file)
    path_str.contains("/Application Support/TidyFox")
}

/// Check if this is the TidyFox logs directory (needs special handling)
fn is_tidyfox_logs_dir(path: &Path) -> bool {
    path.ends_with("Library/Logs/TidyFox")
}

/// Scan TidyFox logs directory but only include rotated log files, not the current one
fn scan_tidyfox_rotated_logs(tidyfox_logs_path: &Path) -> Option<JunkItem> {
    let mut total_size: u64 = 0;
    let mut file_count: u64 = 0;
    
    if let Ok(entries) = std::fs::read_dir(tidyfox_logs_path) {
        for entry in entries.filter_map(|e| e.ok()) {
            let file_name = entry.file_name();
            let file_name_str = file_name.to_string_lossy();
            
            // Only include rotated logs (tidyfox.log.YYYY-MM-DD format)
            // Skip the current log file (tidyfox.log without date suffix)
            if file_name_str.starts_with("tidyfox.log.") {
                if let Ok(metadata) = entry.metadata() {
                    if metadata.is_file() {
                        total_size += metadata.len();
                        file_count += 1;
                    }
                }
            }
        }
    }
    
    if total_size > 0 && file_count > 0 {
        Some(JunkItem {
            path: tidyfox_logs_path.to_string_lossy().to_string(),
            name: format!("TidyFox (rotated logs: {})", file_count),
            size: total_size,
            file_count,
            is_directory: true,
            item_type: "user_logs".to_string(),
        })
    } else {
        None
    }
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct JunkItem {
    pub path: String,
    pub name: String,
    pub size: u64,
    pub file_count: u64,  // Number of files (1 for single files, count for directories)
    pub is_directory: bool,
    pub item_type: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct JunkCategory {
    pub id: String,
    pub name: String,
    pub description: String,
    pub icon: String,
    pub size: u64,
    pub file_count: u64,
    pub items: Vec<JunkItem>,
    pub safe_to_delete: bool,  // If false, user should review before deleting
}

#[derive(Debug, Serialize, Deserialize)]
pub struct JunkScanResult {
    pub categories: Vec<JunkCategory>,
    pub total_size: u64,
    pub total_files: u64,
}

/// Scan for junk files that can be safely deleted
#[tauri::command]
#[instrument(skip(window))]
pub async fn scan_junk_files(window: tauri::Window) -> Result<JunkScanResult, String> {
    info!("Starting junk files scan");

    // Offload heavy I/O work to a blocking thread to keep UI responsive
    tokio::task::spawn_blocking(move || {
        scan_junk_files_sync(window)
    })
    .await
    .map_err(|e| format!("Task join error: {}", e))?
}

fn scan_junk_files_sync(window: tauri::Window) -> Result<JunkScanResult, String> {
    let home_dir = dirs::home_dir().ok_or("Could not find home directory")?;
    let home_path = home_dir.to_string_lossy().to_string();
    debug!(home_path = %home_path, "Home directory found");

    // Build dev_cache_paths up front (needs cfg logic)
    let dev_cache_paths = vec![
        // JavaScript/Node
        format!("{}/.npm/_cacache", &home_path),
        format!("{}/.pnpm-store", &home_path),
        format!("{}/Library/pnpm/store", &home_path),
        // Java/Kotlin/Android
        format!("{}/.gradle/caches", &home_path),
        format!("{}/.m2/repository", &home_path),
        // Go
        format!("{}/go/pkg/mod", &home_path),
        // Rust
        format!("{}/.cargo/registry", &home_path),
        format!("{}/.cargo/git", &home_path),
        // PHP Composer
        format!("{}/.composer/cache", &home_path),
        // Ruby gems
        format!("{}/.gem", &home_path),
        // Python (virtualenvs cache, not the envs themselves)
        format!("{}/.cache/pip", &home_path),
    ];

    // In debug/dev mode, exclude Cargo caches (we're a Rust app!)
    #[cfg(debug_assertions)]
    let dev_cache_paths: Vec<String> = dev_cache_paths
        .into_iter()
        .filter(|p| !p.contains(".cargo"))
        .collect();

    // Create emitter early so category closures can capture it
    let emitter = Arc::new(Mutex::new(ProgressEmitter::new(window, "junk_scan_progress")));

    // Emit initial progress
    if let Ok(mut em) = emitter.lock() {
        em.emit_force("Starting junk scan...", 0.0);
    }

    // Define all category scan tasks as closures, run them in parallel with rayon.
    // Each category scans disjoint paths — no shared mutable state.
    let num_categories = 14usize; // total file-based categories
    let category_tasks: Vec<Box<dyn FnOnce() -> Option<JunkCategory> + Send>> = vec![
        // 1. User Cache Files
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (0.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "user_cache", "User Cache Files",
                "Temporary data that apps store to speed up loading times, like images, web pages, and downloaded content. Apps automatically recreate these files when needed, though first launches may be slightly slower after deletion.",
                "🗄️", &[format!("{}/Library/Caches", hp)], None, true,
                Some(&em), bp, pr,
            ))})
        },
        // 2. User Log Files
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (1.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "user_logs", "User Log Files",
                "Diagnostic records that apps create to track errors, crashes, and activity. Useful for troubleshooting but safe to delete once issues are resolved. New logs are created automatically as apps run.",
                "📋", &[format!("{}/Library/Logs", hp)], None, true,
                Some(&em), bp, pr,
            ))})
        },
        // 3. Trash
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (2.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "trash", "Trash",
                "Files you've previously moved to the Trash but haven't permanently deleted yet. Emptying the Trash permanently removes these files and frees up disk space. Make sure you don't need anything before emptying.",
                "🗑️", &[format!("{}/.Trash", hp)], None, true,
                Some(&em), bp, pr,
            ))})
        },
        // 4. iOS Device Backups
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (3.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "ios_backups", "iOS Device Backups",
                "Complete backups of iPhones and iPads created when you sync with your Mac. These can be very large (10-50+ GB per device). Only delete if you have current backups in iCloud, or if these are for devices you no longer own. Cannot be recovered once deleted.",
                "📱", &[format!("{}/Library/Application Support/MobileSync/Backup", hp)], None, false,
                Some(&em), bp, pr,
            ))})
        },
        // 5. Mail Attachments
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (4.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "mail_attachments", "Mail Attachments",
                "Files downloaded from email attachments through Apple Mail. These are copies saved to your Mac when you open attachments. The original files remain in your emails and can be re-downloaded, but check for any important documents you may have saved only here.",
                "📎", &[
                    format!("{}/Library/Mail Downloads", hp),
                    format!("{}/Library/Containers/com.apple.mail/Data/Library/Mail Downloads", hp),
                ], None, false,
                Some(&em), bp, pr,
            ))})
        },
        // 6. Document Versions
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (5.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "document_versions", "Document Versions",
                "Automatic snapshots of documents saved by macOS, allowing you to revert to previous versions using File > Revert To. If you've made significant changes to important documents and might need to recover earlier versions, keep these. Otherwise safe to delete.",
                "📚", &[
                    format!("{}/Library/Containers/com.apple.documentVersions", hp),
                    format!("{}/.DocumentRevisions-V100", hp),
                ], None, false,
                Some(&em), bp, pr,
            ))})
        },
        // 7. Language Files
        {
            let hp = home_path.clone();
            Box::new(move || {
                let cat = scan_language_files(&[format!("{}/Applications", hp)]);
                if cat.size > 0 { Some(cat) } else { None }
            })
        },
        // 8. Xcode Derived Data
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (7.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "xcode_derived", "Xcode Developer Data",
                "Build artifacts and caches created by Xcode during app development. Includes DerivedData (build files), Archives, and simulator caches. These are automatically regenerated when needed.",
                "🔨", &[
                    format!("{}/Library/Developer/Xcode/DerivedData", hp),
                    format!("{}/Library/Developer/Xcode/Archives", hp),
                    format!("{}/Library/Developer/CoreSimulator/Caches", hp),
                ], None, true,
                Some(&em), bp, pr,
            ))})
        },
        // 9. iOS Device Support
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || {
                let (bp, pr) = (8.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64);
                let cat = scan_junk_category(
                    "ios_device_support", "iOS Device Support",
                    "Debug symbols for physical iOS devices connected to Xcode. Deleting these means Xcode will need to reprocess symbols (10-30 min) the next time you connect that device. Safe to delete for devices you no longer develop on.",
                    "📲", &[format!("{}/Library/Developer/Xcode/iOS DeviceSupport", hp)], None, false,
                    Some(&em), bp, pr,
                );
                if cat.size > 0 { Some(cat) } else { None }
            })
        },
        // 10. Crash Reports
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (9.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "crash_reports", "Crash Reports",
                "Diagnostic reports generated when apps crash or freeze. These help developers fix bugs but are rarely needed by regular users. Safe to delete unless you're actively working with a developer to troubleshoot a specific crash.",
                "💥", &[
                    format!("{}/Library/Application Support/CrashReporter", hp),
                    format!("{}/Library/Logs/DiagnosticReports", hp),
                ], None, true,
                Some(&em), bp, pr,
            ))})
        },
        // 11. iOS Simulator Devices
        {
            let hp = home_path.clone();
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (10.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "simulator_devices", "iOS Simulator Data",
                "Virtual iPhone and iPad devices used by developers to test apps. Contains installed test apps, databases, and user data created during testing. Developers should review before deleting as test data and app configurations may be difficult to recreate.",
                "📱", &[format!("{}/Library/Developer/CoreSimulator/Devices", hp)], None, false,
                Some(&em), bp, pr,
            ))})
        },
        // 12. Developer Package Caches
        {
            let em = emitter.clone();
            Box::new(move || { let (bp, pr) = (11.0 / num_categories as f64 * 100.0, 100.0 / num_categories as f64); Some(scan_junk_category(
                "dev_caches", "Developer Package Caches",
                "Downloaded libraries and dependencies for programming languages like JavaScript (npm), Java (Gradle/Maven), Go, Rust, Python, and Ruby. These are automatically re-downloaded when you build projects. Safe to delete but first builds will be slower.",
                "📦", &dev_cache_paths, None, true,
                Some(&em), bp, pr,
            ))})
        },
        // 13. Application Support Caches
        {
            let hp = home_path.clone();
            Box::new(move || Some(scan_app_support_caches(&hp)))
        },
        // 14. Installed DMGs
        {
            let hp = home_path.clone();
            Box::new(move || {
                let cat = scan_installed_dmgs(&hp);
                if !cat.items.is_empty() { Some(cat) } else { None }
            })
        },
    ];

    // Run Docker separately — it blocks on subprocess calls, not I/O,
    // and would tie up a rayon worker thread for 1-3s.
    let docker_category = scan_docker_resources();

    // Execute all category scans in parallel — per-file progress is emitted within each category
    let mut categories: Vec<JunkCategory> = category_tasks
        .into_par_iter()
        .filter_map(|task| task())
        .collect();

    // Merge Docker result
    if let Some(cat) = docker_category {
        categories.push(cat);
    }

    // Accumulate totals from the collected results
    let mut total_size: u64 = 0;
    let mut total_files: u64 = 0;
    for cat in &categories {
        total_size += cat.size;
        total_files += cat.file_count;
    }

    // Sort by size descending (empty categories go last)
    categories.sort_by(|a, b| b.size.cmp(&a.size));

    info!(
        total_size_bytes = total_size,
        total_size_gb = total_size as f64 / 1024.0 / 1024.0 / 1024.0,
        total_files = total_files,
        category_count = categories.len(),
        "Junk scan complete - FINAL TOTALS"
    );

    // Log each category summary
    for cat in &categories {
        info!(
            category = %cat.id,
            name = %cat.name,
            size_bytes = cat.size,
            size_gb = cat.size as f64 / 1024.0 / 1024.0 / 1024.0,
            files = cat.file_count,
            items = cat.items.len(),
            "Category summary"
        );
    }

    Ok(JunkScanResult {
        categories,
        total_size,
        total_files,
    })
}

fn scan_junk_category(
    id: &str,
    name: &str,
    description: &str,
    icon: &str,
    paths: &[String],
    extensions: Option<&[&str]>,
    safe_to_delete: bool,
    emitter: Option<&Arc<Mutex<ProgressEmitter>>>,
    base_percent: f64,
    percent_range: f64,
) -> JunkCategory {
    debug!(category = %id, "Starting scan for category");

    // Collect depth-1 entries from all base paths, then compute sizes in parallel
    enum ChildEntry {
        Dir(std::path::PathBuf),
        TidyFoxLogs(std::path::PathBuf),
        File(std::path::PathBuf, u64),
    }

    let mut children: Vec<ChildEntry> = Vec::new();

    for base_path in paths {
        let path = Path::new(base_path);
        if !path.exists() {
            debug!(path = %base_path, "Path does not exist, skipping");
            continue;
        }

        debug!(path = %base_path, "Scanning base path");

        for entry in WalkDir::new(path)
            .follow_links(false)
            .min_depth(1)
            .max_depth(1)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            let entry_path = entry.path();

            if is_protected_path(entry_path) {
                debug!(path = %entry_path.display(), "Skipping protected path");
                continue;
            }

            if let Ok(metadata) = entry.metadata() {
                if metadata.is_dir() {
                    if is_tidyfox_logs_dir(entry_path) {
                        children.push(ChildEntry::TidyFoxLogs(entry_path.to_path_buf()));
                    } else {
                        children.push(ChildEntry::Dir(entry_path.to_path_buf()));
                    }
                } else if metadata.is_file() {
                    if let Some(exts) = extensions {
                        if let Some(ext) = entry_path.extension() {
                            let ext_str = ext.to_string_lossy().to_lowercase();
                            if !exts.iter().any(|e| e.to_lowercase() == ext_str) {
                                continue;
                            }
                        } else {
                            continue;
                        }
                    }
                    let size = metadata.len();
                    if size > 0 {
                        children.push(ChildEntry::File(entry_path.to_path_buf(), size));
                    }
                }
            }
        }
    }

    // Map a ChildEntry to an optional JunkItem (shared logic for par/seq paths)
    let id_owned = id.to_string();
    let total_children = children.len();
    let child_counter = AtomicUsize::new(0);
    let map_child = |child: &ChildEntry| -> Option<JunkItem> {
        match child {
            ChildEntry::Dir(path) => {
                // Emit progress before sizing (which can be slow for large dirs)
                if let Some(em) = emitter {
                    let idx = child_counter.fetch_add(1, Ordering::Relaxed);
                    let pct = if total_children > 0 {
                        base_percent + (idx as f64 / total_children as f64) * percent_range
                    } else {
                        base_percent
                    };
                    if let Ok(mut em) = em.lock() {
                        em.emit(&path.to_string_lossy(), pct.min(99.0));
                    }
                }
                let (dir_size, dir_count) = get_directory_size(path);
                debug!(
                    path = %path.display(),
                    size_bytes = dir_size,
                    size_mb = dir_size as f64 / 1024.0 / 1024.0,
                    files = dir_count,
                    "Directory size calculated"
                );
                if dir_size > 0 {
                    Some(JunkItem {
                        path: path.to_string_lossy().to_string(),
                        name: path.file_name()
                            .map(|n| n.to_string_lossy().to_string())
                            .unwrap_or_else(|| "Unknown".to_string()),
                        size: dir_size,
                        file_count: dir_count,
                        is_directory: true,
                        item_type: id_owned.clone(),
                    })
                } else {
                    None
                }
            }
            ChildEntry::TidyFoxLogs(path) => {
                if emitter.is_some() {
                    child_counter.fetch_add(1, Ordering::Relaxed);
                }
                scan_tidyfox_rotated_logs(path)
            }
            ChildEntry::File(path, size) => {
                if let Some(em) = emitter {
                    let idx = child_counter.fetch_add(1, Ordering::Relaxed);
                    let pct = if total_children > 0 {
                        base_percent + (idx as f64 / total_children as f64) * percent_range
                    } else {
                        base_percent
                    };
                    if let Ok(mut em) = em.lock() {
                        em.emit(&path.to_string_lossy(), pct.min(99.0));
                    }
                }
                debug!(
                    path = %path.display(),
                    size_bytes = size,
                    "File found"
                );
                Some(JunkItem {
                    path: path.to_string_lossy().to_string(),
                    name: path.file_name()
                        .map(|n| n.to_string_lossy().to_string())
                        .unwrap_or_else(|| "Unknown".to_string()),
                    size: *size,
                    file_count: 1,
                    is_directory: false,
                    item_type: id_owned.clone(),
                })
            }
        }
    };

    // Only use par_iter when there are enough children to justify rayon overhead
    let threshold = 16;
    let mut items: Vec<JunkItem> = if children.len() > threshold {
        children.par_iter().filter_map(map_child).collect()
    } else {
        children.iter().filter_map(map_child).collect()
    };

    // Sort items by size descending
    items.sort_by(|a, b| b.size.cmp(&a.size));

    let total_size: u64 = items.iter().map(|i| i.size).sum();
    let file_count: u64 = items.iter().map(|i| i.file_count).sum();

    info!(
        category = %id,
        name = %name,
        total_size_bytes = total_size,
        total_size_gb = total_size as f64 / 1024.0 / 1024.0 / 1024.0,
        file_count = file_count,
        item_count = items.len(),
        "Category scan complete"
    );

    JunkCategory {
        id: id.to_string(),
        name: name.to_string(),
        description: description.to_string(),
        icon: icon.to_string(),
        size: total_size,
        file_count,
        items,
        safe_to_delete,
    }
}

fn scan_language_files(paths: &[String]) -> JunkCategory {
    let mut items: Vec<JunkItem> = Vec::new();
    let mut total_size: u64 = 0;
    let mut file_count: u64 = 0;

    // Languages to remove (keeping English)
    let languages_to_remove = vec![
        "de.lproj", "fr.lproj", "es.lproj", "it.lproj", "ja.lproj", 
        "ko.lproj", "zh-Hans.lproj", "zh-Hant.lproj", "pt.lproj", 
        "pt-BR.lproj", "nl.lproj", "ru.lproj", "pl.lproj", "tr.lproj",
        "ar.lproj", "th.lproj", "sv.lproj", "da.lproj", "fi.lproj",
        "nb.lproj", "el.lproj", "he.lproj", "hu.lproj", "cs.lproj",
        "sk.lproj", "uk.lproj", "hr.lproj", "ca.lproj", "ro.lproj",
        "vi.lproj", "id.lproj", "ms.lproj",
    ];

    for base_path in paths {
        let path = Path::new(base_path);
        if !path.exists() {
            continue;
        }

        for entry in WalkDir::new(path)
            .follow_links(false)
            .max_depth(5)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            let entry_path = entry.path();
            if entry_path.is_dir() {
                if let Some(dir_name) = entry_path.file_name() {
                    let dir_name_str = dir_name.to_string_lossy().to_string();
                    if languages_to_remove.contains(&dir_name_str.as_str()) {
                        let (size, count) = get_directory_size(entry_path);
                        if size > 0 {
                            total_size += size;
                            file_count += count;

                            items.push(JunkItem {
                                path: entry_path.to_string_lossy().to_string(),
                                name: format!("{} ({})", 
                                    entry_path.parent()
                                        .and_then(|p| p.file_name())
                                        .map(|n| n.to_string_lossy().to_string())
                                        .unwrap_or_else(|| "App".to_string()),
                                    dir_name_str
                                ),
                                size,
                                file_count: count,
                                is_directory: true,  // Language folders are always directories
                                item_type: "language_files".to_string(),
                            });
                        }
                    }
                }
            }
        }
    }

    items.sort_by(|a, b| b.size.cmp(&a.size));

    JunkCategory {
        id: "language_files".to_string(),
        name: "Language Files".to_string(),
        description: "Translation files that allow apps to display in different languages. If you only use English, these extra language files (German, French, Japanese, etc.) are unused. Removing them doesn't affect app functionality—apps will continue working in English.".to_string(),
        icon: "🌍".to_string(),
        size: total_size,
        file_count,
        items,
        safe_to_delete: true,  // Safe to delete
    }
}

/// Scan for cache folders within ~/Library/Application Support
/// Apps sometimes put caches here instead of ~/Library/Caches
fn scan_app_support_caches(home_path: &str) -> JunkCategory {
    let mut items: Vec<JunkItem> = Vec::new();
    let mut total_size: u64 = 0;
    let mut file_count: u64 = 0;

    let app_support_path = format!("{}/Library/Application Support", home_path);
    let base_path = Path::new(&app_support_path);
    
    if !base_path.exists() {
        return JunkCategory {
            id: "app_support_caches".to_string(),
            name: "Application Caches".to_string(),
            description: "Cache files that some apps store in non-standard locations. These work the same as regular cache files—apps create them to speed up performance and will recreate them automatically when needed.".to_string(),
            icon: "📁".to_string(),
            size: 0,
            file_count: 0,
            items: vec![],
            safe_to_delete: true,
        };
    }

    // Look for Cache or Caches folders within app directories (max depth 3)
    for entry in WalkDir::new(base_path)
        .follow_links(false)
        .min_depth(2)  // Skip the Application Support folder itself
        .max_depth(3)  // App/Cache or App/Something/Cache
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let entry_path = entry.path();
        
        // Skip protected paths
        if is_protected_path(entry_path) {
            continue;
        }
        
        if entry_path.is_dir() {
            if let Some(dir_name) = entry_path.file_name() {
                let dir_name_lower = dir_name.to_string_lossy().to_lowercase();
                // Match "cache", "caches", but not "shared dictionary/cache" (tiny)
                if (dir_name_lower == "cache" || dir_name_lower == "caches") 
                    && !entry_path.to_string_lossy().contains("Shared Dictionary") {
                    let (size, count) = get_directory_size(entry_path);
                    // Only include if > 1MB to avoid noise
                    if size > 1_000_000 {
                        // Get the app name from parent directory
                        let app_name = entry_path.parent()
                            .and_then(|p| p.file_name())
                            .map(|n| n.to_string_lossy().to_string())
                            .unwrap_or_else(|| "Unknown App".to_string());
                        
                        debug!(
                            app = %app_name,
                            path = %entry_path.display(),
                            size_bytes = size,
                            size_mb = size as f64 / 1024.0 / 1024.0,
                            files = count,
                            "Found app support cache"
                        );
                        
                        total_size += size;
                        file_count += count;

                        items.push(JunkItem {
                            path: entry_path.to_string_lossy().to_string(),
                            name: format!("{} Cache", app_name),
                            size,
                            file_count: count,
                            is_directory: true,
                            item_type: "app_support_caches".to_string(),
                        });
                    }
                }
            }
        }
    }

    items.sort_by(|a, b| b.size.cmp(&a.size));

    info!(
        total_size_bytes = total_size,
        total_size_gb = total_size as f64 / 1024.0 / 1024.0 / 1024.0,
        file_count = file_count,
        item_count = items.len(),
        "Application Support caches scan complete"
    );

    JunkCategory {
        id: "app_support_caches".to_string(),
        name: "Application Caches".to_string(),
        description: "Cache files that some apps store in non-standard locations. These work the same as regular cache files—apps create them to speed up performance and will recreate them automatically when needed.".to_string(),
        icon: "📁".to_string(),
        size: total_size,
        file_count,
        items,
        safe_to_delete: true,  // Safe to delete
    }
}

/// Scan Docker for reclaimable resources (images, containers, build cache)
/// Returns None if Docker is not installed or not running
fn scan_docker_resources() -> Option<JunkCategory> {
    debug!("Checking for Docker installation");

    // Resolve docker binary — production .app bundles have a minimal PATH
    // that doesn't include /usr/local/bin or other common install locations.
    let docker_bin = ["/usr/local/bin/docker", "/opt/homebrew/bin/docker", "/usr/bin/docker"]
        .iter()
        .find(|p| std::path::Path::new(p).exists())
        .copied()
        .unwrap_or("docker");

    // Check if Docker is available
    let version_check = Command::new(docker_bin)
        .args(["version", "--format", "{{.Server.Version}}"])
        .output()
        .ok()?;
    
    if !version_check.status.success() {
        debug!("Docker not available or not running");
        return None;
    }
    
    let mut items: Vec<JunkItem> = Vec::new();
    let mut total_size: u64 = 0;
    
    // Check for dangling images (truly unused, can be deleted immediately)
    // These are images with <none> tag that aren't used by any container
    if let Ok(output) = Command::new(docker_bin)
        .args(["images", "-f", "dangling=true", "--format", "{{.Size}}"])
        .output()
    {
        if output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let mut dangling_size: u64 = 0;
            let mut dangling_count: u64 = 0;
            
            for line in stdout.lines() {
                let size = parse_docker_size(line.trim());
                if size > 0 {
                    dangling_size += size;
                    dangling_count += 1;
                }
            }
            
            if dangling_size > 0 {
                items.push(JunkItem {
                    path: "docker:dangling_images".to_string(),
                    name: format!("Dangling Images ({})", dangling_count),
                    size: dangling_size,
                    file_count: dangling_count,
                    is_directory: false,
                    item_type: "docker".to_string(),
                });
                total_size += dangling_size;
            }
        }
    }
    
    // Check for stopped containers
    if let Ok(output) = Command::new(docker_bin)
        .args(["ps", "-a", "-f", "status=exited", "--format", "{{.Size}}"])
        .output()
    {
        if output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let mut container_size: u64 = 0;
            let mut container_count: u64 = 0;
            
            for line in stdout.lines() {
                // Docker ps size format is like "0B (virtual 389MB)"
                let size_part = line.split('(').next().unwrap_or("0B").trim();
                let size = parse_docker_size(size_part);
                container_size += size;
                container_count += 1;
            }
            
            if container_count > 0 {
                items.push(JunkItem {
                    path: "docker:containers".to_string(),
                    name: format!("Stopped Containers ({})", container_count),
                    size: container_size,
                    file_count: container_count,
                    is_directory: false,
                    item_type: "docker".to_string(),
                });
                total_size += container_size;
            }
        }
    }
    
    // Check for build cache
    if let Ok(output) = Command::new(docker_bin)
        .args(["system", "df", "--format", "{{.Type}}\t{{.Size}}\t{{.Reclaimable}}"])
        .output()
    {
        if output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            for line in stdout.lines() {
                let parts: Vec<&str> = line.split('\t').collect();
                if parts.len() >= 3 && parts[0].trim() == "Build Cache" {
                    let reclaimable_str = parts[2].trim();
                    let size_str = reclaimable_str.split('(').next().unwrap_or("0B").trim();
                    let size = parse_docker_size(size_str);
                    
                    if size > 0 {
                        items.push(JunkItem {
                            path: "docker:buildcache".to_string(),
                            name: "Build Cache".to_string(),
                            size,
                            file_count: 1,
                            is_directory: false,
                            item_type: "docker".to_string(),
                        });
                        total_size += size;
                    }
                }
            }
        }
    }
    
    info!(
        total_size_bytes = total_size,
        total_size_gb = total_size as f64 / 1024.0 / 1024.0 / 1024.0,
        item_count = items.len(),
        "Docker resources scan complete"
    );
    
    // Always return a category if Docker is installed (even if empty)
    Some(JunkCategory {
        id: "docker".to_string(),
        name: "Docker".to_string(),
        description: "Unused Docker images, stopped containers, and build cache. These are safe to remove and will be re-downloaded or recreated when needed.".to_string(),
        icon: "🐳".to_string(),
        size: total_size,
        file_count: items.len() as u64,
        items,
        safe_to_delete: true,
    })
}

/// Scan ~/Downloads for .dmg files whose apps are already installed in /Applications
fn scan_installed_dmgs(home_path: &str) -> JunkCategory {
    let mut items: Vec<JunkItem> = Vec::new();
    let mut total_size: u64 = 0;
    let mut file_count: u64 = 0;

    // 1. Collect installed app names from /Applications (strip ".app", lowercase)
    let mut installed_apps: Vec<String> = Vec::new();
    let applications_path = Path::new("/Applications");
    if let Ok(entries) = std::fs::read_dir(applications_path) {
        for entry in entries.filter_map(|e| e.ok()) {
            let name = entry.file_name();
            let name_str = name.to_string_lossy();
            if name_str.ends_with(".app") {
                let app_name = name_str.trim_end_matches(".app").to_lowercase();
                installed_apps.push(app_name);
            }
        }
    }

    if installed_apps.is_empty() {
        return JunkCategory {
            id: "installed_dmgs".to_string(),
            name: "Installed Disk Images".to_string(),
            description: "Installer disk images (.dmg) for apps that are already installed. These can be safely deleted — the apps will remain installed.".to_string(),
            icon: "💿".to_string(),
            size: 0,
            file_count: 0,
            items: vec![],
            safe_to_delete: true,
        };
    }

    // 2. Walk ~/Downloads (depth 1) for .dmg files
    let downloads_path = format!("{}/Downloads", home_path);
    let downloads = Path::new(&downloads_path);
    if downloads.exists() {
        for entry in WalkDir::new(downloads)
            .follow_links(false)
            .min_depth(1)
            .max_depth(1)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            let entry_path = entry.path();
            if let Ok(metadata) = entry.metadata() {
                if !metadata.is_file() {
                    continue;
                }
                let ext = entry_path.extension()
                    .map(|e| e.to_string_lossy().to_lowercase());
                if ext.as_deref() != Some("dmg") {
                    continue;
                }

                // 3. Check if any installed app name is a substring of the DMG filename
                let dmg_name = entry_path.file_name()
                    .map(|n| n.to_string_lossy().to_lowercase())
                    .unwrap_or_default();

                let matches_installed = installed_apps.iter().any(|app| dmg_name.contains(app.as_str()));
                if matches_installed {
                    let size = metadata.len();
                    if size > 0 {
                        debug!(
                            path = %entry_path.display(),
                            size_bytes = size,
                            "Found installed DMG"
                        );
                        items.push(JunkItem {
                            path: entry_path.to_string_lossy().to_string(),
                            name: entry_path.file_name()
                                .map(|n| n.to_string_lossy().to_string())
                                .unwrap_or_else(|| "Unknown".to_string()),
                            size,
                            file_count: 1,
                            is_directory: false,
                            item_type: "installed_dmgs".to_string(),
                        });
                        total_size += size;
                        file_count += 1;
                    }
                }
            }
        }
    }

    items.sort_by(|a, b| b.size.cmp(&a.size));

    info!(
        total_size_bytes = total_size,
        total_size_gb = total_size as f64 / 1024.0 / 1024.0 / 1024.0,
        file_count = file_count,
        item_count = items.len(),
        "Installed DMGs scan complete"
    );

    JunkCategory {
        id: "installed_dmgs".to_string(),
        name: "Installed Disk Images".to_string(),
        description: "Installer disk images (.dmg) for apps that are already installed. These can be safely deleted — the apps will remain installed.".to_string(),
        icon: "💿".to_string(),
        size: total_size,
        file_count,
        items,
        safe_to_delete: true,
    }
}

/// Parse Docker size strings like "1.2GB", "500MB", "10kB", "0B"
fn parse_docker_size(s: &str) -> u64 {
    let s = s.trim();
    if s == "0B" || s.is_empty() {
        return 0;
    }
    
    // Find where the number ends and the unit begins
    let mut num_end = 0;
    for (i, c) in s.chars().enumerate() {
        if c.is_ascii_digit() || c == '.' {
            num_end = i + 1;
        } else {
            break;
        }
    }
    
    let num_str = &s[..num_end];
    let unit = &s[num_end..].trim().to_uppercase();
    
    let num: f64 = num_str.parse().unwrap_or(0.0);
    
    let multiplier: u64 = match unit.as_str() {
        "B" => 1,
        "KB" => 1024,
        "MB" => 1024 * 1024,
        "GB" => 1024 * 1024 * 1024,
        "TB" => 1024 * 1024 * 1024 * 1024,
        _ => 1,
    };
    
    (num * multiplier as f64) as u64
}
