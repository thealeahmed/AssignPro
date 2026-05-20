import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    // Target modern browsers for better performance and smaller bundles
    target: 'esnext',
    // Minification using esbuild (faster than terser)
    minify: 'esbuild',
    // CSS optimization
    cssCodeSplit: true,
    // Assets optimization
    assetsInlineLimit: 4096, // Inline small assets (4kb)
    // Code splitting strategy
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['lucide-react', 'recharts'],
          'stripe-vendor': ['@stripe/react-stripe-js', 'stripe'],
        },
      },
    },
    // Source maps for debugging (optional, can be disabled for smaller builds)
    sourcemap: false,
    // Reduce chunk size warnings
    chunkSizeWarningLimit: 1000,
  },
  esbuild: {
    drop: ['console', 'debugger'],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
