import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("navigation restarts the welcome tour", async ({ page }) => {
  await page.goto("/finances");
  await page.getByRole("button", { name: "Restart onboarding tour" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("dialog", { name: "Welcome to Stickly" })).toBeVisible();
});
