import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { defineApp } from "@sdk";
import { render } from "@tests/utils/render";

import AppShellLayout from "./AppShellLayout.vue";

vi.mock("@shared/frappe", async (original) => {
  const actual = await original<typeof import("@shared/frappe")>();
  return {
    ...actual,
    boot: {
      ...actual.boot,
      session: {
        user: "ada@example.com",
        full_name: "Ada Lovelace",
        roles: ["Auditor"],
        user_type: "System User",
      },
    },
  };
});

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const page = { template: "<p>page</p>" };

const app = defineApp({
  id: "test_app",
  title: "Test app",
  icon: "apps",
  basePath: "/test",
  navigation: [
    { label: "Overview", icon: "home", to: "test-overview" },
    {
      label: "Audit",
      items: [
        { label: "Audit trail", icon: "history", to: "test-audit", roles: ["Auditor"] },
        { label: "Secrets", icon: "key", to: "test-secrets", roles: ["System Manager"] },
      ],
    },
    { label: "Admin", items: [{ label: "Settings", to: "test-settings", roles: ["Nobody"] }] },
  ],
  routes: [],
});

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory("/portal"),
    routes: [
      { path: "/", name: "launcher", component: page },
      { path: "/login", name: "login", component: page },
      {
        path: "/test",
        component: page,
        children: [
          { path: "", name: "test-overview", component: page, meta: { title: "Overview" } },
          {
            path: "audit",
            name: "test-audit",
            component: page,
            meta: { title: "Audit trail" },
            children: [{ path: ":name", name: "test-audit-event", component: page }],
          },
          { path: "secrets", name: "test-secrets", component: page },
          { path: "settings", name: "test-settings", component: page },
        ],
      },
    ],
  });
  await router.push(path);
  await router.isReady();
  const wrapper = render(AppShellLayout, {
    props: { apps: [app] },
    global: { plugins: [router] },
    attachTo: document.body,
  });
  await flushPromises();
  return wrapper;
}

describe("AppShellLayout (guide 102)", () => {
  it("shows the app's title and its navigation, leaving out what the roles do not open (FE-SHELL-002)", async () => {
    const wrapper = await mountAt("/test");
    expect(wrapper.get(".app-shell-title").text()).toBe("Test app");
    const nav = wrapper.get("nav").text();
    expect(nav).toContain("Overview");
    expect(nav).toContain("Audit trail");
    expect(nav).not.toContain("Secrets");
    expect(nav).not.toContain("Admin");
  });

  it("marks the page's entry as current, also on a page below it", async () => {
    const wrapper = await mountAt("/test/audit/AE-1");
    const current = wrapper.get("nav [aria-current=page]");
    expect(current.text()).toContain("Audit trail");
  });

  it("links the logo back to the launcher", async () => {
    const wrapper = await mountAt("/test");
    expect(wrapper.get(".app-shell-home").attributes("href")).toBe("/portal/");
  });

  it("has no accessibility violations", async () => {
    const wrapper = await mountAt("/test/audit");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });
});
