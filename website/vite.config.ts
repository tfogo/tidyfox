import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Resolve a path relative to this file
const resolvePath = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // The design system and the app's components, shared with the website
      '@vulpes': resolvePath('../design-system/src/lib'),
      '@app': resolvePath('../src'),
      // The website has no Tauri backend: app components get a stub instead
      '@tauri-apps/api/core': resolvePath('src/stubs/tauri.ts'),
    },
  },
  server: {
    port: 4173,
    strictPort: true,
  },
})
