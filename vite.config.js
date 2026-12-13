import { defineConfig } from 'vite';

// Static site: everything is bundled into dist/. Content JSON is bundled at build time (see src/content.js).
export default defineConfig({
  base: './',
  // One bundle of about 160 KB gzipped (most of it is word lists), so the size warning is raised.
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 1500 },
});
