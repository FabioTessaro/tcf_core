// Items that fold into "More" when a bar runs out of room (06.09.2, 06.10,
// 07.06.2, 04.01.6): how many of the items fit in the container, leaving
// room for the More button when not all do. Items keep their measured
// widths, so the component keeps folded items in the layout but hidden
// (visibility hidden, out of flow) and they can come back as the bar grows.
// Bars stay one line: they never wrap.
import { getCurrentScope, onMounted, onScopeDispose, ref, type Ref } from "vue";

export interface OverflowOptions {
  /** The items, in the order they stay (the last folds first). */
  items: () => HTMLElement[];
  /** Width the More button needs in px. */
  reserve: () => number;
  /** Gap between items in px. */
  gap?: () => number;
  /** Width also taken by elements that never fold, in px. */
  fixed?: () => number;
}

export interface Overflow {
  /** How many items fit; all of them when nothing folds. */
  visible: Ref<number>;
  /** Measure again (the items changed). */
  update: () => void;
}

export function useOverflow(
  container: Ref<HTMLElement | null | undefined>,
  options: OverflowOptions,
): Overflow {
  const visible = ref(Number.POSITIVE_INFINITY);
  let observer: ResizeObserver | undefined;

  function update(): void {
    const root = container.value;
    const items = options.items();
    if (!root) return;
    const available = root.clientWidth - (options.fixed?.() ?? 0);
    const widths = items.map((item) => item.offsetWidth);
    const gap = options.gap?.() ?? 0;
    const total =
      widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, items.length - 1);
    // No layout (jsdom, hidden): keep everything.
    if (!root.clientWidth || total <= available) {
      visible.value = items.length;
      return;
    }
    let used = options.reserve();
    let count = 0;
    for (const width of widths) {
      if (used + width + gap > available) break;
      used += width + gap;
      count += 1;
    }
    visible.value = count;
  }

  onMounted(() => {
    update();
    if (typeof ResizeObserver === "undefined" || !container.value) return;
    observer = new ResizeObserver(() => update());
    observer.observe(container.value);
  });

  if (getCurrentScope()) onScopeDispose(() => observer?.disconnect());
  return { visible, update };
}
