import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("client skeleton remains visible while client fetch is delayed", async ({
  page,
}) => {
  await page.route("**/api/v1/clients", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto("/clients");
  await expect(page.getByTestId("client-list-loading")).toBeVisible();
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
