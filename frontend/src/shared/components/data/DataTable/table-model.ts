// The data table's records (10.01): values, sorting by several columns,
// filters (values and conditions), grouping with totals, and the copied
// text of a cell range. Pure, so it is tested on its own; the tree table
// (10.09) uses it too.
import { compareValues } from "../DataView/data-view-model";

import type {
  Aggregate,
  ColumnFilter,
  DataTableColumn,
  DataTableFilters,
  DataTableSort,
  FilterCondition,
  FilterType,
} from "./DataTable.types";

type Column<T> = DataTableColumn<T>;

/** A column's value in ROW. */
export function cellValue<T>(row: T, column: Column<T>): unknown {
  const field = column.field ?? column.key;
  if (typeof field === "function") return field(row);
  return row && typeof row === "object" ? Reflect.get(row, field) : undefined;
}

/** The filter a column offers, or none. */
export function filterTypeOf<T>(column: Column<T>): FilterType | undefined {
  if (!column.filter) return undefined;
  if (column.filter !== true) return column.filter;
  switch (column.type) {
    case "number":
      return "number";
    case "date":
      return "date";
    case "status":
    case "boolean":
    case "avatar":
      return "values";
    default:
      return "text";
  }
}

// --- Sorting -----------------------------------------------------------------------------

/**
 * A header click (10.01.4): ascending, then descending, then off. With
 * ADDITIVE (Shift) the column joins the sort or changes in place; without,
 * it becomes the only one.
 */
export function nextSort(
  sorts: readonly DataTableSort[],
  key: string,
  additive: boolean,
): DataTableSort[] {
  const current = sorts.find((sort) => sort.field === key);
  const next: DataTableSort | undefined = !current
    ? { field: key, order: "asc" }
    : current.order === "asc"
      ? { field: key, order: "desc" }
      : undefined;
  if (!additive) return next ? [next] : [];
  if (!current) return next ? [...sorts, next] : [...sorts];
  return next
    ? sorts.map((sort) => (sort.field === key ? next : sort))
    : sorts.filter((sort) => sort.field !== key);
}

/** ROWS by SORTS, the first sort first (stable). */
export function sortRows<T>(
  rows: readonly T[],
  sorts: readonly DataTableSort[],
  columns: readonly Column<T>[],
  locale?: string,
): readonly T[] {
  const keys = sorts
    .map((sort) => ({ sort, column: columns.find((column) => column.key === sort.field) }))
    .filter((entry): entry is { sort: DataTableSort; column: Column<T> } => !!entry.column);
  if (!keys.length) return rows;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      for (const { sort, column } of keys) {
        const order = compareValues(cellValue(a.row, column), cellValue(b.row, column), locale);
        if (order) return sort.order === "desc" ? -order : order;
      }
      return a.index - b.index;
    })
    .map(({ row }) => row);
}

// --- Filtering ---------------------------------------------------------------------------

export function isActive(filter: ColumnFilter | undefined): boolean {
  return !!filter && (!!filter.values?.length || !!filter.conditions?.some(isComplete));
}

/** A condition that can be tested: it has its value(s), or needs none. */
export function isComplete(condition: FilterCondition): boolean {
  if (condition.operator === "empty" || condition.operator === "notEmpty") return true;
  const has = (value: unknown) => value !== undefined && value !== null && value !== "";
  if (condition.operator === "between") return has(condition.value) && has(condition.to);
  return has(condition.value);
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);

/** Days since the epoch of an ISO date or instant (dates compare by day). */
function day(value: unknown): number | undefined {
  if (value instanceof Date) return Math.floor(value.getTime() / 86_400_000);
  if (typeof value !== "string" || !value) return undefined;
  const time = Date.parse(value.length === 10 ? `${value}T00:00:00Z` : value);
  return Number.isNaN(time) ? undefined : Math.floor(time / 86_400_000);
}

/**
 * Does VALUE pass CONDITION, for a column filtered as TYPE. TODAY: an ISO
 * date. LOCALE: the portal's language, whose rules lowercase text ("I" is
 * "ı" in Turkish); the browser's without one.
 */
export function testCondition(
  value: unknown,
  condition: FilterCondition,
  type: FilterType,
  today: string,
  locale?: string,
): boolean {
  const { operator } = condition;
  if (operator === "empty") return isEmpty(value);
  if (operator === "notEmpty") return !isEmpty(value);
  if (isEmpty(value)) return operator === "notContains" || operator === "notEquals";

  if (type === "number") {
    const number = Number(value);
    const target = Number(condition.value);
    switch (operator) {
      case "equals":
        return number === target;
      case "notEquals":
        return number !== target;
      case "lt":
        return number < target;
      case "gt":
        return number > target;
      case "between":
        return number >= target && number <= Number(condition.to);
      default:
        return false;
    }
  }

  if (type === "date") {
    const at = day(value);
    if (at === undefined) return false;
    switch (operator) {
      case "equals":
        return at === day(condition.value);
      case "before":
        return at < (day(condition.value) ?? Number.NEGATIVE_INFINITY);
      case "after":
        return at > (day(condition.value) ?? Number.POSITIVE_INFINITY);
      case "between":
        return at >= (day(condition.value) ?? 0) && at <= (day(condition.to) ?? 0);
      case "lastDays": {
        const now = day(today) ?? 0;
        return at <= now && at > now - Number(condition.value);
      }
      default:
        return false;
    }
  }

  const text = String(value).toLocaleLowerCase(locale);
  const target = String(condition.value ?? "").toLocaleLowerCase(locale);
  switch (operator) {
    case "contains":
      return text.includes(target);
    case "notContains":
      return !text.includes(target);
    case "startsWith":
      return text.startsWith(target);
    case "endsWith":
      return text.endsWith(target);
    case "equals":
      return text === target;
    case "notEquals":
      return text !== target;
    default:
      return false;
  }
}

/** Does VALUE pass FILTER (text in LOCALE's rules). */
export function testFilter(
  value: unknown,
  filter: ColumnFilter,
  type: FilterType,
  today: string,
  locale?: string,
): boolean {
  if (filter.values?.length && !filter.values.some((choice) => String(choice) === String(value))) {
    return false;
  }
  const conditions = filter.conditions?.filter(isComplete) ?? [];
  if (!conditions.length) return true;
  const pass = (condition: FilterCondition) => testCondition(value, condition, type, today, locale);
  return filter.join === "or" ? conditions.some(pass) : conditions.every(pass);
}

/**
 * ROWS passing every active filter. EXCEPT: a column whose filter is skipped
 * (its own counts). LOCALE: the portal's language, for text.
 */
export function filterRows<T>(
  rows: readonly T[],
  filters: DataTableFilters,
  columns: readonly Column<T>[],
  today: string,
  except?: string,
  locale?: string,
): readonly T[] {
  const active = columns
    .filter((column) => column.key !== except && isActive(filters[column.key]))
    .map((column) => ({
      column,
      filter: filters[column.key] as ColumnFilter,
      type: filterTypeOf(column) ?? "text",
    }));
  if (!active.length) return rows;
  return rows.filter((row) =>
    active.every(({ column, filter, type }) =>
      testFilter(cellValue(row, column), filter, type, today, locale),
    ),
  );
}

export interface ValueCount {
  value: string | number | boolean;
  count: number;
}

/** The values of COLUMN in ROWS with how many rows have each, in first-seen order. */
export function valueCounts<T>(rows: readonly T[], column: Column<T>): ValueCount[] {
  const counts = new Map<string, ValueCount>();
  for (const row of rows) {
    const value = cellValue(row, column);
    if (isEmpty(value)) continue;
    const key = String(value);
    const entry = counts.get(key);
    if (entry) entry.count += 1;
    else counts.set(key, { value: value as ValueCount["value"], count: 1 });
  }
  return [...counts.values()];
}

// --- Grouping and totals -----------------------------------------------------------------

/** AGGREGATE of COLUMN over ROWS (numbers only; count counts rows). */
export function aggregate<T>(rows: readonly T[], column: Column<T>, kind: Aggregate): number {
  if (kind === "count") return rows.length;
  const values = rows.map((row) => Number(cellValue(row, column))).filter(Number.isFinite);
  if (!values.length) return 0;
  switch (kind) {
    case "sum":
      return values.reduce((total, value) => total + value, 0);
    case "avg":
      return values.reduce((total, value) => total + value, 0) / values.length;
    case "min":
      return Math.min(...values);
    case "max":
      return Math.max(...values);
  }
}

export interface RowGroup<T> {
  /** The grouped column's value. */
  value: unknown;
  /** Stable identity (the value as text). */
  key: string;
  rows: readonly T[];
  /** Totals by column key, for the columns with an aggregate. */
  totals: Record<string, number>;
}

/** ROWS grouped by COLUMN's value, in first-seen order, with the columns' totals. */
export function groupRows<T>(
  rows: readonly T[],
  column: Column<T>,
  columns: readonly Column<T>[],
): RowGroup<T>[] {
  const groups = new Map<string, { value: unknown; rows: T[] }>();
  for (const row of rows) {
    const value = cellValue(row, column);
    const key = String(value ?? "");
    const group = groups.get(key);
    if (group) group.rows.push(row);
    else groups.set(key, { value, rows: [row] });
  }
  return [...groups.entries()].map(([key, group]) => ({
    key,
    value: group.value,
    rows: group.rows,
    totals: Object.fromEntries(
      columns
        .filter((item) => item.aggregate)
        .map((item) => [item.key, aggregate(group.rows, item, item.aggregate as Aggregate)]),
    ),
  }));
}

/** The rows on page PAGE of ROWS_PER_PAGE (every page so far when APPEND). */
export function pageOf<T>(
  rows: readonly T[],
  page: number,
  perPage: number,
  append: boolean,
): readonly T[] {
  return rows.slice(append ? 0 : (page - 1) * perPage, page * perPage);
}

// --- Copy --------------------------------------------------------------------------------

/** Cells as copied text: tabs between cells, a line per row; tabs and newlines in cells become spaces. */
export function toTsv(cells: readonly (readonly string[])[]): string {
  return cells
    .map((row) => row.map((cell) => cell.replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}
