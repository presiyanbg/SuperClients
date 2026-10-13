import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("calendar renders seeded task and moment in the current work week", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  await expect(
    page.getByLabel("Task calendar").getByText("Seeded Calendar Task"),
  ).toBeVisible();
  await expect(
    page.getByLabel("Task calendar").getByText("Seeded Medication"),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Day" }).click();
  await expect(page.getByText("Seeded Calendar Task")).toBeVisible();
  await page.getByRole("tab", { name: "Month" }).click();
  await expect(page.getByText("Seeded Medication")).toBeVisible();
});

test("an empty calendar slot lets the user choose a prefilled task or moment", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();

  await page
    .getByRole("button", { name: /Add an item on .* at 8:30am/ })
    .first()
    .click();
  await expect(page.getByText("Add to this time")).toBeVisible();

  const addTask = page.getByRole("button", { name: "Add task" });
  const addMoment = page.getByRole("button", { name: "Add moment" });
  const cancel = page.getByRole("button", { name: "Cancel" });
  const [taskBox, momentBox, cancelBox] = await Promise.all([
    addTask.boundingBox(),
    addMoment.boundingBox(),
    cancel.boundingBox(),
  ]);
  expect(taskBox).not.toBeNull();
  expect(momentBox).not.toBeNull();
  expect(cancelBox).not.toBeNull();
  expect(taskBox!.x).toBeLessThan(momentBox!.x);
  expect(momentBox!.x + momentBox!.width).toBeLessThan(cancelBox!.x);

  await addTask.click();
  const draftTask = page.locator(
    '[data-calendar-item-id="calendar-draft-task"]',
  );
  const editor = page.getByTestId("calendar-entry-editor");
  await expect(draftTask).toBeVisible();
  await expect(draftTask.getByText("New task", { exact: true })).toBeVisible();
  await expect(editor).toBeVisible();
  await expect(page.getByTestId("task-form")).toBeVisible();
  await expect(page.getByText("Task number")).toHaveCount(0);
  await expect(page.getByLabel("Start time hours")).toHaveValue("8");
  await expect(page.getByLabel("Start time minutes")).toHaveValue("30");
  await expect(page.getByLabel("Work status")).toHaveValue("in_progress");

  await expect.poll(async () => {
    const draftBox = await draftTask.boundingBox();
    const editorBox = await editor.boundingBox();
    return Boolean(
      draftBox && editorBox &&
        (editorBox.x >= draftBox.x + draftBox.width ||
          editorBox.x + editorBox.width <= draftBox.x),
    );
  }).toBeTruthy();

  const resizeEnd = draftTask.getByLabel("Resize task duration");
  await expect(resizeEnd).toHaveClass(/opacity-100/);
  const resizeEndBox = await resizeEnd.boundingBox();
  expect(resizeEndBox).not.toBeNull();
  await page.mouse.move(
    resizeEndBox!.x + resizeEndBox!.width / 2,
    resizeEndBox!.y + resizeEndBox!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    resizeEndBox!.x + resizeEndBox!.width / 2,
    resizeEndBox!.y + resizeEndBox!.height / 2 + 55,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(page.getByLabel("Task duration minutes")).toHaveValue("30");

  const resizeStart = draftTask.getByLabel("Resize task start");
  const resizeStartBox = await resizeStart.boundingBox();
  expect(resizeStartBox).not.toBeNull();
  await page.mouse.move(
    resizeStartBox!.x + resizeStartBox!.width / 2,
    resizeStartBox!.y + resizeStartBox!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    resizeStartBox!.x + resizeStartBox!.width / 2,
    resizeStartBox!.y + resizeStartBox!.height / 2 + 85,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(page.getByLabel("Start time hours")).toHaveValue("9");
  await expect(page.getByLabel("Start time minutes")).toHaveValue("0");

  await editor.getByLabel("Repeat").selectOption("daily");
  await expect.poll(async () => {
    const box = await editor.boundingBox();
    return box ? box.y + box.height : Number.POSITIVE_INFINITY;
  }).toBeLessThanOrEqual(page.viewportSize()!.height - 15);
  const scrollSize = await editor.evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  expect(scrollSize.scrollHeight).toBeGreaterThan(scrollSize.clientHeight);
  await editor.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(editor.getByRole("button", { name: "Add task" })).toBeVisible();
});

test("a calendar-created moment is previewed beside its editor", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  await page
    .getByRole("button", { name: /Add an item on .* at 8:30am/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Add moment" }).click();

  const draftMoment = page.locator(
    '[data-calendar-item-id="calendar-draft-moment"]',
  );
  await expect(draftMoment).toBeVisible();
  await expect(
    draftMoment.getByText("New moment", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("calendar-entry-editor")).toBeVisible();
  await expect(page.getByTestId("moment-form")).toBeVisible();
  await expect(page.getByLabel("Start time hours")).toHaveValue("8");
  await expect(page.getByLabel("Start time minutes")).toHaveValue("30");
  await page.getByLabel("Start time minutes").selectOption("5");
  await expect(page.getByLabel("Start time minutes")).toHaveValue("5");
  await expect(draftMoment.getByLabel("Resize moment start")).toHaveClass(
    /opacity-100/,
  );
  await expect(draftMoment.getByLabel("Resize moment duration")).toHaveClass(
    /opacity-100/,
  );
});

test("task repeats and five-minute durations are available in the reorganized modal", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByTestId("task-create-button").click();

  const dialog = page.getByRole("dialog", { name: "New task" });
  await expect(dialog.getByLabel("Quantity")).toHaveCount(0);
  await dialog.getByLabel("Scheduled date (Task start)").fill("2026-10-13");
  await expect(dialog.getByLabel("Repeat")).toContainText("Every Tuesday");
  await expect(dialog.getByLabel("Repeat")).toContainText(
    "Every month on day 13",
  );
  await expect(dialog.getByLabel("Start time hours")).toBeEnabled();
  await expect(dialog.getByLabel("Start time minutes")).toBeDisabled();

  await dialog.getByLabel("Start time hours").selectOption("8");
  await dialog.getByLabel("Start time minutes").selectOption("5");
  await expect(dialog.getByLabel("Start time minutes")).toHaveValue("5");

  await dialog.getByLabel("Task duration hours").selectOption("1");
  await dialog.getByLabel("Task duration minutes").selectOption("15");
  await expect(dialog.getByLabel("Task duration hours")).toHaveValue("1");
  await expect(dialog.getByLabel("Task duration minutes")).toHaveValue("15");

  const scheduledDateBox = await dialog
    .getByLabel("Scheduled date (Task start)")
    .boundingBox();
  const dueDateBox = await dialog.getByLabel("Due date").boundingBox();
  const startHoursBox = await dialog.getByLabel("Start time hours").boundingBox();
  const durationHoursBox = await dialog
    .getByLabel("Task duration hours")
    .boundingBox();
  expect(Math.abs(scheduledDateBox!.y - dueDateBox!.y)).toBeLessThan(1);
  expect(Math.abs(startHoursBox!.y - durationHoursBox!.y)).toBeLessThan(1);
});

test("a draft after an occupied slot resizes onto the absolute time grid", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  const monday = await page
    .locator("[data-calendar-column]")
    .first()
    .getAttribute("data-calendar-column");
  const token = await page.evaluate(() => localStorage.getItem("api_token"));
  const response = await page.request.post("/api/v1/tasks", {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      client_id: "10000000-0000-4000-8000-000000000001",
      title: "Ends at 9:45",
      scheduled_date: monday,
      due_date: monday,
      hour: 8.5,
      duration: 1.25,
    },
  });
  expect(response.ok()).toBeTruthy();
  await page.reload();
  await page.getByRole("tab", { name: "Week" }).click();
  await page
    .getByRole("button", { name: /Add an item on Monday at 9:30am/ })
    .evaluate((button: HTMLButtonElement) => button.click());
  await page.getByRole("button", { name: "Add task" }).click();

  await expect(page.getByLabel("Start time hours")).toHaveValue("9");
  await expect(page.getByLabel("Start time minutes")).toHaveValue("45");

  const draftTask = page.locator(
    '[data-calendar-item-id="calendar-draft-task"]',
  );
  const resizeStart = draftTask.getByLabel("Resize task start");
  const resizeStartBox = await resizeStart.boundingBox();
  const halfHourSlotBox = await page
    .getByRole("button", { name: /Add an item on Monday at 9:30am/ })
    .boundingBox();
  expect(resizeStartBox).not.toBeNull();
  expect(halfHourSlotBox).not.toBeNull();
  await page.mouse.move(
    resizeStartBox!.x + resizeStartBox!.width / 2,
    resizeStartBox!.y + resizeStartBox!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    resizeStartBox!.x + resizeStartBox!.width / 2,
    resizeStartBox!.y + resizeStartBox!.height / 2 + halfHourSlotBox!.height / 2,
    { steps: 5 },
  );
  await page.mouse.up();

  await expect(page.getByLabel("Start time hours")).toHaveValue("10");
  await expect(page.getByLabel("Start time minutes")).toHaveValue("0");
});

test("calendar scrollbars are visible only on mobile and iPad layouts", async ({
  page,
}) => {
  await page.goto("/calendar");

  const expectedScrollbarWidth = await page.evaluate(() =>
    window.matchMedia("(max-width: 1024px)").matches ? "auto" : "none",
  );
  const calendar = page.locator(".calendar-scroll");
  const unassignedTasks = page.locator(".unassigned-tasks-scroll");

  await expect(calendar).toHaveCSS("scrollbar-width", expectedScrollbarWidth);
  await expect(unassignedTasks).toHaveCSS(
    "scrollbar-width",
    expectedScrollbarWidth,
  );

  await page.getByRole("tab", { name: "Month" }).click();
  await expect(calendar).toHaveCSS("scrollbar-width", expectedScrollbarWidth);
});

test("weekends are visible by default and the preference persists", async ({ page }) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();

  const weekends = page.getByRole("switch", { name: "Show weekends" });
  await expect(weekends).toBeChecked();
  await expect(page.getByText(/^Sat \d+$/)).toBeVisible();
  await expect(page.getByText(/^Sun \d+$/)).toBeVisible();

  await weekends.click();
  await expect(page.getByText(/^Sat \d+$/)).toHaveCount(0);
  await page.getByRole("tab", { name: "Month" }).click();
  await expect(page.getByText("Sat", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Sun", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("switch", { name: "Show weekends" })).not.toBeChecked();
  await expect(page.getByText(/^Sat \d+$/)).toHaveCount(0);

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.reload();
  await expect(page.getByRole("switch", { name: "Show weekends" })).not.toBeChecked();
  await page.getByRole("switch", { name: "Show weekends" }).click();
  await expect(page.getByText(/^Sat \d+$/)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole("switch", { name: "Show weekends" })).toBeChecked();
  await page.getByRole("switch", { name: "Show weekends" }).click();
  await expect(page.getByText(/^Sat \d+$/)).toHaveCount(0);
});

test("Pencil long press enters and exits resize mode without console errors", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const captureConsoleError = (message: {
    type: () => string;
    text: () => string;
  }) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  };
  page.on("console", captureConsoleError);

  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  const task = page.getByRole("button", {
    name: /Seeded Calendar Task 10am – 1pm/,
  });
  await task.dispatchEvent("pointerdown", {
    pointerId: 1,
    pointerType: "pen",
  });
  await page.waitForTimeout(500);

  const resizeStart = task.getByLabel("Resize task start");
  await expect(resizeStart).toHaveClass(/opacity-100/);

  await page
    .locator("[data-calendar-column]")
    .first()
    .dispatchEvent("pointerdown", {
      pointerId: 2,
      pointerType: "pen",
    });
  await expect(resizeStart).toHaveClass(/opacity-0/);
  page.off("console", captureConsoleError);

  expect(consoleErrors).toEqual([]);
});

test("an adjacent task does not cover the active task bottom resize handle", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();

  const task = page.getByRole("button", {
    name: /Seeded Calendar Task 10am – 1pm/,
  });
  await task.dispatchEvent("pointerdown", {
    pointerId: 1,
    pointerType: "pen",
  });
  await page.waitForTimeout(500);

  const resizeEnd = task.getByLabel("Resize task duration");
  await resizeEnd.scrollIntoViewIfNeeded();
  const box = await resizeEnd.boundingBox();
  expect(box).not.toBeNull();

  const targetLabel = await page.evaluate(
    ({ x, y }) => {
      return document
        .elementFromPoint(x, y)
        ?.closest("[data-resize-handle]")
        ?.getAttribute("aria-label");
    },
    {
      x: box!.x + box!.width / 2,
      y: box!.y + box!.height / 2,
    },
  );
  expect(targetLabel).toBe("Resize task duration");
});

test("unassigned task cards have room for legible details", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();

  const tray = page.getByLabel("Unassigned weekly tasks");
  const card = tray.getByTestId("unassigned-task-card");
  const taskTitle = card.getByText("Seeded Unassigned Task");
  const cardBox = await card.boundingBox();

  expect(cardBox).not.toBeNull();
  expect(cardBox!.width).toBeGreaterThanOrEqual(176);
  expect(cardBox!.height).toBeGreaterThanOrEqual(148);
  await expect(taskTitle).toHaveCSS("font-size", "11px");
});

test("unassigned tasks can be dropped into the calendar", async ({ page }) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();

  const unassignedTask = page.getByText("Seeded Unassigned Task");
  const source = await unassignedTask.boundingBox();
  const column = await page
    .locator("[data-calendar-column]")
    .first()
    .boundingBox();
  expect(source).not.toBeNull();
  expect(column).not.toBeNull();

  const sourcePoint = {
    clientX: source!.x + source!.width / 2,
    clientY: source!.y + source!.height / 2,
  };
  const destinationPoint = {
    clientX: column!.x + column!.width / 2,
    clientY: column!.y + 12,
  };

  for (const [phase, point] of [
    ["start", sourcePoint],
    ["move", destinationPoint],
    ["end", destinationPoint],
  ] as const) {
    await page.evaluate(
      ({ phase, point }) => {
        window.dispatchEvent(
          new CustomEvent("calendar-unassigned-drag", {
            detail: {
              phase,
              id: "10000000-0000-4000-8000-000000000006",
              pointerId: 1,
              ...point,
            },
          }),
        );
      },
      { phase, point },
    );
  }

  await expect(
    page.getByLabel("Task calendar").getByText("Seeded Unassigned Task"),
  ).toBeVisible();
  await expect(
    page
      .getByLabel("Unassigned weekly tasks")
      .getByText("Seeded Unassigned Task"),
  ).toHaveCount(0);
});

test("mobile day view stays within its calendar container", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Day" }).click();

  const widths = await page
    .locator(".calendar-scroll")
    .evaluate((calendar) => ({
      clientWidth: calendar.clientWidth,
      scrollWidth: calendar.scrollWidth,
    }));
  expect(widths.scrollWidth).toBeLessThanOrEqual(widths.clientWidth);
});

test("touch requires long press before a placed task exposes resize controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  const task = page.getByRole("button", {
    name: /Seeded Calendar Task 10am – 1pm/,
  });
  const resizeStart = task.getByLabel("Resize task start");

  await task.dispatchEvent("pointerdown", {
    pointerId: 1,
    pointerType: "touch",
  });
  await expect(resizeStart).toHaveClass(/opacity-0/);
  await page.waitForTimeout(500);
  await expect(resizeStart).toHaveClass(/opacity-100/);
});

test("touch move mode allows a second press to move a placed task", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  const task = page.getByRole("button", {
    name: /Seeded Calendar Task 10am – 1pm/,
  });
  const source = await task.boundingBox();
  const target = await page
    .locator("[data-calendar-column]")
    .nth(1)
    .boundingBox();
  expect(source).not.toBeNull();
  expect(target).not.toBeNull();

  await task.dispatchEvent("pointerdown", {
    pointerId: 1,
    pointerType: "touch",
    clientX: source!.x + 10,
    clientY: source!.y + 10,
  });
  await page.waitForTimeout(500);

  await task.dispatchEvent("pointerdown", {
    pointerId: 2,
    pointerType: "touch",
    clientX: source!.x + 10,
    clientY: source!.y + 10,
  });
  await page.dispatchEvent("body", "pointermove", {
    pointerId: 2,
    pointerType: "touch",
    clientX: target!.x + 10,
    clientY: target!.y + 10,
  });
  await page.dispatchEvent("body", "pointerup", {
    pointerId: 2,
    pointerType: "touch",
    clientX: target!.x + 10,
    clientY: target!.y + 10,
  });

  const movedTask = page.getByRole("button", {
    name: /Seeded Calendar Task 8am – 11am/,
  });
  await expect(movedTask.getByLabel("Resize task start")).toHaveClass(/opacity-0/);
});
