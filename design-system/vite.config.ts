import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3100,
  },
  resolve: {
    alias: {
      '@vulpes': path.resolve(__dirname, './src/lib'),
      '@docs': path.resolve(__dirname, './src/docs'),
    },
  },
});
