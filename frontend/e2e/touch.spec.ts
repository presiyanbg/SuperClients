import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("touch projects use tap for calendar moment and workday controls", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Touch-only interaction coverage.");

  await page.goto("/settings");
  await page.tap('[data-testid="max-daily-work-hours"]');
  await page.getByTestId("max-daily-work-hours").fill("4");
  await page.tap('[data-testid="save-workday-settings"]');
  await expect(page.getByTestId("save-workday-settings")).toHaveText(
    "Save workday",
  );

  await page.goto("/calendar");
  await page.tap('button:has-text("New moment")');
  await page.getByLabel("Title").fill("Tapped Moment");
  await page.getByLabel("Start time").selectOption("12");
  await page.tap('[data-testid="moment-form"] button[type="submit"]');
  await expect(page.getByText("Tapped Moment")).toBeVisible();
});
