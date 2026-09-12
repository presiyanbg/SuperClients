import { test, expect, resetDatabase } from "./fixtures";

const routes = [
  "/",
  "/dashboard",
  "/clients",
  "/calendar",
  "/tasks",
  "/finances",
  "/statistics",
  "/settings",
  "/auth",
  "/login",
  "/register",
] as const;

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("reloading every page produces no console errors", async ({ page }) => {
  for (const route of routes) {
    const errors: string[] = [];
    const captureError = (message: {
      type: () => string;
      text: () => string;
    }) => {
      if (message.type() === "error") errors.push(message.text());
    };

    page.on("console", captureError);
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    errors.length = 0;

    await page.reload();
    await page.waitForLoadState("networkidle");
    page.off("console", captureError);

    expect(errors, `Console errors after reloading ${route}`).toEqual([]);
  }
});

test("a narrow desktop viewport hydrates without console errors", async ({
  page,
}) => {
  const errors: string[] = [];
  const captureError = (message: {
    type: () => string;
    text: () => string;
  }) => {
    if (message.type() === "error") errors.push(message.text());
  };

  await page.setViewportSize({ width: 1024, height: 720 });
  page.on("console", captureError);
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle");
  page.off("console", captureError);

  expect(errors, "Console errors while hydrating at 1024px").toEqual([]);
});
