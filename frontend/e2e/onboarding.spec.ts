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

test("desktop navigation places the user name above its icon controls", async (
  { page },
  testInfo,
) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop-only layout");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/dashboard");

  const name = page.getByText("E2E Owner", { exact: true });
  const restart = page.getByRole("button", { name: "Restart onboarding tour" });
  const [nameBox, restartBox] = await Promise.all([
    name.boundingBox(),
    restart.boundingBox(),
  ]);

  expect(nameBox).not.toBeNull();
  expect(restartBox).not.toBeNull();
  expect(nameBox!.y).toBeLessThan(restartBox!.y);
});
