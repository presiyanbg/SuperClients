import { test, expect, owner, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("login, logout, and invalid credentials", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(owner.email);
  await page.locator('input[type="password"]').fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(
    page.locator("form").getByText("Invalid credentials"),
  ).toBeVisible();

  await page.locator('input[type="password"]').fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin/);
  await page.getByRole("button", { name: "Sign out" }).last().click();
  await expect(page).toHaveURL(/\/$/);
});

test("logging out from settings does not request protected settings data", async ({
  page,
}) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

  const unauthorizedPaths: string[] = [];
  page.on("response", (response) => {
    if (response.status() === 401) unauthorizedPaths.push(response.url());
  });

  await page.getByRole("button", { name: "Sign out" }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForLoadState("networkidle");
  expect(unauthorizedPaths).toEqual([]);
});

test("an expired session clears cached data and returns protected pages to the index", async ({
  page,
}) => {
  const clientErrorRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/client-errors")) {
      clientErrorRequests.push(request.url());
    }
  });
  await page.addInitScript(() => {
    localStorage.setItem(
      "stickly-query-cache:expired-session",
      JSON.stringify({
        buster: "v4",
        timestamp: Date.now(),
        clientState: { mutations: [], queries: [] },
      }),
    );
  });
  await page.route("**/api/v1/user", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ message: "Unauthenticated." }),
    }),
  );

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/$/);
  await expect
    .poll(() =>
      page.evaluate(() => ({
        token: localStorage.getItem("api_token"),
        cacheKeys: Object.keys(localStorage).filter((key) =>
          key.startsWith("stickly-query-cache:"),
        ),
      })),
    )
    .toEqual({ token: null, cacheKeys: [] });
  expect(clientErrorRequests).toEqual([]);
});

test("login form has native required validation", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in" }).click();
  expect(
    await page
      .locator('input[type="email"]')
      .evaluate((input) => input.validity.valueMissing),
  ).toBe(true);
});
