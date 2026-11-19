import { defineConfig, devices } from '@playwright/test';

/**
 * UI screenshot harness (docs/ui). Not part of the default e2e run: `pnpm ui:screens <phase>`.
 * Expects the dev stack already running (api :4000, web :3000) and the seeded demo org.
 */
export default defineConfig({
  testDir: './e2e/ui',
  timeout: 600_000,
  workers: 1,
  reporter: [['list']],
  use: {
    navigationTimeout: 300_000,
    actionTimeout: 60_000,
    baseURL: process.env.UI_WEB_URL ?? 'http://localhost:3000',
    ...devices['Desktop Chrome'],
  },
});
