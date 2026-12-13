/**
 * Unit Tests for Utility Functions
 */

import { describe, it, expect, vi } from 'vitest';
import {
  formatBytes,
  sizeToMB,
  sizeToKB,
  formatSizeWithUnit,
  getSafeSize,
  migrateSettings,
  isProtectedPath,
  filterProtectedPaths,
  isImportantUserFolder,
  pruneDeletedPaths,
} from './utils';
import { DEFAULT_SETTINGS } from './constants';
import type { SizeWithUnit, TreemapNode, DiskExplorerResult } from './types';

describe('formatBytes', () => {
  it('formats 0 bytes correctly', () => {
    expect(formatBytes(0)).toBe('0 B');
  });

  it('formats bytes correctly', () => {
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(999)).toBe('999 B');
  });

  it('formats kilobytes correctly', () => {
    expect(formatBytes(1000)).toBe('1.0 KB');
    expect(formatBytes(1500)).toBe('1.5 KB');
    expect(formatBytes(999999)).toBe('1000.0 KB');
  });

  it('formats megabytes correctly', () => {
    expect(formatBytes(1000000)).toBe('1.0 MB');
    expect(formatBytes(1500000)).toBe('1.5 MB');
    expect(formatBytes(500000000)).toBe('500.0 MB');
  });

  it('formats gigabytes correctly', () => {
    expect(formatBytes(1000000000)).toBe('1.0 GB');
    expect(formatBytes(1500000000)).toBe('1.5 GB');
    expect(formatBytes(85000000000)).toBe('85.0 GB');
  });

  it('formats terabytes correctly', () => {
    expect(formatBytes(1000000000000)).toBe('1.0 TB');
    expect(formatBytes(2500000000000)).toBe('2.5 TB');
  });

  it('handles edge case: very large numbers', () => {
    // Should cap at TB
    expect(formatBytes(1000000000000000)).toBe('1000.0 TB');
  });

  it('handles edge case: negative numbers', () => {
    // Negative doesn't make sense for file sizes, but shouldn't crash
    expect(formatBytes(-100)).toBe('-100 B');
  });
});

describe('sizeToMB', () => {
  it('converts bytes to MB', () => {
    const size: SizeWithUnit = { value: 1048576, unit: 'B' }; // 1 MB in bytes
    expect(sizeToMB(size)).toBeCloseTo(1, 5);
  });

  it('converts KB to MB', () => {
    const size: SizeWithUnit = { value: 1024, unit: 'KB' };
    expect(sizeToMB(size)).toBe(1);
  });

  it('keeps MB as MB', () => {
    const size: SizeWithUnit = { value: 100, unit: 'MB' };
    expect(sizeToMB(size)).toBe(100);
  });

  it('converts GB to MB', () => {
    const size: SizeWithUnit = { value: 1, unit: 'GB' };
    expect(sizeToMB(size)).toBe(1024);
  });

  it('handles undefined input', () => {
    expect(sizeToMB(undefined)).toBe(DEFAULT_SETTINGS.diskExplorer.minFileSize.value);
  });

  it('handles null input', () => {
    expect(sizeToMB(null)).toBe(DEFAULT_SETTINGS.diskExplorer.minFileSize.value);
  });

  it('handles invalid value', () => {
    const invalid = { value: 'not a number', unit: 'MB' } as unknown as SizeWithUnit;
    expect(sizeToMB(invalid)).toBe(DEFAULT_SETTINGS.diskExplorer.minFileSize.value);
  });
});

describe('sizeToKB', () => {
  it('converts bytes to KB', () => {
    const size: SizeWithUnit = { value: 1024, unit: 'B' };
    expect(sizeToKB(size)).toBe(1);
  });

  it('keeps KB as KB', () => {
    const size: SizeWithUnit = { value: 100, unit: 'KB' };
    expect(sizeToKB(size)).toBe(100);
  });

  it('converts MB to KB', () => {
    const size: SizeWithUnit = { value: 1, unit: 'MB' };
    expect(sizeToKB(size)).toBe(1024);
  });

  it('converts GB to KB', () => {
    const size: SizeWithUnit = { value: 1, unit: 'GB' };
    expect(sizeToKB(size)).toBe(1048576);
  });

  it('handles undefined input', () => {
    expect(sizeToKB(undefined)).toBe(1024); // Default 1MB in KB
  });

  it('handles null input', () => {
    expect(sizeToKB(null)).toBe(1024);
  });
});

describe('formatSizeWithUnit', () => {
  it('formats valid size', () => {
    const size: SizeWithUnit = { value: 100, unit: 'MB' };
    expect(formatSizeWithUnit(size)).toBe('100 MB');
  });

  it('formats different units', () => {
    expect(formatSizeWithUnit({ value: 512, unit: 'KB' })).toBe('512 KB');
    expect(formatSizeWithUnit({ value: 2, unit: 'GB' })).toBe('2 GB');
    expect(formatSizeWithUnit({ value: 1024, unit: 'B' })).toBe('1024 B');
  });

  it('handles undefined', () => {
    const result = formatSizeWithUnit(undefined);
    expect(result).toBe(`${DEFAULT_SETTINGS.largeFiles.minSize.value} ${DEFAULT_SETTINGS.largeFiles.minSize.unit}`);
  });

  it('handles null', () => {
    const result = formatSizeWithUnit(null);
    expect(result).toBe(`${DEFAULT_SETTINGS.largeFiles.minSize.value} ${DEFAULT_SETTINGS.largeFiles.minSize.unit}`);
  });
});

describe('getSafeSize', () => {
  const defaultSize: SizeWithUnit = { value: 10, unit: 'MB' };

  it('returns valid size when given valid input', () => {
    const input: SizeWithUnit = { value: 100, unit: 'GB' };
    expect(getSafeSize(input, defaultSize)).toEqual(input);
  });

  it('returns default for invalid value type', () => {
    const input = { value: 'not a number', unit: 'MB' };
    expect(getSafeSize(input, defaultSize)).toEqual(defaultSize);
  });

  it('returns default for invalid unit', () => {
    const input = { value: 100, unit: 'TB' }; // TB is not in allowed units
    expect(getSafeSize(input, defaultSize)).toEqual(defaultSize);
  });

  it('returns default for null', () => {
    expect(getSafeSize(null, defaultSize)).toEqual(defaultSize);
  });

  it('returns default for undefined', () => {
    expect(getSafeSize(undefined, defaultSize)).toEqual(defaultSize);
  });

  it('returns default for non-object', () => {
    expect(getSafeSize('string', defaultSize)).toEqual(defaultSize);
    expect(getSafeSize(123, defaultSize)).toEqual(defaultSize);
  });

  it('returns default for object missing properties', () => {
    expect(getSafeSize({ value: 100 }, defaultSize)).toEqual(defaultSize);
    expect(getSafeSize({ unit: 'MB' }, defaultSize)).toEqual(defaultSize);
    expect(getSafeSize({}, defaultSize)).toEqual(defaultSize);
  });

  it('accepts all valid units', () => {
    expect(getSafeSize({ value: 1, unit: 'B' }, defaultSize)).toEqual({ value: 1, unit: 'B' });
    expect(getSafeSize({ value: 1, unit: 'KB' }, defaultSize)).toEqual({ value: 1, unit: 'KB' });
    expect(getSafeSize({ value: 1, unit: 'MB' }, defaultSize)).toEqual({ value: 1, unit: 'MB' });
    expect(getSafeSize({ value: 1, unit: 'GB' }, defaultSize)).toEqual({ value: 1, unit: 'GB' });
  });
});

describe('migrateSettings', () => {
  it('returns default settings for null input', () => {
    expect(migrateSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('returns default settings for undefined input', () => {
    expect(migrateSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it('returns default settings for non-object input', () => {
    expect(migrateSettings('string')).toEqual(DEFAULT_SETTINGS);
    expect(migrateSettings(123)).toEqual(DEFAULT_SETTINGS);
  });

  it('migrates old minFileSizeMB format', () => {
    const oldFormat = {
      diskExplorer: { minFileSizeMB: 50 },
    };
    const result = migrateSettings(oldFormat);
    expect(result.diskExplorer.minFileSize).toEqual({ value: 50, unit: 'MB' });
  });

  it('migrates old minSizeMB format for largeFiles', () => {
    const oldFormat = {
      largeFiles: { minSizeMB: 200 },
    };
    const result = migrateSettings(oldFormat);
    expect(result.largeFiles.minSize).toEqual({ value: 200, unit: 'MB' });
  });

  it('migrates old minSizeKB format for duplicates', () => {
    const oldFormat = {
      duplicates: { minSizeKB: 512 },
    };
    const result = migrateSettings(oldFormat);
    expect(result.duplicates.minSize).toEqual({ value: 512, unit: 'KB' });
  });

  it('preserves new format settings', () => {
    const newFormat = {
      diskExplorer: { minFileSize: { value: 100, unit: 'GB' } },
      largeFiles: { minSize: { value: 500, unit: 'MB' } },
      duplicates: { minSize: { value: 1, unit: 'MB' } },
    };
    const result = migrateSettings(newFormat);
    expect(result.diskExplorer.minFileSize).toEqual({ value: 100, unit: 'GB' });
    expect(result.largeFiles.minSize).toEqual({ value: 500, unit: 'MB' });
    expect(result.duplicates.minSize).toEqual({ value: 1, unit: 'MB' });
  });

  it('migrates devModeEnabled setting', () => {
    const settings = {
      general: { devModeEnabled: true },
    };
    const result = migrateSettings(settings);
    expect(result.general.devModeEnabled).toBe(true);
  });

  it('drops unknown keys and keeps other general settings', () => {
    const result = migrateSettings({
      general: { unknownSetting: true, cacheEnabled: false },
    });
    expect(result.general.cacheEnabled).toBe(false);
    expect(result.general).not.toHaveProperty('unknownSetting');
  });

  it('returns defaults for invalid nested objects', () => {
    const invalid = {
      diskExplorer: 'not an object',
      largeFiles: null,
    };
    const result = migrateSettings(invalid);
    expect(result.diskExplorer).toEqual(DEFAULT_SETTINGS.diskExplorer);
    expect(result.largeFiles).toEqual(DEFAULT_SETTINGS.largeFiles);
  });
});

describe('isProtectedPath', () => {
  it('identifies root as protected', () => {
    expect(isProtectedPath('/')).toBe(true);
  });

  it('identifies system directories as protected', () => {
    expect(isProtectedPath('/System')).toBe(true);
    expect(isProtectedPath('/Library')).toBe(true);
    expect(isProtectedPath('/Applications')).toBe(true);
    expect(isProtectedPath('/Users')).toBe(true);
    expect(isProtectedPath('/usr')).toBe(true);
    expect(isProtectedPath('/bin')).toBe(true);
    expect(isProtectedPath('/sbin')).toBe(true);
    expect(isProtectedPath('/etc')).toBe(true);
    expect(isProtectedPath('/var')).toBe(true);
    expect(isProtectedPath('/private')).toBe(true);
    expect(isProtectedPath('/tmp')).toBe(true);
    expect(isProtectedPath('/Volumes')).toBe(true);
  });

  it('identifies user home directories as protected', () => {
    expect(isProtectedPath('/Users/john')).toBe(true);
    expect(isProtectedPath('/Users/jane')).toBe(true);
    expect(isProtectedPath('/Users/admin')).toBe(true);
  });

  it('allows subdirectories of user home', () => {
    expect(isProtectedPath('/Users/john/Downloads')).toBe(false);
    expect(isProtectedPath('/Users/john/Library/Caches')).toBe(false);
    expect(isProtectedPath('/Users/john/Desktop/file.txt')).toBe(false);
  });

  it('allows subdirectories of Applications', () => {
    expect(isProtectedPath('/Applications/Safari.app')).toBe(false);
    expect(isProtectedPath('/Applications/Utilities/Terminal.app')).toBe(false);
  });

  it('allows user cache directories', () => {
    expect(isProtectedPath('/Users/test/Library/Caches/com.spotify.client')).toBe(false);
    expect(isProtectedPath('/Users/test/Library/Caches/com.google.Chrome')).toBe(false);
  });

  it('handles trailing slashes', () => {
    expect(isProtectedPath('/System/')).toBe(true);
    expect(isProtectedPath('/Users/john/')).toBe(true);
    expect(isProtectedPath('/Users/john/Downloads/')).toBe(false);
  });

  it('handles multiple trailing slashes', () => {
    expect(isProtectedPath('/System///')).toBe(true);
    expect(isProtectedPath('//')).toBe(true);
  });
});

describe('filterProtectedPaths', () => {
  it('returns empty array for empty input', () => {
    expect(filterProtectedPaths([])).toEqual([]);
  });

  it('filters out all protected paths', () => {
    const paths = [
      '/',
      '/System',
      '/Users',
      '/Users/john',
      '/Users/john/Downloads/file.zip',
    ];
    const filtered = filterProtectedPaths(paths);
    expect(filtered).toEqual(['/Users/john/Downloads/file.zip']);
  });

  it('returns all paths if none are protected', () => {
    const paths = [
      '/Users/john/Downloads/file.zip',
      '/Users/john/Library/Caches/app',
      '/Users/john/Documents/work/project',
    ];
    const filtered = filterProtectedPaths(paths);
    expect(filtered).toEqual(paths);
  });

  it('filters out mixed protected and safe paths', () => {
    const paths = [
      '/Users/john/Downloads/file.zip',
      '/System',
      '/Users/john/Library/Caches/app',
      '/Applications',
      '/Users/john',
    ];
    const filtered = filterProtectedPaths(paths);
    expect(filtered).toEqual([
      '/Users/john/Downloads/file.zip',
      '/Users/john/Library/Caches/app',
    ]);
  });

  it('logs warning when filtering protected paths', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    filterProtectedPaths(['/System', '/safe/path']);
    
    expect(warnSpy).toHaveBeenCalledWith(
      '[SECURITY] Blocked deletion of protected paths:',
      ['/System']
    );
    
    warnSpy.mockRestore();
  });

  it('does not log when no protected paths', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    filterProtectedPaths(['/Users/john/Downloads/file.zip']);
    
    expect(warnSpy).not.toHaveBeenCalled();
    
    warnSpy.mockRestore();
  });
});

describe('isImportantUserFolder', () => {
  it('identifies important user folders', () => {
    expect(isImportantUserFolder('/Users/john/Downloads')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Documents')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Desktop')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Pictures')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Movies')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Music')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Library')).toBe(true);
  });

  it('works with different usernames', () => {
    expect(isImportantUserFolder('/Users/admin/Downloads')).toBe(true);
    expect(isImportantUserFolder('/Users/test-user/Documents')).toBe(true);
  });

  it('handles trailing slashes', () => {
    expect(isImportantUserFolder('/Users/john/Downloads/')).toBe(true);
    expect(isImportantUserFolder('/Users/john/Documents//')).toBe(true);
  });

  it('does not match subdirectories of important folders', () => {
    expect(isImportantUserFolder('/Users/john/Downloads/file.zip')).toBe(false);
    expect(isImportantUserFolder('/Users/john/Documents/work')).toBe(false);
    expect(isImportantUserFolder('/Users/john/Desktop/folder/file.txt')).toBe(false);
  });

  it('does not match non-important folders', () => {
    expect(isImportantUserFolder('/Users/john/.Trash')).toBe(false);
    expect(isImportantUserFolder('/Users/john/Developer')).toBe(false);
    expect(isImportantUserFolder('/Users/john/Applications')).toBe(false);
  });

  it('does not match non-user paths', () => {
    expect(isImportantUserFolder('/Downloads')).toBe(false);
    expect(isImportantUserFolder('/Applications/Downloads')).toBe(false);
    expect(isImportantUserFolder('/tmp/Documents')).toBe(false);
  });

  it('does not match the user home directory itself', () => {
    expect(isImportantUserFolder('/Users/john')).toBe(false);
  });
});

describe('pruneDeletedPaths', () => {
  function makeNode(path: string, size: number, children?: TreemapNode[]): TreemapNode {
    const totalFiles = children
      ? children.reduce((s, c) => s + c.total_files, 0)
      : 1;
    const totalFolders = children
      ? children.reduce((s, c) => s + c.total_folders, 0) + 1
      : 0;
    return {
      name: path.split('/').pop() || path,
      path,
      size,
      size_formatted: formatBytes(size),
      is_dir: !!children,
      category: 'other',
      children,
      total_files: totalFiles,
      total_folders: totalFolders,
    };
  }

  function makeResult(root: TreemapNode): DiskExplorerResult {
    return { root, total_size: root.size, total_files: root.total_files, total_folders: root.total_folders };
  }

  it('removes a deleted child and recalculates parent sizes', () => {
    const fileA = makeNode('/root/a', 100);
    const fileB = makeNode('/root/b', 200);
    const root = makeNode('/root', 300, [fileA, fileB]);
    const result = makeResult(root);

    const pruned = pruneDeletedPaths(result, new Set(['/root/a']));

    expect(pruned.root.size).toBe(200);
    expect(pruned.root.total_files).toBe(1);
    expect(pruned.root.children).toHaveLength(1);
    expect(pruned.root.children![0].path).toBe('/root/b');
    expect(pruned.total_size).toBe(200);
  });

  it('removes a deleted directory and all its contents', () => {
    const fileC = makeNode('/root/dir/c', 50);
    const dir = makeNode('/root/dir', 50, [fileC]);
    const fileA = makeNode('/root/a', 100);
    const root = makeNode('/root', 150, [fileA, dir]);
    const result = makeResult(root);

    const pruned = pruneDeletedPaths(result, new Set(['/root/dir']));

    expect(pruned.root.size).toBe(100);
    expect(pruned.root.total_files).toBe(1);
    expect(pruned.root.total_folders).toBe(1); // just root
    expect(pruned.root.children).toHaveLength(1);
  });

  it('handles deleting all children', () => {
    const fileA = makeNode('/root/a', 100);
    const root = makeNode('/root', 100, [fileA]);
    const result = makeResult(root);

    const pruned = pruneDeletedPaths(result, new Set(['/root/a']));

    expect(pruned.root.size).toBe(0);
    expect(pruned.total_size).toBe(0);
  });
});
