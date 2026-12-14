// v-ripple (01.13.3): on touch and mouse presses, a 10° band rises where the
// pointer lands and widens to fill the control; the keyboard keeps the
// instant pressed fill. The band is clipped to the control, the 10° cut
// included (--cut-clip, set by the cut mixin). On touch the pressed state
// (data-pressed) shows for at least --delay-ripple-min (a mouse has :active);
// with reduced motion there is no band, only the pressed state. Colour:
// --ripple-tint, by default --color-ripple (components on a fill set it to
// --color-ripple-on-fill).
//
// Timing: spread --delay-ripple-spread (--ease-enter); on release the band
// stays until --delay-ripple-hold from the press, so a quick tap still shows
// it, then fades in --delay-ripple-fade (--ease-exit); a mouse click uses the
// shorter -mouse tokens. A move of more than --distance-m before release
// fades it in --dur-fast.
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

/** The timing tokens' suffix: a mouse click ripples shorter than a touch. */
type Timing = "" | "-mouse";

interface Band {
  layer: HTMLElement;
  band: HTMLElement;
  /** Puts the container's position back once the band is gone. */
  restore: () => void;
}

// Containers positioned for bands: how many bands use each, and the inline
// position to put back when the last one is gone (a second press, as in a
// double click, starts a band while the first still fades).
const positionedBy = new WeakMap<HTMLElement, { bands: number; before: string }>();

/** Positions ELEMENT for the band's absolute layer; returns the undo. */
function positioned(element: HTMLElement): () => void {
  let entry = positionedBy.get(element);
  if (!entry) {
    if (getComputedStyle(element).position !== "static") return () => undefined;
    entry = { bands: 0, before: element.style.position };
    positionedBy.set(element, entry);
    element.style.position = "relative";
  }
  const held = entry;
  held.bands += 1;
  return () => {
    held.bands -= 1;
    if (held.bands > 0) return;
    element.style.position = held.before;
    positionedBy.delete(element);
  };
}

/** The band in CONTAINER, centred X px from its left; HALF: its reach. */
function bandIn(container: HTMLElement, x: number, half: number, timing: Timing, clip: boolean) {
  const layer = document.createElement("span");
  layer.dataset.ripple = "";
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    overflow: "hidden",
    pointerEvents: "none",
    clipPath: clip ? "var(--cut-clip, none)" : "none",
  });
  // The slant: a skewed box centred on the touch point, wide enough to cover
  // the control from there; the band inside it scales from a 2 px slash.
  const slant = document.createElement("span");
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
      `transform var(--delay-ripple-spread${timing}) var(--ease-enter), ` +
      `opacity var(--delay-ripple-fade${timing}) var(--ease-exit)`,
  });
  slant.append(band);
  layer.append(slant);
  container.append(layer);
  return { layer, band };
}

/**
 * The band over HOST from the pointer at CLIENT_X. A table row cannot hold
 * an element of its own (the browser makes it a cell: the row shifts and
 * gains a column), so each cell draws its part of one band.
 */
function bandsOver(host: HTMLElement, clientX: number, timing: Timing): Band[] {
  const half = host.clientWidth + host.clientHeight;
  const containers = host instanceof HTMLTableRowElement ? [...host.cells] : [host];
  return containers.map((container) => {
    const x = clientX - container.getBoundingClientRect().left;
    const restore = positioned(container);
    return { ...bandIn(container, x, half, timing, container === host), restore };
  });
}

function onPointerDown(host: HTMLElement, event: PointerEvent): void {
  const touch = event.pointerType === "touch";
  const mouse = event.pointerType === "mouse" && event.button === 0;
  if (!(touch || mouse) || host.matches(":disabled, [aria-disabled='true']")) return;
  state.get(host)?.();

  const timing: Timing = mouse ? "-mouse" : "";
  const start = performance.now();
  // A mouse has :active for the pressed fill; touch holds it a little.
  const minimum = touch ? amount(host, "--delay-ripple-min") : 0;
  const hold = amount(host, `--delay-ripple-hold${timing}`);
  const moveLimit = amount(host, "--distance-m");
  if (touch) host.dataset.pressed = "";

  const bands = reducedMotion() ? [] : bandsOver(host, event.clientX, timing);
  // Next frame: start from the slash, then spread.
  if (bands.length) {
    requestAnimationFrame(() => bands.forEach((part) => (part.band.style.transform = "scaleX(1)")));
  }
  const remove = (part: Band) => {
    if (!part.layer.isConnected) return;
    part.layer.remove();
    part.restore();
  };

  let finished = false;
  const finish = (quick = false) => {
    if (finished) return;
    finished = true;
    removeListeners();
    const elapsed = performance.now() - start;
    const wait = quick ? 0 : Math.max(0, minimum - elapsed);
    // The band outlasts the pressed fill: it stays until the hold is up.
    const bandWait = quick || !bands.length ? wait : Math.max(wait, hold - elapsed);
    setTimeout(() => delete host.dataset.pressed, wait);
    setTimeout(() => {
      for (const part of bands) {
        if (quick) part.band.style.transitionDuration = "var(--dur-fast)";
        part.band.style.opacity = "0";
        // The fade's end, not the spread's (still running after a quick tap).
        part.band.addEventListener(
          "transitionend",
          (e) => e.propertyName === "opacity" && remove(part),
        );
        // Without transitions (0 ms durations, tests) transitionend never fires.
        setTimeout(() => remove(part), amount(host, `--delay-ripple-fade${timing}`) + 50);
      }
    }, bandWait);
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
    bands.forEach(remove);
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
