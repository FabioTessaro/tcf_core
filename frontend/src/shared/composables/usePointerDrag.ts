// Pointer dragging over an element (slider track, colour area, switch
// thumb): reports the pointer's position within the element, 0–1 on each
// axis, from the press to the release. The pointer is captured, so the drag
// follows it outside the element.
import { onScopeDispose, type Ref } from "vue";

export interface DragPoint {
  /** 0 (left) – 1 (right), clamped. */
  x: number;
  /** 0 (top) – 1 (bottom), clamped. */
  y: number;
  event: PointerEvent;
}

export interface PointerDragOptions {
  /** Return false to ignore the press. */
  onStart?: (point: DragPoint) => unknown;
  onMove?: (point: DragPoint) => void;
  onEnd?: (point: DragPoint) => void;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function usePointerDrag(
  element: Ref<HTMLElement | null | undefined>,
  options: PointerDragOptions,
): { onPointerdown: (event: PointerEvent) => void; dragging: () => boolean } {
  let active: number | undefined;

  function point(event: PointerEvent): DragPoint {
    const rect = element.value?.getBoundingClientRect();
    if (!rect || !rect.width) return { x: 0, y: 0, event };
    return {
      x: clamp((event.clientX - rect.left) / rect.width),
      y: clamp((event.clientY - rect.top) / (rect.height || 1)),
      event,
    };
  }

  function onMove(event: PointerEvent): void {
    if (event.pointerId !== active) return;
    options.onMove?.(point(event));
  }

  function stop(event: PointerEvent): void {
    if (event.pointerId !== active) return;
    active = undefined;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    options.onEnd?.(point(event));
  }

  function onPointerdown(event: PointerEvent): void {
    if (event.button !== 0 || active !== undefined) return;
    if (options.onStart?.(point(event)) === false) return;
    active = event.pointerId;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  onScopeDispose(() => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
  });

  return { onPointerdown, dragging: () => active !== undefined };
}
