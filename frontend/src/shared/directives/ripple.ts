// v-ripple (01.13.3): on touch, a 10° band rises where the finger lands and
// widens to fill the control; mouse and keyboard keep the instant pressed
// fill. The band is clipped to the control, the 10° cut included (--cut-clip,
// set by the cut mixin). The pressed state (data-pressed) shows for at least
// --delay-ripple-min; with reduced motion there is no band, only the pressed
// state. Colour: --ripple-tint, by default --color-ripple (components on a
// fill set it to --color-ripple-on-fill).
//
// Timing: spread --dur-moderate (--ease-enter), release --dur-base
// (--ease-exit), a move of more than --distance-m before release fades it in
// --dur-fast.
import type { Directive } from "vue";

const state = new WeakMap<HTMLElement, () => void>();

function token(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}

/** A duration or length token in ms or px, as a number (0 when unset). */
function amount(element: Element, name: string): number {
  return Number.parseFloat(token(element, name)) || 0;
}

function reducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function bandElements(host: HTMLElement, x: number) {
  const layer = document.createElement("span");
  layer.dataset.ripple = "";
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    pointerEvents: "none",
    clipPath: "var(--cut-clip, none)",
  });
  // The slant: a skewed box centred on the touch point, wide enough to cover
  // the control from there; the band inside it scales from a 2 px slash.
  const slant = document.createElement("span");
  const half = host.clientWidth + host.clientHeight;
  Object.assign(slant.style, {
    position: "absolute",
    top: "0",
    bottom: "0",
    left: `${x - half}px`,
    width: `${2 * half}px`,
    // 10° from vertical, the angle of the cut.
    transform: "skewX(calc(-1 * atan(var(--cut-slope))))",
  });
  const band = document.createElement("span");
  Object.assign(band.style, {
    position: "absolute",
    inset: "0",
    background: "var(--ripple-tint, var(--color-ripple))",
    transform: `scaleX(${2 / (2 * half)})`,
    transition:
      "transform var(--dur-moderate) var(--ease-enter), opacity var(--dur-base) var(--ease-exit)",
  });
  slant.append(band);
  layer.append(slant);
  return { layer, band };
}

function onPointerDown(host: HTMLElement, event: PointerEvent): void {
  if (event.pointerType !== "touch" || host.matches(":disabled, [aria-disabled='true']")) return;
  state.get(host)?.();

  const start = performance.now();
  const minimum = amount(host, "--delay-ripple-min");
  const moveLimit = amount(host, "--distance-m");
  host.dataset.pressed = "";

  const rect = host.getBoundingClientRect();
  const parts = reducedMotion() ? null : bandElements(host, event.clientX - rect.left);
  if (parts) {
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.append(parts.layer);
    // Next frame: start from the slash, then spread.
    requestAnimationFrame(() => (parts.band.style.transform = "scaleX(1)"));
  }

  let finished = false;
  const finish = (quick = false) => {
    if (finished) return;
    finished = true;
    removeListeners();
    const wait = quick ? 0 : Math.max(0, minimum - (performance.now() - start));
    setTimeout(() => {
      delete host.dataset.pressed;
      if (!parts) return;
      if (quick) parts.band.style.transitionDuration = "var(--dur-fast)";
      parts.band.style.opacity = "0";
      const remove = () => parts.layer.remove();
      parts.band.addEventListener("transitionend", remove, { once: true });
      // Without transitions (0 ms durations, tests) transitionend never fires.
      setTimeout(remove, amount(host, "--dur-base") + 50);
    }, wait);
  };
  const release = () => finish();
  const move = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) > moveLimit) finish(true);
  };
  const removeListeners = () => {
    host.removeEventListener("pointerup", release);
    host.removeEventListener("pointercancel", release);
    host.removeEventListener("pointerleave", release);
    host.removeEventListener("pointermove", move);
    state.delete(host);
  };
  host.addEventListener("pointerup", release);
  host.addEventListener("pointercancel", release);
  host.addEventListener("pointerleave", release);
  host.addEventListener("pointermove", move);
  state.set(host, () => {
    finished = true;
    removeListeners();
    parts?.layer.remove();
  });
}

const handlers = new WeakMap<HTMLElement, (event: PointerEvent) => void>();

export const vRipple: Directive<HTMLElement> = {
  mounted(element) {
    const handler = (event: PointerEvent) => onPointerDown(element, event);
    handlers.set(element, handler);
    element.addEventListener("pointerdown", handler);
  },
  beforeUnmount(element) {
    const handler = handlers.get(element);
    if (handler) element.removeEventListener("pointerdown", handler);
    state.get(element)?.();
    delete element.dataset.pressed;
  },
};
