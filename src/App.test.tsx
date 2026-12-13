/**
 * App-level tests: first-run sequence, Smart Scan clean, Disk Explorer confirmation.
 *
 * These render the real App with the Tauri IPC mocked, so they cover the flows
 * that decide when scans start and when deletion happens.
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import type { TreemapNode } from './types';
import {
  createMockJunkScanResult,
  createMockLargeFilesResult,
  createMockDuplicateScanResult,
} from './test/mocks/scanResults';

const ipc = vi.hoisted(() => ({
  calls: [] as Array<[string, Record<string, unknown> | undefined]>,
  fullDiskAccess: true,
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async (cmd: string, args?: Record<string, unknown>) => {
    ipc.calls.push([cmd, args]);
    switch (cmd) {
      case 'check_full_disk_access':
        return ipc.fullDiskAccess;
      case 'is_dev_mode':
        return false;
      case 'scan_junk_files':
        return createMockJunkScanResult();
      case 'scan_large_files':
        return createMockLargeFilesResult();
      case 'scan_duplicate_files':
        return createMockDuplicateScanResult();
      case 'delete_files': {
        const paths = (args?.paths as string[]) ?? [];
        return { deleted_count: paths.length, deleted_size: 1, failed: [] };
      }
      case 'list_volumes':
        return [
          { name: 'Home', path: '/Users/test', total_space: 1000, available_space: 500, is_home: true },
        ];
      case 'scan_disk_for_explorer':
        return createExplorerResult();
      case 'get_file_info':
        return {
          name: 'big.bin',
          path: args?.path,
          size: 1,
          size_formatted: '1 B',
          is_dir: false,
          file_type: 'bin',
          modified: null,
          created: null,
          last_accessed: null,
          item_count: null,
        };
      default:
        return undefined;
    }
  }),
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(async () => () => {}),
}));

vi.mock('@tauri-apps/api/app', () => ({
  getVersion: vi.fn(async () => '1.0.0'),
}));

vi.mock('./lib/windowSize', () => ({
  setHomeWindowSize: vi.fn(async () => {}),
  setFullWindowSize: vi.fn(async () => {}),
}));

vi.mock('./logger', () => ({
  createLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  }),
}));

// The canvas treemap can't be driven in jsdom; this stand-in selects the first child.
vi.mock('./components/Treemap', () => ({
  Treemap: ({ root, onNodeClick }: { root: TreemapNode; onNodeClick: (node: TreemapNode) => void }) => (
    <button onClick={() => onNodeClick(root.children![0])}>pick</button>
  ),
}));

// jsdom has no ResizeObserver (used by the Vulpes Breadcrumb in Disk Explorer).
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
});

import App from './App';

const FIRST_RUN_KEY = 'tidyfox_first_run_done';

function createExplorerResult() {
  const file: TreemapNode = {
    name: 'big.bin',
    path: '/Users/test/Downloads/big.bin',
    size: 1,
    size_formatted: '1 B',
    is_dir: false,
    category: 'other',
    total_files: 1,
    total_folders: 0,
  };
  const root: TreemapNode = {
    name: 'test',
    path: '/Users/test',
    size: 1,
    size_formatted: '1 B',
    is_dir: true,
    category: 'other',
    children: [file],
    total_files: 1,
    total_folders: 1,
  };
  return { root, total_size: 1, total_files: 1, total_folders: 1 };
}

const count = (cmd: string) => ipc.calls.filter(([c]) => c === cmd).length;

const settle = () => act(async () => {
  await new Promise((resolve) => setTimeout(resolve, 50));
});

// main.tsx renders App inside StrictMode, which runs mount effects twice in development.
const renderStrict = () => render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

describe('App', () => {
  beforeEach(() => {
    ipc.calls.length = 0;
    ipc.fullDiskAccess = true;
    localStorage.clear();
  });

  describe('first run', () => {
    it('shows the permission screen without Full Disk Access', async () => {
      ipc.fullDiskAccess = false;
      renderStrict();

      expect(await screen.findByText('Get started by enabling disk access')).toBeInTheDocument();
      await settle();
      expect(count('scan_junk_files')).toBe(0);
    });

    it('starts exactly one Smart Scan on first run with Full Disk Access and sets the marker', async () => {
      renderStrict();

      await waitFor(() => expect(count('scan_junk_files')).toBe(1));
      await settle();
      // StrictMode ran the startup permission check twice, yet only one scan started
      expect(count('check_full_disk_access')).toBe(2);
      expect(count('scan_junk_files')).toBe(1);
      expect(count('scan_large_files')).toBe(1);
      expect(count('scan_duplicate_files')).toBe(1);
      expect(localStorage.getItem(FIRST_RUN_KEY)).toBe('true');
      // First run doesn't write tidyfox_settings
      expect(localStorage.getItem('tidyfox_settings')).toBeNull();
    });

    it('lands on Home without scanning when the marker is set', async () => {
      localStorage.setItem(FIRST_RUN_KEY, 'true');
      renderStrict();

      expect(await screen.findByText('Smart Scan')).toBeInTheDocument();
      await settle();
      expect(count('scan_junk_files')).toBe(0);
      expect(count('scan_large_files')).toBe(0);
      expect(count('scan_duplicate_files')).toBe(0);
    });

    it('starts one Smart Scan after Full Disk Access is granted from the permission screen', async () => {
      ipc.fullDiskAccess = false;
      renderStrict();

      await screen.findByText('Get started by enabling disk access');
      ipc.fullDiskAccess = true;
      fireEvent.click(screen.getByRole('button', { name: /I've Enabled It/i }));

      await waitFor(() => expect(count('scan_junk_files')).toBe(1));
      await settle();
      expect(count('scan_junk_files')).toBe(1);
      expect(localStorage.getItem(FIRST_RUN_KEY)).toBe('true');
    });
  });

  it('Smart Scan: Clean deletes after review with no license prompt', async () => {
    localStorage.setItem(FIRST_RUN_KEY, 'true');
    render(<App />);

    fireEvent.click(await screen.findByText('Smart Scan'));
    fireEvent.click(await screen.findByRole('button', { name: /Start Review/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Next: Duplicates/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Next: Large Files/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Finish Review/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^Clean /i }));

    await waitFor(() => expect(count('delete_files')).toBeGreaterThan(0));
  });

  it('Disk Explorer: Delete asks for confirmation before deleting', async () => {
    localStorage.setItem(FIRST_RUN_KEY, 'true');
    render(<App />);

    fireEvent.click(await screen.findByText('Disk Explorer'));
    fireEvent.click(await screen.findByRole('button', { name: 'pick' }));
    fireEvent.click(await screen.findByRole('button', { name: /Mark for Deletion/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Delete 1 item?')).toBeInTheDocument();
    await settle();
    expect(count('delete_files')).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Delete Permanently' }));
    await waitFor(() => expect(count('delete_files')).toBe(1));
    const deleteCall = ipc.calls.find(([cmd]) => cmd === 'delete_files');
    expect(deleteCall?.[1]).toEqual({ paths: ['/Users/test/Downloads/big.bin'] });
  });
});
