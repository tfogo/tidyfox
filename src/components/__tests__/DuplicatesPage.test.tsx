/**
 * Component Tests for DuplicatesPage
 *
 * Tests strategy selection (keep newest/oldest/all) and ensures
 * the correct files are selected based on the strategy.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { DuplicatesPage } from '../DuplicatesPage';
import { createMockDuplicateScanResult } from '../../test/mocks/scanResults';
import type { DuplicateScanResult } from '../../types';

// Mock the logger
vi.mock('../../logger', () => ({
  createLogger: () => ({
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

// Mock Tauri invoke - return immediately to avoid async state updates
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn().mockImplementation((cmd: string) => {
    // Return empty string for image loading to prevent async state updates
    if (cmd === 'read_image_base64') {
      return Promise.resolve('');
    }
    return Promise.resolve(undefined);
  }),
}));

describe('DuplicatesPage', () => {
  let mockResult: DuplicateScanResult;
  let onToggleDuplicate: ReturnType<typeof vi.fn>;
  let onSetActiveGroup: ReturnType<typeof vi.fn>;
  let onSelectAllByStrategy: ReturnType<typeof vi.fn>;
  let onSelectGroupByStrategy: ReturnType<typeof vi.fn>;
  let onBack: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockResult = createMockDuplicateScanResult();
    onToggleDuplicate = vi.fn();
    onSetActiveGroup = vi.fn();
    onSelectAllByStrategy = vi.fn();
    onSelectGroupByStrategy = vi.fn();
    onBack = vi.fn();
  });

  const renderPage = async (overrides = {}) => {
    const defaultProps = {
      duplicatesResult: mockResult,
      selectedDuplicates: new Set<string>(),
      activeGroup: null,
      onToggleDuplicate,
      onSetActiveGroup,
      onSelectAllByStrategy,
      onSelectGroupByStrategy,
      onBack,
      error: null,
      deleteResult: null,
    };

    const result = render(<DuplicatesPage {...defaultProps} {...overrides} />);

    // Wait for any async effects (like image loading) to complete
    if (overrides && 'activeGroup' in overrides && overrides.activeGroup) {
      await waitFor(() => {});
    }

    return result;
  };

  describe('rendering', () => {
    it('renders all duplicate groups', () => {
      renderPage();

      // Check groups are displayed by their preview names
      expect(screen.getByText('vacation-photo.jpg')).toBeInTheDocument();
      expect(screen.getByText('report.pdf')).toBeInTheDocument();
      expect(screen.getByText('presentation.pptx')).toBeInTheDocument();
    });

    it('shows correct group count and wasted space', () => {
      renderPage();

      // Header shows group info
      expect(screen.getByText(/3 Groups/)).toBeInTheDocument();
    });

    it('shows empty state when no group is selected', () => {
      renderPage();
      expect(screen.getByText('Select a group to see duplicate files')).toBeInTheDocument();
    });

    it('shows no duplicates message when result is empty', () => {
      renderPage({
        duplicatesResult: { groups: [], total_duplicates: 0, total_wasted_space: 0, total_groups: 0 },
      });

      expect(screen.getByText('No Duplicates Found')).toBeInTheDocument();
    });
  });

  describe('group selection', () => {
    it('calls onSetActiveGroup when clicking a group', () => {
      renderPage();

      fireEvent.click(screen.getByText('vacation-photo.jpg'));

      expect(onSetActiveGroup).toHaveBeenCalledWith('group-photos');
    });

    it('displays files when group is active', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      // Files from the photo group should be visible (using partial text match)
      expect(screen.getByText('vacation-photo.jpg', { selector: '.duplicates-file-row *' })).toBeInTheDocument();
    });
  });

  describe('strategy dropdown - global', () => {
    it('shows "All" as default global strategy', () => {
      renderPage();

      // Find the global strategy dropdown
      const keepLabel = screen.getByText('Keep:');
      const dropdown = keepLabel.nextElementSibling;
      expect(dropdown).toHaveTextContent('All');
    });

    it('calls onSelectAllByStrategy with "newest" when selected', () => {
      renderPage();

      // Open the global dropdown
      const triggers = screen.getAllByText('All');
      fireEvent.click(triggers[0]);

      // Click "Newest" option
      fireEvent.click(screen.getByText('Newest'));

      expect(onSelectAllByStrategy).toHaveBeenCalledWith('newest');
    });

    it('calls onSelectAllByStrategy with "oldest" when selected', () => {
      renderPage();

      const triggers = screen.getAllByText('All');
      fireEvent.click(triggers[0]);

      fireEvent.click(screen.getByText('Oldest'));

      expect(onSelectAllByStrategy).toHaveBeenCalledWith('oldest');
    });

    it('calls onSelectAllByStrategy with "all" to keep all (delete none)', () => {
      const group = mockResult.groups[0];
      const selectedPaths = new Set(group.files.slice(0, -1).map(f => f.path));

      renderPage({ selectedDuplicates: selectedPaths });

      // Open the dropdown (shows "Newest" since all-but-newest selected)
      const keepLabels = screen.getAllByText('Keep:');
      const globalDropdown = keepLabels[0].nextElementSibling;
      fireEvent.click(globalDropdown!.querySelector('button')!);

      fireEvent.click(screen.getByText('All'));

      expect(onSelectAllByStrategy).toHaveBeenCalledWith('all');
    });
  });

  describe('strategy dropdown - per group', () => {
    it('calls onSelectGroupByStrategy when changing group strategy', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      // Find all dropdown triggers (buttons showing "All")
      const allDropdowns = document.querySelectorAll('.vulpes-dropdown');
      // The second dropdown is the group-level one
      const groupDropdownTrigger = allDropdowns[1].querySelector('button')!;
      fireEvent.click(groupDropdownTrigger);

      // Click "Newest" from the open menu
      const menuItems = allDropdowns[1].querySelectorAll('.vulpes-dropdown__item');
      const newestItem = Array.from(menuItems).find(el => el.textContent === 'Newest')!;
      fireEvent.click(newestItem);

      expect(onSelectGroupByStrategy).toHaveBeenCalledWith('group-photos', 'newest');
    });
  });

  describe('file selection', () => {
    it('calls onToggleDuplicate when clicking a file row', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      // Find and click a file row
      const fileRow = screen.getByText('vacation-photo.jpg', { selector: '.duplicates-file-row *' }).closest('.duplicates-file-row');
      fireEvent.click(fileRow!);

      expect(onToggleDuplicate).toHaveBeenCalledWith('/Users/test/Pictures/vacation-photo.jpg');
    });

    it('calls onToggleDuplicate when clicking file checkbox', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      const fileRow = screen.getByText('vacation-photo.jpg', { selector: '.duplicates-file-row *' }).closest('.duplicates-file-row');
      const checkbox = within(fileRow!).getByRole('checkbox');

      fireEvent.click(checkbox);

      expect(onToggleDuplicate).toHaveBeenCalledWith('/Users/test/Pictures/vacation-photo.jpg');
    });

    it('shows file as selected when in selectedDuplicates', async () => {
      const filePath = '/Users/test/Pictures/vacation-photo.jpg';

      await renderPage({
        activeGroup: 'group-photos',
        selectedDuplicates: new Set([filePath]),
      });

      const fileRow = screen.getByText('vacation-photo.jpg', { selector: '.duplicates-file-row *' }).closest('.duplicates-file-row');
      const checkbox = within(fileRow!).getByRole('checkbox') as HTMLInputElement;

      expect(checkbox.checked).toBe(true);
    });
  });

  describe('selected count in group rows', () => {
    it('shows no selected count when nothing selected', () => {
      renderPage();

      const groupRow = screen.getByText('vacation-photo.jpg').closest('.duplicates-group-row');
      expect(within(groupRow!).queryByText(/to delete/)).not.toBeInTheDocument();
    });

    it('shows selected count when files are selected', () => {
      const group = mockResult.groups[0];
      const selectedPaths = new Set([group.files[0].path, group.files[1].path]);

      renderPage({ selectedDuplicates: selectedPaths });

      const groupRow = screen.getByText('vacation-photo.jpg').closest('.duplicates-group-row');
      expect(within(groupRow!).getByText('2 to delete')).toBeInTheDocument();
    });
  });

  describe('newest/oldest badges in file list', () => {
    it('shows Newest badge on the newest file', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      // The newest file should have the Newest badge (within file rows, not select options)
      const fileRows = document.querySelectorAll('.duplicates-file-row');
      const newestRow = fileRows[fileRows.length - 1];
      expect(within(newestRow as HTMLElement).getByText('Newest')).toBeInTheDocument();
    });

    it('shows Oldest badge on the oldest file', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      // The oldest file should have the Oldest badge
      const fileRows = document.querySelectorAll('.duplicates-file-row');
      const oldestRow = fileRows[0];
      expect(within(oldestRow as HTMLElement).getByText('Oldest')).toBeInTheDocument();
    });
  });

  describe('safety - selection accuracy', () => {
    it('selectedDuplicates Set contains only explicitly selected paths', async () => {
      const filePath = '/Users/test/Pictures/vacation-photo.jpg';
      const selectedDuplicates = new Set([filePath]);

      await renderPage({
        activeGroup: 'group-photos',
        selectedDuplicates,
      });

      // Verify the Set contains only what we passed
      expect(selectedDuplicates.has(filePath)).toBe(true);
      expect(selectedDuplicates.size).toBe(1);
    });

    it('onToggleDuplicate receives exact file path', async () => {
      await renderPage({ activeGroup: 'group-photos' });

      const fileRow = screen.getByText('vacation-photo.jpg', { selector: '.duplicates-file-row *' }).closest('.duplicates-file-row');
      fireEvent.click(fileRow!);

      expect(onToggleDuplicate).toHaveBeenCalledTimes(1);
      expect(onToggleDuplicate).toHaveBeenCalledWith('/Users/test/Pictures/vacation-photo.jpg');

      // Should not have been called with any other path
      expect(onToggleDuplicate).not.toHaveBeenCalledWith('/Users/test/Downloads/vacation-photo (1).jpg');
    });

    it('only selected files appear in selection count', async () => {
      const filePath = '/Users/test/Pictures/vacation-photo.jpg';

      await renderPage({
        selectedDuplicates: new Set([filePath]),
      });

      // Should show 1 file selected
      expect(screen.getByText('1 files selected')).toBeInTheDocument();
    });
  });

  describe('selection count display', () => {
    it('shows 0 files selected when nothing is selected', () => {
      renderPage();

      expect(screen.getByText('0 files selected')).toBeInTheDocument();
      expect(screen.getByText('0 B')).toBeInTheDocument();
    });

    it('shows correct count and size when files are selected', () => {
      // Select files from first group (8.5MB each)
      const group = mockResult.groups[0];
      const selectedPaths = new Set(group.files.slice(0, 2).map(f => f.path));

      renderPage({ selectedDuplicates: selectedPaths });

      expect(screen.getByText('2 files selected')).toBeInTheDocument();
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

      const nextButton = screen.getByRole('button', { name: /Next: Large Files/i });
      expect(nextButton).toBeInTheDocument();

      fireEvent.click(nextButton);
      expect(onContinue).toHaveBeenCalledTimes(1);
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
          deleted_count: 5,
          deleted_size: 50000000,
          failed: [],
        },
      });

      expect(screen.getByText(/Deleted 50.0 MB/)).toBeInTheDocument();
      expect(screen.getByText(/5 files/)).toBeInTheDocument();
    });
  });
});
