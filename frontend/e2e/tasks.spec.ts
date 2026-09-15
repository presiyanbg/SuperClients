import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("tasks list, filters, detail, create, edit, delete, and empty state", async ({
  page,
}) => {
  await page.goto("/tasks");
  await expect(page.getByText("Seeded Calendar Task")).toBeVisible();
  await page.getByLabel("Scheduled month").fill("2001-01");
  await expect(page.getByText("No tasks found.")).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Check Seeded Calendar Task" }).click();
  await expect(page.getByText("A deterministic scheduled task")).toBeVisible();
  await page.getByRole("button", { name: "Archive task" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Seeded Calendar Task")).toHaveCount(0);

  await page.getByRole("button", { name: "New task" }).click();
  const taskDialog = page.getByRole("dialog", { name: "New task" });
  await taskDialog.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await taskDialog.getByLabel("Title").fill("Created Task");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Created Task")).toBeVisible();
  await page.getByRole("button", { name: "Edit Created Task" }).click();
  await page.getByRole("dialog").getByLabel("Title").fill("Updated Task");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated Task")).toBeVisible();
  await page.getByRole("button", { name: "Delete Updated Task" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Updated Task")).toHaveCount(0);
});

test("second user cannot see or request an owner task", async ({ page }) => {
  await loginAs(page);
  await page.goto("/tasks");
  await expect(page.getByText("Seeded Calendar Task")).toHaveCount(0);
  const response = await apiStatus(
    page,
    "/api/v1/tasks/10000000-0000-4000-8000-000000000002",
  );
  expect([403, 404]).toContain(response.status());
});
