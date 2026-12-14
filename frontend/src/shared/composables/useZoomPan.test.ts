import { afterEach, describe, expect, it } from "vitest";
import { effectScope, ref } from "vue";

import { useZoomPan } from "./useZoomPan";

function view(): HTMLElement {
  const element = document.createElement("div");
  element.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300 }) as DOMRect;
  document.body.append(element);
  return element;
}

const pointer = (type: string, x: number, y: number, id = 1, pointerType = "mouse") =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, pointerType, button: 0 });

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useZoomPan (11.03.2, 11.02)", () => {
  it("steps 100–400 % in 50", () => {
    const scope = effectScope();
    const zoom = scope.run(() => useZoomPan({ view: ref(view()) }));
    if (!zoom) throw new Error("no scope");
    expect(zoom.canZoomOut.value).toBe(false);
    zoom.zoomIn();
    expect(zoom.zoom.value).toBe(1.5);
    for (let step = 0; step < 10; step += 1) zoom.zoomIn();
    expect(zoom.zoom.value).toBe(4);
    expect(zoom.canZoomIn.value).toBe(false);
    zoom.zoomTo(1.7);
    zoom.zoomOut();
    expect(zoom.zoom.value).toBe(1.5);
    zoom.reset();
    expect(zoom.transform.value).toBe("translate(0px, 0px) scale(1)");
    scope.stop();
  });

  it("zoomed in, a drag pans, never past the edges", () => {
    const scope = effectScope();
    const zoom = scope.run(() => useZoomPan({ view: ref(view()) }));
    if (!zoom) throw new Error("no scope");
    zoom.onPointerdown(pointer("pointerdown", 200, 150));
    window.dispatchEvent(pointer("pointermove", 260, 150));
    expect(zoom.x.value).toBe(0);
    window.dispatchEvent(pointer("pointerup", 260, 150));
    zoom.zoomTo(2);
    zoom.onPointerdown(pointer("pointerdown", 200, 150));
    window.dispatchEvent(pointer("pointermove", 260, 170));
    expect(zoom.panning.value).toBe(true);
    expect([zoom.x.value, zoom.y.value]).toEqual([60, 20]);
    window.dispatchEvent(pointer("pointermove", 900, 900));
    // 400 × 2 over 400: 200 either way; 300 × 2 over 300: 150.
    expect([zoom.x.value, zoom.y.value]).toEqual([200, 150]);
    window.dispatchEvent(pointer("pointerup", 900, 900));
    expect(zoom.panning.value).toBe(false);
    scope.stop();
  });

  it("two fingers pinch about their middle", () => {
    const scope = effectScope();
    const zoom = scope.run(() => useZoomPan({ view: ref(view()) }));
    if (!zoom) throw new Error("no scope");
    zoom.onPointerdown(pointer("pointerdown", 150, 150, 1, "touch"));
    zoom.onPointerdown(pointer("pointerdown", 250, 150, 2, "touch"));
    expect(zoom.pointers()).toBe(2);
    window.dispatchEvent(pointer("pointermove", 100, 150, 1, "touch"));
    window.dispatchEvent(pointer("pointermove", 300, 150, 2, "touch"));
    expect(zoom.zoom.value).toBeCloseTo(2);
    window.dispatchEvent(pointer("pointerup", 100, 150, 1, "touch"));
    window.dispatchEvent(pointer("pointerup", 300, 150, 2, "touch"));
    expect(zoom.pointers()).toBe(0);
    scope.stop();
  });
});
