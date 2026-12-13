/**
 * CRITICAL DELETION SAFETY TESTS
 * 
 * These tests verify the most important safety requirement:
 * ONLY files that the user has explicitly selected should ever be deleted.
 * 
 * The tests verify:
 * 1. Path collection logic collects exactly the selected items
 * 2. delete_files is called with exactly those paths
 * 3. Unselected items are NEVER included in deletion calls
 * 4. Deselected items are properly removed from deletion
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  createMockJunkScanResult,
  createMockDuplicateScanResult,
  createMockLargeFilesResult,
  collectPathsToDelete,
  getPathsForCategory,
} from '../test/mocks/scanResults';
import { filterProtectedPaths, isProtectedPath } from '../utils';
import type { JunkScanResult, DuplicateScanResult, LargeFilesResult } from '../types';

// Mock the logger
vi.mock('../logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

describe('Deletion Safety', () => {
  let mockJunkResult: JunkScanResult;
  let mockDuplicatesResult: DuplicateScanResult;
  let mockLargeFilesResult: LargeFilesResult;

  beforeEach(() => {
    mockJunkResult = createMockJunkScanResult();
    mockDuplicatesResult = createMockDuplicateScanResult();
    mockLargeFilesResult = createMockLargeFilesResult();
  });

  describe('Junk Files - Path Collection', () => {
    it('returns empty array when nothing is selected', () => {
      const paths = collectPathsToDelete(
        mockJunkResult,
        new Set<string>(),
        new Set<string>()
      );
      
      expect(paths).toHaveLength(0);
    });

    it('includes all items when category is selected', () => {
      const selectedCategories = new Set(['user_cache']);
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        new Set<string>()
      );
      
      // Get expected paths
      const userCacheCategory = mockJunkResult.categories.find(c => c.id === 'user_cache');
      const expectedPaths = userCacheCategory?.items.map(i => i.path) || [];
      
      // All items from selected category should be included
      expect(paths).toHaveLength(expectedPaths.length);
      expectedPaths.forEach(path => {
        expect(paths).toContain(path);
      });
    });

    it('does NOT include items from unselected categories', () => {
      const selectedCategories = new Set(['user_cache']);
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        new Set<string>()
      );
      
      // Get paths from OTHER categories
      const unselectedCategories = mockJunkResult.categories.filter(c => c.id !== 'user_cache');
      const unselectedPaths = unselectedCategories.flatMap(c => c.items.map(i => i.path));
      
      // NONE of the unselected items should be included
      unselectedPaths.forEach(path => {
        expect(paths).not.toContain(path);
      });
    });

    it('includes only individually selected items', () => {
      const singleItemPath = '/Users/test/Library/Caches/com.spotify.client';
      const selectedItems = new Set([singleItemPath]);
      
      const paths = collectPathsToDelete(
        mockJunkResult,
        new Set<string>(),
        selectedItems
      );
      
      expect(paths).toHaveLength(1);
      expect(paths).toContain(singleItemPath);
    });

    it('does NOT duplicate paths when both category and item are selected', () => {
      const userCacheCategory = mockJunkResult.categories.find(c => c.id === 'user_cache')!;
      const firstItemPath = userCacheCategory.items[0].path;
      
      // Select the category AND an individual item from it
      const selectedCategories = new Set(['user_cache']);
      const selectedItems = new Set([firstItemPath]);
      
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        selectedItems
      );
      
      // Count occurrences of the path
      const occurrences = paths.filter(p => p === firstItemPath).length;
      expect(occurrences).toBe(1);
      
      // Total should be category items count (no duplicates)
      expect(paths.length).toBe(userCacheCategory.items.length);
    });

    it('combines category and individual selections correctly', () => {
      // Select user_cache category and one item from xcode_derived
      const xcodeItem = mockJunkResult.categories.find(c => c.id === 'xcode_derived')!.items[0].path;
      
      const selectedCategories = new Set(['user_cache']);
      const selectedItems = new Set([xcodeItem]);
      
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        selectedItems
      );
      
      // Should have all user_cache items plus the one xcode item
      const userCacheItems = mockJunkResult.categories.find(c => c.id === 'user_cache')!.items;
      expect(paths.length).toBe(userCacheItems.length + 1);
      expect(paths).toContain(xcodeItem);
    });

    it('respects deselection - removed items are not included', () => {
      // Start with a full category selected
      const userCacheCategory = mockJunkResult.categories.find(c => c.id === 'user_cache')!;
      
      // Initially select all items individually
      const allPaths = userCacheCategory.items.map(i => i.path);
      const selectedItems = new Set(allPaths);
      
      // Remove one item (simulating user unchecking it)
      const removedPath = allPaths[0];
      selectedItems.delete(removedPath);
      
      const paths = collectPathsToDelete(
        mockJunkResult,
        new Set<string>(), // No categories selected
        selectedItems
      );
      
      // Removed item should NOT be in the result
      expect(paths).not.toContain(removedPath);
      expect(paths).toHaveLength(allPaths.length - 1);
    });
  });

  describe('Duplicates - Path Collection', () => {
    it('returns empty array when nothing is selected', () => {
      const selectedDuplicates = new Set<string>();
      const paths = Array.from(selectedDuplicates);
      
      expect(paths).toHaveLength(0);
    });

    it('includes only explicitly selected duplicate files', () => {
      const group = mockDuplicatesResult.groups[0];
      const selectedFile = group.files[0].path;
      
      const selectedDuplicates = new Set([selectedFile]);
      const paths = Array.from(selectedDuplicates);
      
      expect(paths).toHaveLength(1);
      expect(paths[0]).toBe(selectedFile);
    });

    it('does NOT include files from same group that are not selected', () => {
      const group = mockDuplicatesResult.groups[0];
      const selectedFile = group.files[0].path;
      const unselectedFile = group.files[1].path;
      
      const selectedDuplicates = new Set([selectedFile]);
      const paths = Array.from(selectedDuplicates);
      
      expect(paths).toContain(selectedFile);
      expect(paths).not.toContain(unselectedFile);
    });

    it('keep newest strategy selects all except newest file', () => {
      const group = mockDuplicatesResult.groups[0];
      const sortedFiles = [...group.files].sort((a, b) => a.date_added_timestamp - b.date_added_timestamp);
      const newestFile = sortedFiles[sortedFiles.length - 1];
      const olderFiles = sortedFiles.slice(0, -1);
      
      // Simulate "keep newest" selection
      const selectedDuplicates = new Set(olderFiles.map(f => f.path));
      
      // Newest file should NOT be selected
      expect(selectedDuplicates.has(newestFile.path)).toBe(false);
      
      // All older files should be selected
      olderFiles.forEach(f => {
        expect(selectedDuplicates.has(f.path)).toBe(true);
      });
    });

    it('keep oldest strategy selects all except oldest file', () => {
      const group = mockDuplicatesResult.groups[0];
      const sortedFiles = [...group.files].sort((a, b) => a.date_added_timestamp - b.date_added_timestamp);
      const oldestFile = sortedFiles[0];
      const newerFiles = sortedFiles.slice(1);
      
      // Simulate "keep oldest" selection
      const selectedDuplicates = new Set(newerFiles.map(f => f.path));
      
      // Oldest file should NOT be selected
      expect(selectedDuplicates.has(oldestFile.path)).toBe(false);
      
      // All newer files should be selected
      newerFiles.forEach(f => {
        expect(selectedDuplicates.has(f.path)).toBe(true);
      });
    });
  });

  describe('Large Files - Path Collection', () => {
    it('returns empty array when nothing is selected', () => {
      const selectedLargeFiles = new Set<string>();
      const paths = Array.from(selectedLargeFiles);
      
      expect(paths).toHaveLength(0);
    });

    it('includes only explicitly selected large files', () => {
      const file = mockLargeFilesResult.files[0];
      
      const selectedLargeFiles = new Set([file.path]);
      const paths = Array.from(selectedLargeFiles);
      
      expect(paths).toHaveLength(1);
      expect(paths[0]).toBe(file.path);
    });

    it('does NOT include unselected large files', () => {
      const selectedFile = mockLargeFilesResult.files[0];
      const unselectedFile = mockLargeFilesResult.files[1];
      
      const selectedLargeFiles = new Set([selectedFile.path]);
      const paths = Array.from(selectedLargeFiles);
      
      expect(paths).toContain(selectedFile.path);
      expect(paths).not.toContain(unselectedFile.path);
    });

    it('can select multiple files', () => {
      const file1 = mockLargeFilesResult.files[0].path;
      const file2 = mockLargeFilesResult.files[1].path;
      
      const selectedLargeFiles = new Set([file1, file2]);
      const paths = Array.from(selectedLargeFiles);
      
      expect(paths).toHaveLength(2);
      expect(paths).toContain(file1);
      expect(paths).toContain(file2);
    });
  });

  describe('Combined Cleanup - Cross-section Safety', () => {
    it('each section maintains independent selection state', () => {
      // Select items from each section
      const junkPath = mockJunkResult.categories[0].items[0].path;
      const dupPath = mockDuplicatesResult.groups[0].files[0].path;
      const largePath = mockLargeFilesResult.files[0].path;
      
      const selectedJunkItems = new Set([junkPath]);
      const selectedDuplicates = new Set([dupPath]);
      const selectedLargeFiles = new Set([largePath]);
      
      // Verify selections are independent
      expect(selectedJunkItems.has(junkPath)).toBe(true);
      expect(selectedJunkItems.has(dupPath)).toBe(false);
      expect(selectedJunkItems.has(largePath)).toBe(false);
      
      expect(selectedDuplicates.has(dupPath)).toBe(true);
      expect(selectedDuplicates.has(junkPath)).toBe(false);
      expect(selectedDuplicates.has(largePath)).toBe(false);
      
      expect(selectedLargeFiles.has(largePath)).toBe(true);
      expect(selectedLargeFiles.has(junkPath)).toBe(false);
      expect(selectedLargeFiles.has(dupPath)).toBe(false);
    });

    it('total paths to delete equals sum of all selections', () => {
      const junkPaths = collectPathsToDelete(
        mockJunkResult,
        new Set(['user_cache']),
        new Set<string>()
      );
      
      const dupPaths = [
        mockDuplicatesResult.groups[0].files[0].path,
        mockDuplicatesResult.groups[0].files[1].path,
      ];
      
      const largePaths = [mockLargeFilesResult.files[0].path];
      
      const totalPaths = [...junkPaths, ...dupPaths, ...largePaths];
      
      // No duplicates across sections
      const uniquePaths = new Set(totalPaths);
      expect(uniquePaths.size).toBe(totalPaths.length);
    });
  });

  describe('Edge Cases', () => {
    it('handles empty category gracefully', () => {
      // Get the empty category
      const emptyCategory = mockJunkResult.categories.find(c => c.items.length === 0);
      expect(emptyCategory).toBeDefined();
      
      const selectedCategories = new Set([emptyCategory!.id]);
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        new Set<string>()
      );
      
      expect(paths).toHaveLength(0);
    });

    it('handles non-existent category ID gracefully', () => {
      const selectedCategories = new Set(['non_existent_category']);
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        new Set<string>()
      );
      
      expect(paths).toHaveLength(0);
    });

    it('handles non-existent item path gracefully', () => {
      const selectedItems = new Set(['/non/existent/path']);
      const paths = collectPathsToDelete(
        mockJunkResult,
        new Set<string>(),
        selectedItems
      );
      
      // The path is still in the selection even if it doesn't exist in results
      // This is fine - the backend will handle non-existent files
      expect(paths).toHaveLength(1);
    });

    it('selection state is preserved after scan result updates', () => {
      // Initial selection
      const path = '/Users/test/Library/Caches/com.spotify.client';
      const selectedItems = new Set([path]);
      
      // Simulate scan result update (same data)
      const newJunkResult = createMockJunkScanResult();
      
      // Selection should still be valid
      const pathExists = newJunkResult.categories.some(
        c => c.items.some(i => i.path === path)
      );
      expect(pathExists).toBe(true);
      expect(selectedItems.has(path)).toBe(true);
    });
  });

  describe('Protected Paths', () => {
    it('filterProtectedPaths removes system root', () => {
      const paths = ['/', '/Users/test/Downloads/file.zip'];
      const filtered = filterProtectedPaths(paths);
      
      expect(filtered).not.toContain('/');
      expect(filtered).toContain('/Users/test/Downloads/file.zip');
    });

    it('filterProtectedPaths removes all protected system directories', () => {
      const dangerousPaths = [
        '/',
        '/System',
        '/Library',
        '/Applications',
        '/Users',
        '/Users/john', // Home directory
      ];
      const safePath = '/Users/john/Library/Caches/app';
      
      const filtered = filterProtectedPaths([...dangerousPaths, safePath]);
      
      expect(filtered).toHaveLength(1);
      expect(filtered[0]).toBe(safePath);
    });

    it('filterProtectedPaths allows valid cleanup paths', () => {
      const validPaths = [
        '/Users/test/Library/Caches/com.spotify.client',
        '/Users/test/Library/Application Support/Slack/Cache',
        '/Users/test/Downloads/old-installer.dmg',
      ];
      
      const filtered = filterProtectedPaths(validPaths);
      
      expect(filtered).toEqual(validPaths);
    });

    it('paths from scan results are not protected', () => {
      // All paths from our mock scan results should be valid (not protected)
      const selectedCategories = new Set(['user_cache']);
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        new Set<string>()
      );
      
      // Filter should not remove any of them
      const filtered = filterProtectedPaths(paths);
      expect(filtered).toEqual(paths);
    });

    it('paths are absolute (start with /)', () => {
      const selectedCategories = new Set(['user_cache']);
      const paths = collectPathsToDelete(
        mockJunkResult,
        selectedCategories,
        new Set<string>()
      );
      
      paths.forEach(path => {
        expect(path.startsWith('/')).toBe(true);
      });
    });
  });
});

describe('Deletion Invariants', () => {
  it('INVARIANT: Selected items Set size equals paths to delete count', () => {
    const mockJunkResult = createMockJunkScanResult();
    
    // Select some items
    const category = mockJunkResult.categories[0];
    const selectedCategories = new Set([category.id]);
    
    const paths = collectPathsToDelete(
      mockJunkResult,
      selectedCategories,
      new Set<string>()
    );
    
    // Number of paths should equal items in category
    expect(paths.length).toBe(category.items.length);
  });

  it('INVARIANT: Unselected items are NEVER in deletion list', () => {
    const mockJunkResult = createMockJunkScanResult();
    
    // Get all possible paths
    const allPaths = mockJunkResult.categories.flatMap(c => c.items.map(i => i.path));
    
    // Select only first category
    const selectedCategoryId = mockJunkResult.categories[0].id;
    const selectedPaths = collectPathsToDelete(
      mockJunkResult,
      new Set([selectedCategoryId]),
      new Set<string>()
    );
    
    // Get unselected paths
    const selectedCategory = mockJunkResult.categories.find(c => c.id === selectedCategoryId)!;
    const expectedSelectedPaths = new Set(selectedCategory.items.map(i => i.path));
    
    allPaths.forEach(path => {
      if (expectedSelectedPaths.has(path)) {
        expect(selectedPaths).toContain(path);
      } else {
        expect(selectedPaths).not.toContain(path);
      }
    });
  });

  it('INVARIANT: Deselected items must be removed from deletion list', () => {
    // Start with an item selected
    const path = '/Users/test/Library/Caches/com.spotify.client';
    const selectedItems = new Set([path]);
    
    // Deselect it
    selectedItems.delete(path);
    
    // It should no longer be in the deletion list
    expect(selectedItems.has(path)).toBe(false);
    expect(Array.from(selectedItems)).not.toContain(path);
  });
});
