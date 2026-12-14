// Where a scrolling region stands (06.06, 06.09.2): scrolled away from its
// start (the top fade and rule appear), more beyond its end (the bottom or
// right fade, the arrow), and a page-wise scroll for arrow buttons (200,
// smooth unless reduced motion). Kept current on scroll and resize.
import { getCurrentScope, onScopeDispose, readonly, ref, watch, type Ref } from "vue";

import { useReducedMotion } from "./useReducedMotion";

export type ScrollAxis = "vertical" | "horizontal";

export interface ScrollEdges {
  /** Scrolled away from the start. */
  atStart: Readonly<Ref<boolean>>;
  /** Reached the end (or nothing to scroll). */
  atEnd: Readonly<Ref<boolean>>;
  /** The content is larger than the region. */
  overflows: Readonly<Ref<boolean>>;
  measure: () => void;
  /** Scroll one page (90 % of the region) forwards (1) or back (−1). */
  page: (direction: 1 | -1) => void;
}

export function useScrollEdges(
  element: Ref<HTMLElement | null | undefined>,
  axis: ScrollAxis | (() => ScrollAxis) = "vertical",
): ScrollEdges {
  const atStart = ref(true);
  const atEnd = ref(true);
  const overflows = ref(false);
  const reduced = useReducedMotion();
  const along = () => (typeof axis === "function" ? axis() : axis);

  function measure(): void {
    const node = element.value;
    if (!node) return;
    const horizontal = along() === "horizontal";
    // Right-to-left rows scroll to negative offsets.
    const position = Math.abs(horizontal ? node.scrollLeft : node.scrollTop);
    const size = horizontal ? node.clientWidth : node.clientHeight;
    const content = horizontal ? node.scrollWidth : node.scrollHeight;
    overflows.value = content > size + 1;
    atStart.value = position <= 1;
    atEnd.value = position + size >= content - 1;
  }

  function page(direction: 1 | -1): void {
    const node = element.value;
    if (!node) return;
    const horizontal = along() === "horizontal";
    const distance = (horizontal ? node.clientWidth : node.clientHeight) * 0.9 * direction;
    node.scrollBy({
      [horizontal ? "left" : "top"]: distance,
      behavior: reduced.value ? "auto" : "smooth",
    });
  }

  let observer: ResizeObserver | undefined;
  let mutations: MutationObserver | undefined;
  watch(
    element,
    (node, previous) => {
      previous?.removeEventListener("scroll", measure);
      observer?.disconnect();
      mutations?.disconnect();
      if (!node) return;
      node.addEventListener("scroll", measure, { passive: true });
      measure();
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(measure);
        observer.observe(node);
      }
      if (typeof MutationObserver !== "undefined") {
        mutations = new MutationObserver(measure);
        mutations.observe(node, { childList: true, subtree: true });
      }
    },
    { immediate: true, flush: "post" },
  );

  if (getCurrentScope())
    onScopeDispose(() => {
      element.value?.removeEventListener("scroll", measure);
      observer?.disconnect();
      mutations?.disconnect();
    });

  return {
    atStart: readonly(atStart),
    atEnd: readonly(atEnd),
    overflows: readonly(overflows),
    measure,
    page,
  };
}
