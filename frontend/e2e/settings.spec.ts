import { test, expect, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("settings update user profile and persist gentle reminder preferences", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByLabel("Display name").fill("Updated E2E Owner");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue(
    "Updated E2E Owner",
  );
  const updated = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/user") &&
      response.request().method() === "PUT" &&
      response.ok(),
  );
  await page.getByText("Payment nudges").click();
  await updated;
  await page.reload();
  await expect(page.locator("[role=switch]").first()).toHaveAttribute(
    "data-state",
    "unchecked",
  );
});
