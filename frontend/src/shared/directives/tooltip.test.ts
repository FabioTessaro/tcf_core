import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref, withDirectives } from "vue";

import { render } from "@tests/utils/render";

import { resetTooltip, tooltipState, vTooltip, type TooltipValue } from "./tooltip";

const root = document.documentElement;

function mountTarget(value: TooltipValue, attrs: Record<string, string> = {}) {
  const current = ref<TooltipValue>(value);
  const wrapper = render(
    defineComponent({
      setup: () => () => withDirectives(h("button", attrs, "Save"), [[vTooltip, current.value]]),
    }),
  );
  return { wrapper, button: wrapper.get("button").element as HTMLButtonElement, current };
}

const pointer = (type: string, pointerType = "mouse") => {
  const event = new Event(type, { bubbles: true }) as PointerEvent;
  Object.defineProperty(event, "pointerType", { value: pointerType });
  return event;
};

beforeEach(() => {
  vi.useFakeTimers();
  root.style.setProperty("--delay-tooltip", "400ms");
  root.style.setProperty("--delay-tooltip-hide", "100ms");
  root.style.setProperty("--delay-tooltip-touch", "500ms");
  root.style.setProperty("--delay-tooltip-hold", "1500ms");
});

afterEach(() => {
  resetTooltip();
  vi.useRealTimers();
  root.removeAttribute("style");
  document.body.innerHTML = "";
});

describe("v-tooltip (08.07)", () => {
  it("shows after 400 ms of hover, hides 100 ms after leaving", () => {
    const { button } = mountTarget("Save the part");
    button.dispatchEvent(pointer("pointerenter"));
    vi.advanceTimersByTime(399);
    expect(tooltipState.target).toBeNull();
    vi.advanceTimersByTime(1);
    expect(tooltipState.target).toBe(button);
    expect(tooltipState.options?.text).toBe("Save the part");
    button.dispatchEvent(pointer("pointerleave"));
    vi.advanceTimersByTime(100);
    expect(tooltipState.target).toBeNull();
  });

  it("moving to the next target while one is open shows it at once", () => {
    const first = mountTarget("First").button;
    const second = mountTarget("Second").button;
    first.dispatchEvent(pointer("pointerenter"));
    vi.advanceTimersByTime(400);
    first.dispatchEvent(pointer("pointerleave"));
    second.dispatchEvent(pointer("pointerenter"));
    expect(tooltipState.target).toBe(second);
  });

  it("describes the target through a hidden role=tooltip element", () => {
    const { button } = mountTarget({ text: "Ctrl S saves", shortcut: ["mod", "S"] });
    const id = button.getAttribute("aria-describedby");
    const description = id ? document.getElementById(id) : null;
    expect(description?.getAttribute("role")).toBe("tooltip");
    expect(description?.textContent).toBe("Ctrl S saves");
  });

  it("does not describe an icon button already named by the same text", () => {
    const { button } = mountTarget("Close", { "aria-label": "Close" });
    expect(button.hasAttribute("aria-describedby")).toBe(false);
  });

  it("long-press on touch shows it for 1.5 s", () => {
    const { button } = mountTarget("Download");
    button.dispatchEvent(pointer("pointerdown", "touch"));
    vi.advanceTimersByTime(500);
    expect(tooltipState.target).toBe(button);
    expect(tooltipState.touch).toBe(true);
    vi.advanceTimersByTime(1500);
    expect(tooltipState.target).toBeNull();
  });

  it("Escape and a press hide it; an empty value shows nothing", async () => {
    const { button, current, wrapper } = mountTarget("Export");
    button.dispatchEvent(pointer("pointerenter"));
    vi.advanceTimersByTime(400);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(tooltipState.target).toBeNull();
    resetTooltip();
    button.dispatchEvent(pointer("pointerenter"));
    vi.advanceTimersByTime(400);
    button.dispatchEvent(pointer("pointerdown"));
    expect(tooltipState.target).toBeNull();
    current.value = "";
    await wrapper.vm.$nextTick();
    resetTooltip();
    button.dispatchEvent(pointer("pointerenter"));
    vi.advanceTimersByTime(400);
    expect(tooltipState.target).toBeNull();
    expect(button.hasAttribute("aria-describedby")).toBe(false);
  });

  it("updates an open tooltip and hides it when the target goes", async () => {
    const { button, current, wrapper } = mountTarget("Old");
    button.dispatchEvent(pointer("pointerenter"));
    vi.advanceTimersByTime(400);
    current.value = "New";
    await wrapper.vm.$nextTick();
    expect(tooltipState.options?.text).toBe("New");
    wrapper.unmount();
    expect(tooltipState.target).toBeNull();
  });
});
