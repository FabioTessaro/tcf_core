// After a deploy (guide 404, FE-CACHE-003, 004): a tab whose lazy chunk is
// gone reloads once and recovers; a response from another build shows the
// reload prompt, which doesn't block the page.
import { expect, test } from "@playwright/test";

import { strings } from "../fixtures/strings";
import { as } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";

test.use(as("employee"));

test("a missing chunk reloads the page once, then it works", async ({ page }) => {
  // Until the page reloads, the not-found view's chunk is gone, as after a deploy.
  let documents = 0;
  page.on("request", (request) => {
    if (request.resourceType() === "document") documents += 1;
  });
  await page.route(/\/assets\/[^/]+\/frontend\/assets\/NotFoundView-[^/]+\.js$/, async (route) => {
    if (documents < 2) await route.fulfill({ status: 404, body: "" });
    else await route.fallback();
  });
  const launcher = new LauncherPage(page);
  await launcher.goto("/portal/nowhere");
  await expect(launcher.notFound()).toBeVisible();
  expect(documents).toBe(2);
});

test("a response from another build shows the reload prompt", async ({ page }) => {
  await page.route("**/api/method/tcf_core.launcher.api.list_apps", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), "x-build-id": "next-build" },
    });
  });
  const launcher = new LauncherPage(page);
  await launcher.goto();
  const update = strings.common.shell.update;
  await expect(page.getByText(update.summary, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: update.reload })).toBeVisible();
  // Non-blocking: the launcher still answers.
  await expect(launcher.empty()).toBeVisible();
  await launcher.userMenu().click();
});
