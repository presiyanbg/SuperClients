import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("calendar moments open, edit, and delete from their calendar card", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  await page.getByRole("button", { name: /Seeded Medication/ }).click();
  await expect(
    page.getByRole("heading", { name: "Edit moment" }),
  ).toBeVisible();
  await page.getByLabel("Title").fill("Updated Medication");
  await page.getByLabel("Duration (hours)").fill("2");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated Medication")).toBeVisible();

  // The edit dialog stays mounted while its card is active; reload to exercise
  // the independent reopen/delete path with the persisted moment.
  await page.reload();
  await page.getByRole("tab", { name: "Week" }).click();
  await page.getByRole("button", { name: /Updated Medication/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Updated Medication")).toHaveCount(0);
});
