import type { Page } from "@playwright/test";

import { strings } from "../fixtures/strings";

const launcher = strings.tcf_core.launcher;
const shell = strings.common.shell;

/** The launcher (portal root) and its layout's top bar. */
export class LauncherPage {
  constructor(readonly page: Page) {}

  readonly heading = () => this.page.getByRole("heading", { level: 1, name: launcher.heading });
  readonly empty = () => this.page.getByRole("heading", { name: launcher.empty.title });
  readonly notFound = () =>
    this.page.getByRole("heading", { level: 1, name: launcher.not_found.title });
  readonly userMenu = () =>
    this.page.getByRole("button", { name: shell.user.menu.replace("{name}", "") });
  /** The language menu's trigger, named "EN · Language: English" in whatever language. */
  readonly languageMenu = () => this.page.getByRole("button", { name: /^[A-Z][A-Z-]* · / });

  async goto(path = "/portal/"): Promise<void> {
    await this.page.goto(path);
  }

  /** Choose the language named NAME (as the site names it) in the language menu. */
  async chooseLanguage(name: string): Promise<void> {
    await this.languageMenu().click();
    await this.page.getByRole("menuitemradio", { name }).click();
  }

  async signOut(): Promise<void> {
    await this.userMenu().click();
    await this.page.getByRole("menuitem", { name: shell.user.sign_out }).click();
  }
}
