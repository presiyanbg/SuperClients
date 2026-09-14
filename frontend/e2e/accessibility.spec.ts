import AxeBuilder from "@axe-core/playwright";
import { test, expect, resetDatabase } from "./fixtures";
import type { Page } from "@playwright/test";

const themes = ["default", "high-contrast", "large-text"] as const;

const pages: {
  name: string;
  path: string;
  open?: (page: Page) => Promise<void>;
  scan?: string;
}[] = [
  { name: "client list", path: "/clients" },
  {
    name: "job detail",
    path: "/tasks",
    open: async (page) => {
      await page
        .getByRole("button", { name: "Check Seeded Calendar Task" })
        .click();
    },
    scan: '[role="dialog"]',
  },
  {
    name: "expense entry",
    path: "/finances",
    open: async (page) => {
      await page.getByRole("button", { name: "New Expense" }).click();
    },
    scan: '[role="dialog"]',
  },
  {
    name: "payment form",
    path: "/finances",
    open: async (page) => {
      await page.getByRole("button", { name: "New Payment" }).click();
    },
    scan: '[role="dialog"]',
  },
  { name: "themes settings", path: "/settings" },
  { name: "dashboard", path: "/dashboard" },
  { name: "admin", path: "/admin" },
];

test.beforeAll(async ({ browserName: _browserName }, testInfo) =>
  resetDatabase(testInfo.project.use.baseURL as string),
);

for (const theme of themes) {
  for (const target of pages) {
    test(`${target.name} has no WCAG A or AA violations in ${theme}`, async ({
      page,
    }) => {
      await page.goto(target.path);
      await expect(page.locator("h1")).toBeVisible();
      await page.getByTestId("theme-quick-toggle").click();
      await page
        .getByRole("menuitemradio", {
          name:
            theme === "high-contrast"
              ? "High contrast"
              : theme === "large-text"
                ? "Large text"
                : "Default",
        })
        .click();
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await target.open?.(page);

      const axe = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]);
      if (target.scan) axe.include(target.scan);
      const results = await axe.analyze();

      expect(results.violations).toEqual([]);
    });
  }
}

test("keyboard navigation reaches the theme control and shows focus", async ({
  page,
}) => {
  await page.goto("/settings");
  const themeToggle = page.getByTestId("theme-quick-toggle");
  await themeToggle.focus();
  await expect(themeToggle).toBeFocused();
  await expect(themeToggle).toHaveCSS("outline-style", "solid");

  await themeToggle.press("Enter");
  await expect(
    page.getByRole("menuitemradio", { name: "High contrast" }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus-visible")).toBeVisible();

  await page.keyboard.press("Escape");
  await page.getByRole("radio", { name: "Large text" }).focus();
  await expect(page.getByRole("radio", { name: "Large text" })).toBeFocused();
  await expect(page.locator(":focus-visible")).toBeVisible();
});

const colorThemes = [
  ["Pink", "pink", "oklch(66% .16 12)"],
  ["Blue", "blue", "oklch(52% .15 255)"],
  ["Brown", "brown", "oklch(52% .11 45)"],
  ["Black", "black", "oklch(92% .004 260)"],
  ["White", "white", "oklch(32% .008 260)"],
  ["Green", "green", "oklch(48% .1 155)"],
  ["Purple", "purple", "oklch(45% .16 300)"],
  ["Orange", "orange", "oklch(58% .16 45)"],
  ["Teal", "teal", "oklch(42% .09 205)"],
  ["Yellow", "yellow", "oklch(62% .14 85)"],
] as const;

for (const [label, name, primary] of colorThemes) {
  test(`${label} applies its semantic color tokens`, async ({ page }) => {
    await page.goto("/settings");
    const colorThemeGroup = page.getByRole("radiogroup", {
      name: "Color theme",
    });

    await colorThemeGroup.getByRole("radio", { name: label }).click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", name);
    await expect
      .poll(() =>
        page.evaluate(() =>
          getComputedStyle(document.documentElement)
            .getPropertyValue("--primary")
            .trim(),
        ),
      )
      .toBe(primary);
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("stickly-theme")))
      .toBe(name);
  });
}

test("color theme is saved to the user and logout restores pink", async ({
  page,
}) => {
  await page.goto("/settings");
  const saveTheme = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/user") &&
      response.request().method() === "PUT",
  );

  await page
    .getByRole("radiogroup", { name: "Color theme" })
    .getByRole("radio", { name: "Blue" })
    .click();
  await saveTheme;

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "blue");

  await page.getByRole("button", { name: "Sign out" }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "pink");
});

test("Black theme keeps the new moment action readable", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("stickly-theme", "black");
  });
  await page.goto("/calendar");

  await expect(page.getByTestId("moment-create-button")).toBeVisible();
  await expect(page.getByTestId("moment-create-button")).toHaveCSS(
    "background-color",
    "oklch(0.92 0.004 260)",
  );
  await expect(page.getByTestId("moment-create-button")).toHaveCSS(
    "color",
    "oklch(0.19 0.004 260)",
  );
});

test("accessibility themes provide high contrast and large text controls", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("stickly-theme", "pink");
  });
  await page.goto("/settings");
  const accessibilityGroup = page.getByRole("radiogroup", {
    name: "Accessibility theme",
  });

  await accessibilityGroup
    .getByRole("radio", { name: "High contrast" })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "high-contrast",
  );
  await expect
    .poll(() =>
      page.evaluate(() => ({
        background: getComputedStyle(document.body).backgroundColor,
        foreground: getComputedStyle(document.body).color,
        ring: getComputedStyle(document.documentElement)
          .getPropertyValue("--focus-ring")
          .trim(),
      })),
    )
    .toEqual({
      background: "rgb(0, 0, 0)",
      foreground: "rgb(255, 255, 255)",
      ring: "#ffff00",
    });
  await page.getByTestId("theme-quick-toggle").focus();
  await expect(page.getByTestId("theme-quick-toggle")).toHaveCSS(
    "outline-style",
    "solid",
  );

  await accessibilityGroup.getByRole("radio", { name: "Large text" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    "large-text",
  );
  await expect(page.locator("html")).toHaveCSS("font-size", "18px");
  await expect(page.locator("body")).toHaveCSS("line-height", "27px");
});
