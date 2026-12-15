import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { useThemeStore } from "@shared/stores";
import { server } from "@tests/mocks/server";
import { render } from "@tests/utils/render";

import LauncherLayout from "./LauncherLayout.vue";

vi.mock("@shared/frappe", async (original) => {
  const actual = await original<typeof import("@shared/frappe")>();
  return {
    ...actual,
    boot: {
      ...actual.boot,
      session: { user: "ada@example.com", full_name: "Ada Lovelace", roles: [], user_type: "" },
    },
  };
});

const go = vi.fn();
vi.mock("@/platform/auth", async (original) => {
  const actual = await original<typeof import("@/platform/auth")>();
  return { ...actual, useSignOut: () => actual.useSignOut(go) };
});

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

async function mountLayout() {
  const router = createRouter({
    history: createMemoryHistory("/portal"),
    routes: [
      { path: "/", name: "launcher", component: { template: "<p>home</p>" } },
      { path: "/login", name: "login", component: { template: "<p />" } },
    ],
  });
  await router.push("/");
  await router.isReady();
  return render(LauncherLayout, { global: { plugins: [router] } });
}

async function openUserMenu(wrapper: Awaited<ReturnType<typeof mountLayout>>) {
  await wrapper.get(".user-menu-trigger").trigger("click");
  await flushPromises();
}

const row = (label: string) =>
  [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")].find((el) =>
    el.textContent?.includes(label),
  );

describe("LauncherLayout", () => {
  it("has the logo link home, the language menu and the user menu", async () => {
    const wrapper = await mountLayout();
    expect(wrapper.find(".launcher-home").attributes("href")).toBe("/portal/");
    expect(wrapper.find(".language-menu").exists()).toBe(true);
    expect(wrapper.get(".user-menu-trigger").attributes("aria-label")).toBe(
      "Ada Lovelace, account menu",
    );
    expect(wrapper.text()).toContain("Ada");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("shows the name and email, and sets the theme", async () => {
    const wrapper = await mountLayout();
    await openUserMenu(wrapper);
    expect(document.body.textContent).toContain("ada@example.com");
    row("Dark")?.click();
    await flushPromises();
    expect(useThemeStore().preference).toBe("dark");
    // Toggles keep the menu open.
    row("Auto")?.click();
    expect(useThemeStore().preference).toBe("system");
  });

  it("signs out and goes to sign in", async () => {
    let called = false;
    server.use(
      http.post("/api/method/tcf_core.auth.api.logout", () => {
        called = true;
        return HttpResponse.json({ message: null });
      }),
    );
    const wrapper = await mountLayout();
    await openUserMenu(wrapper);
    row("Sign out")?.click();
    await flushPromises();
    expect(called).toBe(true);
    expect(go).toHaveBeenCalledWith("/portal/login");
  });
});
