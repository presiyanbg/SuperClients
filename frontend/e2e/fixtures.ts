import { expect, request, test as base } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const owner = {
  email: "e2e.owner@stickly.test",
  password: "E2ePassword!123",
};
export const other = {
  email: "e2e.other@stickly.test",
  password: owner.password,
};
export const authFile = join(import.meta.dirname, ".auth", "owner.json");
const compose = [
  "compose",
  "-p",
  "stickly-e2e",
  "-f",
  "../docker-compose.e2e.yml",
];

function docker(args: string[]) {
  execFileSync("docker", [...compose, ...args], {
    cwd: import.meta.dirname,
    stdio: "inherit",
  });
}

/** Rebuilds only the disposable `stickly_test` database. Never targets dev data. */
export async function resetDatabase(
  baseURL = process.env.E2E_BASE_URL || "http://localhost:8082",
) {
  let migrationError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      docker([
        "exec",
        "-T",
        "backend",
        "php",
        "artisan",
        "migrate:fresh",
        "--seed",
        "--seeder=E2eSeeder",
        "--force",
      ]);
      migrationError = undefined;
      break;
    } catch (error) {
      migrationError = error;
      await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
  }
  if (migrationError) throw migrationError;
  const api = await request.newContext({ baseURL });
  const response = await api.post("/api/v1/login", { data: owner });
  expect(response.ok()).toBeTruthy();
  const { token } = await response.json();
  await api.post("/api/v1/user/onboarding/complete", {
    headers: { Authorization: `Bearer ${token}` },
  });
  await api.dispose();
  mkdirSync(join(import.meta.dirname, ".auth"), { recursive: true });
  writeFileSync(
    authFile,
    JSON.stringify({
      cookies: [],
      origins: [
        {
          origin: baseURL,
          localStorage: [{ name: "api_token", value: token }],
        },
      ],
    }),
  );
}

export const test = base.extend({});
test.use({ storageState: authFile });
export { expect };

export async function loginAs(
  page: import("@playwright/test").Page,
  credentials = other,
) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(credentials.email);
  await page.locator('input[type="password"]').fill(credentials.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export async function apiStatus(
  page: import("@playwright/test").Page,
  path: string,
) {
  const token = await page.evaluate(() => localStorage.getItem("api_token"));
  return await page.request.get(path, {
    headers: { Authorization: `Bearer ${token}` },
  });
}
