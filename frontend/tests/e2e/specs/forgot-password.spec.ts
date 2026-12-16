// Forgot password (12.01.2, BE-API-022): the same answer whether the account
// exists or not. The link in the email opens Frappe's own page (backend tests).
import { expect, test } from "@playwright/test";

import { expectAccessible } from "../fixtures/axe";
import { fill, strings } from "../fixtures/strings";
import { users } from "../fixtures/users";
import { ForgotPasswordPage } from "../pages/forgot-password";
import { LoginPage } from "../pages/login";

const sent = strings.tcf_core.auth.forgot_password;

test("is reached from sign in and answers the same for any address", async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.forgot().click();
  const forgot = new ForgotPasswordPage(page);
  await expect(forgot.heading()).toBeVisible();
  await expectAccessible(page);

  for (const email of [users.employee, "nobody@example.com"]) {
    await forgot.goto();
    await forgot.request(email);
    await expect(page.getByRole("heading", { name: sent.sent_title })).toBeVisible();
    await expect(page.getByText(fill(sent.sent_text, { email }))).toBeVisible();
  }
  await expectAccessible(page);
});
