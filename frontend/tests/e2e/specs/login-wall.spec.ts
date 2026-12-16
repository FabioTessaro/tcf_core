// Guest opens the portal, is sent to login, returns after login (guide 404;
// FE-SHELL-002, 003, SYS-ACC-002, 003). The page controller sends guests to
// login before the portal loads; the router does the same inside it.
import { expect, test } from "@playwright/test";

import { expectAccessible } from "../fixtures/axe";
import { as, users } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";
import { LoginPage } from "../pages/login";

test("a guest is sent to login and returns to the page after signing in", async ({ page }) => {
  const login = new LoginPage(page);
  await page.goto("/portal/somewhere/deep?tab=2");
  await expect(login.heading()).toBeVisible();
  const url = new URL(page.url());
  expect(url.pathname).toBe("/portal/login");
  expect(url.searchParams.get("redirect")).toBe("/somewhere/deep?tab=2");
  await expectAccessible(page);

  await login.signIn(users.signin);
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(
    "/portal/somewhere/deep?tab=2",
  );
  // No such page: the signed-in user sees not found there (FE-SHELL-005).
  await expect(new LauncherPage(page).notFound()).toBeVisible();
  await expectAccessible(page);
});

test("a guest opening the portal signs in to the launcher", async ({ page }) => {
  const login = new LoginPage(page);
  await page.goto("/portal");
  await expect(login.heading()).toBeVisible();
  await login.signIn(users.signin);
  await expect(new LauncherPage(page).heading()).toBeVisible();
});

test("an outside destination is refused: the launcher instead (FE-SHELL-003)", async ({ page }) => {
  await page.goto(`/portal/login?redirect=${encodeURIComponent("https://example.org/")}`);
  await new LoginPage(page).signIn(users.signin);
  expect(new URL(page.url()).host).toBe(new URL(test.info().project.use.baseURL ?? "").host);
  await expect(new LauncherPage(page).heading()).toBeVisible();
});

test.describe("signed in", () => {
  test.use(as("employee"));

  test("the login page sends a signed-in user to the launcher", async ({ page }) => {
    await page.goto("/portal/login");
    await expect(new LauncherPage(page).heading()).toBeVisible();
    expect(new URL(page.url()).pathname).toMatch(/^\/portal\/?$/);
  });
});
