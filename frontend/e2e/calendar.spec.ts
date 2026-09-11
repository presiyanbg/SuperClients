import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("calendar renders seeded job and moment in the current work week", async ({
  page,
}) => {
  await page.goto("/calendar");
  await page.getByRole("tab", { name: "Week" }).click();
  await expect(
    page.getByLabel("Job calendar").getByText("Seeded Calendar Job"),
  ).toBeVisible();
  await expect(
    page.getByLabel("Job calendar").getByText("Seeded Medication"),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Day" }).click();
  await expect(page.getByText("Seeded Calendar Job")).toBeVisible();
  await page.getByRole("tab", { name: "Month" }).click();
  await expect(page.getByText("Seeded Medication")).toBeVisible();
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
  const job = page
    .getByText("Seeded Calendar Job")
    .locator("xpath=ancestor::button");
  await job.dispatchEvent("pointerdown", {
    pointerId: 1,
    pointerType: "pen",
  });
  await page.waitForTimeout(500);

  const resizeStart = job.getByLabel("Resize job start");
  await expect(resizeStart).toHaveClass(/opacity-100/);

  await page.locator("[data-calendar-column]").first().dispatchEvent(
    "pointerdown",
    {
      pointerId: 2,
      pointerType: "pen",
    },
  );
  await expect(resizeStart).toHaveClass(/opacity-0/);
  page.off("console", captureConsoleError);

  expect(consoleErrors).toEqual([]);
});
