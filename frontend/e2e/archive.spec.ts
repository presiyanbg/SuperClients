import { test, expect, apiStatus, loginAs, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("archive date filters render below the record filters", async ({ page }) => {
  await page.goto("/archive");

  const showActive = page.getByLabel("Show active records");
  const archivedFrom = page.getByLabel("Archived from");
  const archivedTo = page.getByLabel("Archived to");

  await expect(showActive).toBeVisible();
  await expect(archivedFrom).toBeVisible();
  await expect(archivedTo).toBeVisible();

  const [showActiveBox, archivedFromBox, archivedToBox] = await Promise.all([
    showActive.boundingBox(),
    archivedFrom.boundingBox(),
    archivedTo.boundingBox(),
  ]);

  expect(showActiveBox).not.toBeNull();
  expect(archivedFromBox).not.toBeNull();
  expect(archivedToBox).not.toBeNull();
  expect(archivedFromBox!.y).toBeGreaterThan(showActiveBox!.y);
  expect(archivedToBox!.y).toBe(archivedFromBox!.y);
});

test("archive lists, filters, archives, restores, and permanently deletes records", async ({
  page,
}) => {
  await page.goto("/archive");
  await expect(page.getByText("No records match these filters.")).toBeVisible();
  await page.getByLabel("Show active records").click();
  await expect(page.getByText("Seeded Client")).toBeVisible();
  await page.getByRole("button", { name: "View Seeded Client" }).click();
  await expect(page.getByRole("dialog")).toContainText("Seeded Client");
  await expect(page.getByRole("dialog")).toContainText(
    "seeded.client@example.test",
  );
  await expect(page.getByRole("dialog")).not.toContainText(
    "10000000-0000-4000-8000-000000000001",
  );
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Clients" }).click();
  await expect(page.getByRole("button", { name: "Clients" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("Seeded Calendar Task")).toHaveCount(0);
  await page.getByRole("button", { name: "Clients" }).click();
  await page.getByRole("button", { name: "Archive Seeded Client" }).click();
  await page.getByLabel("Show active records").click();
  await expect(page.getByText("Seeded Calendar Task")).toBeVisible();
  await expect(page.getByText("Seeded Expense")).toBeVisible();
  await expect(page.getByText("Seeded Payment")).toBeVisible();
  await page.getByRole("button", { name: "Restore Seeded Client" }).click();
  await expect(page.getByText("No records match these filters.")).toBeVisible();
  await page.getByLabel("Show active records").click();
  await page.getByLabel("Search archive").fill("Seeded Calendar Task");
  await expect(page.getByText("Seeded Calendar Task")).toBeVisible();
  await page
    .getByRole("button", { name: "Archive Seeded Calendar Task" })
    .click();
  await expect(
    page.getByRole("button", { name: "Restore Seeded Calendar Task" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Restore Seeded Calendar Task" })
    .click();
  await expect(
    page.getByRole("button", { name: "Archive Seeded Calendar Task" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Permanently delete Seeded Calendar Task" })
    .click();
  await page.getByRole("button", { name: "Permanently delete" }).click();
  await expect(page.getByText("No records match these filters.")).toBeVisible();
});

test("archive API never exposes another tenant's records", async ({ page }) => {
  await loginAs(page);
  await page.goto("/archive");
  await expect(page.getByText("Seeded Client")).toHaveCount(0);
  await expect(page.getByText("Other Tenant Client")).toHaveCount(0);
  const response = await apiStatus(page, "/api/v1/archive/records");
  await expect(response).toBeOK();
  expect((await response.json()).data).toEqual([]);
  const activeResponse = await apiStatus(
    page,
    "/api/v1/archive/records?include_active=1",
  );
  await expect(activeResponse).toBeOK();
  expect(
    (await activeResponse.json()).data.map(
      (record: { label: string }) => record.label,
    ),
  ).toEqual(["Other Tenant Client", "Other Tenant Task"]);
});
