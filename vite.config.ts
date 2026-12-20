import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the app from /<repo>/, so every path is built relative to that base.
const BASE = '/wear-today/'

export default defineConfig({
  base: BASE,
  build: { target: 'es2022' },
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Wear Today',
        short_name: 'Wear Today',
        description: 'Your closet, the weather and your day, turned into one outfit every morning.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fafaf7',
        theme_color: '#fafaf7',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The app shell is cached at install, so the app opens offline.
        globPatterns: ['**/*.{js,css,html,png,svg,jpg}'],
        // The on-device models are large, so each is cached the first time it is used.
        globIgnores: ['ocr/**', 'mediapipe/**', 'models/**'],
        runtimeCaching: [
          {
            urlPattern: /\/(ocr|mediapipe|models)\//,
            handler: 'CacheFirst',
            options: { cacheName: 'on-device-models', expiration: { maxEntries: 40 } },
          },
        ],
      },
    }),
  ],
})
