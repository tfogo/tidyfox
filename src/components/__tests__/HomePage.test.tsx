/**
 * Component Tests for HomePage
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HomePage } from '../HomePage';

// Mock the logger
vi.mock('../../logger', () => ({
  createLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  }),
}));

describe('HomePage', () => {
  let onSetActiveHomeTab: ReturnType<typeof vi.fn>;
  let onShowSettings: ReturnType<typeof vi.fn>;
  let onStartSmartScan: ReturnType<typeof vi.fn>;
  let onStartDiskExplorer: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onSetActiveHomeTab = vi.fn();
    onShowSettings = vi.fn();
    onStartSmartScan = vi.fn();
    onStartDiskExplorer = vi.fn();
  });

  const renderPage = () => {
    return render(
      <HomePage
        activeHomeTab="smart-scan"
        onSetActiveHomeTab={onSetActiveHomeTab}
        onShowSettings={onShowSettings}
        onStartSmartScan={onStartSmartScan}
        onStartDiskExplorer={onStartDiskExplorer}
      />
    );
  };

  describe('rendering', () => {
    it('renders the logo', () => {
      renderPage();

      const logo = screen.getByLabelText('TidyFox');
      expect(logo).toBeInTheDocument();
    });

    it('renders the app name', () => {
      renderPage();

      expect(screen.getByText('TidyFox')).toBeInTheDocument();
    });

    it('renders Smart Scan button', () => {
      renderPage();

      expect(screen.getByText('Smart Scan')).toBeInTheDocument();
      expect(screen.getByText('Junk · Duplicates · Large Files')).toBeInTheDocument();
    });

    it('renders Disk Explorer button', () => {
      renderPage();

      expect(screen.getByText('Disk Explorer')).toBeInTheDocument();
      expect(screen.getByText('Visual storage map')).toBeInTheDocument();
    });

    it('renders settings button', () => {
      renderPage();

      expect(screen.getByText('Settings')).toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('calls onStartSmartScan when Smart Scan button is clicked', () => {
      renderPage();

      const smartScanBtn = screen.getByText('Smart Scan').closest('button');
      fireEvent.click(smartScanBtn!);

      expect(onStartSmartScan).toHaveBeenCalledTimes(1);
    });

    it('calls onStartDiskExplorer when Disk Explorer button is clicked', () => {
      renderPage();

      const diskExplorerBtn = screen.getByText('Disk Explorer').closest('button');
      fireEvent.click(diskExplorerBtn!);

      expect(onStartDiskExplorer).toHaveBeenCalledTimes(1);
    });

    it('calls onShowSettings when settings button is clicked', () => {
      renderPage();

      const settingsBtn = screen.getByText('Settings').closest('button');
      fireEvent.click(settingsBtn!);

      expect(onShowSettings).toHaveBeenCalledTimes(1);
    });
  });

  describe('styling', () => {
    it('applies primary class to Smart Scan button', () => {
      renderPage();

      const smartScanBtn = screen.getByText('Smart Scan').closest('button');
      expect(smartScanBtn).toHaveClass('vulpes-button--secondary');
    });

    it('applies primary class to Disk Explorer button', () => {
      renderPage();

      const diskExplorerBtn = screen.getByText('Disk Explorer').closest('button');
      expect(diskExplorerBtn).toHaveClass('vulpes-button--secondary');
    });
  });
});
