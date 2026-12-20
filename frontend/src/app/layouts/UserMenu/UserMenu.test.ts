import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { render } from "@tests/utils/render";

import UserMenu from "./UserMenu.vue";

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

enableAutoUnmount(afterEach);

describe("UserMenu", () => {
  // Its menu (theme, sign out) is tested through LauncherLayout.
  it("shows the user's first name on its trigger", async () => {
    const router = createRouter({
      history: createMemoryHistory("/portal"),
      routes: [{ path: "/", name: "login", component: { template: "<p />" } }],
    });
    await router.push("/");
    await router.isReady();
    const wrapper = render(UserMenu, { global: { plugins: [router] } });
    expect(wrapper.get(".user-menu-name").text()).toBe("Ada");
  });
});
