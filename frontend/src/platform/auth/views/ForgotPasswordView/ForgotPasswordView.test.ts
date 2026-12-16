import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { authFailure } from "@tests/mocks/handlers/auth";
import { server } from "@tests/mocks/server";
import { render } from "@tests/utils/render";

import { RESEND_SECONDS } from "../../composables/useForgotPassword";
import en from "../../locales/en.json";

import ForgotPasswordView from "./ForgotPasswordView.vue";

const texts = en.tcf_core.auth.forgot_password;

enableAutoUnmount(afterEach);
beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

async function mount() {
  const router = createRouter({
    history: createMemoryHistory("/portal"),
    routes: [
      { path: "/forgot-password", name: "forgot-password", component: ForgotPasswordView },
      { path: "/login", name: "login", component: { template: "<p />" } },
    ],
  });
  await router.push("/forgot-password");
  await router.isReady();
  return render(ForgotPasswordView, { global: { plugins: [router] } }, en);
}

async function ask(wrapper: Awaited<ReturnType<typeof mount>>, email: string) {
  await wrapper.get("input[type=email]").setValue(email);
  await wrapper.get("form").trigger("submit");
  await flushPromises();
}

describe("ForgotPasswordView (12.01.2)", () => {
  it("asks for an email, with a way back to sign in", async () => {
    const wrapper = await mount();
    expect(wrapper.get("h1").text()).toBe(texts.title);
    expect(wrapper.find("a[href='/portal/login']").exists()).toBe(true);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("checks the address before calling the server", async () => {
    const wrapper = await mount();
    await ask(wrapper, "not-an-address");
    expect(wrapper.get(".form-field-error").text()).toContain(
      en.tcf_core.auth.fields.email_invalid.replace("{'@'}", "@"),
    );
    expect(wrapper.get("h1").text()).toBe(texts.title);
  });

  it("then says to check the email, whatever the account (BE-API-022)", async () => {
    const wrapper = await mount();
    await ask(wrapper, "anna@example.com");
    expect(wrapper.get("h1").text()).toBe(texts.sent_title);
    expect(wrapper.text()).toContain("anna@example.com");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("sends again only after the cooldown", async () => {
    const wrapper = await mount();
    await ask(wrapper, "anna@example.com");
    const resend = () => wrapper.findAll("button").find((b) => b.text().startsWith(texts.resend));
    expect(resend()?.text()).toContain("0:45");
    expect(resend()?.attributes("disabled")).toBeDefined();
    await vi.advanceTimersByTimeAsync(RESEND_SECONDS * 1000);
    expect(resend()?.attributes("disabled")).toBeUndefined();
    await resend()?.trigger("click");
    await flushPromises();
    expect(wrapper.get(".forgot-password-view-resent").text()).toBe(texts.resent);
  });

  it("shows a failure above the field, by code", async () => {
    server.use(
      authFailure("request_password_reset", "core.rate_limited", 429, {
        params: { retry_after: 60 },
      }),
    );
    const wrapper = await mount();
    await ask(wrapper, "anna@example.com");
    expect(wrapper.get(".form-summary").text()).toContain("60");
    expect(wrapper.get("h1").text()).toBe(texts.title);
  });
});
