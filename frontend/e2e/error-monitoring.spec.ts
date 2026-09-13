import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("administrators can review captured API errors", async ({ page }) => {
  await page.goto("/dashboard");
  const token = await page.evaluate(() => localStorage.getItem("api_token"));
  const response = await page.request.post("/api/v1/client-errors", {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      source: "api",
      message: "The task schedule overlaps another task.",
      status: 422,
      method: "PATCH",
      api_path: "/v1/tasks/task-1/schedule",
      route: "/calendar",
    },
  });
  expect(response.status()).toBe(204);

  await page.goto("/admin");

  await expect(page.getByRole("heading", { name: "Application errors" })).toBeVisible();
  await expect(page.getByText("The task schedule overlaps another task.")).toBeVisible();
  await expect(page.getByText("HTTP 422")).toBeVisible();
});
