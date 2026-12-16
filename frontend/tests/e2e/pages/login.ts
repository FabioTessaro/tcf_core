import type { Page } from "@playwright/test";

import { strings } from "../fixtures/strings";
import { password } from "../fixtures/users";

const auth = strings.tcf_core.auth;

/** The sign-in page (12.01.1). */
export class LoginPage {
  constructor(readonly page: Page) {}

  readonly heading = () => this.page.getByRole("heading", { level: 1, name: auth.login.title });
  readonly email = () => this.page.getByRole("textbox", { name: auth.fields.email });
  readonly password = () => this.page.locator("input[autocomplete=current-password]");
  readonly submit = () => this.page.getByRole("button", { name: auth.login.submit });
  readonly forgot = () => this.page.getByRole("link", { name: auth.login.forgot });

  async goto(): Promise<void> {
    await this.page.goto("/portal/login");
  }

  /** Sign in with EMAIL (fixtures/users) and wait for the portal page to load again. */
  async signIn(email: string): Promise<void> {
    await this.email().fill(email);
    await this.password().fill(password);
    await Promise.all([this.page.waitForEvent("load"), this.submit().click()]);
  }
}
