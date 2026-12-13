// Type definitions for TidyFox

export interface DiskInfo {
  name: string;
  mount_point: string;
  total_space: number;
  available_space: number;
  used_space: number;
  usage_percent: number;
}

export interface CategoryBreakdown {
  name: string;
  size: number;
  file_count: number;
  color: string;
  icon: string;
  path: string;
}

export interface DirectoryInfo {
  path: string;
  name: string;
  size: number;
  file_count: number;
  is_dir: boolean;
  children: DirectoryInfo[];
}

export interface DiskAnalysis {
  disk_info: DiskInfo;
  categories: CategoryBreakdown[];
  top_directories: DirectoryInfo[];
}

export interface JunkItem {
  path: string;
  name: string;
  size: number;
  file_count: number;  // Number of files (1 for single files, count for directories)
  is_directory: boolean;
  item_type: string;
}

export interface JunkCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  size: number;
  file_count: number;
  items: JunkItem[];
  safe_to_delete: boolean;  // If false, user should review before deleting
}

export interface JunkScanResult {
  categories: JunkCategory[];
  total_size: number;
  total_files: number;
}

export interface DeleteResult {
  deleted_count: number;
  deleted_size: number;
  failed: string[];
}

export type SectionCleanupStatus = "idle" | "cleaning" | "done";

export interface SectionCleanupState {
  junk: { status: SectionCleanupStatus; result: DeleteResult | null };
  duplicates: { status: SectionCleanupStatus; result: DeleteResult | null };
  "large-files": { status: SectionCleanupStatus; result: DeleteResult | null };
}

export interface LargeFile {
  path: string;
  name: string;
  size: number;
  size_formatted: string;
  last_accessed: string;
  created: string;
  file_type: string;
  icon: string;
}

export interface LargeFilesResult {
  files: LargeFile[];
  total_size: number;
  total_count: number;
}

export interface DuplicateFile {
  path: string;
  name: string;
  size: number;
  size_formatted: string;
  modified: string;
  modified_timestamp: number;
  created: string;
  last_accessed: string;
  /** Inode change time — reliable for distinguishing originals from copies on macOS */
  date_added: string;
  date_added_timestamp: number;
  icon: string;
}

export interface DuplicateGroup {
  id: string;
  hash: string;
  size: number;
  size_formatted: string;
  file_count: number;
  wasted_space: number;
  wasted_space_formatted: string;
  files: DuplicateFile[];
  preview_name: string;
  demo_preview_image?: string;
}

export interface DuplicateScanResult {
  groups: DuplicateGroup[];
  total_duplicates: number;
  total_wasted_space: number;
  total_groups: number;
}

export interface TreemapNode {
  name: string;
  path: string;
  size: number;
  size_formatted: string;
  is_dir: boolean;
  category: string;
  children?: TreemapNode[];
  /** Total files contained recursively (1 for a file node) */
  total_files: number;
  /** Total folders contained recursively including self (0 for a file node) */
  total_folders: number;
}

export const CATEGORY_COLORS: Record<string, string> = {
  applications: "#3B7DD8",
  documents:    "#2DA66E",
  downloads:    "#D4842E",
  desktop:      "#8B5CC6",
  pictures:     "#D4548A",
  movies:       "#B8962E",
  music:        "#2CA4B4",
  library:      "#5558D4",
  cache:        "#5E7F99",
  small_items:  "#3E5568",
  other:        "#5E7F99",
};

export interface FileInfo {
  name: string;
  path: string;
  size: number;
  size_formatted: string;
  is_dir: boolean;
  file_type: string;
  modified: string | null;
  created: string | null;
  last_accessed: string | null;
  item_count: number | null;
}

export interface DiskExplorerResult {
  root: TreemapNode;
  total_size: number;
  total_files: number;
  total_folders: number;
}

export interface DiskVolume {
  name: string;
  path: string;
  total_space: number;
  available_space: number;
  is_home: boolean;
}

export interface ScanProgress {
  current_folder: string;
  current_file: string | null;
  folders_scanned: number;
  files_scanned: number;
  bytes_scanned: number;
  percent_complete: number;
  estimated_seconds_remaining: number | null;
}

export type SizeUnit = "B" | "KB" | "MB" | "GB";

export type Theme = "dark";

export interface SizeWithUnit {
  value: number;
  unit: SizeUnit;
}

export interface AppSettings {
  diskExplorer: {
    minFileSize: SizeWithUnit;
    maxDepth: number;
    showDebugPanel?: boolean;
  };
  largeFiles: {
    minSize: SizeWithUnit;
  };
  duplicates: {
    minSize: SizeWithUnit;
  };
  general: {
    devModeEnabled: boolean;
    demoModeEnabled: boolean;
    cacheEnabled: boolean; // Whether to cache scan results for faster reloads
    theme: Theme;
    debugLogging: boolean; // Whether to enable verbose debug logging
  };
}

export type TaskType = "disk-explorer" | "scan-everything" | null;

export interface SmartScanProgress {
  current_path: string;
  percent_complete: number;
}

export interface ScanEverythingState {
  phase: "idle" | "scanning" | "complete";
  junkResult: JunkScanResult | null;
  largeFilesResult: LargeFilesResult | null;
  duplicatesResult: DuplicateScanResult | null;
  activeDetailView: "summary" | "junk" | "large-files" | "duplicates";
  reviewedSections: string[];
  // Selection state for each section (tracked during review)
  selectedJunkCategories: string[];
  selectedJunkItems: string[];
  selectedDuplicates: string[];
  selectedLargeFiles: string[];
  // Progress tracking during scanning
  junkProgress: SmartScanProgress | null;
  duplicatesProgress: SmartScanProgress | null;
  largeFilesProgress: SmartScanProgress | null;
}
