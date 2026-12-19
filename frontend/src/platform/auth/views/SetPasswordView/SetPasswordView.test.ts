import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { errorMessages } from "@shared/frappe";
import { authFailure } from "@tests/mocks/handlers/auth";
import { server } from "@tests/mocks/server";
import { render } from "@tests/utils/render";

import en from "../../locales/en.json";

import SetPasswordView from "./SetPasswordView.vue";

const texts = en.tcf_core.auth.set_password;
const invalid = (errorMessages.en as { errors: { core: { auth: Record<string, string> } } }).errors
  .core.auth.reset_link_invalid;
const KEY = "a1b2c3";
const STRONG = "Quiet-Lantern-84-Orchard"; // gitleaks:allow (synthetic test value)

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const go = vi.fn();
vi.mock("../../composables/useSetPassword", async (original) => {
  const actual = await original<typeof import("../../composables/useSetPassword")>();
  return {
    ...actual,
    useSetPassword: (key: string | undefined, url: string) => actual.useSetPassword(key, url, go),
  };
});

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory("/portal"),
    routes: [
      { path: "/", name: "launcher", component: { template: "<p />" } },
      { path: "/set-password", name: "set-password", component: SetPasswordView },
      { path: "/forgot-password", name: "forgot-password", component: { template: "<p />" } },
      { path: "/login", name: "login", component: { template: "<p />" } },
    ],
  });
  await router.push(path);
  await router.isReady();
  const wrapper = render(SetPasswordView, { global: { plugins: [router] } }, en);
  // The key check answers first.
  await vi.waitFor(() => expect(wrapper.find("[role='status']").exists()).toBe(false));
  return wrapper;
}

async function save(
  wrapper: Awaited<ReturnType<typeof mountAt>>,
  password: string,
  confirm = password,
) {
  const [first, second] = wrapper.findAll("input[autocomplete='new-password']");
  await first?.setValue(password);
  await second?.setValue(confirm);
  await wrapper.get("form").trigger("submit");
  await flushPromises();
}

describe("SetPasswordView (FE-SHELL-010)", () => {
  it("checks the link, then asks for the password twice for the account", async () => {
    const wrapper = await mountAt(`/set-password?key=${KEY}`);
    expect(wrapper.get("h1").text()).toBe(texts.title);
    expect(wrapper.text()).toContain("member@example.com");
    expect(wrapper.text()).toContain(texts.intro);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("gives password managers the account and two new-password fields", async () => {
    const wrapper = await mountAt(`/set-password?key=${KEY}`);
    const username = wrapper.get("form input[autocomplete='username']");
    expect((username.element as HTMLInputElement).value).toBe("member@example.com");
    expect(wrapper.findAll("form input[autocomplete='new-password']")).toHaveLength(2);
  });

  it("says when the password has expired", async () => {
    const wrapper = await mountAt(`/set-password?key=${KEY}&expired=1`);
    expect(wrapper.text()).toContain(texts.intro_expired);
  });

  it("saves, then loads the launcher signed in", async () => {
    let sent: unknown;
    server.use(
      http.post("/api/method/tcf_core.auth.api.set_password", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ message: null });
      }),
    );
    const wrapper = await mountAt(`/set-password?key=${KEY}`);
    await save(wrapper, STRONG);
    expect(sent).toEqual({ key: KEY, password: STRONG });
    expect(go).toHaveBeenCalledWith("/portal/");
  });

  it("checks the repeat before calling the server", async () => {
    const wrapper = await mountAt(`/set-password?key=${KEY}`);
    await save(wrapper, STRONG, "Quiet-Lantern");
    expect(wrapper.text()).toContain("Passwords don't match.");
    expect(go).not.toHaveBeenCalled();
  });

  it("shows the policy's feedback under the field", async () => {
    const hint = "This is a very common password.";
    const code = "core.auth.password_too_weak";
    server.use(
      authFailure("set_password", code, 422, {
        params: { hint },
        fields: [{ field: "password", code, params: { hint } }],
      }),
    );
    const wrapper = await mountAt(`/set-password?key=${KEY}`);
    await save(wrapper, "password1");
    expect(wrapper.get(".form-field-error").text()).toContain(hint);
    expect(go).not.toHaveBeenCalled();
  });

  it.each([
    ["an invalid or expired key", `/set-password?key=${KEY}`],
    ["no key", "/set-password"],
  ])("has one message and a way to ask again for %s", async (_, path) => {
    server.use(authFailure("check_reset_key", "core.auth.reset_link_invalid", 410));
    const wrapper = await mountAt(path);
    expect(wrapper.get("h1").text()).toBe(texts.invalid_title);
    expect(wrapper.text()).toContain(invalid);
    expect(wrapper.find("a[href='/portal/forgot-password']").exists()).toBe(true);
    expect(wrapper.find("form").exists()).toBe(false);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("turns to the same message when the key expires while typing", async () => {
    server.use(authFailure("set_password", "core.auth.reset_link_invalid", 410));
    const wrapper = await mountAt(`/set-password?key=${KEY}`);
    await save(wrapper, STRONG);
    expect(wrapper.get("h1").text()).toBe(texts.invalid_title);
  });
});
