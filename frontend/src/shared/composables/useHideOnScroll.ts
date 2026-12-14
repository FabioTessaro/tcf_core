// Floating actions on phones (04.01.5, 04.02.2, 03.13) step aside while the
// user reads on: hidden while scrolling down, back on the first scroll up.
// And they hide while the on-screen keyboard is open: the visual viewport is
// then much shorter than the layout viewport while a field has focus.
import { getCurrentScope, onScopeDispose, readonly, ref, watch, type Ref } from "vue";

const keyboardGap = 150;
const editable = "input, textarea, select, [contenteditable='true']";

/** Whether the on-screen keyboard is open (a field has focus and the visual viewport shrank). */
export function useKeyboardOpen(): Readonly<Ref<boolean>> {
  const open = ref(false);
  const viewport = typeof window === "undefined" ? undefined : window.visualViewport;
  if (!viewport) return readonly(open);
  const update = () => {
    const editing = Boolean(document.activeElement?.matches(editable));
    open.value = editing && window.innerHeight - viewport.height > keyboardGap;
  };
  viewport.addEventListener("resize", update);
  if (getCurrentScope()) onScopeDispose(() => viewport.removeEventListener("resize", update));
  return readonly(open);
}

/**
 * Hidden while TARGET (default the window) scrolls down by more than
 * THRESHOLD px, shown again as soon as it scrolls up or reaches the top.
 */
export function useHideOnScroll(
  target?: Ref<HTMLElement | null | undefined>,
  threshold = 8,
): Readonly<Ref<boolean>> {
  const hidden = ref(false);
  if (typeof window === "undefined") return readonly(hidden);
  const source = (): HTMLElement | Window => target?.value ?? window;
  const position = () => {
    const from = source();
    return from instanceof HTMLElement ? from.scrollTop : window.scrollY;
  };
  let last = position();
  const onScroll = () => {
    const now = position();
    if (now <= 0) hidden.value = false;
    else if (now - last > threshold) hidden.value = true;
    else if (last - now > threshold) hidden.value = false;
    else return;
    last = now;
  };
  let bound: HTMLElement | Window | undefined;
  const bind = () => {
    bound?.removeEventListener("scroll", onScroll);
    bound = source();
    bound.addEventListener("scroll", onScroll, { passive: true });
    last = position();
  };
  watch(() => target?.value, bind, { immediate: true, flush: "post" });
  if (getCurrentScope()) onScopeDispose(() => bound?.removeEventListener("scroll", onScroll));
  return readonly(hidden);
}
