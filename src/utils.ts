// Utility functions for TidyFox

import type { SizeWithUnit, SizeUnit, AppSettings, TreemapNode, DiskExplorerResult } from "./types";
import { DEFAULT_SETTINGS } from "./constants";

/**
 * Format bytes into a human-readable string
 */
export function formatBytes(bytes: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let unitIndex = 0;
  let size = bytes;

  while (size >= 1000 && unitIndex < units.length - 1) {
    size /= 1000;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

/**
 * Convert size with unit to MB - always returns a valid number
 */
export function sizeToMB(size: SizeWithUnit | undefined | null): number {
  if (!size || typeof size.value !== 'number' || !size.unit) {
    return DEFAULT_SETTINGS.diskExplorer.minFileSize.value;
  }
  switch (size.unit) {
    case "B": return size.value / (1024 * 1024);
    case "KB": return size.value / 1024;
    case "MB": return size.value;
    case "GB": return size.value * 1024;
    default: return size.value;
  }
}

/**
 * Convert size with unit to KB - always returns a valid number
 */
export function sizeToKB(size: SizeWithUnit | undefined | null): number {
  if (!size || typeof size.value !== 'number' || !size.unit) {
    return 1024; // Safe default: 1 MB = 1024 KB
  }
  switch (size.unit) {
    case "B": return size.value / 1024;
    case "KB": return size.value;
    case "MB": return size.value * 1024;
    case "GB": return size.value * 1024 * 1024;
    default: return size.value;
  }
}

/**
 * Format size with unit for display - always returns a valid string
 */
export function formatSizeWithUnit(size: SizeWithUnit | undefined | null): string {
  if (!size || typeof size.value !== 'number' || !size.unit) {
    return `${DEFAULT_SETTINGS.largeFiles.minSize.value} ${DEFAULT_SETTINGS.largeFiles.minSize.unit}`;
  }
  return `${size.value} ${size.unit}`;
}

/**
 * Safely get a SizeWithUnit, returning default if invalid
 */
export function getSafeSize(size: unknown, defaultSize: SizeWithUnit): SizeWithUnit {
  if (size && typeof size === 'object' && 'value' in size && 'unit' in size) {
    const s = size as Record<string, unknown>;
    if (typeof s.value === 'number' && typeof s.unit === 'string' && ['B', 'KB', 'MB', 'GB'].includes(s.unit)) {
      return { value: s.value, unit: s.unit as SizeUnit };
    }
  }
  return defaultSize;
}

/**
 * Migrate old settings format to new format - always returns valid settings, never throws
 */
export function migrateSettings(saved: unknown): AppSettings {
  try {
    if (!saved || typeof saved !== 'object') {
      return DEFAULT_SETTINGS;
    }
    
    const s = saved as Record<string, unknown>;
    const result: AppSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    
    // Migrate diskExplorer
    if (s.diskExplorer && typeof s.diskExplorer === 'object') {
      const de = s.diskExplorer as Record<string, unknown>;
      if ('minFileSizeMB' in de && typeof de.minFileSizeMB === 'number') {
        result.diskExplorer.minFileSize = { value: de.minFileSizeMB, unit: "MB" };
      } else if ('minFileSize' in de) {
        result.diskExplorer.minFileSize = getSafeSize(de.minFileSize, DEFAULT_SETTINGS.diskExplorer.minFileSize);
      }
      if ('maxDepth' in de && typeof de.maxDepth === 'number') {
        result.diskExplorer.maxDepth = de.maxDepth;
      }
    }
    
    // Migrate largeFiles
    if (s.largeFiles && typeof s.largeFiles === 'object') {
      const lf = s.largeFiles as Record<string, unknown>;
      if ('minSizeMB' in lf && typeof lf.minSizeMB === 'number') {
        result.largeFiles.minSize = { value: lf.minSizeMB, unit: "MB" };
      } else if ('minSize' in lf) {
        result.largeFiles.minSize = getSafeSize(lf.minSize, DEFAULT_SETTINGS.largeFiles.minSize);
      }
    }
    
    // Migrate duplicates
    if (s.duplicates && typeof s.duplicates === 'object') {
      const dup = s.duplicates as Record<string, unknown>;
      if ('minSizeKB' in dup && typeof dup.minSizeKB === 'number') {
        result.duplicates.minSize = { value: dup.minSizeKB, unit: "KB" };
      } else if ('minSize' in dup) {
        result.duplicates.minSize = getSafeSize(dup.minSize, DEFAULT_SETTINGS.duplicates.minSize);
      }
    }
    
    // Migrate general
    if (s.general && typeof s.general === 'object') {
      const gen = s.general as Record<string, unknown>;
      if ('devModeEnabled' in gen && typeof gen.devModeEnabled === 'boolean') {
        result.general.devModeEnabled = gen.devModeEnabled;
      }
      if ('demoModeEnabled' in gen && typeof gen.demoModeEnabled === 'boolean') {
        result.general.demoModeEnabled = gen.demoModeEnabled;
      }
      if ('theme' in gen) {
        result.general.theme = 'dark';
      }
      if ('debugLogging' in gen && typeof gen.debugLogging === 'boolean') {
        result.general.debugLogging = gen.debugLogging;
      }
      if ('cacheEnabled' in gen && typeof gen.cacheEnabled === 'boolean') {
        result.general.cacheEnabled = gen.cacheEnabled;
      }
    }
    
    return result;
  } catch (e) {
    console.error('Failed to migrate settings, using defaults:', e);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Truncate long text for tooltip display, keeping start and end visible.
 */
export function truncateForTooltip(text: string, maxLength: number = 80): string {
  if (text.length <= maxLength) return text;
  const ellipsis = "\u2026";
  const startLength = Math.floor((maxLength - ellipsis.length) * 0.3);
  const endLength = maxLength - ellipsis.length - startLength;
  return text.slice(0, startLength) + ellipsis + text.slice(-endLength);
}

/**
 * Protected system paths that should NEVER be deleted.
 * This is a frontend safety layer - the backend has the same protection.
 */
const PROTECTED_PATHS = new Set([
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
]);

/**
 * Check if a path is protected and should not be deleted
 */
export function isProtectedPath(path: string): boolean {
  // Normalize path (remove trailing slashes, but preserve root "/")
  let normalized = path.replace(/\/+$/, '');
  if (normalized === '' || normalized === '//') {
    normalized = '/';
  }
  
  // Check if path exactly matches a protected path
  if (PROTECTED_PATHS.has(normalized)) {
    return true;
  }
  
  // Check if path is a user home directory (direct child of /Users)
  // e.g., /Users/john should be protected, but /Users/john/Downloads is OK
  if (normalized.startsWith("/Users/")) {
    const parts = normalized.split('/').filter(Boolean);
    // ["Users", "username"] = 2 parts means it's a home directory
    if (parts.length === 2) {
      return true;
    }
  }
  
  return false;
}

/**
 * Important user folders that should never be marked for permanent deletion.
 * These are top-level folders in the user's home directory that contain
 * irreplaceable personal data.
 */
const IMPORTANT_FOLDER_NAMES = new Set([
  "Downloads", "Documents", "Desktop", "Pictures", "Movies", "Music", "Library",
]);

/**
 * Check if a path is an important user folder (e.g. /Users/<name>/Downloads).
 * These folders should not be marked for permanent deletion.
 */
export function isImportantUserFolder(path: string): boolean {
  const normalized = path.replace(/\/+$/, "");
  if (!normalized.startsWith("/Users/")) return false;
  const parts = normalized.split("/").filter(Boolean);
  // ["Users", "username", "FolderName"] = 3 parts
  return parts.length === 3 && IMPORTANT_FOLDER_NAMES.has(parts[2]);
}

/**
 * Filter out protected paths from a list of paths to delete.
 * Logs a warning for any protected paths that were filtered out.
 */
export function filterProtectedPaths(paths: string[]): string[] {
  const filtered: string[] = [];
  const blocked: string[] = [];
  
  for (const path of paths) {
    if (isProtectedPath(path)) {
      blocked.push(path);
    } else {
      filtered.push(path);
    }
  }
  
  if (blocked.length > 0) {
    console.warn('[SECURITY] Blocked deletion of protected paths:', blocked);
  }
  
  return filtered;
}

/**
 * Remove deleted paths from a DiskExplorerResult tree and recalculate sizes.
 * Returns a new result with the deleted nodes removed.
 */
export function pruneDeletedPaths(
  result: DiskExplorerResult,
  deletedPaths: Set<string>,
): DiskExplorerResult {
  function pruneNode(node: TreemapNode): TreemapNode | null {
    if (deletedPaths.has(node.path)) {
      return null;
    }

    if (!node.children) {
      return node;
    }

    const newChildren: TreemapNode[] = [];
    for (const child of node.children) {
      const pruned = pruneNode(child);
      if (pruned) newChildren.push(pruned);
    }

    const newSize = newChildren.reduce((sum, c) => sum + c.size, 0);
    if (newSize === 0) return null;

    const newTotalFiles = newChildren.reduce((sum, c) => sum + c.total_files, 0);
    const newTotalFolders = newChildren.reduce((sum, c) => sum + c.total_folders, 0);

    return {
      ...node,
      children: newChildren.length > 0 ? newChildren : undefined,
      size: newSize,
      size_formatted: formatBytes(newSize),
      total_files: newTotalFiles,
      total_folders: newTotalFolders + 1, // +1 for self
    };
  }

  const newRoot = pruneNode(result.root);
  if (!newRoot) {
    return {
      root: { ...result.root, children: undefined, size: 0, size_formatted: "0 B", total_files: 0, total_folders: 1 },
      total_size: 0,
      total_files: 0,
      total_folders: 1,
    };
  }

  return {
    root: newRoot,
    total_size: newRoot.size,
    total_files: newRoot.total_files,
    total_folders: newRoot.total_folders,
  };
}
