// Drag to reorder or move (10.03, 10.06, 10.08; the data and tree tables'
// columns and rows): pointer-based, so mouse, pen and touch behave alike
// (HTML drag and drop has no touch). A press on a handle starts the drag
// once the pointer moves 4 px (at once on touch, where the handle takes
// touch-action: none); the item under the pointer and the half of it the
// pointer is in give the drop target, shown by the component as an accent
// line (before, after) or an outline (inside). Near the scroller's edge the
// list scrolls; Escape cancels. Keyboard movement is the component's own
// (Ctrl + arrows, move buttons): this only serves pointers.
//
// Items carry data-drag-key (their key as a string); an empty region that
// takes drops carries data-drop-zone (the drop lands at its end).
import { getCurrentScope, onScopeDispose, ref, shallowRef, type Ref } from "vue";

/** Where a dragged item lands: before or after an item, or inside it (a folder). */
export type DropPosition = "before" | "after" | "inside";

export interface DropTarget {
  /** The item under the pointer, or undefined for an empty zone. */
  key: string | undefined;
  /** The zone (data-drop-zone of the nearest ancestor), "" when none. */
  zone: string;
  position: DropPosition;
}

export interface DragSortOptions<S> {
  /** Where items may be dropped: the drop zones (lists) taking part. */
  zones: () => readonly (HTMLElement | null | undefined)[];
  /** The positions an item accepts from SOURCE (default before and after). */
  positions?: (key: string, zone: string, source: S) => readonly DropPosition[];
  /** Reject a target (a node into itself). */
  accept?: (target: DropTarget, source: S) => boolean;
  onDrop: (target: DropTarget, source: S) => void;
  /** The movement axis that splits an item (default y; x for column headers). */
  axis?: "x" | "y";
}

export interface DragSort<S> {
  /** What is being dragged, undefined while idle. */
  source: Readonly<Ref<S | undefined>>;
  target: Readonly<Ref<DropTarget | undefined>>;
  /** The pointer, for a ghost that follows it (viewport px). */
  point: Readonly<Ref<{ x: number; y: number }>>;
  /** Bind on a handle's pointerdown with the item's source. */
  start: (event: PointerEvent, source: S) => void;
  cancel: () => void;
}

const threshold = 4;
const edge = 32;
const scrollStep = 12;

function scrollerOf(element: HTMLElement | null): HTMLElement | undefined {
  for (let node = element; node; node = node.parentElement) {
    const { overflowY, overflowX } = getComputedStyle(node);
    if (/(auto|scroll)/.test(overflowY + overflowX)) return node;
  }
  return undefined;
}

export function useDragSort<S>(options: DragSortOptions<S>): DragSort<S> {
  const source = shallowRef<S>();
  const target = ref<DropTarget>();
  const point = ref({ x: 0, y: 0 });
  let pending: { source: S; x: number; y: number; id: number } | undefined;
  let frame = 0;

  function hit(x: number, y: number): DropTarget | undefined {
    const zones = options.zones().filter(Boolean) as HTMLElement[];
    const under = document.elementFromPoint(x, y) as HTMLElement | null;
    const zoneElement = under?.closest<HTMLElement>("[data-drop-zone]");
    if (!zoneElement || !zones.includes(zoneElement)) return undefined;
    const zone = zoneElement.dataset.dropZone ?? "";
    const item = under?.closest<HTMLElement>("[data-drag-key]");
    if (!item || !zoneElement.contains(item)) return { key: undefined, zone, position: "inside" };
    const key = item.dataset.dragKey ?? "";
    const allowed = options.positions?.(key, zone, source.value as S) ?? ["before", "after"];
    const rect = item.getBoundingClientRect();
    const horizontal = options.axis === "x";
    const size = horizontal ? rect.width : rect.height;
    const at = size ? (horizontal ? x - rect.left : y - rect.top) / size : 0.5;
    let position: DropPosition;
    if (allowed.includes("inside") && (allowed.length === 1 || (at > 0.25 && at < 0.75))) {
      position = "inside";
    } else if (allowed.includes("before") && at < 0.5) {
      position = "before";
    } else if (allowed.includes("after")) {
      position = "after";
    } else {
      position = allowed[0] ?? "after";
    }
    return { key, zone, position };
  }

  function autoscroll(): void {
    cancelAnimationFrame(frame);
    if (source.value === undefined) return;
    const under = document.elementFromPoint(point.value.x, point.value.y) as HTMLElement | null;
    const scroller = scrollerOf(under);
    if (scroller) {
      const rect = scroller.getBoundingClientRect();
      if (point.value.y < rect.top + edge) scroller.scrollTop -= scrollStep;
      else if (point.value.y > rect.bottom - edge) scroller.scrollTop += scrollStep;
      if (point.value.x < rect.left + edge) scroller.scrollLeft -= scrollStep;
      else if (point.value.x > rect.right - edge) scroller.scrollLeft += scrollStep;
    }
    frame = requestAnimationFrame(autoscroll);
  }

  function begin(value: S): void {
    source.value = value;
    document.documentElement.dataset.dragging = "";
    // A text selection started by the press would follow the pointer.
    window.getSelection()?.removeAllRanges();
    frame = requestAnimationFrame(autoscroll);
  }

  function onMove(event: PointerEvent): void {
    if (!pending || event.pointerId !== pending.id) return;
    point.value = { x: event.clientX, y: event.clientY };
    if (source.value === undefined) {
      if (Math.hypot(event.clientX - pending.x, event.clientY - pending.y) < threshold) return;
      begin(pending.source);
    }
    event.preventDefault();
    const next = hit(event.clientX, event.clientY);
    target.value = next && (options.accept?.(next, source.value as S) ?? true) ? next : undefined;
  }

  function cleanup(): void {
    pending = undefined;
    source.value = undefined;
    target.value = undefined;
    cancelAnimationFrame(frame);
    delete document.documentElement.dataset.dragging;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", onKey, true);
  }

  function onUp(event: PointerEvent): void {
    if (!pending || event.pointerId !== pending.id) return;
    const dragged = source.value;
    const landing = target.value;
    cleanup();
    if (dragged !== undefined && landing) options.onDrop(landing, dragged);
  }

  function onKey(event: KeyboardEvent): void {
    if (event.key !== "Escape" || source.value === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    cancel();
  }

  function cancel(): void {
    cleanup();
  }

  function start(event: PointerEvent, value: S): void {
    if (event.button > 0 || pending) return;
    pending = { source: value, x: event.clientX, y: event.clientY, id: event.pointerId };
    point.value = { x: event.clientX, y: event.clientY };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", onKey, true);
    // Touch: the handle is the drag, no movement needed to tell it from a scroll.
    if (event.pointerType === "touch") begin(value);
  }

  if (getCurrentScope()) onScopeDispose(cleanup);

  return { source, target, point, start, cancel };
}
