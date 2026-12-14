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
  /** At most this many items show, room or not (the rest fold). */
  max?: () => number;
}

export interface Overflow {
  /** How many items fit (up to max); all of them when nothing folds. */
  visible: Ref<number>;
  /**
   * The width the items up to max want, with More when max folds some, in
   * px (undefined before the first measure).
   * A container that sizes to its content binds it as its width (with
   * max-width 100 %): folded items leave the flow, so without it the
   * container would stay as narrow as what is shown and never see the room
   * come back.
   */
  wanted: Ref<number | undefined>;
  /** Measure again (the items changed); new items are observed too. */
  update: () => void;
}

export function useOverflow(
  container: Ref<HTMLElement | null | undefined>,
  options: OverflowOptions,
): Overflow {
  const visible = ref(Number.POSITIVE_INFINITY);
  const wanted = ref<number>();
  let observer: ResizeObserver | undefined;

  function update(): void {
    const root = container.value;
    const items = options.items();
    if (!root) return;
    const cap = Math.max(0, Math.min(items.length, options.max?.() ?? items.length));
    const capped = cap < items.length;
    const available = root.clientWidth - (options.fixed?.() ?? 0);
    // Fractional widths: rounded ones under-count at browser zoom levels
    // and the container, sized to their sum, then folds an item for good.
    const widths = items.slice(0, cap).map((item) => item.getBoundingClientRect().width);
    const gap = options.gap?.() ?? 0;
    const total =
      widths.reduce((sum, width) => sum + width, 0) +
      gap * Math.max(0, cap - 1) +
      (capped ? options.reserve() + (cap > 0 ? gap : 0) : 0);
    if (root.clientWidth) wanted.value = Math.ceil(total + (options.fixed?.() ?? 0));
    // No layout (jsdom, hidden): keep everything up to max.
    // clientWidth is rounded: half a pixel of slack.
    if (!root.clientWidth || total <= available + 0.5) {
      visible.value = cap;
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
    observe();
  });

  // The items too: when they change width (size, fonts, labels) the
  // container, sized to what they wanted before, would not notice.
  function observe(): void {
    if (!observer || !container.value) return;
    observer.disconnect();
    observer.observe(container.value);
    for (const item of options.items()) observer.observe(item);
  }

  if (getCurrentScope()) onScopeDispose(() => observer?.disconnect());
  return {
    visible,
    wanted,
    update: () => {
      observe();
      update();
    },
  };
}
