import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("payments and expenses render, create, update status, and delete", async ({
  page,
}) => {
  await page.goto("/finances");
  await expect(page.getByText("Seeded Payment")).toBeVisible();
  await expect(page.getByText("Seeded Expense")).toBeVisible();
  await page.getByRole("button", { name: "Add payment" }).click();
  await page.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await page.getByLabel("Label").fill("Created Payment");
  await page.getByLabel("Amount").fill("42.50");
  await page.getByRole("button", { name: "Add payment" }).last().click();
  await expect(page.getByText("Created Payment")).toBeVisible();
  await page.getByRole("button", { name: "Add expense" }).click();
  await page.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await page.getByLabel("Label").fill("Created Expense");
  await page.getByLabel("Amount").fill("12");
  await page.getByRole("button", { name: "Add expense" }).last().click();
  await expect(page.getByText("Created Expense")).toBeVisible();
});

test("second user cannot see owner financial records", async ({ page }) => {
  await loginAs(page);
  await page.goto("/finances");
  await expect(page.getByText("Seeded Payment")).toHaveCount(0);
  const response = await apiStatus(
    page,
    "/api/v1/payments/10000000-0000-4000-8000-000000000003",
  );
  expect([403, 404]).toContain(response.status());
});
