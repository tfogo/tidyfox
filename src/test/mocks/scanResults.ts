/**
 * Test Fixtures for Scan Results
 * 
 * Provides controlled, predictable test data for unit and integration tests.
 * These fixtures are smaller and more focused than the demo data.
 */

import type {
  JunkScanResult,
  JunkCategory,
  JunkItem,
  LargeFilesResult,
  LargeFile,
  DuplicateScanResult,
  DuplicateGroup,
  DuplicateFile,
  DiskExplorerResult,
  TreemapNode,
} from '../../types';

// ============================================
// JUNK SCAN FIXTURES
// ============================================

export function createMockJunkItem(overrides: Partial<JunkItem> = {}): JunkItem {
  return {
    name: 'test-cache-item',
    path: '/Users/test/Library/Caches/test-item',
    size: 1000000, // 1MB
    file_count: 10,
    is_directory: true,
    item_type: 'user_cache',
    ...overrides,
  };
}

export function createMockJunkCategory(overrides: Partial<JunkCategory> = {}): JunkCategory {
  const items = overrides.items || [createMockJunkItem()];
  const size = items.reduce((sum, item) => sum + item.size, 0);
  const fileCount = items.reduce((sum, item) => sum + item.file_count, 0);
  
  return {
    id: 'test_category',
    name: 'Test Category',
    description: 'A test junk category',
    icon: '🗑️',
    size,
    file_count: fileCount,
    items,
    safe_to_delete: true,
    ...overrides,
  };
}

/**
 * Creates a mock junk scan result with predictable data
 * Includes both safe and unsafe categories for testing
 */
export function createMockJunkScanResult(): JunkScanResult {
  const categories: JunkCategory[] = [
    // Safe category with multiple items
    createMockJunkCategory({
      id: 'user_cache',
      name: 'User Cache Files',
      description: 'Safe to delete cache files',
      safe_to_delete: true,
      items: [
        createMockJunkItem({
          name: 'com.spotify.client',
          path: '/Users/test/Library/Caches/com.spotify.client',
          size: 500000000, // 500MB
          file_count: 1000,
        }),
        createMockJunkItem({
          name: 'com.google.Chrome',
          path: '/Users/test/Library/Caches/com.google.Chrome',
          size: 300000000, // 300MB
          file_count: 500,
        }),
        createMockJunkItem({
          name: 'com.apple.Safari',
          path: '/Users/test/Library/Caches/com.apple.Safari',
          size: 200000000, // 200MB
          file_count: 300,
        }),
      ],
    }),
    // Another safe category
    createMockJunkCategory({
      id: 'xcode_derived',
      name: 'Xcode Developer Data',
      description: 'Build artifacts from Xcode',
      safe_to_delete: true,
      items: [
        createMockJunkItem({
          name: 'MyApp-abc123',
          path: '/Users/test/Library/Developer/Xcode/DerivedData/MyApp-abc123',
          size: 800000000, // 800MB
          file_count: 2000,
          item_type: 'xcode_derived',
        }),
      ],
    }),
    // Unsafe category - requires user review
    createMockJunkCategory({
      id: 'ios_backups',
      name: 'iOS Device Backups',
      description: 'iPhone and iPad backups - review before deleting',
      safe_to_delete: false,
      items: [
        createMockJunkItem({
          name: 'iPhone 12 Backup',
          path: '/Users/test/Library/Application Support/MobileSync/Backup/abc123',
          size: 5000000000, // 5GB
          file_count: 10000,
          item_type: 'ios_backups',
        }),
      ],
    }),
    // Empty category
    createMockJunkCategory({
      id: 'empty_category',
      name: 'Empty Category',
      description: 'No items found',
      safe_to_delete: true,
      items: [],
    }),
  ];
  
  const total_size = categories.reduce((sum, cat) => sum + cat.size, 0);
  const total_files = categories.reduce((sum, cat) => sum + cat.file_count, 0);
  
  return {
    categories,
    total_size,
    total_files,
  };
}

// ============================================
// LARGE FILES FIXTURES
// ============================================

export function createMockLargeFile(overrides: Partial<LargeFile> = {}): LargeFile {
  return {
    path: '/Users/test/Downloads/large-file.dmg',
    name: 'large-file.dmg',
    size: 1000000000, // 1GB
    size_formatted: '1.00 GB',
    last_accessed: '2024-01-15',
    created: '2024-01-10',
    file_type: 'Disk Image',
    icon: '💿',
    ...overrides,
  };
}

export function createMockLargeFilesResult(): LargeFilesResult {
  const files: LargeFile[] = [
    createMockLargeFile({
      path: '/Users/test/Downloads/Xcode_15.dmg',
      name: 'Xcode_15.dmg',
      size: 12500000000, // 12.5GB
      size_formatted: '12.50 GB',
    }),
    createMockLargeFile({
      path: '/Users/test/Movies/vacation.mov',
      name: 'vacation.mov',
      size: 4200000000, // 4.2GB
      size_formatted: '4.20 GB',
      file_type: 'Video',
      icon: '🎬',
    }),
    createMockLargeFile({
      path: '/Users/test/Downloads/backup.zip',
      name: 'backup.zip',
      size: 1800000000, // 1.8GB
      size_formatted: '1.80 GB',
      file_type: 'Archive',
      icon: '📦',
    }),
    createMockLargeFile({
      path: '/Users/test/Documents/project.psd',
      name: 'project.psd',
      size: 500000000, // 500MB
      size_formatted: '500.00 MB',
      file_type: 'Design File',
      icon: '🎨',
    }),
  ];
  
  const total_size = files.reduce((sum, f) => sum + f.size, 0);
  
  return {
    files,
    total_size,
    total_count: files.length,
  };
}

// ============================================
// DUPLICATES FIXTURES
// ============================================

export function createMockDuplicateFile(overrides: Partial<DuplicateFile> = {}): DuplicateFile {
  const dateAddedTs = overrides.date_added_timestamp ?? Date.now() - 86400000;
  return {
    path: '/Users/test/Downloads/file.jpg',
    name: 'file.jpg',
    size: 5000000, // 5MB
    size_formatted: '5.00 MB',
    modified: '2024-01-15',
    modified_timestamp: Date.now() - 86400000, // Yesterday
    created: '2024-01-10',
    last_accessed: '2024-01-16',
    date_added: new Date(dateAddedTs).toISOString().slice(0, 10),
    date_added_timestamp: dateAddedTs,
    icon: '/icons/file.png',
    ...overrides,
  };
}

export function createMockDuplicateGroup(overrides: Partial<DuplicateGroup> = {}): DuplicateGroup {
  const files = overrides.files || [
    createMockDuplicateFile({
      name: 'photo.jpg',
      path: '/Users/test/Pictures/photo.jpg',
      modified_timestamp: Date.now(),
      date_added_timestamp: Date.now() - 86400000 * 60, // Original (oldest on disk)
    }),
    createMockDuplicateFile({
      name: 'photo (1).jpg',
      path: '/Users/test/Downloads/photo (1).jpg',
      modified_timestamp: Date.now() - 86400000 * 30,
      date_added_timestamp: Date.now() - 86400000 * 30, // Copy
    }),
    createMockDuplicateFile({
      name: 'IMG_1234.jpg',
      path: '/Users/test/Desktop/IMG_1234.jpg',
      modified_timestamp: Date.now() - 86400000 * 60,
      date_added_timestamp: Date.now(), // Most recent copy
    }),
  ];
  
  const size = files[0]?.size || 5000000;
  const wastedSpace = size * (files.length - 1);
  
  return {
    id: 'group-1',
    hash: 'abc123def456',
    size,
    size_formatted: '5.00 MB',
    file_count: files.length,
    wasted_space: wastedSpace,
    wasted_space_formatted: `${(wastedSpace / 1000000).toFixed(2)} MB`,
    preview_name: files[0]?.name || 'file.jpg',
    files,
    ...overrides,
  };
}

export function createMockDuplicateScanResult(): DuplicateScanResult {
  const groups: DuplicateGroup[] = [
    // Group 1: 3 duplicates (photos)
    createMockDuplicateGroup({
      id: 'group-photos',
      files: [
        createMockDuplicateFile({
          name: 'vacation-photo.jpg',
          path: '/Users/test/Pictures/vacation-photo.jpg',
          size: 8500000,
          modified_timestamp: Date.now(),
          date_added_timestamp: Date.now() - 86400000 * 60, // Original
        }),
        createMockDuplicateFile({
          name: 'vacation-photo (1).jpg',
          path: '/Users/test/Downloads/vacation-photo (1).jpg',
          size: 8500000,
          modified_timestamp: Date.now() - 86400000 * 30,
          date_added_timestamp: Date.now() - 86400000 * 30, // Copy
        }),
        createMockDuplicateFile({
          name: 'IMG_5678.jpg',
          path: '/Users/test/Desktop/IMG_5678.jpg',
          size: 8500000,
          modified_timestamp: Date.now() - 86400000 * 60,
          date_added_timestamp: Date.now(), // Most recent copy
        }),
      ],
    }),
    // Group 2: 2 duplicates (documents)
    createMockDuplicateGroup({
      id: 'group-docs',
      files: [
        createMockDuplicateFile({
          name: 'report.pdf',
          path: '/Users/test/Documents/report.pdf',
          size: 2500000,
          modified_timestamp: Date.now(),
          date_added_timestamp: Date.now() - 86400000 * 10, // Original
        }),
        createMockDuplicateFile({
          name: 'report-backup.pdf',
          path: '/Users/test/Downloads/report-backup.pdf',
          size: 2500000,
          modified_timestamp: Date.now() - 86400000 * 10,
          date_added_timestamp: Date.now(), // Copy
        }),
      ],
    }),
    // Group 3: 4 duplicates (presentations)
    createMockDuplicateGroup({
      id: 'group-presentations',
      files: [
        createMockDuplicateFile({
          name: 'presentation.pptx',
          path: '/Users/test/Documents/presentation.pptx',
          size: 45000000,
          modified_timestamp: Date.now(),
          date_added_timestamp: Date.now() - 86400000 * 30, // Original
        }),
        createMockDuplicateFile({
          name: 'presentation-v2.pptx',
          path: '/Users/test/Documents/Work/presentation-v2.pptx',
          size: 45000000,
          modified_timestamp: Date.now() - 86400000 * 5,
          date_added_timestamp: Date.now() - 86400000 * 15, // Copy
        }),
        createMockDuplicateFile({
          name: 'Q4-Review.pptx',
          path: '/Users/test/Desktop/Q4-Review.pptx',
          size: 45000000,
          modified_timestamp: Date.now() - 86400000 * 15,
          date_added_timestamp: Date.now() - 86400000 * 5, // Copy
        }),
        createMockDuplicateFile({
          name: 'presentation-old.pptx',
          path: '/Users/test/Downloads/presentation-old.pptx',
          size: 45000000,
          modified_timestamp: Date.now() - 86400000 * 30,
          date_added_timestamp: Date.now(), // Most recent copy
        }),
      ],
    }),
  ];
  
  // Recalculate group metadata
  for (const group of groups) {
    group.size = group.files[0]?.size || 0;
    group.file_count = group.files.length;
    group.wasted_space = group.size * (group.files.length - 1);
    group.wasted_space_formatted = `${(group.wasted_space / 1000000).toFixed(2)} MB`;
    group.preview_name = group.files[0]?.name || 'file';
  }
  
  const total_duplicates = groups.reduce((sum, g) => sum + g.file_count, 0);
  const total_wasted_space = groups.reduce((sum, g) => sum + g.wasted_space, 0);
  
  return {
    groups,
    total_duplicates,
    total_wasted_space,
    total_groups: groups.length,
  };
}

// ============================================
// DISK EXPLORER FIXTURES
// ============================================

export function createMockTreemapNode(overrides: Partial<TreemapNode> = {}): TreemapNode {
  return {
    name: 'test-folder',
    path: '/Users/test/Documents',
    size: 1000000000,
    size_formatted: '1.00 GB',
    is_dir: true,
    color: '#10B981',
    children: [],
    ...overrides,
  };
}

export function createMockDiskExplorerResult(): DiskExplorerResult {
  const root = createMockTreemapNode({
    name: 'Home',
    path: '/Users/test',
    size: 50000000000, // 50GB
    children: [
      createMockTreemapNode({
        name: 'Documents',
        path: '/Users/test/Documents',
        size: 15000000000,
        color: '#10B981',
      }),
      createMockTreemapNode({
        name: 'Downloads',
        path: '/Users/test/Downloads',
        size: 10000000000,
        color: '#F59E0B',
      }),
      createMockTreemapNode({
        name: 'Pictures',
        path: '/Users/test/Pictures',
        size: 12000000000,
        color: '#EC4899',
      }),
    ],
  });
  
  return {
    root,
    total_size: 50000000000,
    total_files: 5000,
    total_folders: 500,
  };
}

// ============================================
// HELPER FUNCTIONS FOR TESTS
// ============================================

/**
 * Get all paths from a junk scan result that would be selected
 * when a category is selected
 */
export function getPathsForCategory(
  result: JunkScanResult,
  categoryId: string
): string[] {
  const category = result.categories.find(c => c.id === categoryId);
  if (!category) return [];
  return category.items.map(item => item.path);
}

/**
 * Get all paths that should be deleted given selected categories and items
 * This mirrors the logic in App.tsx
 */
export function collectPathsToDelete(
  result: JunkScanResult,
  selectedCategories: Set<string>,
  selectedItems: Set<string>
): string[] {
  const paths: string[] = [];
  
  // Add items from selected categories
  result.categories.forEach(category => {
    if (selectedCategories.has(category.id)) {
      category.items.forEach(item => {
        if (!paths.includes(item.path)) {
          paths.push(item.path);
        }
      });
    }
  });
  
  // Add individually selected items
  selectedItems.forEach(path => {
    if (!paths.includes(path)) {
      paths.push(path);
    }
  });
  
  return paths;
}
