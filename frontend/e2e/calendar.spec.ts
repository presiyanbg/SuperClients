import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("calendar renders seeded job and moment in the current work week", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  await expect(
    page.getByLabel("Job calendar").getByText("Seeded Calendar Job"),
  ).toBeVisible();
  await expect(
    page.getByLabel("Job calendar").getByText("Seeded Medication"),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Day" }).click();
  await expect(page.getByText("Seeded Calendar Job")).toBeVisible();
  await page.getByRole("tab", { name: "Month" }).click();
  await expect(page.getByText("Seeded Medication")).toBeVisible();
});
