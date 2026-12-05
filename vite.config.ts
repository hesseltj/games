import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // How many 3D pictures there are, so the offline progress bar knows how much is left to save.
  define: { __OBJ_PICTURES__: JSON.stringify(fs.readdirSync('public/img/obj').length) },
  plugins: [
    react(),
    VitePWA({
      // 'prompt': a downloaded update waits until src/offline.ts switches it in at a calm moment.
      registerType: 'prompt',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Brainy Town',
        short_name: 'Brainy Town',
        description: 'Learning games for kids, Pre-K through 5th grade',
        theme_color: '#5b8def',
        background_color: '#fff8e7',
        display: 'fullscreen',
        orientation: 'any',
        start_url: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything is saved the first time the app opens (pictures, music, sounds and every narrator
        // recording), so it all works without internet. Updates only download the files that changed.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,mp3,bin,json}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // The first download takes over the open page right away, so it works offline without a restart.
        clientsClaim: true,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
