import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("dashboard shows the weekly balance and monthly recap", async ({
  page,
}) => {
  await page.goto("/dashboard");

  await expect(page.getByTestId("weekly-balance-indicator")).toBeVisible();
  await expect(page.getByTestId("monthly-balance-recap")).toBeVisible();
});

test("archiving a client refreshes the dashboard balance immediately", async ({
  page,
}) => {
  await page.goto("/dashboard");
  const balance = page.getByTestId("weekly-balance-indicator");
  await expect(balance).toContainText("4h planned work");

  await page.getByText("Seeded Client").last().click();
  await page.getByRole("button", { name: "Archive client" }).click();

  await expect(balance).toContainText("0h planned work");
});

test("calendar Moment link opens the add-Moment flow", async ({ page }) => {
  await page.goto("/calendar#new-moment");

  await expect(page.getByRole("heading", { name: "New moment" })).toBeVisible();
});
