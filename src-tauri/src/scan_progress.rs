//! Shared progress tracking for smart scan operations (junk, duplicates, large files)

use serde::{Deserialize, Serialize};
use std::time::{Duration, Instant};
use tauri::{Emitter, Window};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SmartScanProgress {
    pub current_path: String,
    pub percent_complete: f64,
}

/// Calculates progress fraction (0.0–1.0) across top-level folders with
/// intra-folder interpolation based on bytes scanned.
pub struct FolderProgress {
    pub total_folders: usize,
    pub completed_folders: usize,
    pub bytes_scanned: u64,
    pub bytes_at_last_complete: u64,
}

impl FolderProgress {
    /// Returns progress as 0.0–1.0 (not percentage).
    /// Uses completed folders as base, interpolates within current folder
    /// using an asymptotic curve: 1 - 1/(1 + ratio). This always increases
    /// but decelerates, so progress never stalls even for very large folders.
    pub fn fraction(&self) -> f64 {
        if self.total_folders == 0 {
            return 0.0;
        }
        let base = self.completed_folders as f64 / self.total_folders as f64;
        let slot = 1.0 / self.total_folders as f64;
        let intra = if self.completed_folders < self.total_folders {
            let since = if self.bytes_scanned > self.bytes_at_last_complete {
                (self.bytes_scanned - self.bytes_at_last_complete) as f64
            } else {
                0.0
            };
            let avg = if self.completed_folders > 0 {
                self.bytes_at_last_complete as f64 / self.completed_folders as f64
            } else if since > 0.0 {
                // No completed folders yet — assume 500MB per folder
                500.0 * 1024.0 * 1024.0
            } else {
                0.0
            };
            if avg > 0.0 {
                let ratio = since / avg;
                let curve = 1.0 - 1.0 / (1.0 + ratio);
                curve * 0.95 * slot
            } else {
                0.0
            }
        } else {
            0.0
        };
        (base + intra).min(0.99)
    }
}

/// Throttled progress emitter — emits at most once per 50ms to avoid flooding the frontend.
/// Enforces monotonically increasing progress so parallel emitters can't cause backwards jumps.
pub struct ProgressEmitter {
    window: Window,
    event_name: String,
    last_emit: Instant,
    throttle: Duration,
    high_water: f64,
}

impl ProgressEmitter {
    pub fn new(window: Window, event_name: &str) -> Self {
        let now = Instant::now();
        Self {
            window,
            event_name: event_name.to_string(),
            last_emit: now - Duration::from_millis(100), // allow immediate first emit
            throttle: Duration::from_millis(50),
            high_water: 0.0,
        }
    }

    /// Emit progress if at least 50ms have elapsed since last emit.
    pub fn emit(&mut self, current_path: &str, percent_complete: f64) {
        if self.last_emit.elapsed() >= self.throttle {
            self.emit_now(current_path, percent_complete);
        }
    }

    /// Always emit, regardless of throttle (use for phase transitions).
    pub fn emit_force(&mut self, current_path: &str, percent_complete: f64) {
        self.emit_now(current_path, percent_complete);
    }

    fn emit_now(&mut self, current_path: &str, percent_complete: f64) {
        // Never emit a value lower than the previous high-water mark
        if percent_complete > self.high_water {
            self.high_water = percent_complete;
        }
        let progress = SmartScanProgress {
            current_path: current_path.to_string(),
            percent_complete: self.high_water,
        };
        let _ = self.window.emit(&self.event_name, &progress);
        self.last_emit = Instant::now();
    }
}
