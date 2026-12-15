import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { defineComponent } from "vue";
import { useI18n, type Composer } from "vue-i18n";
import { createMemoryHistory, createRouter } from "vue-router";

import { appsHandler } from "@tests/mocks/handlers/launcher";
import { server } from "@tests/mocks/server";
import { fakeMatchMedia, render } from "@tests/utils/render";

import { phoneQuery } from "@shared/constants";

import en from "../../locales/en.json";

import LauncherView from "./LauncherView.vue";

// The build's registry: the apps a test builds.
const built = vi.hoisted(() => [] as { name: string; manifest: { id: string } }[]);
vi.mock("virtual:portal-registry", () => ({ apps: built, locales: [] }));

// Apps with their titles as translation keys, as the server sends them.
const names: Record<string, string> = {
  warehouse: "Warehouse",
  audits: "Audits",
  people: "People",
  quality: "Quality",
  engineering: "Engineering",
  reports: "Reports",
};
const app = (id: string) => ({ id, title: `test.apps.${id}`, icon: "apps", route: `/${id}` });
const messages = { ...en, test: { apps: names } };

function build(ids: string[]) {
  built.length = 0;
  built.push(...ids.map((id) => ({ name: id, manifest: { id } })));
}

enableAutoUnmount(afterEach);
beforeEach(() => build(Object.keys(names)));
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

function routerFor(component: unknown) {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", name: "launcher", component: component as never },
      { path: "/:any(.*)*", component: { template: "<p />" } },
    ],
  });
}

async function mountView() {
  const router = routerFor(LauncherView);
  await router.push("/");
  await router.isReady();
  const wrapper = render(LauncherView, { global: { plugins: [router] } }, messages);
  await flushPromises();
  return wrapper;
}

const titles = (wrapper: Awaited<ReturnType<typeof mountView>>, section: string) =>
  wrapper.findAll(`[data-section=${section}] .launcher-app-title`).map((a) => a.text());

describe("LauncherView", () => {
  it("is a titled page with the empty state when no app is permitted and built", async () => {
    const wrapper = await mountView();
    expect(wrapper.get("h1").text()).toBe(en.tcf_core.launcher.heading);
    expect(wrapper.text()).toContain(en.tcf_core.launcher.empty.title);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("lists the apps, recent first, then all A to Z, numbered", async () => {
    server.use(appsHandler(Object.keys(names).map(app), ["quality", "engineering", "reports"]));
    const wrapper = await mountView();
    expect(titles(wrapper, "recent")).toEqual(["Quality", "Engineering", "Reports"]);
    expect(titles(wrapper, "all")).toEqual([
      "Audits",
      "Engineering",
      "People",
      "Quality",
      "Reports",
      "Warehouse",
    ]);
    const numbers = wrapper.findAll("[data-section=all] .launcher-app-index").map((n) => n.text());
    expect(numbers.slice(0, 3)).toEqual(["01", "02", "03"]);
    expect(wrapper.get("[data-section=all] a").attributes("href")).toBe("/audits");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("shows no Recent beside a list no longer than it", async () => {
    server.use(appsHandler([app("people")], ["people"]));
    const wrapper = await mountView();
    expect(wrapper.find("[data-section=recent]").exists()).toBe(false);
    expect(titles(wrapper, "all")).toEqual(["People"]);
  });

  it("reports a failed load with a retry", async () => {
    server.use(
      http.get("/api/method/tcf_core.launcher.api.list_apps", () =>
        HttpResponse.json({ error: { code: "core.generic", params: {} } }, { status: 500 }),
      ),
    );
    const wrapper = await mountView();
    expect(wrapper.text()).toContain(en.tcf_core.launcher.error);
    expect(wrapper.text()).not.toContain(en.tcf_core.launcher.empty.title);
  });

  it.each([
    ["desktop", [], "2xl"],
    ["phone", [phoneQuery], "l"],
  ])("draws the icons for %s", async (_, matching, size) => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(matching).matchMedia);
    server.use(appsHandler([app("people")]));
    const wrapper = await mountView();
    expect(wrapper.get(".launcher-app-icon .icon").attributes("data-size")).toBe(size);
  });

  it("puts an opened app first in Recent and saves it to the account", async () => {
    let body: unknown;
    server.use(
      appsHandler(Object.keys(names).map(app), ["quality"]),
      http.post("/api/method/tcf_core.launcher.api.record_opened", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ message: null });
      }),
    );
    const wrapper = await mountView();
    const people = wrapper
      .findAll("[data-section=all] li a")
      .find((a) => a.get(".launcher-app-title").text() === "People");
    await people?.trigger("click");
    await flushPromises();
    expect(titles(wrapper, "recent")).toEqual(["People", "Quality"]);
    expect(body).toEqual({ id: "people" });
  });

  it("sorts All apps again, A to Z, when the language changes", async () => {
    server.use(appsHandler(Object.keys(names).map(app)));
    let i18n!: Composer;
    const Harness = defineComponent({
      components: { LauncherView },
      setup() {
        i18n = useI18n({ useScope: "global" });
      },
      template: "<LauncherView />",
    });
    const router = routerFor({ template: "<p />" });
    const wrapper = render(Harness, { global: { plugins: [router] } }, messages);
    await flushPromises();
    // Two names that swap places in Italian: Warehouse → Magazzino, Audits → Verifiche.
    i18n.setLocaleMessage("it", {
      ...messages,
      test: { apps: { ...names, warehouse: "Magazzino", audits: "Verifiche" } },
    });
    i18n.locale.value = "it";
    await flushPromises();
    const all = wrapper.findAll("[data-section=all] .launcher-app-title").map((a) => a.text());
    expect(all).toEqual(["Engineering", "Magazzino", "People", "Quality", "Reports", "Verifiche"]);
  });
});
