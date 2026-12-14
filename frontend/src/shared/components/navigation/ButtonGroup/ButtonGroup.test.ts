import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, render } from "@tests/utils/render";

import ButtonGroup from "./ButtonGroup.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const run = vi.fn();
const items = [
  { label: "Undo", icon: "undo" as const, iconOnly: true, run },
  {
    label: "Redo",
    icon: "redo" as const,
    iconOnly: true,
    disabled: true,
    disabledReason: "Nothing to redo.",
  },
  { label: "Zoom in", icon: "zoom_in" as const, iconOnly: true },
  { label: "Zoom out", icon: "zoom_out" as const, iconOnly: true },
  { label: "Measure", icon: "straighten" as const, iconOnly: true },
];

const key = (name: string) =>
  document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

describe("ButtonGroup (04.01.6)", () => {
  it("is a labelled group with one tab stop and arrow keys", async () => {
    const wrapper = render(ButtonGroup, { props: { items, label: "History" } });
    await nextTick();
    expect(wrapper.attributes("role")).toBe("group");
    const buttons = wrapper.findAll("button").map((b) => b.element as HTMLElement);
    expect(buttons.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    buttons[0]?.focus();
    key("ArrowRight");
    expect(document.activeElement).toBe(buttons[1]);
    buttons[0]?.click();
    expect(run).toHaveBeenCalledOnce();
    expect(wrapper.emitted("run")).toHaveLength(1);
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("folds items past max into More", async () => {
    const wrapper = render(ButtonGroup, { props: { items, label: "View", max: 2 } });
    await nextTick();
    expect(wrapper.findAll("[data-folded]")).toHaveLength(3);
    const more = wrapper.get(".button-group-more");
    expect(more.attributes("aria-haspopup")).toBe("menu");
    more.element.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
    await nextTick();
    await nextTick();
    await nextTick();
    expect(
      [...document.querySelectorAll("[data-menu-entry]")].map((r) => r.textContent?.trim()),
    ).toEqual(["Zoom in", "Zoom out", "Measure"]);
  });

  it("brings folded items back when max rises", async () => {
    const wrapper = render(ButtonGroup, { props: { items, label: "View", max: 0 } });
    await nextTick();
    expect(wrapper.findAll("[data-folded]")).toHaveLength(5);
    await wrapper.setProps({ max: 3 });
    await nextTick();
    await nextTick();
    expect(wrapper.findAll("[data-folded]")).toHaveLength(2);
    await wrapper.setProps({ max: undefined });
    await nextTick();
    await nextTick();
    expect(wrapper.findAll("[data-folded]")).toHaveLength(0);
    expect(wrapper.find(".button-group-more").exists()).toBe(false);
  });

  it("keeps about three on phones", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const wrapper = render(ButtonGroup, { props: { items, label: "View" } });
    await nextTick();
    expect(wrapper.findAll("[data-group-item]:not([data-folded])")).toHaveLength(3);
  });
});
