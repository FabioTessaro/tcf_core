// What the data table shares with its rows, cells and header cells
// (internal to DataTable). Rows are typed loosely here: the table is
// generic, its parts are not.
import type { ComputedRef, InjectionKey, Ref } from "vue";
import type { RouteLocationRaw } from "vue-router";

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
  cellPointerdown: (event: PointerEvent, row: number, col: number) => void;
  cellPointerenter: (row: number, col: number) => void;
  /** Sticky offsets of a frozen column (inline style). */
  frozenStyle: (column: Column) => Record<string, string> | undefined;
  /** The last frozen column on its side: draws the soft edge. */
  frozenEdge: (column: Column) => "start" | "end" | undefined;
}

export const tableKey: InjectionKey<TableContext> = Symbol("data-table");
