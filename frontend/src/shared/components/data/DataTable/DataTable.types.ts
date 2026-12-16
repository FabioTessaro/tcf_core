import type { TextOverrides } from "@shared/i18n";
import type { IconName } from "@/icon-names";
import type { RouteLocationRaw } from "vue-router";

import type { SelectOption } from "../../forms/OptionList";
import type { MenuItem } from "../../overlays/Menu";
import type { DataViewSort } from "../DataView/DataView.types";
import type { StatusRule, StatusTone } from "../StatusIndicator/StatusIndicator.types";

/**
 * What a column holds (10.01.2): it sets the alignment, the face and the
 * filter. Text and ids left (ids mono), numbers right (mono, tabular),
 * yes/no centred, a status indicator, a 20 avatar with the name; custom is
 * drawn by the `cell-<key>` slot.
 */
export type ColumnType =
  "text" | "id" | "number" | "date" | "boolean" | "status" | "avatar" | "custom";

/** How a column is filtered (10.01.5); default from its type. */
export type FilterType = "text" | "number" | "date" | "values";

export type FilterOperator =
  | "contains"
  | "notContains"
  | "startsWith"
  | "endsWith"
  | "equals"
  | "notEquals"
  | "lt"
  | "gt"
  | "between"
  | "before"
  | "after"
  | "lastDays"
  | "empty"
  | "notEmpty";

export interface FilterCondition {
  operator: FilterOperator;
  value?: string | number | null;
  /** The upper end of `between`. */
  to?: string | number | null;
}

/**
 * One column's filter: chosen values (the checklist), or conditions joined
 * with and / or. Both may be set; a row must pass both.
 */
export interface ColumnFilter {
  values?: readonly (string | number | boolean)[];
  conditions?: readonly FilterCondition[];
  join?: "and" | "or";
}

/** Filters by column key. */
export type DataTableFilters = Readonly<Record<string, ColumnFilter>>;

/** A sorted column: its key and direction. */
export type DataTableSort = DataViewSort;

/** Conditional styling (10.01.6): a tone, with an icon or a value beside it. */
export type CellTone = Exclude<StatusTone, "neutral">;

export interface CellStyle {
  /** Colours the cell's text (or the row, from rowStyle). */
  tone?: CellTone;
  /** An icon before the value: colour never comes alone. */
  icon?: IconName;
  /** An in-cell bar, 0–1, drawn with its percentage. */
  bar?: number;
}

/** Totals of a group or a pinned row. */
export type Aggregate = "sum" | "avg" | "min" | "max" | "count";

/** Where a column sits on a phone's card (10.01.9); unset: hidden there. */
export type CardRole = "title" | "id" | "status" | "value";

export interface DataTableColumn<T = Record<string, unknown>> {
  key: string;
  /** The header. */
  label: string;
  /** The value: a field of the row (default the key) or a getter. */
  field?: string | ((row: T) => unknown);
  type?: ColumnType;
  /** "kg": after the label, and in the header's accessible name. */
  unit?: string;
  /** Numbers: digits after the decimal mark (fixed). */
  decimals?: number;
  /** The text shown; the value stays what sorts and filters. */
  format?: (value: unknown, row: T) => string;
  align?: "start" | "center" | "end";
  /** Width in px (resizable columns change it); default automatic. */
  width?: number;
  /** At least this many px (default 64). */
  minWidth?: number;
  sortable?: boolean;
  /** A filter: true for the type's own, or the kind. */
  filter?: boolean | FilterType;
  /** Values filter: the choices (default the values found, with counts). */
  filterOptions?: readonly SelectOption[];
  /** Can be grouped by (offered in its header menu). */
  groupable?: boolean;
  /** Stays first, cannot be hidden or moved (the key column). */
  locked?: boolean;
  /** Hidden until chosen in the column chooser. */
  hidden?: boolean;
  /** Frozen while the rest scrolls: up to 2 at the start, 1 at the end. */
  frozen?: "start" | "end";
  /** Status columns: the rules giving each value its label and tone. */
  statusRules?: readonly StatusRule[];
  /** Conditional styling of a cell. */
  style?: (value: unknown, row: T) => CellStyle | undefined;
  /** Group rows and the totals row: Σ of this column. */
  aggregate?: Aggregate;
  /** Edited in place (with the table's editMode). */
  editable?: boolean | ((row: T) => boolean);
  /** Edited values: the message when invalid (keeps the editor open). */
  validate?: (value: unknown, row: T) => string | undefined;
  /** Editing a values column: the choices. */
  options?: readonly SelectOption[];
  /** On a phone's card. */
  card?: CardRole;
}

export interface DataTableRecord {
  key: string | number;
}

export type DataTableKey = DataTableRecord["key"];

/** What a lazy table asks its owner for (emitted as `query`). */
export interface DataTableQuery {
  page: number;
  rows: number;
  /** Index of the page's first row. */
  first: number;
  sort: readonly DataTableSort[];
  filters: DataTableFilters;
  /** Load more on phones: append the page to the rows already there. */
  append: boolean;
}

/** Columns as the user arranged them, remembered per table (10.01.4). */
export interface ColumnLayout {
  order: string[];
  widths: Record<string, number>;
  hidden: string[];
}

/** Cards instead of rows (10.01.9). */
export type CardsMode = "auto" | "phone" | "always" | "never";

export type Density = "compact" | "default" | "comfortable";

export type Lines = "rows" | "grid" | "none" | "stripes";

export type SelectionMode = "none" | "single" | "multiple";

/**
 * What the data table and the tree table share (the table engine): every
 * option but grouping and cards (the data table's) or nesting (the tree's).
 */
export interface TableBaseProps<T extends DataTableRecord> {
  /** Client mode: every record. Lazy: the rows the owner loaded. */
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  /** Names the table ("Parts"): its caption, and "Loading parts". */
  label: string;
  /** Records there are; default rows.length (client), required when lazy. */
  total?: number;
  /** The owner sorts, filters and pages: the table emits `query`. */
  lazy?: boolean;
  /** Skeleton rows when there are none yet, otherwise the overlay. */
  loading?: boolean;
  /** v-model:sort; several with Shift-click (multiSort). */
  sort?: readonly DataTableSort[];
  multiSort?: boolean;
  /** v-model:filters. */
  filters?: DataTableFilters;
  /** A row of filter inputs under the header (text and values columns). */
  filterRow?: boolean;
  /**
   * The filter row's value pickers show the chosen values as chips; off by
   * default, where they show as text ("Released", "2 selected"): the chips
   * above the table already list every active filter.
   */
  filterRowChips?: boolean;
  /** Paginator (default), Load more, or every row. Phones and cards: Load more. */
  paging?: "paginator" | "load-more" | "none";
  /** Rows per page (v-model:rowsPerPage; default 20). */
  rowsPerPage?: number;
  rowsOptions?: readonly number[];
  /** v-model:page (1-based). */
  page?: number;
  /** Rows: none (default), single (radio, row click) or multiple (checkboxes). */
  selectionMode?: SelectionMode;
  /** v-model:selection: the selected rows' keys. */
  selection?: readonly DataTableKey[];
  /** Cells can be selected in ranges and copied (makes it a grid). */
  cellSelection?: boolean;
  density?: Density;
  lines?: Lines;
  /** Rows open to a detail (the detail slot). */
  expandable?: boolean;
  /** v-model:expanded: the open rows' keys. */
  expanded?: readonly DataTableKey[];
  /** Conditional styling of whole rows (10.01.6): a tinted row. */
  rowTone?: (row: T) => CellTone | undefined;
  /** Rows kept on top while the rest scrolls (a totals row). */
  pinnedRows?: readonly T[];
  /** Edit in place: one cell, or a whole row (makes it a grid). */
  editMode?: "cell" | "row";
  /** Why a row is locked (read-only, muted), or nothing. */
  locked?: (row: T) => string | undefined;
  /** Who may unlock a locked row: the lock becomes a button. */
  canUnlock?: (row: T) => boolean;
  /** The row's actions: the first two with icons on the row, the rest under "more". */
  rowActions?: (row: T) => readonly MenuItem[];
  /** Right-click and Shift + F10 open the row's actions. */
  contextMenu?: boolean;
  /** Where the row (and its card) leads: the title column becomes the link. */
  rowLink?: (row: T) => RouteLocationRaw | string | undefined;
  /** The column chooser in the toolbar. */
  columnChooser?: boolean;
  /** Columns can be resized and moved by dragging. */
  resizable?: boolean;
  reorderable?: boolean;
  /** Remember the column layout and sort on the account under this key: `<app>.<feature>.<name>` (FE-SDK-004). */
  persistKey?: string;
  /** Scroll inside the table (header and pinned rows stick): a CSS height. */
  scrollHeight?: string;
  /** Draw only the rows on screen (with scrollHeight, without paging). */
  virtual?: boolean;
  /** The empty state's title (default "No parts", or "No matches" while filtered). */
  emptyTitle?: string;
  emptyIcon?: IconName;
  /** A Refresh button in the toolbar, and pull to refresh on cards (touch): emits `refresh`. */
  refreshable?: boolean;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "avatar…": "…" }. */
  texts?: TextOverrides<
    | "avatar"
    | "badge"
    | "button"
    | "cancel"
    | "chip"
    | "close"
    | "dataTable"
    | "dialog"
    | "form"
    | "keys"
    | "loading"
    | "menu"
    | "paginator"
    | "selection"
    | "severity"
    | "tree"
    | "treeTable"
    | "virtualScroller"
  >;
}

export interface DataTableProps<T extends DataTableRecord> extends TableBaseProps<T> {
  /** v-model:groupBy: a column key. */
  groupBy?: string;
  /** Cards: on phones or when the table is narrow (auto), phones only, always, never. */
  cards?: CardsMode;
  /** auto: cards below this width in px (default 600). */
  cardsBelow?: number;
}
