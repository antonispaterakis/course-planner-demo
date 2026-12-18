import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4189';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL, browserName: 'chromium', headless: true },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4189 --strictPort',
    url: baseURL,
    reuseExistingServer: false
  }
});
