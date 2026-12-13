/**
 * Unit Tests for Breadcrumb Utilities
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { buildBreadcrumbs, getParentPath, type DiskExplorerRootInfo } from './breadcrumbs';

// Mock the logger to avoid noise in tests
vi.mock('../logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

describe('getParentPath', () => {
  const rootPath = '/Users/test';

  it('returns root when path equals root', () => {
    expect(getParentPath(rootPath, rootPath)).toBe(rootPath);
  });

  it('returns root when path is empty', () => {
    expect(getParentPath('', rootPath)).toBe(rootPath);
  });

  it('returns parent for one level deep', () => {
    expect(getParentPath('/Users/test/Documents', rootPath)).toBe('/Users/test');
  });

  it('returns parent for multiple levels deep', () => {
    expect(getParentPath('/Users/test/Documents/Work/Project', rootPath))
      .toBe('/Users/test/Documents/Work');
  });

  it('does not go above root', () => {
    // If parent would be above root, return root
    expect(getParentPath('/Users/test', '/Users/test')).toBe('/Users/test');
  });

  it('handles paths shorter than root', () => {
    // Edge case: if path is somehow shorter than root
    expect(getParentPath('/Users', '/Users/test')).toBe('/Users/test');
  });

  it('handles root at filesystem root', () => {
    const fsRoot = '/';
    expect(getParentPath('/Users', fsRoot)).toBe('/');
    expect(getParentPath('/', fsRoot)).toBe('/');
  });

  it('handles trailing slashes gracefully', () => {
    // Our implementation doesn't handle trailing slashes specially,
    // but it shouldn't crash
    const result = getParentPath('/Users/test/Documents/', rootPath);
    // Will return /Users/test/Documents (the "empty" segment after trailing slash is ignored)
    expect(result.startsWith('/Users/test')).toBe(true);
  });
});

describe('buildBreadcrumbs', () => {
  const rootInfo: DiskExplorerRootInfo = {
    name: 'Home',
    path: '/Users/test',
  };

  it('returns Home when rootInfo is null', () => {
    const result = buildBreadcrumbs('/any/path', null);
    expect(result).toEqual([{ name: 'Home', path: '' }]);
  });

  it('returns only root when selectedPath is empty', () => {
    const result = buildBreadcrumbs('', rootInfo);
    expect(result).toEqual([{ name: 'Home', path: '/Users/test' }]);
  });

  it('returns only root when selectedPath equals root', () => {
    const result = buildBreadcrumbs('/Users/test', rootInfo);
    expect(result).toEqual([{ name: 'Home', path: '/Users/test' }]);
  });

  it('builds breadcrumbs for one level deep', () => {
    const result = buildBreadcrumbs('/Users/test/Documents', rootInfo);
    expect(result).toEqual([
      { name: 'Home', path: '/Users/test' },
      { name: 'Documents', path: '/Users/test/Documents' },
    ]);
  });

  it('builds breadcrumbs for multiple levels deep', () => {
    const result = buildBreadcrumbs('/Users/test/Documents/Work/Project', rootInfo);
    expect(result).toEqual([
      { name: 'Home', path: '/Users/test' },
      { name: 'Documents', path: '/Users/test/Documents' },
      { name: 'Work', path: '/Users/test/Documents/Work' },
      { name: 'Project', path: '/Users/test/Documents/Work/Project' },
    ]);
  });

  it('handles paths with file names', () => {
    const result = buildBreadcrumbs('/Users/test/Downloads/file.zip', rootInfo);
    expect(result).toEqual([
      { name: 'Home', path: '/Users/test' },
      { name: 'Downloads', path: '/Users/test/Downloads' },
      { name: 'file.zip', path: '/Users/test/Downloads/file.zip' },
    ]);
  });

  it('handles paths with spaces', () => {
    const result = buildBreadcrumbs('/Users/test/My Documents/Work Files', rootInfo);
    expect(result).toEqual([
      { name: 'Home', path: '/Users/test' },
      { name: 'My Documents', path: '/Users/test/My Documents' },
      { name: 'Work Files', path: '/Users/test/My Documents/Work Files' },
    ]);
  });

  it('handles paths with special characters', () => {
    const result = buildBreadcrumbs('/Users/test/Photos (2024)/Vacation [Summer]', rootInfo);
    expect(result).toEqual([
      { name: 'Home', path: '/Users/test' },
      { name: 'Photos (2024)', path: '/Users/test/Photos (2024)' },
      { name: 'Vacation [Summer]', path: '/Users/test/Photos (2024)/Vacation [Summer]' },
    ]);
  });

  it('handles root at filesystem root', () => {
    const fsRootInfo: DiskExplorerRootInfo = {
      name: 'Macintosh HD',
      path: '/',
    };
    const result = buildBreadcrumbs('/Users/test', fsRootInfo);
    expect(result).toEqual([
      { name: 'Macintosh HD', path: '/' },
      { name: 'Users', path: '/Users' },
      { name: 'test', path: '/Users/test' },
    ]);
  });

  it('uses root name from rootInfo', () => {
    const customRoot: DiskExplorerRootInfo = {
      name: 'My Custom Root',
      path: '/Users/test/custom',
    };
    const result = buildBreadcrumbs('/Users/test/custom/subfolder', customRoot);
    expect(result[0].name).toBe('My Custom Root');
  });

  it('handles deeply nested paths efficiently', () => {
    const deepPath = '/Users/test/a/b/c/d/e/f/g/h/i/j';
    const result = buildBreadcrumbs(deepPath, rootInfo);
    
    expect(result).toHaveLength(11); // root + 10 segments
    expect(result[0]).toEqual({ name: 'Home', path: '/Users/test' });
    expect(result[result.length - 1]).toEqual({ name: 'j', path: deepPath });
  });

  it('each crumb path is buildable incrementally', () => {
    const result = buildBreadcrumbs('/Users/test/Documents/Work', rootInfo);
    
    // Each path should be the previous path plus the segment
    for (let i = 1; i < result.length; i++) {
      const expectedPath = `${result[i - 1].path}/${result[i].name}`;
      expect(result[i].path).toBe(expectedPath);
    }
  });
});

describe('breadcrumb navigation flow', () => {
  const rootInfo: DiskExplorerRootInfo = {
    name: 'Home',
    path: '/Users/test',
  };

  it('clicking a breadcrumb returns that path for navigation', () => {
    const currentPath = '/Users/test/Documents/Work/Project';
    const crumbs = buildBreadcrumbs(currentPath, rootInfo);
    
    // Simulate clicking on "Documents" breadcrumb
    const clickedCrumb = crumbs.find(c => c.name === 'Documents');
    expect(clickedCrumb?.path).toBe('/Users/test/Documents');
    
    // Clicking should navigate to that path
    const newCrumbs = buildBreadcrumbs(clickedCrumb!.path, rootInfo);
    expect(newCrumbs).toHaveLength(2);
    expect(newCrumbs[newCrumbs.length - 1].name).toBe('Documents');
  });

  it('clicking root returns to root', () => {
    const currentPath = '/Users/test/Documents/Work';
    const crumbs = buildBreadcrumbs(currentPath, rootInfo);
    
    const rootCrumb = crumbs[0];
    expect(rootCrumb.path).toBe('/Users/test');
    
    const newCrumbs = buildBreadcrumbs(rootCrumb.path, rootInfo);
    expect(newCrumbs).toHaveLength(1);
    expect(newCrumbs[0].name).toBe('Home');
  });

  it('getParentPath returns previous breadcrumb path', () => {
    const currentPath = '/Users/test/Documents/Work/Project';
    const crumbs = buildBreadcrumbs(currentPath, rootInfo);
    
    // Parent of current should be the second-to-last breadcrumb
    const parentPath = getParentPath(currentPath, rootInfo.path);
    expect(parentPath).toBe(crumbs[crumbs.length - 2].path);
  });
});
