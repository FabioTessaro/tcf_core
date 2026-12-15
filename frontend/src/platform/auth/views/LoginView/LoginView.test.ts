import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { authFailure } from "@tests/mocks/handlers/auth";
import { server } from "@tests/mocks/server";
import { render } from "@tests/utils/render";

import en from "../../locales/en.json";

import LoginView from "./LoginView.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const go = vi.fn();
vi.mock("../../composables/useLogin", async (original) => {
  const actual = await original<typeof import("../../composables/useLogin")>();
  return { useLogin: () => actual.useLogin(go) };
});

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory("/portal"),
    routes: [
      { path: "/login", name: "login", component: LoginView },
      { path: "/forgot-password", name: "forgot-password", component: { template: "<p />" } },
      { path: "/:any(.*)*", component: { template: "<p />" } },
    ],
  });
  await router.push(path);
  await router.isReady();
  return render(LoginView, { global: { plugins: [router] } }, en);
}

async function fill(wrapper: Awaited<ReturnType<typeof mountAt>>, email: string, pw: string) {
  await wrapper.get("input[type=email]").setValue(email);
  await wrapper.get("input[autocomplete=current-password]").setValue(pw);
  await wrapper.get("form").trigger("submit");
  await flushPromises();
}

describe("LoginView (12.01.1)", () => {
  it("has a titled form with a way to the forgot password page", async () => {
    const wrapper = await mountAt("/login");
    expect(wrapper.get("h1").text()).toBe(en.tcf_core.auth.login.title);
    expect(wrapper.find("a[href='/portal/forgot-password']").exists()).toBe(true);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("checks for empty fields before calling the server", async () => {
    const wrapper = await mountAt("/login");
    await fill(wrapper, "", "");
    expect(wrapper.text()).toContain(en.tcf_core.auth.fields.email_required);
    expect(wrapper.text()).toContain(en.tcf_core.auth.fields.password_required);
    expect(go).not.toHaveBeenCalled();
  });

  it("goes to the remembered destination after signing in (FE-SHELL-003)", async () => {
    go.mockClear();
    const wrapper = await mountAt("/login?redirect=%2Fhr%2Fleave%3Ftab%3D1");
    await fill(wrapper, "anna@example.com", "secret");
    expect(go).toHaveBeenCalledWith("/portal/hr/leave?tab=1");
  });

  it("refuses a redirect that leaves the portal (SYS-ACC-003)", async () => {
    go.mockClear();
    const wrapper = await mountAt("/login?redirect=%2F%2Fevil.example");
    await fill(wrapper, "anna@example.com", "secret");
    expect(go).toHaveBeenCalledWith("/portal/");
  });

  it("shows the server's answer above the fields, by code (FE-CLI-002)", async () => {
    go.mockClear();
    server.use(authFailure("login", "core.auth.account_locked", 423, { params: { minutes: 10 } }));
    const wrapper = await mountAt("/login");
    await fill(wrapper, "anna@example.com", "wrong");
    const summary = wrapper.get(".form-summary");
    expect(summary.text()).toContain("10");
    expect(summary.text()).not.toContain("server text");
    expect(go).not.toHaveBeenCalled();
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("puts field errors on their fields (FE-CLI-003)", async () => {
    server.use(
      authFailure("login", "core.validation_failed", 422, {
        fields: [{ field: "email", code: "core.field.too_long", params: { limit: 140 } }],
      }),
    );
    const wrapper = await mountAt("/login");
    await fill(wrapper, "anna@example.com", "pw");
    expect(wrapper.find(".form-field-error").text()).toContain("140");
  });

  it("says when the server cannot be reached", async () => {
    const { http, HttpResponse } = await import("msw");
    server.use(http.post("/api/method/tcf_core.auth.api.login", () => HttpResponse.error()));
    const wrapper = await mountAt("/login");
    await fill(wrapper, "anna@example.com", "pw");
    expect(wrapper.find(".form-summary").exists()).toBe(true);
  });
});
