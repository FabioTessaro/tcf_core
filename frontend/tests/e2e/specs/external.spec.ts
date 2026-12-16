// External users (guide 404, SEC-MOD-020): they use the portal, but Frappe's
// generic API is closed to them. "Only their party's records" waits for the
// party model (docs/conformance.md).
import { expect, test } from "@playwright/test";

import { as } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";

test.use(as("external"));

test("an external user reaches the launcher, not Frappe's generic API", async ({ page }) => {
  const launcher = new LauncherPage(page);
  await launcher.goto();
  await expect(launcher.heading()).toBeVisible();
  for (const path of ["/api/resource/User", "/api/method/frappe.client.get_list?doctype=User"]) {
    const response = await page.request.get(path);
    expect(response.status(), path).toBe(403);
  }
});
