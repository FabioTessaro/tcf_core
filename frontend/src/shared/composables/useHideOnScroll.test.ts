import { describe, expect, it } from "vitest";
import { effectScope, nextTick, ref } from "vue";

import { useHideOnScroll, useKeyboardOpen } from "./useHideOnScroll";

function scroll(element: HTMLElement, top: number): void {
  element.scrollTop = top;
  element.dispatchEvent(new Event("scroll"));
}

describe("useHideOnScroll (04.02.2)", () => {
  it("hides while scrolling down, returns on scrolling up and at the top", async () => {
    const area = document.createElement("div");
    document.body.append(area);
    const scope = effectScope();
    const hidden = scope.run(() => useHideOnScroll(ref(area)));
    await nextTick();
    scroll(area, 100);
    expect(hidden?.value).toBe(true);
    scroll(area, 104);
    expect(hidden?.value).toBe(true);
    scroll(area, 60);
    expect(hidden?.value).toBe(false);
    scroll(area, 200);
    scroll(area, 0);
    expect(hidden?.value).toBe(false);
    scope.stop();
    area.remove();
  });

  it("follows the window without a target", async () => {
    const scope = effectScope();
    const hidden = scope.run(() => useHideOnScroll());
    await nextTick();
    Object.defineProperty(window, "scrollY", { value: 300, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    expect(hidden?.value).toBe(true);
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    expect(hidden?.value).toBe(false);
    scope.stop();
  });
});

describe("useKeyboardOpen", () => {
  it("is open while a field has focus and the visual viewport shrank", () => {
    const listeners: Array<() => void> = [];
    const viewport = {
      height: 800,
      offsetTop: 0,
      addEventListener: (_: string, fn: () => void) => listeners.push(fn),
      removeEventListener: () => {},
    };
    Object.defineProperty(window, "visualViewport", { value: viewport, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    const input = document.createElement("input");
    document.body.append(input);
    const scope = effectScope();
    const open = scope.run(() => useKeyboardOpen());
    input.focus();
    viewport.height = 450;
    for (const fn of listeners) fn();
    expect(open?.value).toBe(true);
    input.blur();
    for (const fn of listeners) fn();
    expect(open?.value).toBe(false);
    scope.stop();
    input.remove();
    Object.defineProperty(window, "visualViewport", { value: undefined, configurable: true });
  });
});
