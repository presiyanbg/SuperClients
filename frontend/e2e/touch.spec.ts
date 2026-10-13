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
  const date = page.getByLabel("Date");
  const startTimeHours = page.getByLabel("Start time hours");
  const startTimeMinutes = page.getByLabel("Start time minutes");
  const title = page.getByLabel("Title");
  expect(await startTimeHours.evaluate((element) => element.tagName)).toBe("SELECT");
  expect(await startTimeMinutes.evaluate((element) => element.tagName)).toBe("SELECT");
  await expect(date).toHaveCSS("height", "40px");
  await expect(startTimeHours).toHaveCSS("height", "40px");
  await expect(startTimeMinutes).toHaveCSS("height", "40px");
  await expect(title).toHaveCSS("height", "40px");
  await startTimeHours.selectOption("12");
  await startTimeMinutes.selectOption("5");
  await page.tap('[data-testid="moment-form"] button[type="submit"]');
  await expect(page.getByText("Tapped Moment")).toBeVisible();
});
