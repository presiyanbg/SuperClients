import { test, expect, loginAs, other, resetDatabase } from "./fixtures";

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

test("report modal lets a user attach a screenshot from the device picker", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Report a problem" }).click();

  await expect(page.getByRole("dialog")).toContainText("Report a problem");
  await expect(
    page.getByRole("button", { name: "Add screenshot" }),
  ).toBeVisible();
  await expect(page.locator("#report-screenshot")).toHaveAttribute(
    "accept",
    "image/png,image/jpeg",
  );
});

test("report updates display the report and named chat messages", async ({
  page,
}) => {
  await loginAs(page);
  await page.route("**/api/v1/report-notifications", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            id: "report-1",
            description: "Calendar did not save my task.",
            screenshotUrl: "/example-screenshot.png",
            route: "/calendar",
            status: "answered",
            createdAt: "2026-09-12T10:00:00.000Z",
            messages: [
              {
                id: "message-admin",
                senderId: 99,
                senderName: "Alex Admin",
                message: "Thanks, we are looking into it.",
                createdAt: "2026-09-12T10:05:00.000Z",
                readAt: null,
              },
              {
                id: "message-user",
                senderId: 1,
                senderName: "E2E Owner",
                message: "It happens every morning.",
                createdAt: "2026-09-12T10:06:00.000Z",
                readAt: null,
              },
            ],
          },
        ],
      }),
    });
  });
  await page.route(
    "**/api/v1/reports/report-1/notifications/read",
    async (route) => {
      await route.fulfill({ status: 204 });
    },
  );
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Report notifications" }).click();

  await expect(page.getByRole("dialog")).toContainText(
    "Calendar did not save my task.",
  );
  await expect(page.getByRole("dialog")).toContainText("Alex Admin");
  await expect(page.getByRole("dialog")).toContainText("E2E Owner");
  await expect(page.getByRole("dialog")).toContainText(
    "Thanks, we are looking into it.",
  );
});

test("admin report notifications open the report conversation in a modal", async ({
  page,
}) => {
  await page.route("**/api/admin/report-notifications", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: [
          {
            id: "report-1",
            adminUnread: true,
            description: "Calendar did not save my task.",
            screenshotUrl: "/example-screenshot.png",
            route: "/calendar",
            status: "open",
            createdAt: "2026-09-12T10:00:00.000Z",
            user: { id: 2, name: "Casey User", email: "casey@example.test" },
            messages: [],
          },
        ],
      }),
    });
  });
  await page.route(
    "**/api/admin/reports/report-1/notifications/read",
    async (route) => {
      await route.fulfill({ status: 204 });
    },
  );
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Report notifications" }).click();

  await expect(page.getByRole("dialog")).toContainText("Casey User");
  await expect(page.getByRole("dialog")).toContainText(
    "Calendar did not save my task.",
  );
  await expect(page.getByPlaceholder("Reply to user")).toBeVisible();
});

test("a new report reaches an admin through Reverb without reloading", async ({
  page,
}) => {
  await page.goto("/dashboard");

  const login = await page.request.post("/api/v1/login", {
    data: other,
  });
  expect(login.ok()).toBeTruthy();
  const { token } = await login.json();
  const report = await page.request.post("/api/v1/reports", {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      description: "A live Reverb report.",
      screenshot: "data:image/png;base64,c2NyZWVuc2hvdA==",
      route: "/calendar",
      device_info: "Playwright",
      app_version: "e2e",
    },
  });
  expect(report.status()).toBe(201);

  await expect(
    page.getByRole("button", { name: "Report notifications" }).locator("span"),
  ).toHaveText("1");
});
