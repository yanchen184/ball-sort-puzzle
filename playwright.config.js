const { defineConfig, devices } = require('@playwright/test');

const PORT = 3100;
const FLOW = /flow\.spec\.js/;

module.exports = defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/ball-sort-puzzle/`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chromium', testMatch: FLOW, use: { ...devices['Pixel 7'] } },
    { name: 'mobile-webkit', testMatch: FLOW, use: { ...devices['iPhone 13'] } },
    {
      name: 'mobile-firefox',
      testMatch: FLOW,
      use: { ...devices['Desktop Firefox'], viewport: { width: 375, height: 667 }, hasTouch: true },
    },
  ],
  webServer: {
    command: 'npm start',
    url: `http://localhost:${PORT}/ball-sort-puzzle/`,
    env: { BROWSER: 'none', PORT: String(PORT) },
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
