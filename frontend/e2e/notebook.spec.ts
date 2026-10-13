import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("completion reflections appear in the client notebook and inform estimates", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page
    .getByRole("checkbox", { name: "Mark Seeded Calendar Task as done" })
    .click();
  await expect(
    page.getByRole("heading", { name: "How did it go?" }),
  ).toBeVisible();
  await page
    .getByLabel("Was the time as planned?")
    .selectOption({ label: "More than planned (3.5h)" });
  await page
    .getByLabel("Add a note (optional)")
    .fill("Needed an extra revision.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(
    page.getByRole("heading", { name: "How did it go?" }),
  ).toHaveCount(0);

  await page.goto("/clients");
  await expect(page.getByRole("button", { name: "Time Dreamer" })).toBeVisible();
  await page.getByRole("button", { name: "Time Dreamer" }).click();
  await expect(
    page.getByText(
      "Always expecting the task to take less time than it actually does. 😅",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open details for Seeded Client" })
    .click();
  await expect(page.getByRole("button", { name: "Time Dreamer" })).toBeVisible();
  await expect(page.getByText("Needed an extra revision.")).toBeVisible();
  await page.getByRole("link", { name: "View all" }).click();
  await expect(page).toHaveURL(/\/clients\/.*\/notebook/);
  await expect(
    page.getByText("Client Insights & Task Reflections"),
  ).toBeVisible();
  await expect(page.getByText("Actual 3.5h")).toBeVisible();

  await page.getByRole("button", { name: "Add note" }).click();
  await page
    .getByRole("textbox", { name: "Note" })
    .fill("Remember the revised approval process.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(
    page.getByText("Remember the revised approval process."),
  ).toBeVisible();

  await page.getByRole("link", { name: "Notebook" }).click();
  await expect(page).toHaveURL(/\/notebook$/);
  await expect(page.getByLabel("Filter by client")).toHaveValue("all");
  await page
    .getByLabel("Filter by client")
    .selectOption({ label: "Seeded Client" });
  await expect(
    page.getByText("Remember the revised approval process."),
  ).toBeVisible();

  await page.goto("/tasks");
  await page.getByRole("button", { name: "New task" }).click();
  const taskDialog = page.getByRole("dialog", { name: "New task" });
  await taskDialog
    .locator("select")
    .first()
    .selectOption({ label: "Seeded Client" });
  await taskDialog.getByLabel("Title").fill("Seeded Calendar Task");
  await expect(
    page.getByText("Past tasks like this took ~3h 30m for this client."),
  ).toBeVisible();
  await taskDialog.getByRole("button", { name: "Use 3.5h" }).click();
  await expect(
    taskDialog.getByRole("spinbutton", { name: /Duration/ }),
  ).toHaveValue("3.5");
});
