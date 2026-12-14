// Anchored positioning (08.03, 08.06, 08.07) with @floating-ui/dom: places a
// floating element next to its reference, flips to the other side and shifts
// along it to stay in view, and follows scrolling and resizing while open.
// The floating element is position: fixed; this sets its left and top.
import {
  arrow as arrowMiddleware,
  autoUpdate,
  computePosition,
  flip,
  offset as offsetMiddleware,
  shift,
  size,
  type Placement,
} from "@floating-ui/dom";
import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from "vue";

export type { Placement } from "@floating-ui/dom";

export interface FloatingOptions {
  /** Preferred side and alignment (default bottom-start); a getter when it changes. */
  placement?: Placement | (() => Placement);
  /** Distance from the reference in px (a token read by the caller). */
  offset?: () => number;
  /** An arrow element inside the floating one, kept centred on the reference. */
  arrow?: Ref<HTMLElement | null | undefined>;
  /** Space kept from the viewport edges in px. */
  padding?: number;
  /** At least as wide as the reference (popups under buttons). */
  matchWidth?: boolean;
}

export function useFloating(
  reference: Ref<Element | null | undefined>,
  floating: Ref<HTMLElement | null | undefined>,
  open: Ref<boolean>,
  options: FloatingOptions = {},
): { placement: Ref<Placement>; update: () => Promise<void> } {
  const preferred = (): Placement =>
    (typeof options.placement === "function" ? options.placement() : options.placement) ??
    "bottom-start";
  const placement = ref<Placement>(preferred());
  let stop: (() => void) | undefined;

  async function update(): Promise<void> {
    const anchor = reference.value;
    const element = floating.value;
    if (!anchor || !element) return;
    const padding = options.padding ?? 8;
    const middleware = [
      offsetMiddleware(options.offset?.() ?? 0),
      flip({ padding }),
      shift({ padding }),
      size({
        padding,
        apply({ availableHeight, rects }) {
          element.style.maxHeight = `${Math.max(0, availableHeight)}px`;
          if (options.matchWidth) element.style.minWidth = `${rects.reference.width}px`;
        },
      }),
    ];
    if (options.arrow?.value) middleware.push(arrowMiddleware({ element: options.arrow.value }));
    const result = await computePosition(anchor, element, {
      strategy: "fixed",
      placement: preferred(),
      middleware,
    });
    Object.assign(element.style, { left: `${result.x}px`, top: `${result.y}px` });
    placement.value = result.placement;
    const tip = options.arrow?.value;
    const data = result.middlewareData.arrow;
    if (tip && data) {
      Object.assign(tip.style, {
        left: data.x == null ? "" : `${data.x}px`,
        top: data.y == null ? "" : `${data.y}px`,
      });
    }
  }

  function cleanup(): void {
    stop?.();
    stop = undefined;
  }

  watch(
    [open, reference, floating],
    () => {
      cleanup();
      if (open.value && reference.value && floating.value)
        stop = autoUpdate(reference.value, floating.value, () => void update());
    },
    { flush: "post", immediate: true },
  );

  if (getCurrentScope()) onScopeDispose(cleanup);
  return { placement, update };
}
