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
  const editDialog = page.getByRole("dialog", { name: "Edit task" });
  await expect(editDialog.getByLabel(/^RepeatDoes not repeat/)).toHaveValue("");
  await editDialog.getByLabel("Title").fill("Updated Task");
  await editDialog.getByLabel(/^RepeatDoes not repeat/).selectOption("monthly");
  await editDialog.getByLabel("Repeat ends").selectOption("count");
  await editDialog.getByLabel("Number of occurrences").fill("3");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated Task")).toBeVisible();
  await page.getByRole("button", { name: "Edit Updated Task" }).click();
  await expect(editDialog.getByLabel(/^RepeatDoes not repeat/)).toHaveValue("monthly");
  await expect(editDialog.getByLabel("Repeat ends")).toHaveValue("count");
  await expect(editDialog.getByLabel("Number of occurrences")).toHaveValue("3");
  await page.getByRole("button", { name: "Save changes" }).click();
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

test("creates one recurring series with a five-minute duration", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog", { name: "New task" });

  await dialog.getByLabel("Client").selectOption({ label: "Seeded Client" });
  await dialog.getByLabel("Title").fill("Recurring Task");
  await dialog.getByLabel("Scheduled date (Task start)").fill("2026-10-13");
  await dialog.getByLabel("Due date").fill("2026-10-15");
  await dialog.getByLabel("Repeat").selectOption("daily");
  await dialog.getByLabel("Repeat ends").selectOption("date");
  await dialog.getByLabel("Repeat end date").fill("2026-10-15");
  await dialog.getByLabel("Start time hours").selectOption("8");
  await dialog.getByLabel("Start time minutes").selectOption("0");
  await dialog.getByLabel("Task duration hours").selectOption("0");
  await dialog.getByLabel("Task duration minutes").selectOption("5");
  const durationHoursBox = await dialog
    .getByLabel("Task duration hours")
    .boundingBox();
  const durationMinutesBox = await dialog
    .getByLabel("Task duration minutes")
    .boundingBox();
  const startHoursBox = await dialog.getByLabel("Start time hours").boundingBox();
  const scheduledDateBox = await dialog
    .getByLabel("Scheduled date (Task start)")
    .boundingBox();
  const dueDateBox = await dialog.getByLabel("Due date").boundingBox();
  expect(Math.abs((durationHoursBox?.y || 0) - (startHoursBox?.y || 0))).toBeLessThan(1);
  expect(Math.abs((durationMinutesBox?.y || 0) - (startHoursBox?.y || 0))).toBeLessThan(1);
  expect(Math.abs((scheduledDateBox?.y || 0) - (dueDateBox?.y || 0))).toBeLessThan(1);
  expect(durationHoursBox?.height).toBe(startHoursBox?.height);
  expect(durationMinutesBox?.height).toBe(startHoursBox?.height);
  await dialog.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByText("Recurring Task", { exact: true })).toHaveCount(1);

  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  await expect(page.getByText("Recurring Task", { exact: true })).toHaveCount(3);

  const completionCheckbox = page.getByRole("checkbox", {
    name: "Mark Recurring Task as done",
  }).first();
  await completionCheckbox.dispatchEvent("click");
  await expect(page.getByRole("heading", { name: "How did it go?" })).toBeVisible();
  await page.getByLabel("Add a note (optional)").fill("Recurring occurrence completed");
  await page.getByRole("button", { name: "Save note" }).click();

  const recurringTasks = page.getByRole("button", {
    name: /Seeded Client #104 Recurring Task/,
  });
  await recurringTasks.nth(1).dispatchEvent("click");
  await page.getByRole("button", { name: "Edit task" }).click();
  await expect(page.getByLabel("Apply changes to")).toContainText("This occurrence");
  await expect(page.getByLabel("Apply changes to")).toContainText("This and following occurrences");
  await expect(page.getByLabel("Apply changes to")).toContainText("All occurrences");
  await expect(page.getByLabel(/^RepeatDoes not repeat/)).toHaveValue("daily");
  await expect(page.getByLabel("Repeat ends")).toHaveValue("date");
  await expect(page.getByLabel("Repeat end date")).toHaveValue("2026-10-15");
  await expect(page.getByLabel(/^RepeatDoes not repeat/)).toBeDisabled();
  await page.getByLabel("Apply changes to").selectOption("following");
  await expect(page.getByLabel(/^RepeatDoes not repeat/)).toBeEnabled();
  await page.getByLabel("Apply changes to").selectOption("occurrence");
  await page.getByRole("dialog", { name: "Edit task" })
    .getByLabel("Scheduled date (Task start)")
    .fill("2026-10-12");
  await page.getByRole("button", { name: "Save changes" }).click();
  const calendarTaskTitles = page
    .getByLabel("Task calendar")
    .getByText("Recurring Task", { exact: true });
  await expect(calendarTaskTitles).toHaveCount(3);

  await page.getByLabel("Delete recurring task scope").selectOption("occurrence");
  await page.getByLabel("Delete recurring task", { exact: true }).click();
  await expect(calendarTaskTitles).toHaveCount(2);

  await recurringTasks.first().dispatchEvent("click");
  await page.getByLabel("Delete recurring task scope").selectOption("all");
  await page.getByLabel("Delete recurring task", { exact: true }).click();
  await expect(calendarTaskTitles).toHaveCount(0);
});
