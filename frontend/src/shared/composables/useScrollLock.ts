// While a modal layer is open the page under it does not scroll (08.01,
// 08.04, 08.05). Counted, so nested layers release only when the last closes.
// The page's scrollbar gutter is kept (scrollbar-gutter in the base styles),
// so the layout does not shift.
import { getCurrentScope, onScopeDispose } from "vue";

let locks = 0;

function apply(): void {
  document.documentElement.toggleAttribute("data-scroll-locked", locks > 0);
}

export function useScrollLock(): { lock: () => void; unlock: () => void } {
  let held = false;
  function lock(): void {
    if (held) return;
    held = true;
    locks += 1;
    apply();
  }
  function unlock(): void {
    if (!held) return;
    held = false;
    locks -= 1;
    apply();
  }
  if (getCurrentScope()) onScopeDispose(unlock);
  return { lock, unlock };
}
