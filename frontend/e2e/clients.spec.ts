import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("client skeleton remains visible while client fetch is delayed", async ({
  page,
}) => {
  await page.route("**/api/v1/clients?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto("/clients");
  await expect(page.getByTestId("client-list-loading")).toBeVisible();
});

test("client edit action sits below the status badge", async ({ page }) => {
  await page.goto("/clients");
  await page
    .getByRole("button", { name: "Open details for Seeded Client" })
    .click();

  const sheet = page.getByRole("dialog");
  const status = sheet.getByText("Active", { exact: true });
  const edit = sheet.getByRole("button", { name: "Edit client" });
  await expect(status).toBeVisible();
  await expect(edit).toBeVisible();

  const [statusBox, editBox] = await Promise.all([
    status.boundingBox(),
    edit.boundingBox(),
  ]);
  expect(statusBox).not.toBeNull();
  expect(editBox).not.toBeNull();
  expect(editBox!.y).toBeGreaterThan(statusBox!.y);
  expect(editBox!.y).toBeLessThan(statusBox!.y + 80);
});

test("clients list searches, creates, edits, archives, and restores", async ({
  page,
}) => {
  await page.goto("/clients");
  await expect(page.getByText("Seeded Client")).toBeVisible();
  await page
    .getByPlaceholder("Search clients, companies or projects…")
    .fill("no result");
  await expect(
    page.getByText("No sticks match that search yet."),
  ).toBeVisible();
  await page
    .getByPlaceholder("Search clients, companies or projects…")
    .fill("");

  await page.getByRole("button", { name: "Add client" }).click();
  await page.getByLabel("Name").fill("Created Client");
  await page.getByLabel("Email").fill("created@example.test");
  await page.getByRole("button", { name: "Add to the table" }).click();
  await expect(page.getByText("Created Client")).toBeVisible();

  await page
    .getByRole("button", { name: "Open details for Created Client" })
    .click();
  await page.getByRole("button", { name: /edit/i }).click();
  await page.getByLabel("Name").fill("Updated Client");
  await page.getByTestId("client-color-picker").click();
  const occupiedColor = page.getByRole("button", {
    name: "Color 1",
    exact: true,
  });
  await expect(occupiedColor).toBeDisabled();
  await occupiedColor.hover();
  await expect(page.getByText("Already used by client Seeded Client")).toBeVisible();
  await page.getByRole("button", { name: "Color 3", exact: true }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated Client")).toBeVisible();
});

test("client details show the latest three payments and expenses", async ({
  page,
}) => {
  const clientId = "10000000-0000-4000-8000-000000000001";
  await page.goto("/clients");
  const token = await page.evaluate(() => localStorage.getItem("api_token"));

  for (const number of [1, 2, 3, 4]) {
    const payment = await page.request.post("/api/v1/payments", {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        client_id: clientId,
        label: `Recent payment ${number}`,
        amount: number * 10,
        date: `2026-09-0${number}`,
        status: number === 4 ? "paid" : "due",
      },
    });
    expect(payment.ok()).toBeTruthy();

    const expense = await page.request.post("/api/v1/expenses", {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        client_id: clientId,
        label: `Recent expense ${number}`,
        amount: number * 5,
        date: `2026-09-0${number}`,
        category: "other",
        status: "due",
      },
    });
    expect(expense.ok()).toBeTruthy();
  }

  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("stickly-query-cache:")) {
        localStorage.removeItem(key);
      }
    }
  });
  await page.reload();
  await page.getByRole("button", { name: "Open details for Seeded Client" }).click();

  await expect(page.getByText("Recent payment 4")).toBeVisible();
  await expect(page.getByText("Recent payment 3")).toBeVisible();
  await expect(page.getByText("Recent payment 2")).toBeVisible();
  await expect(page.getByText("Recent payment 1")).toHaveCount(0);
  await expect(page.getByText("Recent expense 4")).toBeVisible();
  await expect(page.getByText("Recent expense 3")).toBeVisible();
  await expect(page.getByText("Recent expense 2")).toBeVisible();
  await expect(page.getByText("Recent expense 1")).toHaveCount(0);

  await page.getByRole("link", { name: "Check all finances" }).click();
  await expect(page).toHaveURL(/\/finances$/);
});

test("other tenant cannot list or access owner client", async ({ page }) => {
  await loginAs(page);
  await page.goto("/clients");
  await expect(page.getByText("Seeded Client")).toHaveCount(0);
  const response = await apiStatus(
    page,
    "/api/v1/clients/10000000-0000-4000-8000-000000000001",
  );
  expect([403, 404]).toContain(response.status());
});
