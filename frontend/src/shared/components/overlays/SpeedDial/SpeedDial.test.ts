import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";

import SpeedDial from "./SpeedDial.vue";
import type { SpeedDialItem } from "./SpeedDial.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const items: SpeedDialItem[] = [
  { key: "upload", label: "Upload file", icon: "upload_file" },
  { key: "photo", label: "Take photo", icon: "photo_camera" },
  { key: "note", label: "Add note", icon: "note_add", disabled: true, disabledReason: "Read only" },
];

const tick = async () => {
  await nextTick();
  await nextTick();
};

const key = (target: Element, name: string) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

describe("SpeedDial (04.02)", () => {
  it("the trigger opens a menu of actions and focuses the first", async () => {
    const wrapper = render(SpeedDial, { props: { items, label: "Add", direction: "up" } });
    const trigger = wrapper.get(".speed-dial-trigger");
    expect(trigger.attributes("aria-haspopup")).toBe("menu");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.attributes("aria-label")).toBe("Add");
    await trigger.trigger("click");
    await tick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    const menu = wrapper.get("[role='menu']");
    expect(trigger.attributes("aria-controls")).toBe(menu.attributes("id"));
    const entries = menu.findAll("[role='menuitem']");
    expect(entries.map((entry) => entry.attributes("aria-label"))).toEqual([
      "Upload file",
      "Take photo",
      "Add note",
    ]);
    expect(document.activeElement).toBe(entries[0]?.element);
    expect(entries[2]?.attributes("aria-disabled")).toBe("true");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("arrows move along the line; choosing runs it, closes, and focus returns", async () => {
    const wrapper = render(SpeedDial, { props: { items, label: "Add", direction: "up" } });
    const trigger = wrapper.get(".speed-dial-trigger");
    await trigger.trigger("click");
    await tick();
    const menu = wrapper.get("[role='menu']").element;
    const entries = wrapper.findAll("[role='menuitem']");
    key(menu, "ArrowUp");
    expect(document.activeElement).toBe(entries[1]?.element);
    key(menu, "ArrowDown");
    key(menu, "ArrowDown");
    expect(document.activeElement).toBe(entries[2]?.element);
    key(menu, "Home");
    expect(document.activeElement).toBe(entries[0]?.element);
    key(menu, "End");
    expect(document.activeElement).toBe(entries[2]?.element);
    // Disabled: nothing happens.
    await entries[2]?.trigger("click");
    expect(wrapper.emitted("select")).toBeUndefined();
    await entries[1]?.trigger("click");
    await tick();
    expect(wrapper.emitted("select")?.[0]?.[0]).toMatchObject({ key: "photo" });
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger.element);
  });

  it("Escape closes and returns focus; Tab leaves and closes; a press outside closes", async () => {
    const wrapper = render(SpeedDial, { props: { items, label: "Add", direction: "right" } });
    const trigger = wrapper.get(".speed-dial-trigger");
    await trigger.trigger("click");
    await tick();
    key(wrapper.get("[role='menu']").element, "Escape");
    await tick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger.element);
    await trigger.trigger("click");
    await tick();
    key(wrapper.get("[role='menu']").element, "Tab");
    await tick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    await trigger.trigger("click");
    await tick();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await tick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
  });

  it("opens away from the nearest edge on its own", async () => {
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    const wrapper = render(SpeedDial, { props: { items, label: "Add" } });
    wrapper.element.getBoundingClientRect = () => new DOMRect(20, 40, 44, 44);
    await wrapper.get(".speed-dial-trigger").trigger("click");
    await tick();
    expect(wrapper.attributes("data-direction")).toBe("down");
  });

  it("hover opens it after 200 ms in desktop toolbars", async () => {
    vi.useFakeTimers();
    document.documentElement.style.setProperty("--delay-speed-dial-hover", "200ms");
    const wrapper = render(SpeedDial, { props: { items, label: "Add", hoverOpen: true } });
    const event = new Event("pointerenter") as PointerEvent;
    Object.defineProperty(event, "pointerType", { value: "mouse" });
    wrapper.element.dispatchEvent(event);
    vi.advanceTimersByTime(200);
    await nextTick();
    expect(wrapper.emitted("update:open")).toEqual([[true]]);
    document.documentElement.removeAttribute("style");
  });

  it("on phones: visible labels with reasons, a scrim that closes it", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(width < 40.0625em)"]).matchMedia);
    const wrapper = render(SpeedDial, {
      props: { items, label: "Add", open: true, floating: true },
    });
    await tick();
    const labels = wrapper.findAll(".speed-dial-label").map((label) => label.text());
    expect(labels[2]).toContain("Read only");
    await wrapper.get(".speed-dial-scrim").trigger("click");
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });
});
