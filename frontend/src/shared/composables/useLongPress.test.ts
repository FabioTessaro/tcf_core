import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope } from "vue";

import { useLongPress } from "./useLongPress";

const pointer = (type: string, init: Partial<PointerEvent> = {}) =>
  Object.assign(new Event(type), {
    pointerType: "touch",
    button: 0,
    clientX: 0,
    clientY: 0,
    ...init,
  }) as PointerEvent;

afterEach(() => vi.useRealTimers());

describe("useLongPress (06.02.2, 07.03.2)", () => {
  it("fires after 500 ms held still, then swallows the click", () => {
    vi.useFakeTimers();
    const fired = vi.fn();
    const scope = effectScope();
    const press = scope.run(() => useLongPress(fired));
    press?.onPointerdown(pointer("pointerdown"));
    expect(press?.pressing.value).toBe(true);
    vi.advanceTimersByTime(499);
    expect(fired).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fired).toHaveBeenCalledOnce();
    expect(press?.pressing.value).toBe(false);
    const click = new MouseEvent("click", { cancelable: true });
    press?.onClick(click);
    expect(click.defaultPrevented).toBe(true);
    scope.stop();
  });

  it("cancels on movement, on lifting early, and ignores the mouse", () => {
    vi.useFakeTimers();
    const fired = vi.fn();
    const scope = effectScope();
    const press = scope.run(() => useLongPress(fired));
    press?.onPointerdown(pointer("pointerdown"));
    press?.onPointermove(pointer("pointermove", { clientX: 20 }));
    press?.onPointerdown(pointer("pointerdown"));
    press?.onPointerup();
    press?.onPointerdown(pointer("pointerdown", { pointerType: "mouse" }));
    vi.advanceTimersByTime(1000);
    expect(fired).not.toHaveBeenCalled();
    const click = new MouseEvent("click", { cancelable: true });
    press?.onClick(click);
    expect(click.defaultPrevented).toBe(false);
    scope.stop();
  });
});
