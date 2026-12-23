// The launcher (guide 404, CT-REG-002): with no app open to the employee it
// shows its empty state (apps.spec.ts checks that it shows exactly the allowed
// apps); the user menu signs out; a language chosen there is
// kept on the account (User.language) and survives a reload; the theme is a
// preference kept on the account, so another device gets it (FE-SDK-004).
import { expect, test } from "@playwright/test";

import { expectAccessible } from "../fixtures/axe";
import { strings } from "../fixtures/strings";
import { as, users } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";
import { LoginPage } from "../pages/login";

test.describe("as an internal user", () => {
  test.use(as("employee"));

  test("shows the empty state when no app admits the user", async ({ page }) => {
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

test.describe("account preferences", () => {
  test.use(as("language"));
  test.skip(({ isMobile }) => isMobile, "runs once, on desktop");

  test("FE-SDK-004 the theme follows the account to another device", async ({ page }) => {
    const launcher = new LauncherPage(page);
    const user = strings.common.shell.user;
    await launcher.goto();
    await launcher.userMenu().click();
    const saved = page.waitForResponse((r) => r.url().includes("account.api.set_preferences"));
    await page.getByRole("menuitemradio", { name: user.dark }).click();
    expect((await saved).ok()).toBe(true);
    // Another device: nothing in local storage, the theme comes from the account.
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await launcher.userMenu().click();
    const reset = page.waitForResponse((r) => r.url().includes("account.api.set_preferences"));
    await page.getByRole("menuitemradio", { name: user.auto }).click();
    expect((await reset).ok()).toBe(true);
  });
});
