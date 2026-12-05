// F6 between regions (07.07.1): with several bars (a side bar, a second
// tool bar, the main area) F6 moves focus to the next region and Shift+F6
// back, wrapping. A region is any element with data-f6-region, in document
// order; focus lands on its current link, else its first focusable, else
// the region itself. One listener while any region is mounted.
import { onBeforeUnmount, onMounted, type Ref } from "vue";

import { tabbables } from "@shared/composables";

let count = 0;

function landing(region: HTMLElement): HTMLElement {
  const current = region.querySelector<HTMLElement>('[aria-current="page"]');
  if (current && current.tabIndex >= 0) return current;
  const first = tabbables(region).at(0);
  if (first) return first;
  if (!region.hasAttribute("tabindex")) region.tabIndex = -1;
  return region;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "F6" || event.ctrlKey || event.altKey || event.metaKey) return;
  const regions = [...document.querySelectorAll<HTMLElement>("[data-f6-region]")].filter(
    (region) => !region.closest("[inert], [hidden]"),
  );
  if (regions.length < 2) return;
  const active = document.activeElement;
  const index = regions.findIndex((region) => region.contains(active));
  const step = event.shiftKey ? -1 : 1;
  const next =
    index === -1
      ? event.shiftKey
        ? regions.at(-1)
        : regions.at(0)
      : regions.at((index + step + regions.length) % regions.length);
  if (!next) return;
  event.preventDefault();
  landing(next).focus();
}

/** Makes ELEMENT an F6 region while the calling component is mounted. */
export function useF6Region(element: Ref<HTMLElement | null | undefined>): void {
  onMounted(() => {
    element.value?.setAttribute("data-f6-region", "");
    if (count === 0) window.addEventListener("keydown", onKeydown);
    count += 1;
  });
  onBeforeUnmount(() => {
    count -= 1;
    if (count === 0) window.removeEventListener("keydown", onKeydown);
  });
}
