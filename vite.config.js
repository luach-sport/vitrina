import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two pages: the phone app (index.html) and the shop screen (tv/index.html).
// Relative paths so the same build works on GitHub Pages and inside the Android app.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { main: resolve('index.html'), tv: resolve('tv/index.html') } }
  }
});
