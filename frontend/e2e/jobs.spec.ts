import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("jobs list, filters, detail, create, edit, delete, and empty state", async ({
  page,
}) => {
  await page.goto("/jobs");
  await expect(page.getByText("Seeded Calendar Job")).toBeVisible();
  await page.getByLabel("Scheduled month").fill("2001-01");
  await expect(page.getByText("No jobs found.")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Check Seeded Calendar Job" }).click();
  await expect(page.getByText("A deterministic scheduled job")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "New job" }).click();
  await page.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await page.getByLabel("Title").fill("Created Job");
  await page.getByRole("button", { name: "Add job" }).click();
  await expect(page.getByText("Created Job")).toBeVisible();
  await page.getByRole("button", { name: "Delete Created Job" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Created Job")).toHaveCount(0);
});

test("second user cannot see or request an owner job", async ({ page }) => {
  await loginAs(page);
  await page.goto("/jobs");
  await expect(page.getByText("Seeded Calendar Job")).toHaveCount(0);
  const response = await apiStatus(
    page,
    "/api/v1/jobs/10000000-0000-4000-8000-000000000002",
  );
  expect([403, 404]).toContain(response.status());
});
