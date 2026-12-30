import { VitePWA } from 'vite-plugin-pwa'
export const offline = () =>
  VitePWA({
    registerType: 'prompt',
    injectRegister: 'script',
    manifest: {
      // Manifest IDs resolve against the origin, even on GitHub project pages.
      id: '/fablet/',
      lang: 'ko',
      name: 'Fablet · 서사 워크벤치',
      short_name: 'Fablet',
      description: '씬과 재료를 조립해 원고를 쓰는 로컬 집필 도구',
      theme_color: '#17181e',
      background_color: '#131419',
      display: 'standalone',
      scope: './',
      start_url: './',
      icons: [192, 512].flatMap((n) =>
        ['any', 'maskable'].map((purpose) => ({
          src: 'icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
          purpose,
        })),
      ),
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,webp,woff2,png,webmanifest}'],
      maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      navigateFallback: 'index.html',
    },
  })
