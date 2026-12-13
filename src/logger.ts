import { invoke } from "@tauri-apps/api/core";

type LogLevel = "info" | "warn" | "error" | "debug";

interface Logger {
  info: (message: string, context?: string) => void;
  warn: (message: string, context?: string) => void;
  error: (message: string, context?: string) => void;
  debug: (message: string, context?: string) => void;
}

/**
 * Send a log message to the backend for file logging
 */
async function sendLog(level: LogLevel, message: string, context?: string): Promise<void> {
  try {
    await invoke("log_frontend", { level, message, context });
  } catch (e) {
    // If backend logging fails, at least log to console
    console.error("Failed to send log to backend:", e);
  }
}

/**
 * Create a logger with the given context
 */
export function createLogger(context: string): Logger {
  return {
    info: (message: string, extraContext?: string) => {
      const ctx = extraContext ? `${context}:${extraContext}` : context;
      console.info(`[${ctx}]`, message);
      sendLog("info", message, ctx);
    },
    warn: (message: string, extraContext?: string) => {
      const ctx = extraContext ? `${context}:${extraContext}` : context;
      console.warn(`[${ctx}]`, message);
      sendLog("warn", message, ctx);
    },
    error: (message: string, extraContext?: string) => {
      const ctx = extraContext ? `${context}:${extraContext}` : context;
      console.error(`[${ctx}]`, message);
      sendLog("error", message, ctx);
    },
    debug: (message: string, extraContext?: string) => {
      const ctx = extraContext ? `${context}:${extraContext}` : context;
      console.debug(`[${ctx}]`, message);
      sendLog("debug", message, ctx);
    },
  };
}

/**
 * Global logger for quick logging
 */
export const log = createLogger("App");

/**
 * Get the path to the log directory
 */
export async function getLogPath(): Promise<string> {
  return await invoke<string>("get_log_path");
}

