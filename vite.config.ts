/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Sur GitHub Pages, le site est servi sous /<nom du dépôt>/.
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'CarnetDeRecette';
const base = process.env.GITHUB_PAGES === 'true' ? `/${repoName}/` : '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Carnet de recettes',
        short_name: 'Carnet',
        description: 'Vos recettes de famille, les fiches photographiées et dix idées chaque jour.',
        lang: 'fr',
        theme_color: '#14311F',
        background_color: '#F6F0E2',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          { urlPattern: /^https:\/\/(upload|thumb)\.wikimedia\.org\//, handler: 'CacheFirst', options: { cacheName: 'photos-idees', expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 14 } } },
          { urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/(tesseract|@tesseract)/, handler: 'CacheFirst', options: { cacheName: 'lecture-fiches' } },
          { urlPattern: /tessdata/, handler: 'CacheFirst', options: { cacheName: 'lecture-fiches' } },
        ],
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
