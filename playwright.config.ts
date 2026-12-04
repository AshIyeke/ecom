import { defineConfig, devices } from "@playwright/test";

const PORT = 3125;

/**
 * End-to-end tests against a production build (`npm run build` first).
 * They use the linked Supabase project and clean up what they create.
 * EMAIL_REDIRECT_TO is blanked so test emails to @example.com are skipped
 * rather than redirected to a real inbox.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  globalTeardown: "./tests/e2e/teardown.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: true,
    timeout: 120_000,
    env: { EMAIL_REDIRECT_TO: "" },
  },
});
