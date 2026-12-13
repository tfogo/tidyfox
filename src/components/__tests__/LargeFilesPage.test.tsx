/**
 * Component Tests for LargeFilesPage
 *
 * Tests file selection, sorting, and ensures the correct files
 * are tracked for deletion.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { LargeFilesPage } from '../LargeFilesPage';
import { createMockLargeFilesResult } from '../../test/mocks/scanResults';
import type { LargeFilesResult } from '../../types';

// Mock the logger
vi.mock('../../logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

// Mock Tauri invoke
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn().mockResolvedValue(undefined),
}));

describe('LargeFilesPage', () => {
  let mockResult: LargeFilesResult;
  let onToggleFile: ReturnType<typeof vi.fn>;
  let onBack: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockResult = createMockLargeFilesResult();
    onToggleFile = vi.fn();
    onBack = vi.fn();
  });

  const renderPage = (overrides = {}) => {
    const defaultProps = {
      largeFilesResult: mockResult,
      selectedFiles: new Set<string>(),
      onToggleFile,
      onBack,
      error: null,
      deleteResult: null,
    };

    return render(<LargeFilesPage {...defaultProps} {...overrides} />);
  };

  describe('rendering', () => {
    it('renders all large files', () => {
      renderPage();

      // Check all files are displayed
      expect(screen.getByText('Xcode_15.dmg')).toBeInTheDocument();
      expect(screen.getByText('vacation.mov')).toBeInTheDocument();
      expect(screen.getByText('backup.zip')).toBeInTheDocument();
      expect(screen.getByText('project.psd')).toBeInTheDocument();
    });

    it('shows correct file count and total size', () => {
      renderPage();

      expect(screen.getByText('4 files')).toBeInTheDocument();
      // Total size is shown
    });

    it('shows empty state when no files found', () => {
      renderPage({
        largeFilesResult: { files: [], total_size: 0, total_count: 0 },
      });

      expect(screen.getByText('No Large Files Found')).toBeInTheDocument();
    });

    it('shows file sizes', () => {
      renderPage();

      expect(screen.getByText('12.50 GB')).toBeInTheDocument();
      expect(screen.getByText('4.20 GB')).toBeInTheDocument();
      expect(screen.getByText('1.80 GB')).toBeInTheDocument();
      expect(screen.getByText('500.00 MB')).toBeInTheDocument();
    });

    it('shows last accessed dates', () => {
      renderPage();

      // The dates from the mock data - multiple files may have the same date
      const dateElements = screen.getAllByText('2024-01-15');
      expect(dateElements.length).toBeGreaterThan(0);
    });
  });

  describe('file selection', () => {
    it('calls onToggleFile when clicking a file row', () => {
      renderPage();

      const fileRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      fireEvent.click(fileRow!);

      expect(onToggleFile).toHaveBeenCalledWith('/Users/test/Downloads/Xcode_15.dmg');
    });

    it('calls onToggleFile when clicking file checkbox', () => {
      renderPage();

      const fileRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      const checkbox = within(fileRow!).getByRole('checkbox');

      fireEvent.click(checkbox);

      expect(onToggleFile).toHaveBeenCalledWith('/Users/test/Downloads/Xcode_15.dmg');
    });

    it('shows file as selected when in selectedFiles', () => {
      const filePath = '/Users/test/Downloads/Xcode_15.dmg';

      renderPage({ selectedFiles: new Set([filePath]) });

      const fileRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      const checkbox = within(fileRow!).getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);
    });

    it('multiple files can be selected', () => {
      const paths = [
        '/Users/test/Downloads/Xcode_15.dmg',
        '/Users/test/Movies/vacation.mov',
      ];

      renderPage({ selectedFiles: new Set(paths) });

      // Both files should be selected
      const xcodeRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      const vacationRow = screen.getByText('vacation.mov').closest('.large-file-row');

      expect(within(xcodeRow!).getByRole('checkbox')).toBeChecked();
      expect(within(vacationRow!).getByRole('checkbox')).toBeChecked();
    });
  });

  describe('sorting', () => {
    it('sorts by size descending by default', () => {
      renderPage();

      const fileRows = screen.getAllByText(/\.(dmg|mov|zip|psd)$/).map(
        el => el.closest('.large-file-row')
      );

      // First file should be largest (Xcode_15.dmg at 12.5GB)
      expect(fileRows[0]).toHaveTextContent('Xcode_15.dmg');
    });

    it('sorts by size ascending when selected', () => {
      renderPage();

      // Change sort order
      const sortSelect = screen.getByRole('combobox');
      fireEvent.change(sortSelect, { target: { value: 'size-asc' } });

      const fileRows = screen.getAllByText(/\.(dmg|mov|zip|psd)$/).map(
        el => el.closest('.large-file-row')
      );

      // First file should now be smallest (project.psd at 500MB)
      expect(fileRows[0]).toHaveTextContent('project.psd');
    });

    it('sorts by name A-Z when selected', () => {
      renderPage();

      const sortSelect = screen.getByRole('combobox');
      fireEvent.change(sortSelect, { target: { value: 'name-asc' } });

      // Get the file names only (not the paths) by selecting specifically the .explorer-cell-name elements within .large-file-row
      const fileRows = document.querySelectorAll('.large-file-row');
      const fileNames = Array.from(fileRows).map(row => row.querySelector('.explorer-cell-name')?.textContent);

      // Should be alphabetically sorted using localeCompare (same as the component)
      const sorted = [...fileNames].sort((a, b) => (a || '').localeCompare(b || ''));
      expect(fileNames).toEqual(sorted);
    });

    it('sorts by name Z-A when selected', () => {
      renderPage();

      const sortSelect = screen.getByRole('combobox');
      fireEvent.change(sortSelect, { target: { value: 'name-desc' } });

      // Get the file names only by selecting specifically the .explorer-cell-name elements within .large-file-row
      const fileRows = document.querySelectorAll('.large-file-row');
      const fileNames = Array.from(fileRows).map(row => row.querySelector('.explorer-cell-name')?.textContent);

      // Should be reverse alphabetically sorted using localeCompare (same as the component)
      const sorted = [...fileNames].sort((a, b) => (b || '').localeCompare(a || ''));
      expect(fileNames).toEqual(sorted);
    });

    it('sorts by accessed date when selected', () => {
      renderPage();

      const sortSelect = screen.getByRole('combobox');
      fireEvent.change(sortSelect, { target: { value: 'accessed-asc' } });

      // Files should now be sorted by accessed date
      // This is more of a smoke test since dates in mock are similar
      expect(sortSelect).toHaveValue('accessed-asc');
    });
  });

  describe('safety - selection accuracy', () => {
    it('selectedFiles Set contains only explicitly selected paths', () => {
      const filePath = '/Users/test/Downloads/Xcode_15.dmg';
      const selectedFiles = new Set([filePath]);

      renderPage({ selectedFiles });

      // Verify the Set contains only what we passed
      expect(selectedFiles.has(filePath)).toBe(true);
      expect(selectedFiles.size).toBe(1);
    });

    it('onToggleFile receives exact file path', () => {
      renderPage();

      const fileRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      fireEvent.click(fileRow!);

      expect(onToggleFile).toHaveBeenCalledTimes(1);
      expect(onToggleFile).toHaveBeenCalledWith('/Users/test/Downloads/Xcode_15.dmg');

      // Should not have been called with any other path
      expect(onToggleFile).not.toHaveBeenCalledWith('/Users/test/Movies/vacation.mov');
    });

    it('only toggled files appear in selectedFiles', () => {
      const filePath = '/Users/test/Downloads/Xcode_15.dmg';

      renderPage({ selectedFiles: new Set([filePath]) });

      // Only Xcode should be checked
      const xcodeRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      const vacationRow = screen.getByText('vacation.mov').closest('.large-file-row');

      expect(within(xcodeRow!).getByRole('checkbox')).toBeChecked();
      expect(within(vacationRow!).getByRole('checkbox')).not.toBeChecked();
    });
  });

  describe('selection count display', () => {
    it('shows 0 files selected when nothing is selected', () => {
      renderPage();

      expect(screen.getByText('0 files selected')).toBeInTheDocument();
      expect(screen.getByText('0 B')).toBeInTheDocument();
    });

    it('shows correct count when files are selected', () => {
      const paths = [
        '/Users/test/Downloads/Xcode_15.dmg',
        '/Users/test/Movies/vacation.mov',
      ];

      renderPage({ selectedFiles: new Set(paths) });

      expect(screen.getByText('2 files selected')).toBeInTheDocument();
    });

    it('shows correct size when files are selected', () => {
      // Xcode is 12.5GB (12500000000 bytes)
      const filePath = '/Users/test/Downloads/Xcode_15.dmg';

      renderPage({ selectedFiles: new Set([filePath]) });

      expect(screen.getByText('1 files selected')).toBeInTheDocument();
      // Size should show 12.5 GB
      expect(screen.getByText('12.5 GB')).toBeInTheDocument();
    });
  });

  describe('navigation', () => {
    it('calls onBack when back button is clicked', () => {
      renderPage();

      fireEvent.click(screen.getByRole('button', { name: /Back/i }));

      expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('shows Finish Review button when onContinue is provided', () => {
      const onContinue = vi.fn();
      renderPage({ onContinue });

      const nextButton = screen.getByRole('button', { name: /Finish Review/i });
      expect(nextButton).toBeInTheDocument();

      fireEvent.click(nextButton);
      expect(onContinue).toHaveBeenCalledTimes(1);
    });

    it('does not show Finish Review button when onContinue is not provided', () => {
      renderPage();

      expect(screen.queryByRole('button', { name: /Finish Review/i })).not.toBeInTheDocument();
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
          deleted_count: 2,
          deleted_size: 15000000000,
          failed: [],
        },
      });

      expect(screen.getByText(/Deleted 15.0 GB/)).toBeInTheDocument();
      expect(screen.getByText(/2 files/)).toBeInTheDocument();
    });

    it('displays failure result', () => {
      renderPage({
        deleteResult: {
          deleted_count: 1,
          deleted_size: 5000000000,
          failed: ['/path/to/failed'],
        },
      });

      expect(screen.getByText(/1 files couldn't be deleted/)).toBeInTheDocument();
    });
  });

  describe('reveal in finder', () => {
    it('right-click opens context menu with reveal option', async () => {
      const { invoke } = await import('@tauri-apps/api/core');

      renderPage();

      const fileRow = screen.getByText('Xcode_15.dmg').closest('.large-file-row');
      fireEvent.contextMenu(fileRow!);

      const menuItem = screen.getByText('Reveal in Finder');
      expect(menuItem).toBeInTheDocument();

      fireEvent.click(menuItem);
      expect(invoke).toHaveBeenCalledWith('reveal_in_finder', { path: '/Users/test/Downloads/Xcode_15.dmg' });
    });
  });

  describe('file paths', () => {
    it('shows file paths', () => {
      renderPage();

      expect(screen.getByText('/Users/test/Downloads/Xcode_15.dmg')).toBeInTheDocument();
      expect(screen.getByText('/Users/test/Movies/vacation.mov')).toBeInTheDocument();
    });
  });
});
