// registry (guide 401, CT-REG-002): the launcher shows the apps both in this
// build's registry and in the server's list for the user: installed but not
// built, or built but not permitted, are not shown.
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appsHandler } from "@tests/mocks/handlers/launcher";
import { server } from "@tests/mocks/server";
import { fakeSession, mountPortal, resetPortal } from "@tests/utils/portal";
import { fakeMatchMedia } from "@tests/utils/render";

import launcher from "@/platform/launcher/locales/en.json";

// Built: HR and Quality.
vi.mock("virtual:portal-registry", () => ({
  apps: [{ manifest: { id: "hr" } }, { manifest: { id: "quality" } }],
  locales: [],
}));

const messages = { apps: { hr: "Human resources", quality: "Quality", finance: "Finance" } };
const listed = (id: string) => ({ id, title: `apps.${id}`, icon: "apps", route: `/${id}` });

enableAutoUnmount(afterEach);
beforeEach(() => vi.stubGlobal("matchMedia", fakeMatchMedia().matchMedia));
afterEach(() => {
  resetPortal();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("registry", () => {
  it("shows the intersection of the build's registry and the server's list", async () => {
    // Permitted: HR and Finance (installed, not built); Quality is built but not permitted.
    server.use(appsHandler([listed("hr"), listed("finance")]));
    const { wrapper } = await mountPortal("/", { session: fakeSession(), messages });
    const apps = wrapper.findAll(".launcher-app").map((link) => link.text());
    expect(apps).toHaveLength(1);
    expect(apps[0]).toContain("Human resources");
    expect(wrapper.find("a[href='/portal/hr']").exists()).toBe(true);
  });

  it("shows the empty state when nothing is both built and permitted", async () => {
    server.use(appsHandler([listed("finance")]));
    const { wrapper } = await mountPortal("/", { session: fakeSession(), messages });
    expect(wrapper.text()).toContain(launcher.tcf_core.launcher.empty.title);
  });
});
