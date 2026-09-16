import { expect, test } from "@playwright/test";

test("landing page communicates the product and opens registration", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: "Client management built for freelancers",
      level: 1,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("landing-nav-slogan")).toHaveText(
    "Stick to your schedule",
  );
  await expect(
    page.getByRole("heading", {
      name: "Most client tools stop at your to-do list. Stickly also makes sure you actually take a break.",
    }),
  ).toBeVisible();
  await expect(page.locator("article h3")).toHaveText([
    "Clients at a glance",
    "Tasks that fit your workflow",
    "Notes in one place",
    "Client-connected finances",
    "Yearly clarity",
    "A setup that works for you",
    "Smarter scheduling",
    "Estimates with perspective",
  ]);
  await expect(page.getByRole("link", { name: "Get started" })).toHaveAttribute(
    "href",
    "/auth?mode=register",
  );

  await page.getByRole("link", { name: "Get started" }).click();
  await expect(page.getByRole("tab", { name: "Register" })).toHaveAttribute(
    "data-state",
    "active",
  );
});

test("landing navigation keeps the slogan out of the small header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  await expect(page.getByTestId("landing-nav-slogan")).toBeHidden();
  await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
});
