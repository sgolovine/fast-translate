// Generates the service worker that makes the app shell and ONNX runtime work
// offline. Models are cached separately by transformers.js.
import { generateSW } from 'workbox-build'

const { count, size, warnings } = await generateSW({
  globDirectory: 'dist/client',
  globPatterns: ['**/*.{html,js,mjs,css,wasm,png,webmanifest}'],
  swDest: 'dist/client/sw.js',
  maximumFileSizeToCacheInBytes: 25 * 1024 * 1024,
  // Pages redirects /index.html to /, so cache the shell under / instead.
  manifestTransforms: [
    (entries) => ({
      manifest: entries.map((e) => (e.url === 'index.html' ? { ...e, url: '/' } : e)),
    }),
  ],
  navigateFallback: '/',
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  inlineWorkboxRuntime: true,
  sourcemap: false,
})

if (warnings.length) throw new Error(warnings.join('\n'))
console.log(`Service worker precaches ${count} files (${(size / 1e6).toFixed(1)} MB)`)
