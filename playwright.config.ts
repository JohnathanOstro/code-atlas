import { defineConfig, devices } from '@playwright/test'

/**
 * Cross-browser smoke tests against the production build.
 * Run one browser:  npx playwright test --project=firefox
 * First time:       npx playwright install chromium firefox webkit
 */
const port = 4173
const chromiumPath = process.env.PW_CHROMIUM_EXECUTABLE // optional: use an already installed Chromium

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'retain-on-failure', viewport: { width: 1440, height: 900 }, launchOptions: chromiumPath ? { executablePath: chromiumPath } : {} },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: {} } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], launchOptions: {} } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    env: { VITE_DISABLE_DEMO: '1' }, // tests always start from an empty profile, even if a local demo file exists
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
