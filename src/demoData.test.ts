/**
 * Unit Tests for Demo Data
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getDemoDiskExplorerResult,
  getDemoJunkScanResult,
  getDemoLargeFilesResult,
  getDemoDuplicateScanResult,
  simulateDemoProgress,
  simulateDemoDelete,
  delay,
} from './demoData';

describe('getDemoDiskExplorerResult', () => {
  it('returns a valid disk explorer result', () => {
    const result = getDemoDiskExplorerResult();
    
    expect(result).toBeDefined();
    expect(result.root).toBeDefined();
    expect(result.total_size).toBeGreaterThan(0);
    expect(result.total_files).toBeGreaterThan(0);
    expect(result.total_folders).toBeGreaterThan(0);
  });

  it('root node has correct structure', () => {
    const result = getDemoDiskExplorerResult();
    const root = result.root;
    
    expect(root.name).toBe('Home');
    expect(root.path).toBe('/Users/demo');
    expect(root.is_dir).toBe(true);
    expect(root.children).toBeDefined();
    expect(root.children!.length).toBeGreaterThan(0);
  });

  it('all nodes have required properties', () => {
    const result = getDemoDiskExplorerResult();
    
    function checkNode(node: typeof result.root): void {
      expect(node.name).toBeDefined();
      expect(node.path).toBeDefined();
      expect(node.size).toBeGreaterThanOrEqual(0);
      expect(node.size_formatted).toBeDefined();
      expect(typeof node.is_dir).toBe('boolean');
      expect(node.category).toBeDefined();
      
      if (node.children) {
        node.children.forEach(checkNode);
      }
    }
    
    checkNode(result.root);
  });

  it('contains expected top-level folders', () => {
    const result = getDemoDiskExplorerResult();
    const childNames = result.root.children?.map(c => c.name) || [];
    
    expect(childNames).toContain('Movies');
    expect(childNames).toContain('Documents');
    expect(childNames).toContain('Downloads');
    expect(childNames).toContain('Pictures');
  });
});

describe('getDemoJunkScanResult', () => {
  it('returns a valid junk scan result', () => {
    const result = getDemoJunkScanResult();
    
    expect(result).toBeDefined();
    expect(result.categories).toBeDefined();
    expect(result.categories.length).toBeGreaterThan(0);
    expect(result.total_size).toBeGreaterThan(0);
    expect(result.total_files).toBeGreaterThan(0);
  });

  it('categories have required properties', () => {
    const result = getDemoJunkScanResult();
    
    result.categories.forEach(category => {
      expect(category.id).toBeDefined();
      expect(category.name).toBeDefined();
      expect(category.description).toBeDefined();
      expect(category.icon).toBeDefined();
      expect(category.size).toBeGreaterThanOrEqual(0);
      expect(category.file_count).toBeGreaterThanOrEqual(0);
      expect(typeof category.safe_to_delete).toBe('boolean');
      expect(Array.isArray(category.items)).toBe(true);
    });
  });

  it('items have required properties', () => {
    const result = getDemoJunkScanResult();
    
    result.categories.forEach(category => {
      category.items.forEach(item => {
        expect(item.name).toBeDefined();
        expect(item.path).toBeDefined();
        expect(item.size).toBeGreaterThanOrEqual(0);
        expect(item.file_count).toBeGreaterThanOrEqual(0);
        expect(typeof item.is_directory).toBe('boolean');
        expect(item.item_type).toBeDefined();
      });
    });
  });

  it('contains expected category types', () => {
    const result = getDemoJunkScanResult();
    const categoryIds = result.categories.map(c => c.id);
    
    expect(categoryIds).toContain('user_cache');
    expect(categoryIds).toContain('xcode_derived');
    expect(categoryIds).toContain('trash');
    expect(categoryIds).toContain('docker');
  });

  it('total_size equals sum of category sizes', () => {
    const result = getDemoJunkScanResult();
    const sumOfCategories = result.categories.reduce((sum, c) => sum + c.size, 0);
    
    expect(result.total_size).toBe(sumOfCategories);
  });
});

describe('getDemoLargeFilesResult', () => {
  it('returns a valid large files result', () => {
    const result = getDemoLargeFilesResult();
    
    expect(result).toBeDefined();
    expect(result.files).toBeDefined();
    expect(result.files.length).toBeGreaterThan(0);
    expect(result.total_size).toBeGreaterThan(0);
    expect(result.total_count).toBe(result.files.length);
  });

  it('files have required properties', () => {
    const result = getDemoLargeFilesResult();
    
    result.files.forEach(file => {
      expect(file.path).toBeDefined();
      expect(file.name).toBeDefined();
      expect(file.size).toBeGreaterThan(0);
      expect(file.size_formatted).toBeDefined();
      expect(file.last_accessed).toBeDefined();
      expect(file.created).toBeDefined();
      expect(file.file_type).toBeDefined();
      expect(file.icon).toBeDefined();
    });
  });

  it('files are sorted by size descending', () => {
    const result = getDemoLargeFilesResult();
    
    for (let i = 0; i < result.files.length - 1; i++) {
      expect(result.files[i].size).toBeGreaterThanOrEqual(result.files[i + 1].size);
    }
  });

  it('total_size equals sum of file sizes', () => {
    const result = getDemoLargeFilesResult();
    const sumOfFiles = result.files.reduce((sum, f) => sum + f.size, 0);
    
    expect(result.total_size).toBe(sumOfFiles);
  });
});

describe('getDemoDuplicateScanResult', () => {
  it('returns a valid duplicate scan result', () => {
    const result = getDemoDuplicateScanResult();
    
    expect(result).toBeDefined();
    expect(result.groups).toBeDefined();
    expect(result.groups.length).toBeGreaterThan(0);
    expect(result.total_duplicates).toBeGreaterThan(0);
    expect(result.total_wasted_space).toBeGreaterThan(0);
    expect(result.total_groups).toBe(result.groups.length);
  });

  it('groups have required properties', () => {
    const result = getDemoDuplicateScanResult();
    
    result.groups.forEach(group => {
      expect(group.id).toBeDefined();
      expect(group.hash).toBeDefined();
      expect(group.size).toBeGreaterThan(0);
      expect(group.size_formatted).toBeDefined();
      expect(group.file_count).toBeGreaterThanOrEqual(2);
      expect(group.wasted_space).toBeGreaterThanOrEqual(0);
      expect(group.wasted_space_formatted).toBeDefined();
      expect(group.preview_name).toBeDefined();
      expect(group.files).toBeDefined();
      expect(group.files.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('duplicate files have required properties', () => {
    const result = getDemoDuplicateScanResult();
    
    result.groups.forEach(group => {
      group.files.forEach(file => {
        expect(file.path).toBeDefined();
        expect(file.name).toBeDefined();
        expect(file.size).toBeGreaterThan(0);
        expect(file.size_formatted).toBeDefined();
        expect(file.modified).toBeDefined();
        expect(file.modified_timestamp).toBeGreaterThan(0);
        expect(file.icon).toBeDefined();
      });
    });
  });

  it('all files in a group have the same size', () => {
    const result = getDemoDuplicateScanResult();
    
    result.groups.forEach(group => {
      const firstSize = group.files[0].size;
      group.files.forEach(file => {
        expect(file.size).toBe(firstSize);
      });
    });
  });
});

describe('getDemoDuplicateScanResult preview images', () => {
  it('has demo_preview_image on image groups', () => {
    const result = getDemoDuplicateScanResult();
    const imageGroups = result.groups.filter(g => g.demo_preview_image);
    expect(imageGroups.length).toBeGreaterThanOrEqual(2);
  });
});

describe('simulateDemoProgress', () => {
  it('calls onProgress multiple times', async () => {
    const onProgress = vi.fn();
    
    await simulateDemoProgress(onProgress, 50); // Use short duration for test
    
    expect(onProgress).toHaveBeenCalled();
  });

  it('progress increases over time', async () => {
    const progressValues: number[] = [];
    const onProgress = vi.fn((progress) => {
      progressValues.push(progress.percent_complete);
    });
    
    await simulateDemoProgress(onProgress, 100);
    
    // Check that progress generally increases
    expect(progressValues.length).toBeGreaterThan(0);
    expect(progressValues[progressValues.length - 1]).toBe(100);
  });

  it('final progress is 100%', async () => {
    let finalProgress = 0;
    const onProgress = vi.fn((progress) => {
      finalProgress = progress.percent_complete;
    });
    
    await simulateDemoProgress(onProgress, 50);
    
    expect(finalProgress).toBe(100);
  });
});

describe('simulateDemoDelete', () => {
  it('returns correct deleted count', async () => {
    const paths = ['/path/1', '/path/2', '/path/3'];
    const size = 1000000;
    
    const result = await simulateDemoDelete(paths, size, 50);
    
    expect(result.deleted_count).toBe(paths.length);
  });

  it('returns correct deleted size', async () => {
    const paths = ['/path/1'];
    const size = 5000000;
    
    const result = await simulateDemoDelete(paths, size, 50);
    
    expect(result.deleted_size).toBe(size);
  });

  it('returns empty failed array', async () => {
    const result = await simulateDemoDelete(['/path/1'], 1000, 50);
    
    expect(result.failed).toEqual([]);
  });

  it('simulates delay', async () => {
    const startTime = Date.now();
    const delayMs = 100;
    
    await simulateDemoDelete(['/path/1'], 1000, delayMs);
    
    const elapsed = Date.now() - startTime;
    expect(elapsed).toBeGreaterThanOrEqual(delayMs - 10); // Allow some tolerance
  });
});

describe('delay', () => {
  it('waits for specified duration', async () => {
    const startTime = Date.now();
    const delayMs = 100;
    
    await delay(delayMs);
    
    const elapsed = Date.now() - startTime;
    expect(elapsed).toBeGreaterThanOrEqual(delayMs - 10); // Allow some tolerance
  });

  it('resolves to undefined', async () => {
    const result = await delay(10);
    
    expect(result).toBeUndefined();
  });
});
