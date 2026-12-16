import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { render } from "@tests/utils/render";

import en from "../../locales/en.json";

import NotFoundView from "./NotFoundView.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory("/portal"),
    routes: [
      { path: "/", name: "launcher", component: { template: "<p />" } },
      { path: "/:pathMatch(.*)*", name: "not-found", component: NotFoundView },
    ],
  });
  await router.push("/nowhere");
  await router.isReady();
  return render(NotFoundView, { global: { plugins: [router] } }, en);
}

describe("NotFoundView (FE-SHELL-005)", () => {
  it("says the page is not there, or not for this user, and leads back to the launcher", async () => {
    const wrapper = await mountView();
    const strings = en.tcf_core.launcher.not_found;
    expect(wrapper.get("h1").text()).toBe(strings.title);
    expect(wrapper.text()).toContain(strings.text);
    const back = wrapper.get("a");
    expect(back.text()).toBe(strings.back);
    expect(back.attributes("href")).toBe("/portal/");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
