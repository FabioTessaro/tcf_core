import type { Page } from "@playwright/test";

import { strings } from "../fixtures/strings";

const texts = strings.tcf_core.auth.set_password;

/** The set-password page reset emails lead to (FE-SHELL-010). */
export class SetPasswordPage {
  constructor(readonly page: Page) {}

  readonly heading = () => this.page.getByRole("heading", { level: 1, name: texts.title });
  readonly invalid = () => this.page.getByRole("heading", { level: 1, name: texts.invalid_title });
  readonly username = () => this.page.locator("input[autocomplete=username]");
  readonly password = () => this.page.locator("input[autocomplete=new-password]").first();
  readonly confirm = () => this.page.locator("input[autocomplete=new-password]").nth(1);
  readonly submit = () => this.page.getByRole("button", { name: texts.submit });
  readonly requestNew = () => this.page.getByRole("link", { name: texts.request_new });

  async goto(key: string): Promise<void> {
    await this.page.goto(`/portal/set-password?key=${key}`);
  }

  async choose(password: string): Promise<void> {
    await this.password().fill(password);
    await this.confirm().fill(password);
    await this.submit().click();
  }
}
