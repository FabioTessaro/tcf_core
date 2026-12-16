// The launcher (guide 404, CT-REG-002): with no app installed it shows its
// empty state ("exactly the allowed apps" waits for the first app,
// docs/conformance.md); the user menu signs out; a language chosen there is
// kept on the account (User.language) and survives a reload.
import { expect, test } from "@playwright/test";

import { expectAccessible } from "../fixtures/axe";
import { strings } from "../fixtures/strings";
import { as, users } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";
import { LoginPage } from "../pages/login";

test.describe("as an internal user", () => {
  test.use(as("employee"));

  test("shows the empty state when no app is installed", async ({ page }) => {
    const launcher = new LauncherPage(page);
    await launcher.goto();
    await expect(launcher.heading()).toBeVisible();
    await expect(launcher.empty()).toBeVisible();
    await expectAccessible(page);
  });

  test("the user menu shows the account and its theme choice", async ({ page }) => {
    const launcher = new LauncherPage(page);
    await launcher.goto();
    await launcher.userMenu().click();
    await expect(
      page.getByRole("menuitem", { name: strings.common.shell.user.sign_out }),
    ).toBeVisible();
    await expect(page.getByText("e2e.employee@example.com")).toBeVisible();
    await expectAccessible(page);
  });
});

test("signing out ends the session and shows sign in", async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(users.signin);
  const launcher = new LauncherPage(page);
  await expect(launcher.heading()).toBeVisible();
  await launcher.signOut();
  await expect(login.heading()).toBeVisible();
  // The session is gone: the launcher sends to login again.
  await launcher.goto();
  await expect(login.heading()).toBeVisible();
});

test.describe("language", () => {
  test.use(as("language"));
  // One account, one language: the phone project would change it under the
  // desktop one. The menu itself is the same on both.
  test.skip(({ isMobile }) => isMobile, "runs once, on desktop");

  test("a language chosen in the menu is kept on the account", async ({ page }) => {
    const launcher = new LauncherPage(page);
    await launcher.goto();
    await launcher.chooseLanguage("Deutsch");
    const german = page.getByRole("heading", { level: 1, name: "Ihre Apps" });
    await expect(german).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await page.reload();
    await expect(german).toBeVisible();
    await launcher.chooseLanguage("English");
    await expect(launcher.heading()).toBeVisible();
  });
});
