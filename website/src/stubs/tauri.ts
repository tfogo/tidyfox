// Stub for @tauri-apps/api/core — used by the website to no-op Tauri IPC calls.
// The real app components import `invoke` from this module; in the website build,
// Vite resolves this stub instead so no native bridge is required.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function invoke<T = any>(_cmd: string, _args?: Record<string, unknown>): Promise<T> {
  return undefined as T;
}
