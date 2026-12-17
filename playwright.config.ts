import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;

export default defineConfig({
  testDir: 'tests/acceptance',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.BASE_URL ?? `http://127.0.0.1:${PORT}`,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Allows using an already installed Chrome (CHROME_PATH) instead of the one Playwright downloads.
        launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
      },
    },
  ],
  // Without BASE_URL, tests the locally built site under test (requires `pnpm build` first). SITE_BUILD makes
  // `astro preview` serve the build under test (real posts plus fixtures), never the production `dist/`, even when
  // Playwright is run directly instead of through `pnpm acceptance`.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `pnpm exec astro preview --ignore-lock --host 127.0.0.1 --port ${PORT}`,
        url: `http://127.0.0.1:${PORT}/`,
        reuseExistingServer: !process.env.CI,
        env: { SITE_BUILD: 'under-test' },
      },
});
