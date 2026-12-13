/**
 * Tauri API Mocks for Testing
 * 
 * Provides mock implementations of Tauri commands for unit and integration tests.
 * These mocks intercept calls to @tauri-apps/api and return controlled responses.
 */

import { vi } from 'vitest';
import type { 
  JunkScanResult, 
  LargeFilesResult, 
  DuplicateScanResult, 
  DeleteResult,
  DiskExplorerResult,
} from '../../types';
import { 
  createMockJunkScanResult, 
  createMockLargeFilesResult, 
  createMockDuplicateScanResult,
  createMockDiskExplorerResult,
} from './scanResults';

/**
 * Mock invoke function that tracks calls and returns appropriate responses
 */
export function createMockInvoke() {
  const mockInvoke = vi.fn();
  
  // Track all delete_files calls for safety verification
  const deleteFileCalls: string[][] = [];
  
  mockInvoke.mockImplementation(async (cmd: string, args?: Record<string, unknown>) => {
    switch (cmd) {
      case 'scan_junk_files':
        return createMockJunkScanResult();
      
      case 'scan_large_files':
        return createMockLargeFilesResult();
      
      case 'scan_duplicate_files':
        return createMockDuplicateScanResult();
      
      case 'scan_disk_for_explorer':
        return createMockDiskExplorerResult();
      
      case 'delete_files': {
        const paths = args?.paths as string[] || [];
        deleteFileCalls.push([...paths]); // Store a copy
        return {
          deleted_count: paths.length,
          deleted_size: paths.length * 1000000, // 1MB per file for testing
          failed: [],
        } as DeleteResult;
      }
      
      case 'check_full_disk_access':
        return true;
      
      case 'is_dev_mode':
        return false;
      
      case 'reveal_in_finder':
        return undefined;
      
      case 'list_volumes':
        return [
          { name: 'Macintosh HD', path: '/', mount_point: '/' },
          { name: 'Home', path: '/Users/test', mount_point: '/Users/test' },
        ];
      
      default:
        console.warn(`Unmocked Tauri command: ${cmd}`);
        return undefined;
    }
  });
  
  return {
    invoke: mockInvoke,
    getDeleteFileCalls: () => deleteFileCalls,
    clearDeleteFileCalls: () => { deleteFileCalls.length = 0; },
    
    // Helper to set up specific return values
    mockReturnValueOnce: (cmd: string, value: unknown) => {
      mockInvoke.mockImplementationOnce(async (invokedCmd: string) => {
        if (invokedCmd === cmd) return value;
        // Fall through to default implementation for other commands
        return mockInvoke.getMockImplementation()?.(invokedCmd);
      });
    },
  };
}

/**
 * Mock for @tauri-apps/api/core module
 */
export function createTauriCoreMock() {
  const mockInvokeInstance = createMockInvoke();
  
  return {
    invoke: mockInvokeInstance.invoke,
    _mockInstance: mockInvokeInstance,
  };
}

/**
 * Mock for @tauri-apps/api/event module
 */
export function createTauriEventMock() {
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  
  const listen = vi.fn(async (event: string, handler: (payload: unknown) => void) => {
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event)!.add(handler);
    
    // Return unlisten function
    return () => {
      listeners.get(event)?.delete(handler);
    };
  });
  
  const emit = vi.fn(async (event: string, payload?: unknown) => {
    const handlers = listeners.get(event);
    if (handlers) {
      handlers.forEach(handler => handler({ payload }));
    }
  });
  
  return {
    listen,
    emit,
    // Helper to trigger events in tests
    _triggerEvent: (event: string, payload: unknown) => {
      const handlers = listeners.get(event);
      if (handlers) {
        handlers.forEach(handler => handler({ payload }));
      }
    },
  };
}

/**
 * Mock for @tauri-apps/api/app module
 */
export function createTauriAppMock() {
  return {
    getVersion: vi.fn().mockResolvedValue('1.0.0-test'),
    getName: vi.fn().mockResolvedValue('TidyFox'),
    getTauriVersion: vi.fn().mockResolvedValue('2.0.0'),
  };
}

/**
 * Setup all Tauri mocks for a test suite
 * Call this in beforeEach or at the top of your test file
 */
export function setupTauriMocks() {
  const coreMock = createTauriCoreMock();
  const eventMock = createTauriEventMock();
  const appMock = createTauriAppMock();
  
  vi.mock('@tauri-apps/api/core', () => coreMock);
  vi.mock('@tauri-apps/api/event', () => eventMock);
  vi.mock('@tauri-apps/api/app', () => appMock);
  
  return {
    core: coreMock,
    event: eventMock,
    app: appMock,
  };
}

/**
 * Type-safe helper to verify delete_files was called with specific paths
 */
export function expectDeletedPaths(
  mockInvoke: ReturnType<typeof createMockInvoke>['invoke'],
  expectedPaths: string[]
) {
  const deleteCall = mockInvoke.mock.calls.find(
    call => call[0] === 'delete_files'
  );
  
  if (!deleteCall) {
    throw new Error('delete_files was not called');
  }
  
  const actualPaths = (deleteCall[1] as { paths: string[] })?.paths || [];
  
  // Check that all expected paths are present
  for (const path of expectedPaths) {
    if (!actualPaths.includes(path)) {
      throw new Error(`Expected path "${path}" was not deleted. Actual paths: ${actualPaths.join(', ')}`);
    }
  }
  
  return actualPaths;
}

/**
 * Type-safe helper to verify certain paths were NOT deleted
 */
export function expectPathsNotDeleted(
  mockInvoke: ReturnType<typeof createMockInvoke>['invoke'],
  forbiddenPaths: string[]
) {
  const deleteCalls = mockInvoke.mock.calls.filter(
    call => call[0] === 'delete_files'
  );
  
  for (const call of deleteCalls) {
    const paths = (call[1] as { paths: string[] })?.paths || [];
    for (const forbidden of forbiddenPaths) {
      if (paths.includes(forbidden)) {
        throw new Error(`Forbidden path "${forbidden}" was deleted when it should not have been`);
      }
    }
  }
}
