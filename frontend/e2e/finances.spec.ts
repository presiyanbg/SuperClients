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
  await expect(page.getByRole("button", { name: "Export payments" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export expenses" })).toBeVisible();
  await page.getByRole("button", { name: "Add payment" }).click();
  await page.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await page.getByLabel("Label").fill("Created Payment");
  await page.getByLabel("Amount").fill("42.50");
  await page.getByRole("button", { name: "Add payment" }).last().click();
  await expect(page.getByText("Created Payment")).toBeVisible();
  await page.getByRole("button", { name: "Edit Created Payment" }).click();
  await page.getByRole("dialog").getByLabel("Label").fill("Updated Payment");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated Payment")).toBeVisible();
  await page.getByRole("button", { name: "Delete Updated Payment" }).click();
  await page.getByRole("button", { name: "Delete payment" }).click();
  await expect(page.getByText("Updated Payment")).toHaveCount(0);
  await page.getByRole("button", { name: "Add expense" }).click();
  await page.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await page.getByLabel("Label").fill("Created Expense");
  await page.getByLabel("Amount").fill("12");
  await page.getByRole("button", { name: "Add expense" }).last().click();
  await expect(page.getByText("Created Expense")).toBeVisible();
  await page.getByRole("button", { name: "Edit Created Expense" }).click();
  await page.getByRole("dialog").getByLabel("Label").fill("Updated Expense");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated Expense")).toBeVisible();
  await page.getByRole("button", { name: "Delete Updated Expense" }).click();
  await page.getByRole("button", { name: "Delete expense" }).click();
  await expect(page.getByText("Updated Expense")).toHaveCount(0);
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

test("finance export failures are reported through the shared API client", async ({
  page,
}) => {
  await page.goto("/finances");
  await page.route("**/api/v1/payments/export?*", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ message: "Could not export finances." }),
    }),
  );
  const reported = page.waitForRequest("**/api/v1/client-errors");

  await page.getByRole("button", { name: "Export payments" }).click();

  await reported;
  await expect(page.getByText("Could not export finances.").first()).toBeVisible();
});
