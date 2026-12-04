import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";

import Drawer from "./Drawer.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("Drawer (08.05)", () => {
  it("modal: a dialog over a scrim from the right; Escape, × and the scrim close it", async () => {
    const wrapper = render(Drawer, {
      props: { open: true, title: "Filters" },
      slots: { default: "<label>Owner <input /></label>", footer: "<button>Apply</button>" },
    });
    await nextTick();
    await nextTick();
    const panel = document.querySelector<HTMLElement>(".drawer");
    expect(panel?.getAttribute("role")).toBe("dialog");
    expect(panel?.getAttribute("aria-modal")).toBe("true");
    expect(document.querySelector(".drawer-layer")?.getAttribute("data-position")).toBe("right");
    expect(document.activeElement?.tagName).toBe("INPUT");
    expect(await axe(document.body)).toHaveNoViolations();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    document.querySelector<HTMLElement>(".drawer-header button")?.click();
    document.querySelector<HTMLElement>(".drawer-scrim")?.click();
    expect(wrapper.emitted("update:open")).toHaveLength(3);
  });

  it("push: a labelled region beside the page, focus moves in and back", async () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const wrapper = render(Drawer, {
      props: { open: false, title: "Details", mode: "push", size: "s" },
      slots: { default: "<p>Plenum</p>", page: "<p id='page'>Parts</p>" },
    });
    const frame = wrapper.get(".drawer-frame");
    expect(frame.attributes("data-open")).toBeUndefined();
    expect(wrapper.find("#page").exists()).toBe(true);
    await wrapper.setProps({ open: true });
    await nextTick();
    expect(frame.attributes("data-open")).toBeDefined();
    const region = wrapper.get("aside");
    expect(region.attributes("aria-labelledby")).toBeDefined();
    expect(document.activeElement).toBe(region.element);
    expect(document.querySelector(".drawer-scrim")).toBeNull();
    expect(await axe(wrapper.element)).toHaveNoViolations();
    await wrapper.setProps({ open: false });
    await nextTick();
    expect(document.activeElement).toBe(opener);
  });

  it("modal with a page slot renders the page as is", () => {
    const wrapper = render(Drawer, {
      props: { open: false, title: "Filters" },
      slots: { page: "<p id='page'>Parts</p>" },
    });
    expect(wrapper.find("#page").exists()).toBe(true);
    expect(wrapper.find(".drawer-frame").exists()).toBe(false);
  });

  it("on phones every drawer is a bottom sheet with a ×", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(width < 40.0625em)"]).matchMedia);
    const wrapper = render(Drawer, {
      props: { open: true, title: "Filters", mode: "slide" },
      slots: { default: "<p>Status</p>", page: "<p>Parts</p>" },
    });
    await nextTick();
    expect(document.querySelector(".drawer-layer")).toBeNull();
    expect(document.querySelector(".sheet")?.textContent).toContain("Status");
    document.querySelector<HTMLElement>(".sheet-close")?.click();
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });
});
