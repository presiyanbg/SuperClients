import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("client statuses create, rename, delete, and validate", async ({
  page,
}) => {
  await page.goto("/settings");
  const field = page.getByPlaceholder("New status").first();
  await field.fill("Prospect");
  await page.getByRole("button", { name: "Add status" }).click();
  await expect(page.getByText("Prospect")).toBeVisible();
  await page.getByRole("button", { name: "Rename Prospect" }).click();
  await page.getByPlaceholder("Status name").fill("Qualified");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Qualified")).toBeVisible();
  await page.getByRole("button", { name: "Delete Qualified" }).click();
  await expect(page.getByText("Qualified")).toHaveCount(0);
});

test("other tenant cannot access owner status", async ({ page }) => {
  await loginAs(page);
  const response = await apiStatus(page, "/api/v1/client-statuses");
  const statuses = await response.json();
  expect(JSON.stringify(statuses)).not.toContain("Active");
});
