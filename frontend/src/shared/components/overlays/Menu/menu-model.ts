// Helpers over menu rows (07.05): identity, filtering and counting.
import type { MenuItem } from "./Menu.types";

export const itemKey = (item: MenuItem, index: number): string =>
  item.key ?? (item.label ? `${item.label}-${index}` : `${item.kind ?? "item"}-${index}`);

export const kindOf = (item: MenuItem) => item.kind ?? "item";

export const hasSubmenu = (item: MenuItem): boolean =>
  kindOf(item) === "item" && Boolean(item.items?.length);

/** Rows a person can choose, groups and submenus included. */
export function countRows(items: readonly MenuItem[]): number {
  let count = 0;
  for (const item of items) {
    const kind = kindOf(item);
    if (kind === "group") count += countRows(item.items ?? []);
    else if (kind !== "separator") count += 1;
  }
  return count;
}

/**
 * The rows whose label contains QUERY (case and accents ignored); groups
 * keep their matching rows, submenus open into their matches; separators
 * go. Expandable groups with matches show open.
 */
export function filterItems(items: readonly MenuItem[], query: string): MenuItem[] {
  const needle = normalise(query.trim());
  if (!needle) return [...items];
  const result: MenuItem[] = [];
  for (const item of items) {
    const kind = kindOf(item);
    if (kind === "separator") continue;
    const own = normalise(item.label ?? "").includes(needle);
    if (kind === "group" || hasSubmenu(item)) {
      const inner = filterItems(item.items ?? [], query);
      if (own) result.push(kind === "group" ? { ...item, open: true } : item);
      else if (inner.length && kind === "group") result.push({ ...item, items: inner, open: true });
      else if (inner.length) result.push(...inner);
    } else if (own) result.push(item);
  }
  return result;
}

function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
