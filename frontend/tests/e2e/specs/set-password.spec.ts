// Set password from a reset link (FE-SHELL-010, BE-API-022): Frappe's policy
// refuses a weak password, a strong one signs the account in at the launcher,
// and the link then no longer works. Each project resets its own seeded
// account with the key the seed stored (tcf_core/account/seed.py).
import { expect, test } from "@playwright/test";

import { expectAccessible } from "../fixtures/axe";
import { resetAccounts } from "../fixtures/users";
import { ForgotPasswordPage } from "../pages/forgot-password";
import { LauncherPage } from "../pages/launcher";
import { SetPasswordPage } from "../pages/set-password";

const STRONG = "Quiet-Lantern-84-Orchard"; // gitleaks:allow (synthetic, test sites only)

test("a reset link sets a new password and signs in, once", async ({ page }, info) => {
  const { mobile, desktop } = resetAccounts;
  const { email, key } = info.project.name.endsWith("-mobile") ? mobile : desktop;

  const reset = new SetPasswordPage(page);
  await reset.goto(key);
  await expect(reset.heading()).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await expect(reset.username()).toHaveValue(email);
  await expectAccessible(page);

  await reset.choose("password1");
  await expect(page.locator(".form-field-error").first()).toBeVisible();
  await expect(reset.heading()).toBeVisible();

  await Promise.all([page.waitForURL(/\/portal\/?$/), reset.choose(STRONG)]);
  await expect(new LauncherPage(page).heading()).toBeVisible();

  // The key is spent: the link now says so, with a way to ask for a new one.
  await page.context().clearCookies();
  await reset.goto(key);
  await expect(reset.invalid()).toBeVisible();
  await expectAccessible(page);
  await reset.requestNew().click();
  await expect(new ForgotPasswordPage(page).heading()).toBeVisible();
});

test("a link without a valid key says so at once", async ({ page }) => {
  const reset = new SetPasswordPage(page);
  await reset.goto("0".repeat(56));
  await expect(reset.invalid()).toBeVisible();
  await expect(reset.password()).toHaveCount(0);
});
