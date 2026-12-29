import { defineConfig } from '@playwright/test';

const PORT = process.env.E2E_PORT || '8099'; // another port allows two runs at the same time

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // GitHub has two cores and no graphics card. The tests of the duel draw two pages, so nothing else may run beside them.
  timeout: process.env.CI ? 300_000 : 120_000,
  expect: { timeout: process.env.CI ? 30_000 : 15_000 },
  workers: process.env.CI ? 1 : 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  webServer: { command: 'node build.mjs --serve', url: `http://localhost:${PORT}`, env: { PORT }, reuseExistingServer: false },
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    locale: 'de-DE',
    serviceWorkers: 'block',
    permissions: ['camera'], // the duel reads QR codes
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
});
