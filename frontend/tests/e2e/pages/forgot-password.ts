import type { Page } from "@playwright/test";

import { strings } from "../fixtures/strings";

const auth = strings.tcf_core.auth;

/** The forgot-password page (12.01.2). */
export class ForgotPasswordPage {
  constructor(readonly page: Page) {}

  readonly heading = () =>
    this.page.getByRole("heading", { level: 1, name: auth.forgot_password.title });
  readonly email = () => this.page.getByRole("textbox", { name: auth.fields.email });
  readonly submit = () => this.page.getByRole("button", { name: auth.forgot_password.submit });

  async goto(): Promise<void> {
    await this.page.goto("/portal/forgot-password");
  }

  async request(email: string): Promise<void> {
    await this.email().fill(email);
    await this.submit().click();
  }
}
