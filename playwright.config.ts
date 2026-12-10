import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: ['app.spec.ts', 'connect.spec.ts', 'ap3.spec.ts', 'evolution.spec.ts', 'ap4.spec.ts', 'location.spec.ts'],
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 412, height: 860 },
    baseURL: 'http://127.0.0.1:4314',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm start -- --port 4314',
    url: 'http://127.0.0.1:4314',
    timeout: 60000,
  },
  reporter: [['list'], ['json', { outputFile: 'evidence/web-results.json' }]],
  outputDir: '.cache/playwright-results',
});
