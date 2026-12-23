// Apps in the portal (guide 404, TST-STR-004), whatever apps the site has: the
// launcher shows exactly the apps the server allows the user (CT-REG-002);
// opening one shows its sidebar, whose links open its pages, and the logo goes
// back to the launcher (FE-SHELL-002); a direct URL to an app the user may not
// open shows not found at that address (FE-SHELL-006). On a site where no app
// admits the user (the minimal site) these skip: launcher.spec.ts checks the
// empty state.
import { expect, type Page, test } from "@playwright/test";

import { expectAccessible } from "../fixtures/axe";
import { strings } from "../fixtures/strings";
import { as, storageFile } from "../fixtures/users";
import { LauncherPage } from "../pages/launcher";

interface App {
  id: string;
  route: string;
}

/** The launcher at PAGE, and the apps its own call to the server returned. */
async function openLauncher(page: Page): Promise<App[]> {
  const listed = page.waitForResponse((response) =>
    response.url().includes("tcf_core.launcher.api.list_apps"),
  );
  await new LauncherPage(page).goto();
  const response = await listed;
  expect(response.ok()).toBe(true);
  // Frappe's envelope: the method's answer is in `message`.
  return ((await response.json()) as { message: { apps: App[] } }).message.apps;
}

/** The address an app's route resolves to in the portal. */
const portalPath = (route: string): string => `/portal/${route.replace(/^\/+/, "")}`;

test.describe("as an administrator", () => {
  test.use(as("admin"));

  test("the launcher shows exactly the allowed apps", async ({ page }) => {
    const apps = await openLauncher(page);
    test.skip(apps.length === 0, "no app on this site admits administrators");
    const launcher = new LauncherPage(page);
    await expect(launcher.heading()).toBeVisible();
    const tiles = page.locator("a.launcher-app");
    await expect(tiles.first()).toBeVisible();
    const shown = new Set<string>();
    for (const href of await tiles.evaluateAll((links) =>
      links.map((link) => new URL((link as HTMLAnchorElement).href).pathname),
    ))
      shown.add(href.replace(/\/+$/, ""));
    expect([...shown].sort()).toEqual(
      apps.map((app) => portalPath(app.route).replace(/\/+$/, "")).sort(),
    );
    await expectAccessible(page);
  });

  test("an app opens with its sidebar, and the logo goes back", async ({ page }, info) => {
    test.skip(info.project.name.endsWith("-mobile"), "the sidebar is a drawer on phones");
    const [app] = await openLauncher(page);
    if (!app) {
      test.skip(true, "no app on this site admits administrators");
      return;
    }
    await page
      .locator(`a.launcher-app[href$="${portalPath(app.route)}"]`)
      .first()
      .click();
    await expect(page).toHaveURL((url) => url.pathname.startsWith(portalPath(app.route)));
    // The title is the app's translation key: the shell shows it translated.
    const title = (await page.locator(".app-shell-title").innerText()).trim();
    const sidebar = page.getByRole("navigation", { name: title });
    const links = sidebar.getByRole("link");
    await expect(links.first()).toBeVisible();
    const last = links.last();
    const target = await last.getAttribute("href");
    await last.click();
    await expect(page).toHaveURL((url) => url.pathname === target);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("link", { name: strings.common.brand }).click();
    await expect(new LauncherPage(page).heading()).toBeVisible();
  });
});

test("a direct URL to an app the user may not open shows not found", async ({ browser }) => {
  const admin = await browser.newContext({ storageState: storageFile("admin") });
  const employee = await browser.newContext({ storageState: storageFile("employee") });
  try {
    const all = await openLauncher(await admin.newPage());
    const page = await employee.newPage();
    const allowed = new Set((await openLauncher(page)).map((app) => app.id));
    const forbidden = all.find((app) => !allowed.has(app.id));
    if (!forbidden) {
      test.skip(true, "no app here admits administrators and not employees");
      return;
    }
    const path = portalPath(forbidden.route);
    await page.goto(path);
    await expect(page).toHaveURL(
      (url) => url.pathname.replace(/\/+$/, "") === path.replace(/\/+$/, ""),
    );
    await expect(new LauncherPage(page).notFound()).toBeVisible();
    await expect(page.locator(".app-shell-title")).toHaveCount(0);
    await expectAccessible(page);
  } finally {
    await admin.close();
    await employee.close();
  }
});
