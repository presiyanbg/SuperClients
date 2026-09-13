import { expect, test } from "@playwright/test";

test("landing page communicates the product and links to registration", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Stickly", level: 1 }),
  ).toBeVisible();
  await expect(page.getByTestId("landing-nav-slogan")).toHaveText(
    "Stay organized. Stay balanced.",
  );
  await expect(
    page.getByRole("heading", {
      name: "Protect time that is not for clients.",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Get started" })).toHaveAttribute(
    "href",
    "/register",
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
