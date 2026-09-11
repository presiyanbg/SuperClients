import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("statistics cards match the seeded financial totals and supports year selection", async ({
  page,
}) => {
  await page.goto("/statistics");
  await expect(page.getByText("$150.00")).toBeVisible();
  await expect(page.getByText("$110.00")).toBeVisible();
  await expect(page.getByText("$40.00")).toBeVisible();
  const year = new Date().getFullYear();
  await page
    .getByLabel("Select statistics year")
    .selectOption(String(year - 1));
  await expect(page.getByText(`No activity in ${year - 1}`)).toBeVisible();
});
