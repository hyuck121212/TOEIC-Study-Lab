import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  base: './',
  define: { __ANDROID__: mode === 'android' },
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
  plugins: [
    react(),
    mode !== 'android' && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'TOEIC Study Lab', short_name: 'Study Lab', lang: 'ko', start_url: './', scope: './',
        description: '단어·문법·RC·LC를 한곳에서 공부하는 토익 학습 플랫폼', display: 'standalone',
        background_color: '#ffffff', theme_color: '#1B4F42',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['*.html', 'assets/*.{js,css,woff2}', 'fonts/*.woff2', 'data/*.json', 'icons/*'],
        globIgnores: ['**/pdfmake*', 'audio/**', 'img/**'],
        maximumFileSizeToCacheInBytes: 12_000_000,
        runtimeCaching: [
          { urlPattern: /\/audio\//, handler: 'CacheFirst', options: { cacheName: 'audio', rangeRequests: true, cacheableResponse: { statuses: [200] } } },
          { urlPattern: /\/(img|fonts)\/|pdfmake/, handler: 'CacheFirst', options: { cacheName: 'media', cacheableResponse: { statuses: [200] } } },
        ],
      },
    }),
  ],
}));
