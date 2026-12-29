import { defineConfig, devices } from '@playwright/test'

// Runs against the production build, served the way Cloudflare Pages does.
export default defineConfig({
  testDir: 'e2e',
  // The test downloads the real models (about 240 MB).
  timeout: 5 * 60_000,
  expect: { timeout: 30_000 },
  use: { baseURL: 'http://localhost:8788', actionTimeout: 30_000 },
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: 'http://localhost:8788',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['iPhone 15'] },
  ],
})
