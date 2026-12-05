// One tab stop for a group of controls (06.09, 06.10, 04.01.6, 07.06): the
// toolbar, tab list or button group is reached with Tab once, and the arrow
// keys move between its items (roving tabindex). The item last focused keeps
// the tab stop; Home and End jump; movement wraps unless loop is false.
// Natively disabled and hidden items are skipped; aria-disabled ones stay
// reachable, so their reason can be read.
import { getCurrentScope, onMounted, onScopeDispose, type Ref } from "vue";

export type RovingOrientation = "horizontal" | "vertical" | "both";

export interface RovingFocusOptions {
  /** The items (default [data-roving]); only the container's own are used. */
  selector?: string;
  orientation?: RovingOrientation | (() => RovingOrientation);
  /** Wrap from the last item to the first (default true). */
  loop?: boolean;
  /** Called after an arrow key moved focus (tabs select on focus). */
  onMove?: (item: HTMLElement, index: number) => void;
}

export interface RovingFocus {
  items: () => HTMLElement[];
  /** Handle a key; true when it moved focus. */
  onKeydown: (event: KeyboardEvent) => boolean;
  /** Bind on focusin: the focused item takes the tab stop. */
  onFocusin: (event: FocusEvent) => void;
  /** Give the tab stop to ITEM (or keep the current one) and set the others to -1. */
  sync: (item?: HTMLElement) => void;
  focus: (index: number) => void;
}

export function useRovingFocus(
  container: Ref<HTMLElement | null | undefined>,
  options: RovingFocusOptions = {},
): RovingFocus {
  const selector = options.selector ?? "[data-roving]";
  let current: HTMLElement | undefined;
  let observer: MutationObserver | undefined;

  const orientation = (): RovingOrientation =>
    typeof options.orientation === "function"
      ? options.orientation()
      : (options.orientation ?? "horizontal");

  function items(): HTMLElement[] {
    const root = container.value;
    if (!root) return [];
    return [...root.querySelectorAll<HTMLElement>(selector)].filter(
      (item) => !item.hasAttribute("disabled") && !item.closest("[hidden], [inert]"),
    );
  }

  function sync(item?: HTMLElement): void {
    const all = items();
    if (item && all.includes(item)) current = item;
    if (!current || !all.includes(current)) current = all.find((el) => el.tabIndex === 0) ?? all[0];
    for (const el of all) {
      const value = el === current ? "0" : "-1";
      if (el.getAttribute("tabindex") !== value) el.setAttribute("tabindex", value);
    }
  }

  function focus(index: number): void {
    const target = items().at(index);
    if (!target) return;
    sync(target);
    target.focus();
  }

  function onKeydown(event: KeyboardEvent): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    const all = items();
    const from = all.indexOf(event.target as HTMLElement);
    if (from < 0) return false;
    const mode = orientation();
    const rtl = getComputedStyle(container.value as HTMLElement).direction === "rtl";
    const next = mode !== "vertical" ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    const prev = mode !== "vertical" ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    let to: number;
    const loop = options.loop ?? true;
    const step = (delta: number) => {
      const index = from + delta;
      if (index < 0) return loop ? all.length - 1 : 0;
      if (index >= all.length) return loop ? 0 : all.length - 1;
      return index;
    };
    if (event.key === next || (mode === "both" && event.key === "ArrowDown")) to = step(1);
    else if (event.key === prev || (mode === "both" && event.key === "ArrowUp")) to = step(-1);
    else if (event.key === "Home") to = 0;
    else if (event.key === "End") to = all.length - 1;
    else return false;
    event.preventDefault();
    const target = all.at(to);
    if (!target) return false;
    sync(target);
    target.focus();
    options.onMove?.(target, to);
    return true;
  }

  function onFocusin(event: FocusEvent): void {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(selector);
    if (target && items().includes(target)) sync(target);
  }

  onMounted(() => {
    sync();
    if (typeof MutationObserver === "undefined" || !container.value) return;
    observer = new MutationObserver(() => sync());
    observer.observe(container.value, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "hidden"],
    });
  });

  if (getCurrentScope()) onScopeDispose(() => observer?.disconnect());
  return { items, onKeydown, onFocusin, sync, focus };
}
