// Sticky bars of one scroll region (02.12). Offsets add up: each top bar
// starts where the one above ends (bottom bars likewise from the bottom),
// and the region's scroll-padding equals the bars' heights, so a focused
// field is never under a bar (WCAG 2.4.11).

export type Edge = "top" | "bottom";

interface Bar {
  element: HTMLElement;
  edge: Edge;
}

interface Region {
  bars: Set<Bar>;
  observer?: ResizeObserver;
}

const regions = new WeakMap<HTMLElement, Region>();

/** The nearest ancestor of ELEMENT that scrolls vertically, else the document's scroller. */
export function scrollRegion(element: HTMLElement): HTMLElement {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if (overflow === "auto" || overflow === "scroll") return node;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

function inOrder(bars: Bar[]): Bar[] {
  return bars.sort((a, b) =>
    a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
}

/** Set each bar's offset and the region's scroll padding. */
export function layout(region: HTMLElement): void {
  const entry = regions.get(region);
  if (!entry) return;
  const all = [...entry.bars];
  let top = 0;
  for (const bar of inOrder(all.filter((b) => b.edge === "top"))) {
    bar.element.style.setProperty("--sticky-offset", `${top}px`);
    top += bar.element.offsetHeight;
  }
  let bottom = 0;
  for (const bar of inOrder(all.filter((b) => b.edge === "bottom")).reverse()) {
    bar.element.style.setProperty("--sticky-offset", `${bottom}px`);
    bottom += bar.element.offsetHeight;
  }
  region.style.scrollPaddingTop = top ? `${top}px` : "";
  region.style.scrollPaddingBottom = bottom ? `${bottom}px` : "";
}

/** Register ELEMENT as a sticky bar at EDGE of its scroll region; returns the unregister function. */
export function register(element: HTMLElement, edge: Edge): () => void {
  const region = scrollRegion(element);
  let entry = regions.get(region);
  if (!entry) {
    entry = { bars: new Set() };
    if (typeof ResizeObserver !== "undefined")
      entry.observer = new ResizeObserver(() => layout(region));
    regions.set(region, entry);
  }
  const bar: Bar = { element, edge };
  entry.bars.add(bar);
  entry.observer?.observe(element);
  layout(region);
  return () => {
    entry.bars.delete(bar);
    entry.observer?.unobserve(element);
    element.style.removeProperty("--sticky-offset");
    layout(region);
  };
}
