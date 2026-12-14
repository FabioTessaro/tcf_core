// The phone's back gesture closes the open layer (08.01, 08.04, 08.05,
// 06.08.2): opening a dialog, drawer or sheet on a phone adds a history
// entry; back removes it and closes the layer instead of leaving the page.
// Closing the layer any other way takes its entry off again. The entry keeps
// the router's state fields (it copies history.state), so the router sees
// the same location. Nested layers each add their own entry: back closes the
// top one only. A layer that stays open after back (a dialog asking to
// discard changes) adds its entry again.
import { computed, getCurrentScope, nextTick, onScopeDispose, watch, type Ref } from "vue";

import { usePhone } from "./useDevice";

let counter = 0;

export interface BackCloseOptions {
  /** When it applies (default: on phones). */
  enabled?: Ref<boolean>;
}

const layerOfState = (): unknown =>
  (history.state as { tcfLayer?: unknown } | null)?.tcfLayer ?? undefined;

export function useBackClose(
  open: Ref<boolean>,
  close: () => void,
  options: BackCloseOptions = {},
): void {
  if (typeof window === "undefined") return;
  const phone = options.enabled ? undefined : usePhone();
  const enabled = computed(() => (options.enabled ?? phone)?.value ?? false);
  counter += 1;
  const id = `layer-${counter}`;
  let pushed = false;

  function push(): void {
    history.pushState({ ...(history.state as object | null), tcfLayer: id }, "");
    pushed = true;
    window.addEventListener("popstate", onPopstate);
  }

  function onPopstate(): void {
    if (!pushed || layerOfState() === id) return;
    pushed = false;
    window.removeEventListener("popstate", onPopstate);
    close();
    void nextTick(() => {
      if (open.value && enabled.value && !pushed) push();
    });
  }

  function release(): void {
    if (!pushed) return;
    pushed = false;
    window.removeEventListener("popstate", onPopstate);
    if (layerOfState() === id) history.back();
  }

  watch(
    open,
    (value) => {
      if (value && enabled.value && !pushed) push();
      else if (!value) release();
    },
    { immediate: true },
  );

  if (getCurrentScope()) onScopeDispose(release);
}
