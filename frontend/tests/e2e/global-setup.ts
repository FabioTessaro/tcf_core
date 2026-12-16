// Prepares the run (guide 404): signs each stored user in once, through the
// sign-in page, and keeps their browser state for the specs (fixtures/users).
// The accounts come from the core seed, run on the test site before
// Playwright (TST-DATA-002, 004).
import { mkdirSync } from "node:fs";
import path from "node:path";

import { chromium, type FullConfig } from "@playwright/test";

import { emailOf, storageFile, stored } from "./fixtures/users";
import { LoginPage } from "./pages/login";

export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL;
  const browser = await chromium.launch();
  try {
    for (const user of stored) {
      const page = await browser.newPage({ baseURL });
      const login = new LoginPage(page);
      await login.goto();
      await login.signIn(emailOf(user));
      if (!new URL(page.url()).pathname.startsWith("/portal")) {
        throw new Error(`${user} could not sign in: is the test site seeded (just test-e2e)?`);
      }
      const file = storageFile(user);
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- under .cache, from fixtures/users
      mkdirSync(path.dirname(file), { recursive: true });
      await page.context().storageState({ path: file });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
