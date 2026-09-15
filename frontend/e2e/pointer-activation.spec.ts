import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

async function activateWithPen(
  locator: ReturnType<import("@playwright/test").Page["locator"]>,
  pointerId: number,
) {
  await locator.dispatchEvent("pointerdown", {
    pointerId,
    pointerType: "pen",
    button: 0,
    clientX: 20,
    clientY: 20,
  });
  await locator.dispatchEvent("pointerup", {
    pointerId,
    pointerType: "pen",
    button: 0,
    clientX: 20,
    clientY: 20,
  });
}

test("touch and Pencil activate shared controls and dismiss client sheets", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Touch-only interaction coverage.");

  await page.goto("/clients");
  const client = page.getByRole("button", {
    name: "Open details for Seeded Client",
  });

  await page.tap('button[aria-label="Open details for Seeded Client"]');
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByTestId("sheet-overlay").tap({ position: { x: 12, y: 12 } });
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await activateWithPen(client, 1);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByTestId("sheet-overlay").dispatchEvent("pointerdown", {
    pointerId: 2,
    pointerType: "pen",
    button: 0,
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("touch and Pencil activate shared dialog triggers and overlays", async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.use.hasTouch, "Touch-only interaction coverage.");

  await page.goto("/clients");
  const addClient = page.getByRole("button", { name: "Add client" });

  await addClient.tap();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByTestId("dialog-overlay").tap({ position: { x: 12, y: 12 } });
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await activateWithPen(addClient, 3);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByTestId("dialog-overlay").dispatchEvent("pointerdown", {
    pointerId: 4,
    pointerType: "pen",
    button: 0,
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
