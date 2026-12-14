// Zooming and panning an image (11.03.2, 11.02): the gallery's viewer and
// the side-by-side compare, whose two panes share one state so their zoom
// and pan stay in sync. Zoom runs MIN–MAX in STEP (100–400 % in 50); once
// zoomed in, dragging pans, never past the image's edges. Two fingers pinch
// (continuous, about their middle) and pan together. Buttons and keys zoom
// about the middle of the view.
//
// Bind onPointerdown on the view, and the transform on the content, which
// is centred in the view at zoom 1 (transform-origin: centre).
import { computed, onScopeDispose, ref, type ComputedRef, type Ref } from "vue";

export interface ZoomPanOptions {
  /** The element the content is shown in. */
  view: Ref<HTMLElement | null | undefined>;
  /** The content's size at zoom 1, px (default the view's). */
  content?: () => { width: number; height: number } | undefined;
  min?: number;
  max?: number;
  step?: number;
}

export interface ZoomPan {
  zoom: Ref<number>;
  x: Ref<number>;
  y: Ref<number>;
  /** The content's CSS transform. */
  transform: ComputedRef<string>;
  /** A drag or a pinch is under way. */
  panning: Ref<boolean>;
  canZoomIn: ComputedRef<boolean>;
  canZoomOut: ComputedRef<boolean>;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Zoom to LEVEL about a point of the screen (default the view's middle). */
  zoomTo: (level: number, origin?: { x: number; y: number }) => void;
  reset: () => void;
  /** Pointers down on the view (two while pinching). */
  pointers: () => number;
  onPointerdown: (event: PointerEvent) => void;
}

export function useZoomPan(options: ZoomPanOptions): ZoomPan {
  const min = options.min ?? 1;
  const max = options.max ?? 4;
  const step = options.step ?? 0.5;
  const zoom = ref(min);
  const x = ref(0);
  const y = ref(0);
  const panning = ref(false);

  const down = new Map<number, { x: number; y: number }>();
  let last: { x: number; y: number; distance: number } | undefined;

  const clampZoom = (level: number) => Math.min(max, Math.max(min, level));

  function size() {
    const rect = options.view.value?.getBoundingClientRect();
    const view = { width: rect?.width ?? 0, height: rect?.height ?? 0 };
    return { rect, view, content: options.content?.() ?? view };
  }

  /** Keep the content over the view: no empty band once it is larger. */
  function clamp(): void {
    const { view, content } = size();
    const limitX = Math.max(0, (content.width * zoom.value - view.width) / 2);
    const limitY = Math.max(0, (content.height * zoom.value - view.height) / 2);
    x.value = Math.min(limitX, Math.max(-limitX, x.value));
    y.value = Math.min(limitY, Math.max(-limitY, y.value));
  }

  function zoomTo(level: number, origin?: { x: number; y: number }): void {
    const next = clampZoom(level);
    const { rect } = size();
    if (origin && rect) {
      // Keep the point under ORIGIN where it is.
      const px = origin.x - (rect.left + rect.width / 2);
      const py = origin.y - (rect.top + rect.height / 2);
      const ratio = next / zoom.value;
      x.value = px - (px - x.value) * ratio;
      y.value = py - (py - y.value) * ratio;
    } else {
      const ratio = next / zoom.value;
      x.value *= ratio;
      y.value *= ratio;
    }
    zoom.value = next;
    clamp();
  }

  // Buttons and keys step to the next multiple of STEP.
  const zoomIn = () => zoomTo(Math.floor(zoom.value / step + 1e-6) * step + step);
  const zoomOut = () => zoomTo(Math.ceil(zoom.value / step - 1e-6) * step - step);

  function reset(): void {
    zoom.value = min;
    x.value = 0;
    y.value = 0;
  }

  function gesture() {
    const points = [...down.values()];
    const [a, b] = points;
    if (!a) return undefined;
    if (!b) return { x: a.x, y: a.y, distance: 0 };
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }

  function onMove(event: PointerEvent): void {
    if (!down.has(event.pointerId)) return;
    down.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const now = gesture();
    if (!now || !last) return;
    if (down.size >= 2 && last.distance > 0) {
      zoomTo(zoom.value * (now.distance / last.distance), now);
    }
    if (down.size >= 2 || zoom.value > min) {
      x.value += now.x - last.x;
      y.value += now.y - last.y;
      clamp();
      panning.value = true;
    }
    last = now;
  }

  function onUp(event: PointerEvent): void {
    if (!down.delete(event.pointerId)) return;
    last = gesture();
    if (down.size) return;
    panning.value = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  }

  function onPointerdown(event: PointerEvent): void {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    // One pointer only pans once zoomed in; two always pinch.
    if (!down.size && zoom.value <= min && event.pointerType === "mouse") return;
    if (event.pointerType === "mouse") event.preventDefault();
    if (!down.size) {
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    }
    down.set(event.pointerId, { x: event.clientX, y: event.clientY });
    last = gesture();
  }

  onScopeDispose(() => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  });

  return {
    zoom,
    x,
    y,
    transform: computed(() => `translate(${x.value}px, ${y.value}px) scale(${zoom.value})`),
    panning,
    canZoomIn: computed(() => zoom.value < max - 1e-6),
    canZoomOut: computed(() => zoom.value > min + 1e-6),
    zoomIn,
    zoomOut,
    zoomTo,
    reset,
    pointers: () => down.size,
    onPointerdown,
  };
}
