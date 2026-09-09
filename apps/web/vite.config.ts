import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    proxy: {
      // Im Betrieb liegen Frontend und API auf derselben registrierbaren Domain
      // (docs/architektur.md 9). Lokal uebernimmt das der Proxy.
      // Ziel ueber VITE_API_ZIEL uebersteuerbar, falls 8000 belegt ist.
      '/api': {
        target: process.env['VITE_API_ZIEL'] ?? 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  test: {
    name: 'web',
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
});
