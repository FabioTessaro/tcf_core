// login-wall (guide 401): guests reach login with the destination remembered
// and return there after signing in; an outside destination is refused;
// signed-in users don't see login (FE-SHELL-002, 003, 005; SYS-ACC-003).
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fakeSession, mountPortal, resetPortal } from "@tests/utils/portal";
import { fakeMatchMedia } from "@tests/utils/render";

import auth from "@/platform/auth/locales/en.json";
import launcher from "@/platform/launcher/locales/en.json";

const strings = { ...auth.tcf_core, ...launcher.tcf_core };

vi.mock("virtual:portal-registry", () => ({ apps: [], locales: [] }));

// After signing in the portal page loads again: the address it loads.
const go = vi.hoisted(() => vi.fn());
vi.mock("@/platform/auth/composables/useLogin", async (original) => {
  const actual = await original<typeof import("@/platform/auth/composables/useLogin")>();
  return { useLogin: () => actual.useLogin(go) };
});

enableAutoUnmount(afterEach);
beforeEach(() => vi.stubGlobal("matchMedia", fakeMatchMedia().matchMedia));
afterEach(() => {
  resetPortal();
  go.mockReset();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

async function signIn(wrapper: Awaited<ReturnType<typeof mountPortal>>["wrapper"]) {
  await wrapper.get("input[type=email]").setValue("ada@example.com");
  await wrapper.get("input[autocomplete=current-password]").setValue("secret");
  await wrapper.get("form").trigger("submit");
  await flushPromises();
}

describe("login-wall", () => {
  it("sends a guest to login, remembering the destination, and back there after signing in", async () => {
    const { wrapper, router } = await mountPortal("/hr/leave?tab=1");
    expect(router.currentRoute.value.name).toBe("login");
    expect(router.currentRoute.value.query.redirect).toBe("/hr/leave?tab=1");
    expect(wrapper.get("h1").text()).toBe(strings.auth.login.title);
    await signIn(wrapper);
    expect(go).toHaveBeenCalledWith("/portal/hr/leave?tab=1");
  });

  it("sends a guest opening the launcher to login, and to the launcher after", async () => {
    const { wrapper, router } = await mountPortal("/");
    expect(router.currentRoute.value.name).toBe("login");
    await signIn(wrapper);
    expect(go).toHaveBeenCalledWith("/portal/");
  });

  it.each([
    "https://evil.example/portal",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
  ])(
    "refuses the outside destination %s and goes to the launcher (FE-SHELL-003)",
    async (redirect) => {
      const { wrapper } = await mountPortal(`/login?redirect=${encodeURIComponent(redirect)}`);
      await signIn(wrapper);
      expect(go).toHaveBeenCalledWith("/portal/");
    },
  );

  it("sends a signed-in user on login to the launcher", async () => {
    const { wrapper, router } = await mountPortal("/login", { session: fakeSession() });
    expect(router.currentRoute.value.name).toBe("launcher");
    expect(wrapper.get("h1").text()).toBe(strings.launcher.heading);
  });

  it("lets a guest open forgot password, the other public page (FE-SHELL-001)", async () => {
    const { router } = await mountPortal("/forgot-password");
    expect(router.currentRoute.value.name).toBe("forgot-password");
  });

  it("shows a signed-in user not found on an unknown address, and a guest login (FE-SHELL-005)", async () => {
    const user = await mountPortal("/nowhere", { session: fakeSession() });
    expect(user.wrapper.get("h1").text()).toBe(strings.launcher.not_found.title);
    user.wrapper.unmount();
    resetPortal();
    const guest = await mountPortal("/nowhere");
    expect(guest.router.currentRoute.value.name).toBe("login");
  });
});
