import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:8082",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    {
      name: "iphone-13",
      use: {
        ...devices["iPhone 13"],
        hasTouch: true,
        isMobile: true,
      },
    },
    {
      name: "ipad-gen-7",
      use: {
        ...devices["iPad (gen 7)"],
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
});
