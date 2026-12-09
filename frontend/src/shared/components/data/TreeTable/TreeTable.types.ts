import type { IconName } from "@/icon-names";

import type { CardsMode, DataTableRecord, TableBaseProps } from "../DataTable";

/**
 * A tree table's record: its children nest under it (in `children`, or the
 * table's `childrenField`). `hasChildren: true` without children marks a
 * parent whose children load on opening (the table emits `load-children`).
 */
export interface TreeTableRecord extends DataTableRecord {
  hasChildren?: boolean;
}

/** While filtering: matches with their path (parents muted and open), or matches alone. */
export type TreeFilterMode = "path" | "matches";

/**
 * The tree table (10.09): every data table option (the table engine), with
 * nesting in place of grouping. Paging counts roots.
 */
export interface TreeTableProps<T extends DataTableRecord> extends TableBaseProps<T> {
  /** Where a row's children are (default `children`). */
  childrenField?: string;
  /** v-model:expandedRows: the open parents' keys. */
  expandedRows?: readonly (string | number)[];
  /** Without expandedRows: open at first down to this level (1: roots only, closed). */
  openLevel?: number;
  /** What the paginator counts, the roots ("Assemblies 1–10 of 36"; default the label). */
  rootsLabel?: string;
  /** Expand all, Collapse all and Open to level in the toolbar. */
  expandTools?: boolean;
  /** Multiple selection: a parent selects its rows below; partly selected shows mixed. */
  cascade?: boolean;
  /** v-model:filterMode (default with path). */
  filterMode?: TreeFilterMode;
  /** A totals row under the body: the aggregate columns over every leaf. */
  totalRow?: boolean;
  /**
   * Structure actions (10.09.4): Add child, Indent, Outdent and Delete in the
   * row's actions; Alt + ↑ ↓ moves; Tab and Shift+Tab indent while editing
   * the tree column. The owner applies them (move, add-child, delete).
   */
  structure?: boolean | ((row: T) => boolean);
  /** Rows dragged to move (desktop): onto a row makes it the parent; between keeps the level. */
  draggable?: boolean | ((row: T) => boolean);
  /** The tree column's icon (default: a folder for parents, open or closed); false for none. */
  rowIcon?: false | ((row: T, open: boolean) => IconName | undefined);
  /** Phones: one level at a time (drill, default), or an indented list (inline, for shallow trees). */
  mobile?: "drill" | "inline";
  /** When the phone form shows: on phones or when narrow (auto), phones only, always, never. */
  mobileWhen?: CardsMode;
  /** auto: the phone form below this width in px (default 600). */
  mobileBelow?: number;
}
