// The data view's client mode (10.02): sorting and paging records it was
// given whole. Pure, so it is tested on its own.
import type { DataViewPaging, DataViewSort } from "./DataView.types";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Two values compared as numbers, dates or text; empty values last. */
export function compareValues(a: unknown, b: unknown): number {
  const emptyA = a === undefined || a === null || a === "";
  const emptyB = b === undefined || b === null || b === "";
  if (emptyA || emptyB) return Number(emptyA) - Number(emptyB);
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
}

function fieldOf(record: unknown, field: string): unknown {
  return record && typeof record === "object" ? Reflect.get(record, field) : undefined;
}

/** ITEMS sorted by SORT (stable); a copy, or ITEMS themselves without a sort. */
export function sortItems<T>(
  items: readonly T[],
  sort: DataViewSort | undefined,
  compare?: (a: T, b: T, field: string) => number,
): readonly T[] {
  if (!sort) return items;
  const sign = sort.order === "desc" ? -1 : 1;
  const by =
    compare ?? ((a: T, b: T, field: string) => compareValues(fieldOf(a, field), fieldOf(b, field)));
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => sign * by(a.item, b.item, sort.field) || a.index - b.index)
    .map(({ item }) => item);
}

/**
 * The rows on screen: one page with a paginator, every page so far with Load
 * more and infinite scroll, everything without paging.
 */
export function visibleSlice<T>(
  items: readonly T[],
  paging: DataViewPaging,
  page: number,
  rows: number,
): readonly T[] {
  if (paging === "none") return items;
  if (paging === "paginator") return items.slice((page - 1) * rows, page * rows);
  return items.slice(0, page * rows);
}
