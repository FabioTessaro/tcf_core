// v-reveal (03.01, animate on scroll): a block animates in the first time
// part of it scrolls into view. For overview and dashboard blocks only, never
// data or forms. Blocks in view when the page opens show at once; blocks
// entering together are staggered by --delay-stagger, six at most; a block
// that receives focus shows at once; with reduced motion nothing animates.
// Only opacity, translate and scale change: the content is in the page from
// the start, so screen readers read it.
//
// Options (v-reveal="{ … }"):
// - effect: fade (default), rise (up by --distance-m), slide-start /
//   slide-end (in from that side by --distance-l), or scale (from 96 %);
// - start: how much of the block must be in view before it plays, 0–1
//   (default 0.15; 0.5 plays later in the scroll, half the block in view);
// - delay: extra wait in ms before it plays (default 0);
// - duration: a duration token, base · moderate (default) · slow · long;
// - once: false plays it again each time the block comes back into view
//   (it hides once wholly out of view).
import type { Directive } from "vue";

export type RevealEffect = "fade" | "rise" | "slide-start" | "slide-end" | "scale";

export interface RevealOptions {
  effect?: RevealEffect;
  /** Share of the block in view before it plays, 0–1 (default 0.15). */
  start?: number;
  /** Extra delay in ms (default 0). */
  delay?: number;
  duration?: "base" | "moderate" | "slow" | "long";
  /** False: replays each time the block comes back into view (default true). */
  once?: boolean;
  /** Same as effect: "rise" (kept for existing uses). */
  rise?: boolean;
}

const defaultStart = 0.15;
const maxStagger = 6;

interface State {
  effect: RevealEffect;
  start: number;
  delay: number;
  duration: string;
  once: boolean;
  seen: boolean;
  shown: boolean;
  onFocus: () => void;
}

const states = new WeakMap<HTMLElement, State>();
/** One observer per start share: each needs its own thresholds. */
const observers = new Map<number, IntersectionObserver>();

const offsets: Record<RevealEffect, { translate?: string; scale?: string }> = {
  fade: {},
  rise: { translate: "0 var(--distance-m)" },
  "slide-start": { translate: "calc(-1 * var(--distance-l)) 0" },
  "slide-end": { translate: "var(--distance-l) 0" },
  scale: { scale: "0.96" },
};

function isRtl(element: HTMLElement): boolean {
  return getComputedStyle(element).direction === "rtl";
}

function show(element: HTMLElement, state: State, index: number | null): void {
  const style = element.style;
  if (index === null) {
    style.transition = "none";
  } else {
    const stagger = `var(--delay-stagger) * ${Math.min(index, maxStagger - 1)}`;
    const delay = `calc(${stagger} + ${state.delay}ms)`;
    style.transition = ["opacity", "translate", "scale"]
      .map((property) => `${property} var(--dur-${state.duration}) var(--ease-enter) ${delay}`)
      .join(", ");
  }
  style.opacity = "";
  style.translate = "";
  style.scale = "";
  element.dataset.reveal = "shown";
  state.shown = true;
  if (state.once) release(element);
}

function hide(element: HTMLElement, state: State): void {
  const style = element.style;
  style.transition = "none";
  style.opacity = "0";
  const offset = offsets[state.effect];
  let translate = offset.translate;
  // Slides come from the reading side: mirrored right to left.
  if (translate && state.effect.startsWith("slide") && isRtl(element)) {
    translate =
      state.effect === "slide-start" ? "var(--distance-l) 0" : "calc(-1 * var(--distance-l)) 0";
  }
  if (translate) style.translate = translate;
  if (offset.scale) style.scale = offset.scale;
  element.dataset.reveal = "hidden";
  state.shown = false;
}

function release(element: HTMLElement): void {
  const state = states.get(element);
  if (!state) return;
  observers.get(state.start)?.unobserve(element);
  element.removeEventListener("focusin", state.onFocus);
  states.delete(element);
}

function onIntersect(entries: IntersectionObserverEntry[]): void {
  let index = 0;
  for (const entry of entries) {
    const element = entry.target as HTMLElement;
    const state = states.get(element);
    if (!state) continue;
    const visible = entry.isIntersecting && entry.intersectionRatio >= state.start;
    if (!state.seen) {
      state.seen = true;
      // In view when the page opens: shown at once.
      if (visible) show(element, state, null);
      else hide(element, state);
    } else if (visible && !state.shown) {
      show(element, state, index++);
    } else if (!entry.isIntersecting && state.shown && !state.once) {
      // Replaying: wholly out of view, it waits hidden for the next time.
      hide(element, state);
    }
  }
}

function observerFor(start: number): IntersectionObserver {
  let observer = observers.get(start);
  if (!observer) {
    // 0 as well, to learn when a replaying block leaves the view entirely.
    observer = new IntersectionObserver(onIntersect, { threshold: [0, start] });
    observers.set(start, observer);
  }
  return observer;
}

function reducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export const vReveal: Directive<HTMLElement, RevealOptions | undefined> = {
  mounted(element, binding) {
    if (typeof IntersectionObserver === "undefined" || reducedMotion()) return;
    const options = binding.value ?? {};
    const start = Math.min(1, Math.max(0, options.start ?? defaultStart));
    const state: State = {
      effect: options.effect ?? (options.rise ? "rise" : "fade"),
      start,
      delay: Math.max(0, options.delay ?? 0),
      duration: options.duration ?? "moderate",
      once: options.once ?? true,
      seen: false,
      shown: false,
      // Focused: shown at once, and for good.
      onFocus: () => {
        show(element, state, null);
        release(element);
      },
    };
    states.set(element, state);
    element.addEventListener("focusin", state.onFocus);
    observerFor(start).observe(element);
  },
  unmounted(element) {
    release(element);
  },
};

/** Forget the shared observers (tests). */
export function resetReveal(): void {
  for (const observer of observers.values()) observer.disconnect();
  observers.clear();
}
