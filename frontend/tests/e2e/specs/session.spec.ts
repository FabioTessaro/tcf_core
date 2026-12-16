// Session expiry during use sends the user to login, remembering the page
// (guide 404, FE-CLI: core.session_expired; FE-SHELL-003).
import { expect, test } from "@playwright/test";

import { as } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";
import { LoginPage } from "../pages/login";

test.use(as("employee"));

test("a request after the session ended leads to login", async ({ page, context }) => {
  const launcher = new LauncherPage(page);
  await launcher.goto("/portal/nowhere");
  await expect(launcher.notFound()).toBeVisible();
  // The session ends (expired, or signed out elsewhere): the browser has no
  // session cookie any more; the next request tells the portal.
  await context.clearCookies();
  await launcher.chooseLanguage("Deutsch");
  const login = new LoginPage(page);
  await expect(login.heading()).toBeVisible();
  const url = new URL(page.url());
  expect(url.pathname).toBe("/portal/login");
  expect(url.searchParams.get("redirect")).toBe("/nowhere");
});
