// The page buttons of the full paginator (10.05.1): a window of WIDTH pages
// around the current one; the first and last pages always show, and a gap
// of more than one page collapses to "…" (a gap of one shows the page).

export type PageItem = number | "gap-start" | "gap-end";

export function pageWindow(page: number, count: number, width = 5): PageItem[] {
  if (count <= 0) return [];
  const size = Math.max(1, Math.min(width, count));
  const start = Math.max(1, Math.min(page - Math.floor(size / 2), count - size + 1));
  const end = Math.min(count, start + size - 1);
  const items: PageItem[] = [];
  if (start > 1) items.push(1);
  if (start === 3) items.push(2);
  else if (start > 3) items.push("gap-start");
  for (let index = start; index <= end; index += 1) items.push(index);
  if (end === count - 2) items.push(count - 1);
  else if (end < count - 2) items.push("gap-end");
  if (end < count) items.push(count);
  return items;
}

/** The page that keeps the first visible row when the rows per page change. */
export function pageKeepingRow(page: number, rows: number, nextRows: number): number {
  return Math.floor(((page - 1) * rows) / nextRows) + 1;
}
