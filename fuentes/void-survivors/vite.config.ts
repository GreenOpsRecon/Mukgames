import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: '../../juegos/void-survivors',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) } },
  },
});
