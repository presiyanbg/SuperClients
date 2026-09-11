import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("moments render in calendar and support create and native form validation", async ({
  page,
}) => {
  await page.goto("/calendar");
  await expect(page.getByText("Seeded Medication")).toBeVisible();
  await page.getByRole("button", { name: "New moment" }).click();
  await page.getByRole("button", { name: "Add moment" }).click();
  expect(
    await page
      .locator('input[placeholder="Dance class"]')
      .evaluate((input) => input.validity.valueMissing),
  ).toBe(true);
  await page.getByLabel("Title").fill("Created Moment");
  await page.getByLabel("Time").selectOption("12");
  await page.getByRole("button", { name: "Add moment" }).click();
  await expect(page.getByText("Created Moment")).toBeVisible();
});

test("other tenant cannot see or request owner moment", async ({ page }) => {
  await loginAs(page);
  await page.goto("/calendar");
  await expect(page.getByText("Seeded Medication")).toHaveCount(0);
  const response = await apiStatus(
    page,
    "/api/v1/moments/10000000-0000-4000-8000-000000000005",
  );
  expect([403, 404]).toContain(response.status());
});
