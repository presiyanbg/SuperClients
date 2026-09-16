import AxeBuilder from "@axe-core/playwright";
import { request } from "@playwright/test";
import { test, expect, other, owner, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("registration validates, creates an account, and starts each OAuth flow locally", async ({
  page,
}) => {
  await page.goto("/register");
  await expect(page).toHaveURL(/\/auth\?mode=register$/);
  await page.getByRole("button", { name: "Create account" }).click();
  expect(
    await page.getByLabel("Full name").evaluate((input) => input.validity.valueMissing),
  ).toBe(true);

  await page.getByLabel("Full name").fill("Registered E2E User");
  await page.getByLabel("Email").fill("registered.e2e@stickly.test");
  await page.getByLabel("Password", { exact: true }).fill(owner.password);
  await page.getByLabel("Confirm password").fill(owner.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  for (const provider of ["Google", "Apple", "Yahoo"]) {
    await page.goto("/auth");
    await page.route(`**/api/auth/${provider.toLowerCase()}/redirect`, (route) =>
      route.abort(),
    );
    const request = page.waitForRequest(
      `**/api/auth/${provider.toLowerCase()}/redirect`,
    );
    await page.getByRole("button", { name: `Continue with ${provider}` }).click();
    await request;
    await page.unroute(`**/api/auth/${provider.toLowerCase()}/redirect`);
  }
});

test("legacy auth URLs redirect to the tabbed auth screen", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveURL(/\/auth\?mode=login$/);

  await page.goto("/register");
  await expect(page).toHaveURL(/\/auth\?mode=register$/);
});

test("password reset rejects invalid credentials and does not submit without its token", async ({
  page,
}) => {
  await page.goto("/reset-password");
  await expect(page.getByRole("button", { name: "Update password" })).toBeDisabled();

  await page.route("**/api/v1/reset-password", (route) =>
    route.fulfill({
      status: 422,
      contentType: "application/json",
      body: JSON.stringify({ message: "The reset token is invalid." }),
    }),
  );
  await page.goto("/reset-password?email=owner%40stickly.test&token=expired");
  await page.getByLabel("New password", { exact: true }).fill(owner.password);
  await page.getByLabel("Confirm new password").fill(owner.password);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("The reset token is invalid.").first()).toBeVisible();
});

test("sign-in can request a password reset link", async ({ page }) => {
  await page.goto("/auth");
  await page.evaluate(() => localStorage.removeItem("api_token"));
  await page.route("**/api/v1/forgot-password", (route) =>
    route.fulfill({
      status: 202,
      contentType: "application/json",
      body: JSON.stringify({
        message:
          "If an account exists for that email address, we sent a password reset link.",
      }),
    }),
  );

  await page.getByLabel("Email").fill(owner.email);
  await page.getByRole("button", { name: "Forgot your password?" }).click();
  await expect(
    page.getByText(
      "If an account exists for that email address, we sent a password reset link.",
    ),
  ).toBeVisible();
});

test("dashboard exposes seeded summaries, due work, and detail navigation", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByText("Total clients")).toBeVisible();
  await expect(page.getByText("Due work")).toBeVisible();
  await page.getByRole("link", { name: "All tasks" }).click();
  await expect(page).toHaveURL(/\/tasks$/);
  await page.goto("/dashboard");
  await page.getByText("Seeded Calendar Task").click();
  await expect(page.getByRole("dialog")).toContainText("Seeded Calendar Task");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open details for Seeded Client" }).click();
  await expect(page.getByRole("dialog")).toContainText("Seeded Client");
});

test("administrator operations render empty states, user statistics, and reject non-admin access", async ({
  page,
}) => {
  const api = await request.newContext({
    baseURL: process.env.E2E_BASE_URL || "http://localhost:8082",
  });
  const otherLogin = await api.post("/api/v1/login", { data: other });
  expect(otherLogin.ok()).toBeTruthy();
  const { token } = await otherLogin.json();
  const denied = await api.get("/api/admin/users", {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(denied.status()).toBe(403);
  await api.dispose();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Admin" })).toBeVisible();
  await expect(page.getByText("No reports found.")).toBeVisible();
  const row = page.locator("tr", { hasText: "E2E Other" });
  await row.getByRole("button", { name: "View stats" }).click();
  await expect(page.getByRole("heading", { name: "User statistics" })).toBeVisible();
  await expect(page.getByText("Clients: 1")).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
