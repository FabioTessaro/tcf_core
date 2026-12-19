// Connection lost (guide 404, FE-CACHE-005): a request that cannot reach the
// server shows the ConnectionBanner over the page; it clears when the
// connection returns, at the next ping or at once with "Try now".
import { expect, test } from "@playwright/test";

import { strings } from "../fixtures/strings";
import { as } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";

test.use(as("employee"));

const LIST_APPS = "**/api/method/tcf_core.launcher.api.list_apps*";
const PING = "**/api/method/ping";

test("losing the connection shows the banner; Try now clears it", async ({ page }) => {
  const connection = strings.common.connection;
  // The server is out of reach: the app list (and its retries) and the ping fail.
  await page.route(LIST_APPS, (route) => route.abort("internetdisconnected"));
  await page.route(PING, (route) => route.abort("internetdisconnected"));
  const launcher = new LauncherPage(page);
  await launcher.goto();
  const banner = page.getByRole("alert").filter({ hasText: connection.lost });
  await expect(banner).toBeVisible();
  // Back: "Try now" pings at once and the banner goes.
  await page.unroute(PING);
  await page.unroute(LIST_APPS);
  await banner.getByRole("link", { name: connection.retry }).click();
  await expect(banner).toBeHidden();
});

test("the banner clears by itself when the connection returns", async ({ page }) => {
  await page.route(LIST_APPS, (route) => route.abort("internetdisconnected"));
  const launcher = new LauncherPage(page);
  await launcher.goto();
  const banner = page.getByRole("alert").filter({ hasText: strings.common.connection.lost });
  await expect(banner).toBeVisible();
  // The first automatic ping, 2 s after the loss, gets an answer.
  await expect(banner).toBeHidden({ timeout: 10_000 });
});
