// Pull to refresh (10.07.3, 10.01.8): on touch, pulling a scroller down
// while it is at the top past the threshold refreshes it; the pull follows
// the finger with resistance and springs back. Only touch: pointers have
// the Refresh button every refreshable view keeps (10.07.3 accessibility).
// With reduced motion the distance is not drawn, only the spinner.
import { getCurrentScope, onScopeDispose, ref, type Ref } from "vue";

export interface PullToRefreshOptions {
  /** Called on release past the threshold; the spinner shows until it settles. */
  onRefresh: () => unknown;
  /** Distance in px that triggers (default 64). */
  threshold?: number;
  /** Off while false (no handler is bound). */
  enabled?: () => boolean;
}

export interface PullToRefresh {
  /** Drawn distance, px (0 at rest). */
  distance: Ref<number>;
  /** Past the threshold: releasing refreshes. */
  armed: Ref<boolean>;
  refreshing: Ref<boolean>;
  onTouchstart: (event: TouchEvent) => void;
  onTouchmove: (event: TouchEvent) => void;
  onTouchend: () => void;
  /** Refresh now (the header's Refresh button). */
  refresh: () => Promise<void>;
}

export function usePullToRefresh(
  scroller: Ref<HTMLElement | null | undefined>,
  options: PullToRefreshOptions,
): PullToRefresh {
  const distance = ref(0);
  const armed = ref(false);
  const refreshing = ref(false);
  const threshold = options.threshold ?? 64;
  let startY: number | undefined;

  async function refresh(): Promise<void> {
    if (refreshing.value) return;
    refreshing.value = true;
    try {
      await options.onRefresh();
    } finally {
      refreshing.value = false;
    }
  }

  function onTouchstart(event: TouchEvent): void {
    if (options.enabled?.() === false || refreshing.value) return;
    if ((scroller.value?.scrollTop ?? 0) > 0) return;
    startY = event.touches[0]?.clientY;
  }

  function onTouchmove(event: TouchEvent): void {
    if (startY === undefined) return;
    const y = event.touches[0]?.clientY ?? startY;
    const pulled = y - startY;
    if (pulled <= 0) {
      distance.value = 0;
      armed.value = false;
      return;
    }
    // Resistance: half the finger's travel, capped at twice the threshold.
    distance.value = Math.min(threshold * 2, pulled / 2);
    armed.value = distance.value >= threshold;
    if (event.cancelable) event.preventDefault();
  }

  function onTouchend(): void {
    if (startY === undefined) return;
    startY = undefined;
    const fire = armed.value;
    distance.value = 0;
    armed.value = false;
    if (fire) void refresh();
  }

  if (getCurrentScope()) onScopeDispose(() => (startY = undefined));

  return { distance, armed, refreshing, onTouchstart, onTouchmove, onTouchend, refresh };
}
