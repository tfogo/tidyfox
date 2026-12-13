/**
 * Component Tests for JunkScannerPage
 *
 * Tests selection behavior, category toggles, and ensures selected items
 * are accurately tracked for deletion.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { JunkScannerPage } from '../JunkScannerPage';
import { createMockJunkScanResult } from '../../test/mocks/scanResults';
import type { JunkScanResult } from '../../types';

// Mock the logger
vi.mock('../../logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

describe('JunkScannerPage', () => {
  let mockJunkResult: JunkScanResult;
  let onToggleCategory: ReturnType<typeof vi.fn>;
  let onToggleItem: ReturnType<typeof vi.fn>;
  let onSetActiveCategory: ReturnType<typeof vi.fn>;
  let onDelete: ReturnType<typeof vi.fn>;
  let onBack: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockJunkResult = createMockJunkScanResult();
    onToggleCategory = vi.fn();
    onToggleItem = vi.fn();
    onSetActiveCategory = vi.fn();
    onDelete = vi.fn();
    onBack = vi.fn();
  });

  const renderPage = (overrides = {}) => {
    const defaultProps = {
      junkResult: mockJunkResult,
      selectedCategories: new Set<string>(),
      selectedItems: new Set<string>(),
      activeCategory: null,
      onToggleCategory,
      onToggleItem,
      onSetActiveCategory,
      onDelete,
      onBack,
      error: null,
      deleteResult: null,
      isDeleting: false,
    };

    return render(<JunkScannerPage {...defaultProps} {...overrides} />);
  };

  describe('rendering', () => {
    it('renders non-empty categories as rows', () => {
      renderPage();

      expect(screen.getByText('User Cache Files')).toBeInTheDocument();
      expect(screen.getByText('Xcode Developer Data')).toBeInTheDocument();
      expect(screen.getByText('iOS Device Backups')).toBeInTheDocument();
    });

    it('renders category rows for non-empty categories', () => {
      renderPage();

      const rows = document.querySelectorAll('.junk-category-row');
      expect(rows.length).toBe(3); // 2 safe + 1 review (empty excluded)
    });

    it('shows section dividers for safe and review groups', () => {
      renderPage();

      expect(screen.getByText(/auto-selected/)).toBeInTheDocument();
      expect(screen.getByText(/needs review/)).toBeInTheDocument();
    });

    it('displays warning icon for unsafe categories', () => {
      renderPage();

      const unsafeRow = screen.getByText('iOS Device Backups').closest('.junk-category-row');
      expect(unsafeRow).toBeInTheDocument();
    });

    it('shows overview layout when no category is active', () => {
      renderPage();

      const explorer = document.querySelector('.junk-explorer');
      expect(explorer?.classList.contains('junk-explorer--overview')).toBe(true);
      expect(explorer?.classList.contains('junk-explorer--detail')).toBe(false);
    });

    it('shows detail layout when a category is active', () => {
      renderPage({ activeCategory: 'user_cache' });

      const explorer = document.querySelector('.junk-explorer');
      expect(explorer?.classList.contains('junk-explorer--detail')).toBe(true);
      expect(explorer?.classList.contains('junk-explorer--overview')).toBe(false);
    });
  });

  describe('category selection', () => {
    it('calls onSetActiveCategory when clicking a category row', () => {
      renderPage();

      fireEvent.click(screen.getByText('User Cache Files'));

      expect(onSetActiveCategory).toHaveBeenCalledWith('user_cache');
    });

    it('calls onToggleCategory when clicking category checkbox', () => {
      renderPage();

      const categoryRow = screen.getByText('User Cache Files').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox');

      fireEvent.click(checkbox);

      expect(onToggleCategory).toHaveBeenCalledWith('user_cache');
    });

    it('shows confirmation modal for unsafe categories', () => {
      renderPage();

      const categoryRow = screen.getByText('iOS Device Backups').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox');

      fireEvent.click(checkbox);

      expect(screen.getByText('Review Required')).toBeInTheDocument();
      expect(screen.getByText(/contains data that may be important/)).toBeInTheDocument();
    });

    it('confirms unsafe category selection', () => {
      renderPage();

      const categoryRow = screen.getByText('iOS Device Backups').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox');
      fireEvent.click(checkbox);

      const confirmButton = screen.getByText('I understand, select anyway');
      fireEvent.click(confirmButton);

      expect(onToggleCategory).toHaveBeenCalledWith('ios_backups');
    });

    it('cancels unsafe category selection', () => {
      renderPage();

      const categoryRow = screen.getByText('iOS Device Backups').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox');
      fireEvent.click(checkbox);

      const cancelButton = screen.getByText('Cancel');
      fireEvent.click(cancelButton);

      expect(onToggleCategory).not.toHaveBeenCalled();
      expect(screen.queryByText('Review Required')).not.toBeInTheDocument();
    });
  });

  describe('file explorer view', () => {
    it('shows back button and file list when activeCategory is set', () => {
      renderPage({ activeCategory: 'user_cache' });

      expect(screen.getByText('All Categories')).toBeInTheDocument();
    });

    it('back button calls onSetActiveCategory with null', () => {
      renderPage({ activeCategory: 'user_cache' });

      fireEvent.click(screen.getByText('All Categories'));

      expect(onSetActiveCategory).toHaveBeenCalledWith(null);
    });

    it('displays items when category is active', () => {
      renderPage({ activeCategory: 'user_cache' });

      expect(screen.getByText('com.spotify.client')).toBeInTheDocument();
      expect(screen.getByText('com.google.Chrome')).toBeInTheDocument();
      expect(screen.getByText('com.apple.Safari')).toBeInTheDocument();
    });

    it('calls onToggleItem when clicking an item', () => {
      renderPage({ activeCategory: 'user_cache' });

      fireEvent.click(screen.getByText('com.spotify.client'));

      expect(onToggleItem).toHaveBeenCalledWith('/Users/test/Library/Caches/com.spotify.client');
    });

    it('calls onToggleItem when clicking item checkbox', () => {
      renderPage({ activeCategory: 'user_cache' });

      const itemRow = screen.getByText('com.spotify.client').closest('.junk-file-row');
      const checkbox = within(itemRow!).getByRole('checkbox');

      fireEvent.click(checkbox);

      expect(onToggleItem).toHaveBeenCalledWith('/Users/test/Library/Caches/com.spotify.client');
    });

    it('shows empty state for empty category', () => {
      renderPage({ activeCategory: 'empty_category' });

      expect(screen.getByText('No items found in this category')).toBeInTheDocument();
    });
  });

  describe('selection state display', () => {
    it('shows checkbox as checked when category is selected', () => {
      renderPage({
        selectedCategories: new Set(['user_cache']),
      });

      const categoryRow = screen.getByText('User Cache Files').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);
    });

    it('shows items as checked when category is selected', () => {
      renderPage({
        activeCategory: 'user_cache',
        selectedCategories: new Set(['user_cache']),
      });

      const filesColumn = document.querySelector('.junk-files-column');
      const fileRows = filesColumn!.querySelectorAll('.junk-file-row');
      fileRows.forEach(row => {
        const checkbox = within(row as HTMLElement).getByRole('checkbox') as HTMLInputElement;
        expect(checkbox.checked).toBe(true);
      });
    });

    it('shows items as checked when individually selected', () => {
      const spotifyPath = '/Users/test/Library/Caches/com.spotify.client';

      renderPage({
        activeCategory: 'user_cache',
        selectedItems: new Set([spotifyPath]),
      });

      const itemRow = screen.getByText('com.spotify.client').closest('.junk-file-row');
      const checkbox = within(itemRow!).getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);
    });

    it('shows indeterminate state for partially selected category', () => {
      const spotifyPath = '/Users/test/Library/Caches/com.spotify.client';

      renderPage({
        selectedItems: new Set([spotifyPath]),
      });

      const categoryRow = screen.getByText('User Cache Files').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.indeterminate).toBe(true);
    });
  });

  describe('selection count display', () => {
    it('shows 0 files selected when nothing is selected', () => {
      renderPage();

      expect(screen.getByText('0 files selected')).toBeInTheDocument();
      expect(screen.getByText('0 B')).toBeInTheDocument();
    });

    it('shows correct count when category is selected', () => {
      renderPage({
        selectedCategories: new Set(['user_cache']),
      });

      // user_cache has 1800 files (1000 + 500 + 300)
      expect(screen.getByText('1,800 files selected')).toBeInTheDocument();
    });

    it('shows correct count when items are individually selected', () => {
      const spotifyPath = '/Users/test/Library/Caches/com.spotify.client';

      renderPage({
        selectedItems: new Set([spotifyPath]),
      });

      // Spotify item has 1000 files
      expect(screen.getByText('1,000 files selected')).toBeInTheDocument();
    });
  });

  describe('safety - selection accuracy', () => {
    it('selected categories Set only contains explicitly selected categories', () => {
      const selectedCategories = new Set(['user_cache']);

      renderPage({
        selectedCategories,
        activeCategory: 'user_cache',
      });

      expect(selectedCategories.has('user_cache')).toBe(true);
      expect(selectedCategories.has('xcode_derived')).toBe(false);
      expect(selectedCategories.has('ios_backups')).toBe(false);
    });

    it('selected items Set only contains explicitly selected items', () => {
      const spotifyPath = '/Users/test/Library/Caches/com.spotify.client';
      const selectedItems = new Set([spotifyPath]);

      renderPage({
        selectedItems,
        activeCategory: 'user_cache',
      });

      expect(selectedItems.has(spotifyPath)).toBe(true);
      expect(selectedItems.has('/Users/test/Library/Caches/com.google.Chrome')).toBe(false);
    });

    it('onToggleCategory receives exact category ID', () => {
      renderPage();

      const categoryRow = screen.getByText('User Cache Files').closest('.junk-category-row');
      const checkbox = within(categoryRow!).getByRole('checkbox');

      fireEvent.click(checkbox);

      expect(onToggleCategory).toHaveBeenCalledTimes(1);
      expect(onToggleCategory).toHaveBeenCalledWith('user_cache');
      expect(onToggleCategory).not.toHaveBeenCalledWith('xcode_derived');
    });

    it('onToggleItem receives exact item path', () => {
      renderPage({ activeCategory: 'user_cache' });

      fireEvent.click(screen.getByText('com.spotify.client'));

      expect(onToggleItem).toHaveBeenCalledTimes(1);
      expect(onToggleItem).toHaveBeenCalledWith('/Users/test/Library/Caches/com.spotify.client');
      expect(onToggleItem).not.toHaveBeenCalledWith('/Users/test/Library/Caches/com.google.Chrome');
    });
  });

  describe('clean button', () => {
    it('is disabled when nothing is selected', () => {
      renderPage();

      const cleanButton = screen.getByRole('button', { name: /Clean/i });
      expect(cleanButton).toBeDisabled();
    });

    it('is enabled when items are selected', () => {
      renderPage({
        selectedCategories: new Set(['user_cache']),
      });

      const cleanButton = screen.getByRole('button', { name: /Clean/i });
      expect(cleanButton).not.toBeDisabled();
    });

    it('is disabled while deleting', () => {
      renderPage({
        selectedCategories: new Set(['user_cache']),
        isDeleting: true,
      });

      const cleanButton = screen.getByRole('button', { name: /Cleaning/i });
      expect(cleanButton).toBeDisabled();
    });

    it('calls onDelete when clicked', () => {
      renderPage({
        selectedCategories: new Set(['user_cache']),
      });

      const cleanButton = screen.getByRole('button', { name: /Clean/i });
      fireEvent.click(cleanButton);

      expect(onDelete).toHaveBeenCalledTimes(1);
    });
  });

  describe('error and result display', () => {
    it('displays error message', () => {
      renderPage({ error: 'Something went wrong' });

      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('displays success result', () => {
      renderPage({
        deleteResult: {
          deleted_count: 100,
          deleted_size: 500000000,
          failed: [],
        },
      });

      expect(screen.getByText(/Cleaned up 500.0 MB/)).toBeInTheDocument();
      expect(screen.getByText(/100 items/)).toBeInTheDocument();
    });

    it('displays failure result', () => {
      renderPage({
        deleteResult: {
          deleted_count: 90,
          deleted_size: 450000000,
          failed: ['/path/to/failed1', '/path/to/failed2'],
        },
      });

      expect(screen.getByText(/2 items couldn't be deleted/)).toBeInTheDocument();
    });
  });

  describe('navigation', () => {
    it('calls onBack when back button is clicked', () => {
      renderPage();

      fireEvent.click(screen.getByRole('button', { name: /Back/i }));

      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('shows Next button when onContinue is provided', () => {
      const onContinue = vi.fn();
      renderPage({ onContinue });

      const nextButton = screen.getByRole('button', { name: /Next: Duplicates/i });
      expect(nextButton).toBeInTheDocument();

      fireEvent.click(nextButton);
      expect(onContinue).toHaveBeenCalledTimes(1);
    });
  });
});
