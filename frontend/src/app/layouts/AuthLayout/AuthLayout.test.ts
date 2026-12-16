import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { render } from "@tests/utils/render";

import en from "@/platform/auth/locales/en.json";
import { languages } from "@shared/i18n";

import AuthLayout from "./AuthLayout.vue";
import { COOKIE, offered, remember } from "../../providers/language";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

async function mountLayout(path = "/login") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/login", component: { template: "<p />" } }],
  });
  await router.push(path);
  await router.isReady();
  return render(
    AuthLayout,
    { global: { plugins: [router], stubs: { RouterView: { template: "<p>form</p>" } } } },
    en,
  );
}

describe("AuthLayout (12.01)", () => {
  it("shows the brand with the portal's motto, and the form in main", async () => {
    const wrapper = await mountLayout();
    expect(wrapper.get("aside").text()).toContain(en.tcf_core.auth.brand.motto);
    expect(wrapper.get("main").text()).toContain("form");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("hides the pattern from assistive technology", async () => {
    const wrapper = await mountLayout();
    expect(wrapper.get(".auth-art").attributes("aria-hidden")).toBe("true");
  });
});

describe("guest language (12.01)", () => {
  it("shows the language menu even with one language", async () => {
    const wrapper = await mountLayout();
    expect(wrapper.find(".auth-language button").text()).toContain("EN");
  });

  it("offers the site's languages the portal has strings for", () => {
    expect(
      offered([
        { code: "en", name: "English" },
        { code: "it", name: "Italiano" },
        { code: "zh-TW", name: "繁體中文" },
      ]),
    ).toEqual([
      { code: "en", name: "English" },
      { code: "it", name: "Italiano" },
    ]);
    // Without boot data: the registered languages, named in themselves.
    expect(offered(undefined)).toEqual(
      languages.map(({ code }) => ({
        code,
        name: new Intl.DisplayNames([code], { type: "language" }).of(code),
      })),
    );
  });

  it("keeps the choice in Frappe's preferred_language cookie", () => {
    remember("en");
    expect(document.cookie).toContain(`${COOKIE}=en`);
  });
});
