import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import LanguageMenu from "./LanguageMenu.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const languages = [
  { code: "en", name: "English" },
  { code: "it", name: "Italiano" },
];

describe("LanguageMenu", () => {
  it("shows the active code, named for screen readers", async () => {
    const wrapper = render(LanguageMenu, { props: { languages, modelValue: "en" } });
    const trigger = wrapper.get("button");
    expect(trigger.text()).toContain("EN");
    expect(trigger.attributes("aria-label")).toBe(
      `EN · ${tk("common.language.current", { name: "English" })}`,
    );
    expect(trigger.attributes("aria-haspopup")).toBe("menu");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("stays visible with a single language", () => {
    const wrapper = render(LanguageMenu, {
      props: { languages: languages.slice(0, 1), modelValue: "en" },
    });
    expect(wrapper.find("button").exists()).toBe(true);
  });

  it("lists the languages by their own names and emits the choice", async () => {
    const wrapper = render(LanguageMenu, { props: { languages, modelValue: "en" } });
    await wrapper.get("button").trigger("click");
    await tick();
    const rows = [...document.querySelectorAll<HTMLElement>("[role=menuitemradio]")];
    expect(rows.map((row) => row.textContent?.trim())).toEqual(["English", "Italiano"]);
    expect(rows[0]?.getAttribute("aria-checked")).toBe("true");
    rows[1]?.click();
    await tick();
    expect(wrapper.emitted("update:modelValue")).toEqual([["it"]]);
  });

  it("choosing the active language emits nothing", async () => {
    const wrapper = render(LanguageMenu, { props: { languages, modelValue: "en" } });
    await wrapper.get("button").trigger("click");
    await tick();
    document.querySelector<HTMLElement>("[role=menuitemradio]")?.click();
    await tick();
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
