import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Breadcrumb from "./Breadcrumb.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const items = [
  { label: "Home", href: "/" },
  { label: "Engine", href: "/engine" },
  {
    label: "Inlet",
    href: "/engine/inlet",
    siblings: [{ label: "Exhaust", href: "/engine/exhaust" }],
  },
  { label: "Plenum", href: "/engine/inlet/plenum" },
  { label: "TCF-INL-0420" },
];

describe("Breadcrumb (07.01)", () => {
  it("a labelled nav with an ordered list; the last is the current page", async () => {
    const wrapper = render(Breadcrumb, { props: { items: items.slice(0, 3) } });
    expect(wrapper.get("nav").attributes("aria-label")).toBe(tk("common.breadcrumb.label"));
    const entries = wrapper.findAll("li");
    expect(entries).toHaveLength(3);
    expect(entries[2]?.get('[aria-current="page"]').text()).toBe("Inlet");
    expect(
      wrapper.findAll(".breadcrumb-separator").every((s) => s.attributes("aria-hidden") === "true"),
    ).toBe(true);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("over four levels keeps the first and last two; the rest open from …", async () => {
    const wrapper = render(Breadcrumb, { props: { items } });
    await nextTick();
    const texts = wrapper.findAll("li").map((li) => li.text().replace(/\s+/g, " ").trim());
    expect(texts).toEqual(["Home", "…", "Plenum", "TCF-INL-0420"]);
    wrapper
      .get(".breadcrumb-more")
      .element.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
      );
    await nextTick();
    await nextTick();
    await nextTick();
    expect(
      [...document.querySelectorAll("[data-menu-entry]")].map((r) => r.textContent?.trim()),
    ).toEqual(["Engine", "Inlet"]);
  });

  it("home shows an icon named by its label; siblings open a menu", () => {
    const wrapper = render(Breadcrumb, { props: { items: items.slice(0, 4), home: true } });
    expect(wrapper.get(".breadcrumb-link").attributes("aria-label")).toBe("Home");
    expect(wrapper.get(".breadcrumb-siblings").attributes("aria-label")).toBe(
      tk("common.breadcrumb.siblings", { label: "Inlet" }),
    );
  });

  it("phones: only the parent, as a back link", () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const wrapper = render(Breadcrumb, { props: { items } });
    expect(wrapper.findAll("a")).toHaveLength(1);
    expect(wrapper.get("a").text()).toBe("Plenum");
    expect(wrapper.get("a").attributes("href")).toBe("/engine/inlet/plenum");
  });
});
