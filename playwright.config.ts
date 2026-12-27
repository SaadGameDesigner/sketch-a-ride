import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/browser',
  globalSetup: './tests/browser/servers.ts',
  timeout: 45000,
  expect: { timeout: 6500 },
  workers: 2,
  fullyParallel: true,
  reporter: 'list',
  use: {
    channel: process.env.RIDE_BROWSER || 'chrome',
    headless: true,
    viewport: { width: 1280, height: 720 },
    baseURL: 'http://127.0.0.1:5180',
    screenshot: 'only-on-failure',
  },
})
