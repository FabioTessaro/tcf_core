// Whether an element's content overflows it, kept current as either resizes.
// A scrolling region whose content has nothing focusable must itself be
// reachable with the keyboard (WCAG 2.1.1): overlays give their scrolling
// body tabindex 0 while this is true.
import { getCurrentScope, onScopeDispose, readonly, ref, watch, type Ref } from "vue";

export function useScrollable(element: Ref<HTMLElement | null | undefined>): {
  scrollable: Readonly<Ref<boolean>>;
  measure: () => void;
} {
  const scrollable = ref(false);
  const measure = () => {
    const node = element.value;
    scrollable.value = Boolean(node && node.scrollHeight > node.clientHeight + 1);
  };
  let observer: ResizeObserver | undefined;
  watch(
    element,
    (node) => {
      observer?.disconnect();
      observer = undefined;
      if (!node) return;
      measure();
      if (typeof ResizeObserver === "undefined") return;
      observer = new ResizeObserver(measure);
      observer.observe(node);
      for (const child of node.children) observer.observe(child);
    },
    { immediate: true, flush: "post" },
  );
  if (getCurrentScope()) onScopeDispose(() => observer?.disconnect());
  return { scrollable: readonly(scrollable), measure };
}
