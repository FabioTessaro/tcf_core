// v-reveal (03.01, animate on scroll): a block fades in, and may rise 8 px
// (v-reveal="{ rise: true }"), the first time 15 % of it scrolls into view.
// For overview and dashboard blocks only, never data or forms. Blocks in view
// when the page opens show at once; blocks entering together are staggered
// by --delay-stagger, six at most; a block that receives focus shows at once;
// with reduced motion nothing animates. Only opacity (and translate) change:
// the content is in the page from the start, so screen readers read it.
import type { Directive } from "vue";

export interface RevealOptions {
  /** Rise by --distance-m while fading in. */
  rise?: boolean;
}

const threshold = 0.15;
const maxStagger = 6;

interface State {
  rise: boolean;
  seen: boolean;
  onFocus: () => void;
}

const states = new WeakMap<HTMLElement, State>();
let observer: IntersectionObserver | undefined;

function show(element: HTMLElement, index: number | null): void {
  const style = element.style;
  if (index === null) {
    style.transition = "none";
  } else {
    const delay = `calc(var(--delay-stagger) * ${Math.min(index, maxStagger - 1)})`;
    style.transition = ["opacity", "translate"]
      .map((property) => `${property} var(--dur-moderate) var(--ease-enter) ${delay}`)
      .join(", ");
  }
  style.opacity = "";
  style.translate = "";
  element.dataset.reveal = "shown";
  release(element);
}

function hide(element: HTMLElement, rise: boolean): void {
  element.style.opacity = "0";
  if (rise) element.style.translate = "0 var(--distance-m)";
  element.dataset.reveal = "hidden";
}

function release(element: HTMLElement): void {
  observer?.unobserve(element);
  const state = states.get(element);
  if (state) element.removeEventListener("focusin", state.onFocus);
  states.delete(element);
}

function onIntersect(entries: IntersectionObserverEntry[]): void {
  let index = 0;
  for (const entry of entries) {
    const element = entry.target as HTMLElement;
    const state = states.get(element);
    if (!state) continue;
    const visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
    if (!state.seen) {
      state.seen = true;
      // In view when the page opens: shown at once.
      if (visible) show(element, null);
      else hide(element, state.rise);
    } else if (visible) {
      show(element, index++);
    }
  }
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
    observer ??= new IntersectionObserver(onIntersect, { threshold });
    const state: State = {
      rise: binding.value?.rise ?? false,
      seen: false,
      onFocus: () => show(element, null),
    };
    states.set(element, state);
    element.addEventListener("focusin", state.onFocus);
    observer.observe(element);
  },
  unmounted(element) {
    release(element);
  },
};

/** Forget the shared observer (tests). */
export function resetReveal(): void {
  observer?.disconnect();
  observer = undefined;
}
