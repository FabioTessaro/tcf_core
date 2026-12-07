// The global context menu (07.03.2): right-click on an empty page area opens
// one menu per app, grouped "This page" then "Anywhere". The app registers
// the Anywhere items once with enablePageMenu; it is OFF until then (the
// portal uses it only in specific apps, docs/adr/0003). Pages add their
// items to "This page" for as long as they are mounted (usePageMenu).
// Target menus (ContextMenu) may append the page group after their own.
import {
  getCurrentScope,
  onScopeDispose,
  shallowReactive,
  toValue,
  watchEffect,
  type MaybeRefOrGetter,
} from "vue";

import type { MenuItem } from "../Menu/Menu.types";

export const pageMenuState = shallowReactive<{
  enabled: boolean;
  anywhere: readonly MenuItem[];
  page: readonly MenuItem[];
}>({ enabled: false, anywhere: [], page: [] });

/** Turn the global menu on with the app's Anywhere items; returns the switch-off. */
export function enablePageMenu(anywhere: readonly MenuItem[]): () => void {
  pageMenuState.enabled = true;
  pageMenuState.anywhere = anywhere;
  return () => {
    pageMenuState.enabled = false;
    pageMenuState.anywhere = [];
  };
}

/** The current page's items, under "This page", while the calling scope lives. */
export function usePageMenu(items: MaybeRefOrGetter<readonly MenuItem[]>): void {
  const stop = watchEffect(() => {
    pageMenuState.page = toValue(items);
  });
  if (getCurrentScope())
    onScopeDispose(() => {
      stop();
      pageMenuState.page = [];
    });
}

/** Back to off and empty (tests). */
export function resetPageMenu(): void {
  pageMenuState.enabled = false;
  pageMenuState.anywhere = [];
  pageMenuState.page = [];
}

/** The page group (This page, then Anywhere) as menu rows, labelled by THIS_PAGE and ANYWHERE. */
export function pageGroups(thisPage: string, anywhere: string): MenuItem[] {
  const groups: MenuItem[] = [];
  if (pageMenuState.page.length)
    groups.push({
      kind: "group",
      key: "page-menu-page",
      label: thisPage,
      items: pageMenuState.page,
    });
  if (pageMenuState.anywhere.length)
    groups.push({
      kind: "group",
      key: "page-menu-anywhere",
      label: anywhere,
      items: pageMenuState.anywhere,
    });
  return groups;
}

/** Where the browser's own menu belongs: text fields, editable content, selected text. */
export function wantsBrowserMenu(event: MouseEvent): boolean {
  if (event.shiftKey) return true;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])"))
    return true;
  const selection = window.getSelection?.();
  return Boolean(selection && !selection.isCollapsed && selection.toString().trim());
}
