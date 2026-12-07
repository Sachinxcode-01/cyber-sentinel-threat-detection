import { defineConfig, devices } from '@playwright/test';

process.env.NO_PROXY = '127.0.0.1,localhost';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'on-first-retry',
    launchOptions: {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'node node_modules/next/dist/bin/next start -p 3100 -H 127.0.0.1',
    url: 'http://127.0.0.1:3100/dashboard',
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      NEXT_DIST_DIR: process.env.NEXT_DIST_DIR || '.next',
      NO_PROXY: '127.0.0.1,localhost',
    },
  },
});
