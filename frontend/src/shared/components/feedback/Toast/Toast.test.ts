import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import type { Toast as ToastItem } from "@shared/composables";
import { render } from "@tests/utils/render";

import Toast from "./Toast.vue";

enableAutoUnmount(afterEach);

const base: ToastItem = {
  id: 1,
  severity: "success",
  summary: "Revision C released",
  detail: "Suppliers notified by email.",
  actions: [],
  contrast: false,
  life: 5000,
};

describe("Toast (09.02.1)", () => {
  it("summary, detail, icon, ×, and a life bar paused on hover and focus", async () => {
    const wrapper = render(Toast, { props: { toast: base } });
    expect(wrapper.get(".toast-summary").text()).toBe("Revision C released");
    expect(wrapper.get(".toast-detail").text()).toBe("Suppliers notified by email.");
    expect(wrapper.find(".ms-check_circle").exists()).toBe(true);
    await wrapper.get(".toast").trigger("pointerenter");
    expect(wrapper.get(".life-bar").attributes("data-paused")).toBeDefined();
    await wrapper.get(".toast").trigger("pointerleave");
    await wrapper.get(".toast").trigger("focusin");
    expect(wrapper.get(".life-bar").attributes("data-paused")).toBeDefined();
    await wrapper.get(".life-bar").trigger("animationend");
    await wrapper.get(".toast-close").trigger("click");
    expect(wrapper.emitted("dismiss")).toHaveLength(2);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("actions run and close it; sticky toasts have no life bar", async () => {
    const run = vi.fn();
    const wrapper = render(Toast, {
      props: { toast: { ...base, life: 0, actions: [{ label: "Undo", run }] }, cut: "right" },
    });
    expect(wrapper.find(".life-bar").exists()).toBe(false);
    expect(wrapper.get(".toast").attributes("data-cut")).toBe("right");
    await wrapper.get(".toast-actions button").trigger("click");
    expect(run).toHaveBeenCalled();
    expect(wrapper.emitted("dismiss")).toHaveLength(1);
  });

  it("swiping sideways past a third dismisses; less settles back", async () => {
    const wrapper = render(Toast, { props: { toast: { ...base, contrast: true } } });
    expect(wrapper.find(".ms-notifications").exists()).toBe(true);
    const toast = wrapper.get(".toast");
    toast.element.getBoundingClientRect = () => new DOMRect(0, 0, 300, 60);
    const swipe = async (type: string, x: number) => {
      const event = new Event(type, { bubbles: true }) as PointerEvent;
      Object.defineProperties(event, { pointerType: { value: "touch" }, clientX: { value: x } });
      toast.element.dispatchEvent(event);
      await wrapper.vm.$nextTick();
    };
    await swipe("pointerdown", 100);
    await swipe("pointermove", 150);
    expect(toast.attributes("style")).toContain("translate: 50px");
    await swipe("pointerup", 150);
    expect(wrapper.emitted("dismiss")).toBeUndefined();
    await swipe("pointerdown", 100);
    await swipe("pointermove", 250);
    await swipe("pointerup", 250);
    expect(wrapper.emitted("dismiss")).toHaveLength(1);
  });
});
