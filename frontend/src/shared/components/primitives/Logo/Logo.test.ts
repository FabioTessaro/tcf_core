import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { axe } from "vitest-axe";

import { useThemeStore } from "@shared/stores";
import { fakeMatchMedia, render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Logo from "./Logo.vue";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("matchMedia", fakeMatchMedia().matchMedia);
});
afterEach(() => vi.unstubAllGlobals());

describe("Logo (FE-ICON-004)", () => {
  it("shows the lockup for the theme's background, named after the brand", async () => {
    const wrapper = render(Logo);
    const img = wrapper.get("img");
    expect(img.attributes("src")).toContain("lockup-light");
    expect(img.attributes("alt")).toBe(tk("common.brand"));
    useThemeStore().setPreference("dark");
    await nextTick();
    expect(img.attributes("src")).toContain("lockup-dark");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("takes a variant and a fixed background", () => {
    const img = render(Logo, { props: { variant: "symbol", on: "dark" } }).get("img");
    expect(img.attributes("src")).toContain("symbol-dark");
    expect(img.attributes("data-variant")).toBe("symbol");
  });

  it("is decorative on request", async () => {
    const wrapper = render(Logo, { props: { variant: "wordmark", decorative: true } });
    expect(wrapper.get("img").attributes("alt")).toBe("");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
