/**
 * Component Tests for LoadingScreen components
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoadingScreen, DeletingScreen, StartupScreen } from '../LoadingScreen';
import type { ScanProgress } from '../../types';

describe('LoadingScreen', () => {
  const defaultProps = {
    selectedTask: 'junk' as const,
    scanProgress: 'Scanning...',
    explorerScanProgress: null,
    onCancelExplorerScan: vi.fn(),
  };

  describe('standard loading screen', () => {
    it('renders with scan-everything task', () => {
      render(<LoadingScreen {...defaultProps} selectedTask="scan-everything" />);

      expect(screen.getByText('Scanning your Mac...')).toBeInTheDocument();
    });

    it('renders with null task', () => {
      render(<LoadingScreen {...defaultProps} selectedTask={null} />);

      expect(screen.getByText('Scanning your Mac...')).toBeInTheDocument();
    });

    it('renders with disk-explorer task (no progress)', () => {
      render(<LoadingScreen {...defaultProps} selectedTask="disk-explorer" />);

      expect(screen.getByText('Mapping Your Disk...')).toBeInTheDocument();
    });

    it('displays scan progress message', () => {
      render(<LoadingScreen {...defaultProps} scanProgress="50% complete" />);

      expect(screen.getByText('50% complete')).toBeInTheDocument();
    });

    it('displays "Initializing..." when no progress', () => {
      render(<LoadingScreen {...defaultProps} scanProgress="" />);

      expect(screen.getByText('Initializing...')).toBeInTheDocument();
    });

    it('renders progress bar', () => {
      render(<LoadingScreen {...defaultProps} />);

      expect(document.querySelector('.progress-bar')).toBeInTheDocument();
      expect(document.querySelector('.progress-bar-fill')).toBeInTheDocument();
    });

    it('renders scan animation circles', () => {
      render(<LoadingScreen {...defaultProps} />);

      expect(document.querySelector('.scan-circle-1')).toBeInTheDocument();
      expect(document.querySelector('.scan-circle-2')).toBeInTheDocument();
      expect(document.querySelector('.scan-circle-3')).toBeInTheDocument();
    });
  });

  describe('disk explorer loading screen with progress', () => {
    const explorerProgress: ScanProgress = {
      current_folder: '/Users/test/Documents',
      current_file: 'file.txt',
      folders_scanned: 150,
      files_scanned: 2500,
      bytes_scanned: 5000000000, // 5 GB
      percent_complete: 45.5,
    };

    it('renders explorer-specific UI when progress is provided', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      expect(screen.getByText('Mapping Your Disk...')).toBeInTheDocument();
      expect(document.querySelector('.explorer-loading')).toBeInTheDocument();
    });

    it('displays progress percentage', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      expect(screen.getByText('46%')).toBeInTheDocument(); // Rounded
    });

    it('displays folder and file counts', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      expect(screen.getByText('150 folders')).toBeInTheDocument();
      expect(screen.getByText('2,500 files')).toBeInTheDocument();
    });

    it('displays bytes scanned formatted', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      expect(screen.getByText('5.0 GB')).toBeInTheDocument();
    });

    it('displays current path being scanned', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      expect(screen.getByText('file.txt')).toBeInTheDocument();
    });

    it('shows header with back chevron and title', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      expect(screen.getByText('Disk Explorer')).toBeInTheDocument();
      expect(document.querySelector('.back-chevron')).toBeInTheDocument();
    });

    it('calls onCancelExplorerScan when back chevron is clicked', () => {
      const onCancel = vi.fn();
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
          onCancelExplorerScan={onCancel}
        />
      );

      fireEvent.click(document.querySelector('.back-chevron')!);

      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('truncates long paths', () => {
      const longPath: ScanProgress = {
        ...explorerProgress,
        current_file: '/Users/test/Documents/Very/Long/Path/That/Should/Be/Truncated/In/The/Middle/file.txt',
      };

      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={longPath}
        />
      );

      // The path should be truncated (contains ellipsis)
      const pathElement = document.querySelector('.path');
      expect(pathElement?.textContent).toContain('…');
    });

    it('fills progress bar based on percentage', () => {
      render(
        <LoadingScreen
          {...defaultProps}
          selectedTask="disk-explorer"
          explorerScanProgress={explorerProgress}
        />
      );

      const progressFill = document.querySelector('.vulpes-progress-bar__fill') as HTMLElement;
      expect(progressFill.style.width).toBe('45.5%');
    });
  });
});

describe('DeletingScreen', () => {
  it('renders deleting message', () => {
    render(<DeletingScreen />);

    expect(screen.getByText('Cleaning up...')).toBeInTheDocument();
    expect(screen.getByText('Removing selected files')).toBeInTheDocument();
  });

  it('renders delete animation', () => {
    render(<DeletingScreen />);

    expect(document.querySelector('.delete-animation')).toBeInTheDocument();
  });
});

describe('StartupScreen', () => {
  it('renders startup message', () => {
    render(<StartupScreen />);

    expect(screen.getByText('Starting TidyFox...')).toBeInTheDocument();
  });

  it('renders spinner', () => {
    render(<StartupScreen />);

    expect(document.querySelector('.vulpes-spinner')).toBeInTheDocument();
  });
});
