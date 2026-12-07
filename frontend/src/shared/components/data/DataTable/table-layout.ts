// The columns as the user arranged them (10.01.4): order, widths and hidden
// columns, remembered per table. Locked columns stay first and shown. Pure,
// so it is tested on its own.
import type { DataTableColumn, ColumnLayout } from "./DataTable.types";

type Column<T> = DataTableColumn<T>;

/** The smallest column (64 px). */
export const MIN_WIDTH = 64;

/** The layout the columns ask for themselves. */
export function defaultLayout<T>(columns: readonly Column<T>[]): ColumnLayout {
  return {
    order: columns.map((column) => column.key),
    widths: {},
    hidden: columns.filter((column) => column.hidden && !column.locked).map((column) => column.key),
  };
}

/** A stored layout is usable: the right shape (unknown keys are dropped later). */
export function isLayout(value: unknown): value is ColumnLayout {
  if (!value || typeof value !== "object") return false;
  const order: unknown = Reflect.get(value, "order");
  const hidden: unknown = Reflect.get(value, "hidden");
  const widths: unknown = Reflect.get(value, "widths");
  return (
    Array.isArray(order) &&
    order.every((key) => typeof key === "string") &&
    Array.isArray(hidden) &&
    !!widths &&
    typeof widths === "object"
  );
}

/**
 * COLUMNS in LAYOUT's order (new columns at their own place, locked ones
 * first), each with its width; and which are shown.
 */
export function arrange<T>(
  columns: readonly Column<T>[],
  layout: ColumnLayout,
): { all: Column<T>[]; shown: Column<T>[] } {
  const rank = new Map(layout.order.map((key, index) => [key, index]));
  const all = columns
    .map((column, index) => ({ column, index, at: rank.get(column.key) ?? index - 0.5 }))
    .sort(
      (a, b) =>
        Number(!!b.column.locked) - Number(!!a.column.locked) || a.at - b.at || a.index - b.index,
    )
    .map(({ column }) => {
      const width = layout.widths[column.key];
      return width ? { ...column, width } : column;
    });
  const hidden = new Set(layout.hidden);
  return { all, shown: all.filter((column) => column.locked || !hidden.has(column.key)) };
}

/** LAYOUT with KEY moved before or after TARGET (locked columns do not move). */
export function moveColumn(
  layout: ColumnLayout,
  columns: readonly Column<unknown>[],
  key: string,
  target: string,
  position: "before" | "after",
): ColumnLayout {
  const locked = new Set(columns.filter((column) => column.locked).map((column) => column.key));
  if (locked.has(key) || key === target) return layout;
  const order = layout.order.filter((item) => item !== key);
  let at = order.indexOf(target);
  if (at < 0) return layout;
  if (position === "after") at += 1;
  // Never before a locked column.
  const firstFree = order.findIndex((item) => !locked.has(item));
  order.splice(Math.max(at, firstFree < 0 ? order.length : firstFree), 0, key);
  return { ...layout, order };
}

/** LAYOUT with KEY moved one place left or right among the movable columns. */
export function stepColumn(
  layout: ColumnLayout,
  columns: readonly Column<unknown>[],
  key: string,
  direction: -1 | 1,
): ColumnLayout {
  const visible = arrange(columns, layout).shown.filter((column) => !column.locked);
  const index = visible.findIndex((column) => column.key === key);
  const neighbour = visible[index + direction];
  if (index < 0 || !neighbour) return layout;
  return moveColumn(layout, columns, key, neighbour.key, direction > 0 ? "after" : "before");
}

/** LAYOUT with KEY WIDTH px wide (at least its minimum). */
export function resizeColumn(
  layout: ColumnLayout,
  column: Column<unknown>,
  width: number,
): ColumnLayout {
  const value = Math.round(Math.max(column.minWidth ?? MIN_WIDTH, width));
  return { ...layout, widths: { ...layout.widths, [column.key]: value } };
}

export function toggleColumn(layout: ColumnLayout, key: string, shown: boolean): ColumnLayout {
  const hidden = layout.hidden.filter((item) => item !== key);
  return { ...layout, hidden: shown ? hidden : [...hidden, key] };
}
