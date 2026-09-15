import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("workday settings persist and block calendar work beyond the daily alert", async ({
  page,
}) => {
  await page.goto("/settings");
  const calendarStartTime = page.getByTestId("calendar-start-time");
  const calendarEndTime = page.getByTestId("calendar-end-time");
  await expect(calendarStartTime).toHaveValue("08:00");
  await expect(calendarEndTime).toHaveValue("17:00");
  await calendarStartTime.selectOption("09:00");
  await calendarEndTime.selectOption("18:00");
  await expect(calendarStartTime).toHaveValue("09:00");
  await expect(calendarEndTime).toHaveValue("18:00");
  await page.getByTestId("max-daily-work-hours").fill("3");
  const save = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" &&
      response.url().endsWith("/api/v1/user"),
  );
  await page.getByTestId("save-workday-settings").click();
  await expect((await save).ok()).toBe(true);
  await expect(page.getByTestId("save-workday-settings")).toHaveText(
    "Save workday",
  );
  await page.reload();
  await expect(page.getByTestId("calendar-start-time")).toHaveValue("09:00");
  await expect(page.getByTestId("calendar-end-time")).toHaveValue("18:00");
  await expect(page.getByTestId("max-daily-work-hours")).toHaveValue("3");

  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  const column = page.locator("[data-calendar-column]").first();
  const box = await column.boundingBox();
  expect(box).not.toBeNull();

  // The calendar exposes this event for the pointer drag bridge used by the
  // unassigned-task tray; its payload is the same one emitted by touch dragging.
  await page.evaluate(
    ({ clientX, clientY }) => {
      window.dispatchEvent(
        new CustomEvent("calendar-unassigned-drag", {
          detail: {
            phase: "end",
            id: "10000000-0000-4000-8000-000000000006",
            pointerId: 1,
            clientX,
            clientY,
          },
        }),
      );
    },
    { clientX: box!.x + box!.width / 2, clientY: box!.y + 12 },
  );
  await expect(page.getByTestId("overwork-alert")).toBeVisible();
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByText("Seeded Unassigned Task")).toBeVisible();
});

test("client statuses, task priorities, and expense categories can be ordered and maintained", async ({
  page,
}) => {
  await page.goto("/settings");

  const statuses = page.getByTestId("client-statuses-manager");
  await statuses.getByPlaceholder("New status").fill("Prospect");
  await statuses.getByRole("button", { name: "Add client status" }).click();
  await expect(statuses.getByText("Prospect")).toBeVisible();
  await statuses.getByRole("button", { name: "Move Prospect up" }).click();

  const priorities = page.getByTestId("task-priorities-manager");
  await priorities.getByPlaceholder("New status").fill("Urgent");
  await priorities.getByRole("button", { name: "Add task priority" }).click();
  await priorities.getByRole("button", { name: "Rename Urgent" }).click();
  await page.getByPlaceholder("Status name").fill("Critical");
  await page.getByRole("button", { name: "Save status" }).click();
  await expect(priorities.getByText("Critical")).toBeVisible();

  const categories = page.getByTestId("expense-categories-manager");
  await categories.getByPlaceholder("New category").fill("Travel");
  await categories
    .getByRole("button", { name: "Add expense category" })
    .click();
  await categories.getByRole("button", { name: "Rename travel" }).click();
  await categories.locator("input").last().fill("Travel costs");
  await categories.locator("input").last().press("Enter");
  await expect(categories.getByText("Travel Costs")).toBeVisible();
});
