// What the data table shares with its rows, cells and header cells
// (internal to DataTable). Rows are typed loosely here: the table is
// generic, its parts are not.
import type { ComputedRef, InjectionKey, Ref } from "vue";
import type { RouteLocationRaw } from "vue-router";

import type { IconName } from "@/icon-names";

import type { MenuItem } from "../../overlays/Menu";

import type {
  CellTone,
  DataTableColumn,
  DataTableKey,
  DataTableRecord,
  SelectionMode,
} from "./DataTable.types";
import type { CellPosition } from "./table-keys";

export type Row = DataTableRecord;
export type Column = DataTableColumn<Row>;

export interface TableContext {
  id: string;
  label: string;
  /** The shown columns, in order, with their widths. */
  columns: ComputedRef<Column[]>;
  /** Every column of a row: the utility columns and the shown ones (detail and error rows span it). */
  span: ComputedRef<number>;
  rowTone: (row: Row) => CellTone | undefined;
  /** role=grid: cells are focusable (editing, cell selection). */
  grid: ComputedRef<boolean>;
  selectionMode: () => SelectionMode;
  /** The row's name for labels ("Select INL-0420"). */
  rowName: (row: Row) => string;
  isSelected: (key: DataTableKey) => boolean;
  /** A click on the row (modifiers) or its checkbox / radio. */
  selectRow: (row: Row, how: { toggle?: boolean; range?: boolean; only?: boolean }) => void;
  expandable: () => boolean;
  isExpanded: (key: DataTableKey) => boolean;
  toggleExpand: (row: Row) => void;
  /** Why a row is locked (and not unlocked), or undefined. */
  lockReason: (row: Row) => string | undefined;
  hasLocks: () => boolean;
  isUnlocked: (key: DataTableKey) => boolean;
  canUnlock: (row: Row) => boolean;
  unlock: (row: Row) => void;
  relock: (row: Row) => void;
  actions: (row: Row) => readonly MenuItem[];
  /** Actions that stay under "more" even with an icon (the tree table's structure actions). */
  menuOnly?: (item: MenuItem) => boolean;
  hasActions: () => boolean;
  onAction: (item: MenuItem, row: Row) => void;
  rowLink: (row: Row) => RouteLocationRaw | string | undefined;
  /** The column whose cell carries the row link (the first text column). */
  linkColumn: ComputedRef<string | undefined>;
  // Editing
  editMode: () => "cell" | "row" | undefined;
  editing: Readonly<Ref<{ key: DataTableKey; column?: string } | undefined>>;
  draft: Readonly<Ref<Record<string, unknown>>>;
  errors: Readonly<Ref<Record<string, string>>>;
  canEdit: (row: Row, column: Column) => boolean;
  startEdit: (row: Row, column?: string) => void;
  setDraft: (column: string, value: unknown) => void;
  saveEdit: (move?: "next" | "previous") => void;
  cancelEdit: () => void;
  // Grid focus and cell ranges
  active: Readonly<Ref<CellPosition | undefined>>;
  isActiveCell: (row: number, col: number) => boolean;
  inCellRange: (row: number, col: number) => boolean;
  /** The range's outer edges this cell sits on ("t b s e"), drawn as one frame. */
  cellRangeEdges: (row: number, col: number) => string | undefined;
  cellPointerdown: (event: PointerEvent, row: number, col: number) => void;
  cellPointerenter: (row: number, col: number) => void;
  /** Sticky offsets of a frozen column (inline style). */
  frozenStyle: (column: Column) => Record<string, string> | undefined;
  /** The last frozen column on its side: draws the soft edge. */
  frozenEdge: (column: Column) => "start" | "end" | undefined;
  /** The tree table's: levels, toggles, drag to move. */
  tree?: TreeContext;
}

/** A tree table row's place in the tree (10.09). */
export interface TreeRowInfo {
  /** 1 for roots. */
  level: number;
  setsize: number;
  posinset: number;
  /** Has children, loaded or not (lazy). */
  expandable: boolean;
  expanded: boolean;
  /** Its children are being loaded: a spinner on the toggle. */
  loading: boolean;
  /** Filtering with path: kept as the path to a match (muted, open). */
  pathOnly: boolean;
  /** Filtering, matches only: the ancestors' names, as a subtitle. */
  path?: string;
  icon?: IconName;
}

/** What a tree table adds for its rows: the first column carries the tree. */
export interface TreeContext {
  /** The tree column's key. */
  column: ComputedRef<string | undefined>;
  info: (row: Row) => TreeRowInfo | undefined;
  toggle: (row: Row) => void;
  /** Cascading selection: a parent with some children selected is mixed. */
  mixed: (row: Row) => boolean;
  /** Rows dragged to move (desktop, a mouse). */
  draggable: (row: Row) => boolean;
  dragStart: (event: PointerEvent, row: Row) => void;
  /** The drop target while dragging: the row and where. */
  drop: Readonly<Ref<{ key: string; position: "before" | "after" | "inside" } | undefined>>;
  dragged: Readonly<Ref<string | undefined>>;
}

export const tableKey: InjectionKey<TableContext> = Symbol("data-table");
