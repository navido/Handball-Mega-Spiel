import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: process.env.CI ? 240_000 : 120_000,
  expect: { timeout: 15_000 },
  workers: process.env.CI ? 2 : 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  webServer: { command: 'node build.mjs --serve', url: 'http://localhost:8099', env: { PORT: '8099' }, reuseExistingServer: false },
  use: {
    baseURL: 'http://localhost:8099',
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    locale: 'de-DE',
    serviceWorkers: 'block',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
});
