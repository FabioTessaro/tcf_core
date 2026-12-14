import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";

import { useSwipe } from "./useSwipe";

function area(): HTMLElement {
  const element = document.createElement("div");
  element.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 200, height: 400, right: 200, bottom: 400 }) as DOMRect;
  document.body.append(element);
  return element;
}

const pointer = (type: string, x: number, y: number, at = 0, pointerType = "touch") => {
  const event = new PointerEvent(type, {
    clientX: x,
    clientY: y,
    pointerId: 1,
    pointerType,
    bubbles: true,
  });
  Object.defineProperty(event, "timeStamp", { value: at });
  return event;
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useSwipe (11.01.2, 11.03.2)", () => {
  it("follows the finger and commits past 25 % of the width", () => {
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const scope = effectScope();
    const swipe = scope.run(() => useSwipe(ref(area()), { onMove, onEnd }));
    swipe?.onPointerdown(pointer("pointerdown", 150, 100, 0));
    window.dispatchEvent(pointer("pointermove", 120, 102, 200));
    expect(swipe?.swiping.value).toBe(true);
    expect(onMove).toHaveBeenLastCalledWith(-30, "x");
    window.dispatchEvent(pointer("pointermove", 90, 102, 400));
    window.dispatchEvent(pointer("pointerup", 90, 102, 600));
    expect(onEnd).toHaveBeenCalledWith({ axis: "x", delta: -60, direction: -1 });
    scope.stop();
  });

  it("a short slow move settles back; a quick flick commits", () => {
    const onEnd = vi.fn();
    const scope = effectScope();
    const swipe = scope.run(() => useSwipe(ref(area()), { onEnd }));
    swipe?.onPointerdown(pointer("pointerdown", 100, 100, 0));
    window.dispatchEvent(pointer("pointermove", 120, 100, 500));
    window.dispatchEvent(pointer("pointerup", 130, 100, 1000));
    expect(onEnd).toHaveBeenLastCalledWith({ axis: "x", delta: 30, direction: 0 });
    swipe?.onPointerdown(pointer("pointerdown", 100, 100, 2000));
    window.dispatchEvent(pointer("pointermove", 110, 100, 2010));
    window.dispatchEvent(pointer("pointerup", 140, 100, 2050));
    expect(onEnd).toHaveBeenLastCalledWith({ axis: "x", delta: 40, direction: 1 });
    scope.stop();
  });

  it("leaves the other axis to the page; lock takes the first clear one", () => {
    const onEnd = vi.fn();
    const scope = effectScope();
    const sideways = scope.run(() => useSwipe(ref(area()), { onEnd }));
    sideways?.onPointerdown(pointer("pointerdown", 100, 100));
    window.dispatchEvent(pointer("pointermove", 102, 160, 100));
    window.dispatchEvent(pointer("pointerup", 102, 300, 200));
    expect(onEnd).not.toHaveBeenCalled();

    const either = scope.run(() =>
      useSwipe(ref(area()), {
        axis: "lock",
        threshold: (axis) => (axis === "y" ? 0.3 : 0.25),
        onEnd,
      }),
    );
    either?.onPointerdown(pointer("pointerdown", 100, 100));
    window.dispatchEvent(pointer("pointermove", 102, 160, 500));
    window.dispatchEvent(pointer("pointerup", 102, 230, 1000));
    expect(onEnd).toHaveBeenLastCalledWith({ axis: "y", delta: 130, direction: 1 });
    scope.stop();
  });

  it("ignores the mouse and presses it is not enabled for", () => {
    const onMove = vi.fn();
    const scope = effectScope();
    const swipe = scope.run(() => useSwipe(ref(area()), { onMove, enabled: () => false }));
    swipe?.onPointerdown(pointer("pointerdown", 100, 100));
    window.dispatchEvent(pointer("pointermove", 10, 100, 100));
    const mouse = scope.run(() => useSwipe(ref(area()), { onMove }));
    mouse?.onPointerdown(pointer("pointerdown", 100, 100, 0, "mouse"));
    window.dispatchEvent(pointer("pointermove", 10, 100, 100, "mouse"));
    expect(onMove).not.toHaveBeenCalled();
    scope.stop();
  });
});
