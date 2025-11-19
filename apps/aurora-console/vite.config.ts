import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': process.env.VITE_API_URL || 'http://localhost:4600',
    },
  },
  build: {
    chunkSizeWarningLimit: 1000, // 1MB limit (Monaco Editor büyük)
    rollupOptions: {
      output: {
        manualChunks: {
          // Monaco Editor'ü ayrı chunk'a ayır
          'monaco-editor': ['@monaco-editor/react'],
          // React ve React DOM'u ayrı chunk'a ayır
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // Charts kütüphanesini ayrı chunk'a ayır
          'charts': ['recharts'],
        },
      },
    },
  },
});