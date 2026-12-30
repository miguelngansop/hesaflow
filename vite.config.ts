import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const API_PROXY_TARGET = process.env.API_PROXY_TARGET || 'http://localhost:8000';

// Reading a long document can take minutes: the proxy must not cut it short.
const API_TIMEOUT_MS = 300_000;

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.PORT) || 5173,
    strictPort: Boolean(process.env.PORT),
    proxy: {
      '/api': {
        target: API_PROXY_TARGET,
        changeOrigin: true,
        timeout: API_TIMEOUT_MS,
        proxyTimeout: API_TIMEOUT_MS,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Large libraries in their own files: they rarely change, so they stay cached
        // between deployments, and only the screens that need them download them.
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-pdf': ['pdfjs-dist', 'react-pdf'],
          'vendor-supabase': ['@supabase/supabase-js'],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
