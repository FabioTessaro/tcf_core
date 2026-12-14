// Long-press on touch (06.02.2, 07.03.2): held 500 ms without moving starts
// selection mode or opens the item's menu. Mouse presses are ignored (they
// have right-click); moving more than the tolerance cancels, as does
// lifting early. While held, pressing is true (the row darkens); the click
// that follows a long-press is swallowed.
import { getCurrentScope, onScopeDispose, ref, type Ref } from "vue";

export interface LongPressOptions {
  /** Hold time in ms (default 500). */
  delay?: number;
  /** Movement in px that cancels (default 10). */
  tolerance?: number;
}

export interface LongPress {
  pressing: Ref<boolean>;
  onPointerdown: (event: PointerEvent) => void;
  onPointermove: (event: PointerEvent) => void;
  onPointerup: () => void;
  onPointercancel: () => void;
  /** Bind with the capture modifier: swallows the click after a long-press. */
  onClick: (event: MouseEvent) => void;
  /** Bind on contextmenu: touch browsers send one on a long-press too. */
  onContextmenu: (event: MouseEvent) => void;
}

export function useLongPress(
  onLongPress: (event: PointerEvent) => void,
  options: LongPressOptions = {},
): LongPress {
  const pressing = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start: { x: number; y: number } | undefined;
  let fired = false;

  function cancel(): void {
    clearTimeout(timer);
    timer = undefined;
    start = undefined;
    pressing.value = false;
  }

  function onPointerdown(event: PointerEvent): void {
    if (event.pointerType === "mouse" || event.button > 0) return;
    cancel();
    fired = false;
    start = { x: event.clientX, y: event.clientY };
    pressing.value = true;
    timer = setTimeout(() => {
      fired = true;
      cancel();
      onLongPress(event);
    }, options.delay ?? 500);
  }

  function onPointermove(event: PointerEvent): void {
    if (!start) return;
    const tolerance = options.tolerance ?? 10;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > tolerance) cancel();
  }

  function onClick(event: MouseEvent): void {
    if (!fired) return;
    fired = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function onContextmenu(event: MouseEvent): void {
    if (pressing.value || fired) event.preventDefault();
  }

  if (getCurrentScope()) onScopeDispose(cancel);
  return {
    pressing,
    onPointerdown,
    onPointermove,
    onPointerup: cancel,
    onPointercancel: cancel,
    onClick,
    onContextmenu,
  };
}
