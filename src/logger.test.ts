/**
 * Unit Tests for Logger
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createLogger, log, getLogPath } from './logger';

// Mock Tauri invoke
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

import { invoke } from '@tauri-apps/api/core';

describe('createLogger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a logger with all log methods', () => {
    const logger = createLogger('TestContext');
    
    expect(logger.info).toBeDefined();
    expect(logger.warn).toBeDefined();
    expect(logger.error).toBeDefined();
    expect(logger.debug).toBeDefined();
  });

  describe('info', () => {
    it('logs to console with context', () => {
      const logger = createLogger('TestContext');
      logger.info('Test message');
      
      expect(console.info).toHaveBeenCalledWith('[TestContext]', 'Test message');
    });

    it('sends log to backend', () => {
      const logger = createLogger('TestContext');
      logger.info('Test message');
      
      expect(invoke).toHaveBeenCalledWith('log_frontend', {
        level: 'info',
        message: 'Test message',
        context: 'TestContext',
      });
    });

    it('appends extra context when provided', () => {
      const logger = createLogger('TestContext');
      logger.info('Test message', 'SubContext');
      
      expect(console.info).toHaveBeenCalledWith('[TestContext:SubContext]', 'Test message');
      expect(invoke).toHaveBeenCalledWith('log_frontend', {
        level: 'info',
        message: 'Test message',
        context: 'TestContext:SubContext',
      });
    });
  });

  describe('warn', () => {
    it('logs to console with context', () => {
      const logger = createLogger('TestContext');
      logger.warn('Warning message');
      
      expect(console.warn).toHaveBeenCalledWith('[TestContext]', 'Warning message');
    });

    it('sends log to backend', () => {
      const logger = createLogger('TestContext');
      logger.warn('Warning message');
      
      expect(invoke).toHaveBeenCalledWith('log_frontend', {
        level: 'warn',
        message: 'Warning message',
        context: 'TestContext',
      });
    });

    it('appends extra context when provided', () => {
      const logger = createLogger('TestContext');
      logger.warn('Warning message', 'SubContext');
      
      expect(console.warn).toHaveBeenCalledWith('[TestContext:SubContext]', 'Warning message');
    });
  });

  describe('error', () => {
    it('logs to console with context', () => {
      const logger = createLogger('TestContext');
      logger.error('Error message');
      
      expect(console.error).toHaveBeenCalledWith('[TestContext]', 'Error message');
    });

    it('sends log to backend', () => {
      const logger = createLogger('TestContext');
      logger.error('Error message');
      
      expect(invoke).toHaveBeenCalledWith('log_frontend', {
        level: 'error',
        message: 'Error message',
        context: 'TestContext',
      });
    });
  });

  describe('debug', () => {
    it('logs to console with context', () => {
      const logger = createLogger('TestContext');
      logger.debug('Debug message');
      
      expect(console.debug).toHaveBeenCalledWith('[TestContext]', 'Debug message');
    });

    it('sends log to backend', () => {
      const logger = createLogger('TestContext');
      logger.debug('Debug message');
      
      expect(invoke).toHaveBeenCalledWith('log_frontend', {
        level: 'debug',
        message: 'Debug message',
        context: 'TestContext',
      });
    });
  });

  describe('backend failure handling', () => {
    it('logs error to console when backend invoke fails', async () => {
      (invoke as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Backend error'));
      
      const logger = createLogger('TestContext');
      logger.info('Test message');
      
      // Wait for the async operation to complete
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(console.error).toHaveBeenCalledWith(
        'Failed to send log to backend:',
        expect.any(Error)
      );
    });
  });
});

describe('log (global logger)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is a logger with App context', () => {
    log.info('Test from global logger');
    
    expect(console.info).toHaveBeenCalledWith('[App]', 'Test from global logger');
  });
});

describe('getLogPath', () => {
  it('calls invoke with get_log_path command', async () => {
    (invoke as ReturnType<typeof vi.fn>).mockResolvedValue('/path/to/logs');
    
    const result = await getLogPath();
    
    expect(invoke).toHaveBeenCalledWith('get_log_path');
    expect(result).toBe('/path/to/logs');
  });
});
