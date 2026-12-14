import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";

import { usePointerDrag } from "./usePointerDrag";

function track(): HTMLElement {
  const element = document.createElement("div");
  element.getBoundingClientRect = () =>
    ({ left: 100, top: 50, width: 200, height: 100, right: 300, bottom: 150 }) as DOMRect;
  document.body.append(element);
  return element;
}

const pointer = (type: string, x: number, y: number, id = 1) =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, button: 0, bubbles: true });

afterEach(() => {
  document.body.innerHTML = "";
});

describe("usePointerDrag (05.16, 05.24, 05.25)", () => {
  it("reports the position from press to release, clamped to 0–1", () => {
    const element = track();
    const onStart = vi.fn();
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const scope = effectScope();
    const drag = scope.run(() => usePointerDrag(ref(element), { onStart, onMove, onEnd }));
    drag?.onPointerdown(pointer("pointerdown", 150, 100));
    expect(onStart.mock.calls[0]?.[0]).toMatchObject({ x: 0.25, y: 0.5 });
    expect(drag?.dragging()).toBe(true);
    window.dispatchEvent(pointer("pointermove", 400, 0));
    expect(onMove.mock.calls[0]?.[0]).toMatchObject({ x: 1, y: 0 });
    window.dispatchEvent(pointer("pointermove", 200, 100, 2));
    expect(onMove).toHaveBeenCalledTimes(1);
    window.dispatchEvent(pointer("pointerup", 0, 200));
    expect(onEnd.mock.calls[0]?.[0]).toMatchObject({ x: 0, y: 1 });
    expect(drag?.dragging()).toBe(false);
    window.dispatchEvent(pointer("pointermove", 200, 100));
    expect(onMove).toHaveBeenCalledTimes(1);
    scope.stop();
  });

  it("onStart can refuse a press; other buttons are ignored", () => {
    const element = track();
    const onMove = vi.fn();
    const scope = effectScope();
    const drag = scope.run(() => usePointerDrag(ref(element), { onStart: () => false, onMove }));
    drag?.onPointerdown(pointer("pointerdown", 150, 100));
    expect(drag?.dragging()).toBe(false);
    const right = new PointerEvent("pointerdown", { button: 2 });
    drag?.onPointerdown(right);
    expect(drag?.dragging()).toBe(false);
    scope.stop();
  });

  it("a missing or empty element reports the origin", () => {
    const onStart = vi.fn();
    const scope = effectScope();
    const drag = scope.run(() => usePointerDrag(ref(null), { onStart }));
    drag?.onPointerdown(pointer("pointerdown", 150, 100));
    expect(onStart.mock.calls[0]?.[0]).toMatchObject({ x: 0, y: 0 });
    scope.stop();
  });
});
