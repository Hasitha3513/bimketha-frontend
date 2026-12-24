import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: { timeout: 12000 },
  workers: 2,
  retries: 0,
  reporter: 'line',
  use: {
    baseURL: 'http://localhost:4281',
    timezoneId: 'Asia/Colombo',
    locale: 'en-GB',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    actionTimeout: 6500,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 768, height: 1024 } } },
    {
      name: 'webkit',
      use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    },
  ],
  webServer: {
    command: 'npm run preview -- --host localhost --strictPort --port 4281',
    url: 'http://localhost:4281/',
    reuseExistingServer: false,
  },
})
