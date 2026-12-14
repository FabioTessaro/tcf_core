// Swiping on touch (11.01.2, 11.03.2): a carousel's slides, the image
// viewer's next image and its swipe down to close. The content follows the
// finger (onMove gets the distance along the axis); on release a swipe past
// THRESHOLD of the element's size, or a quick flick, commits in the
// direction it went, anything less settles back. Mouse presses are ignored:
// desktops have arrows and keys.
//
// With axis "lock" the first clear movement decides: sideways or down. A
// gesture that goes the other way first is left to the browser (the page
// scrolls), so set touch-action on the element to the axis it does not use.
import { onScopeDispose, ref, type Ref } from "vue";

export type SwipeAxis = "x" | "y";

export interface SwipeEnd {
  axis: SwipeAxis;
  /** Distance along the axis, px: negative left or up. */
  delta: number;
  /** −1 back (left, up), 1 forward (right, down), 0 settle. */
  direction: -1 | 0 | 1;
}

export interface SwipeOptions {
  /** The axis followed, or "lock": the first clear movement decides (default "x"). */
  axis?: SwipeAxis | "lock";
  /** The share of the element's size that commits (default 0.25). */
  threshold?: number | ((axis: SwipeAxis) => number);
  /** Ignore the press (zoomed in, two fingers). */
  enabled?: () => boolean;
  onMove?: (delta: number, axis: SwipeAxis) => void;
  onEnd?: (end: SwipeEnd) => void;
}

/** px moved before the axis is decided. */
const slop = 8;
/** px per ms: a flick commits whatever the distance. */
const flick = 0.5;
/** A flick is judged on the last ms of the gesture. */
const flickWindow = 100;

export function useSwipe(
  element: Ref<HTMLElement | null | undefined>,
  options: SwipeOptions = {},
): { swiping: Ref<boolean>; onPointerdown: (event: PointerEvent) => void } {
  const swiping = ref(false);
  let pointer: number | undefined;
  let start = { x: 0, y: 0 };
  let axis: SwipeAxis | undefined;
  let samples: { at: number; value: number }[] = [];

  const along = (event: PointerEvent, on: SwipeAxis) =>
    on === "x" ? event.clientX - start.x : event.clientY - start.y;

  function remove(): void {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
  }

  function reset(): void {
    remove();
    pointer = undefined;
    axis = undefined;
    samples = [];
    swiping.value = false;
  }

  function onMove(event: PointerEvent): void {
    if (event.pointerId !== pointer) return;
    if (!axis) {
      const dx = Math.abs(event.clientX - start.x);
      const dy = Math.abs(event.clientY - start.y);
      if (Math.max(dx, dy) < slop) return;
      const wanted = options.axis ?? "x";
      const went: SwipeAxis = dx >= dy ? "x" : "y";
      if (wanted !== "lock" && wanted !== went) {
        reset();
        return;
      }
      axis = went;
      swiping.value = true;
    }
    const delta = along(event, axis);
    samples.push({ at: event.timeStamp, value: delta });
    samples = samples.filter((sample) => event.timeStamp - sample.at <= flickWindow);
    options.onMove?.(delta, axis);
  }

  function onUp(event: PointerEvent): void {
    if (event.pointerId !== pointer) return;
    const on = axis;
    if (!on) {
      reset();
      return;
    }
    const delta = along(event, on);
    const rect = element.value?.getBoundingClientRect();
    const size = (on === "x" ? rect?.width : rect?.height) || 1;
    const share =
      typeof options.threshold === "function" ? options.threshold(on) : (options.threshold ?? 0.25);
    const first = samples[0];
    const elapsed = first ? event.timeStamp - first.at : 0;
    const speed = first && elapsed > 0 ? (delta - first.value) / elapsed : 0;
    let direction: SwipeEnd["direction"] = 0;
    if (
      Math.abs(delta) >= size * share ||
      (Math.abs(speed) >= flick && Math.sign(speed) === Math.sign(delta))
    ) {
      direction = delta < 0 ? -1 : 1;
    }
    reset();
    options.onEnd?.({ axis: on, delta, direction });
  }

  function onCancel(event: PointerEvent): void {
    if (event.pointerId !== pointer) return;
    const on = axis;
    reset();
    if (on) options.onEnd?.({ axis: on, delta: 0, direction: 0 });
  }

  function onPointerdown(event: PointerEvent): void {
    if (event.pointerType === "mouse" || pointer !== undefined) return;
    if (options.enabled && !options.enabled()) return;
    pointer = event.pointerId;
    start = { x: event.clientX, y: event.clientY };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  }

  onScopeDispose(remove);
  return { swiping, onPointerdown };
}
