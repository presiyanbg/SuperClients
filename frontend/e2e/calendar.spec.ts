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
    .getByRole("button", { name: /Add an item on .* at 8:30 AM/ })
    .first()
    .click();
  await expect(page.getByText("Add to this time")).toBeVisible();

  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByTestId("task-form")).toBeVisible();
  await expect(page.getByText("Task number")).toHaveCount(0);
  await expect(page.getByLabel("Start time")).toHaveValue("8.5");
  await expect(page.getByLabel("Work status")).toHaveValue("in_progress");
});

test("multiple tasks cannot be assigned a shared calendar slot", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByTestId("task-create-button").click();

  await page.getByLabel("Quantity").fill("2");
  await expect(page.getByLabel("Start time")).toBeDisabled();
  await expect(
    page.getByText(
      "Multiple tasks are added unassigned so they cannot share one calendar slot.",
    ),
  ).toBeVisible();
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
  const task = page
    .getByText("Seeded Calendar Task")
    .locator("xpath=ancestor::button");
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

  const task = page
    .getByText("Seeded Calendar Task")
    .locator("xpath=ancestor::button");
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
  const task = page
    .getByText("Seeded Calendar Task")
    .locator("xpath=ancestor::*[@role='button']");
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
  const task = page
    .getByText("Seeded Calendar Task")
    .locator("xpath=ancestor::*[@role='button']");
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

  await expect(task.getByLabel("Resize task start")).toHaveClass(/opacity-0/);
});
