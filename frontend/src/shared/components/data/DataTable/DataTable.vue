<script setup lang="ts" generic="T extends DataTableRecord">
// Data table (10.01): rows of records with the same columns, for scanning,
// comparing and acting on many items. Every option is off unless set.
//
// Anatomy (10.01.1): a 34 header on surface-2 (sticky inside the scroll
// area), rows of 28 · 36 · 44 (density), row rules by default (grid lines,
// none or stripes), the paginator. Columns (10.01.2) are typed: the type
// sets alignment, face, filter and editor. Selection (10.01.3): single or
// multiple rows, cell ranges to copy; row actions (two icons and "more"),
// the same in a context menu; an ink selection bar replaces the toolbar.
// Sorting and columns (10.01.4): click a header to sort (Shift adds a
// column), resize, reorder, choose; the layout is remembered per table.
// Filtering (10.01.5): a filter row, header menus (values or conditions),
// chips with the match count. Structure (10.01.6): frozen columns and
// pinned rows, expandable rows, grouping with totals, conditional styling.
// Editing (10.01.7): a cell or a whole row, validated; locked rows, with an
// unlock for those allowed. Loading (10.01.8): skeleton first, then an
// overlay; never both; an empty state that offers the fix. Phones and
// narrow places (10.01.9): cards (see `cards`).
//
// Two modes, as the data view: client (default) sorts, filters and pages
// the rows it is given; `lazy` emits `query` and shows what comes back.
//
// A table (role table) for reading; a grid (role grid, one tab stop, arrow
// keys between cells) when cells are interactive: editing or cell
// selection (docs/adr/0003).
import { useVirtualizer } from "@tanstack/vue-virtual";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useSlots,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";

import {
  announce,
  useDragSort,
  useFieldId,
  usePersistedState,
  usePhone,
  usePullToRefresh,
} from "@shared/composables";
import { formatNumber, today, tokenPx } from "@shared/utils";

import { SkeletonShape } from "../../feedback/SkeletonShape";
import { Checkbox } from "../../forms/Checkbox";
import { InputText } from "../../forms/InputText";
import { Select } from "../../forms/Select";
import { SelectButton } from "../../forms/SelectButton";
import { Menu, type MenuItem } from "../../overlays/Menu";
import { Popover } from "../../overlays/Popover";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";
import { LoadMore } from "../LoadMore";
import { Paginator } from "../Paginator";

import DataTableCards from "./DataTableCards.vue";
import DataTableChips from "./DataTableChips.vue";
import DataTableColumns from "./DataTableColumns.vue";
import DataTableFilter from "./DataTableFilter.vue";
import DataTableHeaderCell from "./DataTableHeaderCell.vue";
import DataTableRow from "./DataTableRow.vue";
import DataTableSheet from "./DataTableSheet.vue";
import type {
  ColumnFilter,
  ColumnLayout,
  DataTableColumn,
  DataTableFilters,
  DataTableKey,
  DataTableProps,
  DataTableQuery,
  DataTableRecord,
  DataTableSort,
} from "./DataTable.types";
import { tableKey, type Column, type Row } from "./table-context";
import { cellText } from "./table-format";
import { inRange, moveCell, rangeBounds, type CellPosition } from "./table-keys";
import {
  arrange,
  defaultLayout,
  isLayout,
  moveColumn,
  resizeColumn,
  stepColumn,
  toggleColumn,
} from "./table-layout";
import {
  cellValue,
  filterRows,
  filterTypeOf,
  groupRows,
  isActive,
  nextSort,
  pageOf,
  sortRows,
  toTsv,
  valueCounts,
} from "./table-model";

const props = withDefaults(defineProps<DataTableProps<T>>(), {
  total: undefined,
  lazy: false,
  loading: false,
  sort: undefined,
  multiSort: true,
  filters: undefined,
  filterRow: false,
  paging: "paginator",
  rowsPerPage: 20,
  rowsOptions: () => [10, 20, 50, 100],
  page: undefined,
  selectionMode: "none",
  selection: undefined,
  cellSelection: false,
  density: "default",
  lines: "rows",
  expandable: false,
  expanded: undefined,
  rowTone: undefined,
  groupBy: undefined,
  pinnedRows: () => [],
  editMode: undefined,
  locked: undefined,
  canUnlock: undefined,
  rowActions: undefined,
  contextMenu: false,
  rowLink: undefined,
  columnChooser: false,
  resizable: false,
  reorderable: false,
  persistKey: undefined,
  scrollHeight: undefined,
  virtual: false,
  cards: "auto",
  cardsBelow: undefined,
  emptyTitle: undefined,
  emptyIcon: undefined,
  refreshable: false,
});

const emit = defineEmits<{
  "update:sort": [sort: DataTableSort[]];
  "update:filters": [filters: DataTableFilters];
  "update:page": [page: number];
  "update:rowsPerPage": [rows: number];
  "update:selection": [keys: DataTableKey[]];
  "update:expanded": [keys: DataTableKey[]];
  "update:groupBy": [key: string | undefined];
  /** Lazy mode: load these rows. */
  query: [query: DataTableQuery];
  /** A row (or card) was opened: without a link, on a click where selection is off. */
  "row-click": [row: T];
  /** A row action was chosen (also run by its `run`). */
  action: [item: MenuItem, row: T];
  /** "All 240" in lazy mode: the owner selects across pages. */
  "select-all": [];
  /** Refresh (the toolbar button, or a pull on the cards): call done when the rows are back. */
  refresh: [done: () => void];
  /** A cell was edited and is valid. */
  "cell-edit": [edit: { row: T; column: string; value: unknown }];
  /** A row was edited and is valid: the changed values. */
  "row-edit": [edit: { row: T; values: Record<string, unknown> }];
  unlock: [row: T];
  relock: [row: T];
}>();

defineSlots<
  {
    /** Above the table: title, search, actions. */
    toolbar?(): unknown;
    /** In the selection bar: Export, Delete. */
    "selection-actions"?(props: { keys: DataTableKey[]; all: boolean }): unknown;
    /** An expanded row's detail. */
    detail?(props: { row: T }): unknown;
    /** The empty state's action (default: Clear filters while filtered). */
    "empty-action"?(): unknown;
  } & Partial<
    Record<`cell-${string}`, (props: { row: T; value: unknown; text: string }) => unknown>
  >
>();

const slots = useSlots();
const { t, locale } = useI18n();
const phone = usePhone();
const id = useFieldId("data-table");
const number = (value: number) => formatNumber(value, locale.value);
const columnsAll = computed(() => props.columns as readonly DataTableColumn<Row>[]);
const rowsAll = computed(() => props.rows as readonly Row[]);

// --- Layout (remembered) ----------------------------------------------------------------

const layout = usePersistedState<ColumnLayout>(
  props.persistKey ? `data-table:${props.persistKey}:layout` : undefined,
  defaultLayout(props.columns),
  { validate: isLayout },
);
const arranged = computed(() => arrange(columnsAll.value, layout.value));
const resizing = ref<{ key: string; width: number }>();
const shown = computed<Column[]>(() =>
  arranged.value.shown.map((column) =>
    resizing.value?.key === column.key ? { ...column, width: resizing.value.width } : column,
  ),
);

function setLayout(next: ColumnLayout): void {
  layout.value = next;
}

// --- Cards or rows ----------------------------------------------------------------------

const root = ref<HTMLElement>();
const width = ref(Number.POSITIVE_INFINITY);
let observer: ResizeObserver | undefined;
onMounted(() => {
  if (typeof ResizeObserver === "undefined" || !root.value) return;
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width;
  });
  observer.observe(root.value);
});
onBeforeUnmount(() => observer?.disconnect());

const cardsBelow = computed(() => props.cardsBelow ?? tokenPx("--width-data-table-cards", 600));
const cards = computed(() => {
  switch (props.cards) {
    case "always":
      return true;
    case "never":
      return false;
    case "phone":
      return phone.value;
    default:
      return phone.value || width.value < cardsBelow.value;
  }
});

// --- Sort, filters, page ------------------------------------------------------------------

const isSorts = (value: unknown): value is DataTableSort[] =>
  Array.isArray(value) &&
  value.every(
    (item) => item && typeof item === "object" && typeof Reflect.get(item, "field") === "string",
  );
const rememberedSort = usePersistedState<DataTableSort[]>(
  props.persistKey ? `data-table:${props.persistKey}:sort` : undefined,
  [...(props.sort ?? [])],
  { validate: isSorts },
);
// Sort and filters follow their props (v-model) but are the table's own:
// a one-way prop still sorts and clears.
watch(
  () => props.sort,
  (value) => value && (rememberedSort.value = [...value]),
);
const sort = computed<readonly DataTableSort[]>(() => rememberedSort.value);
const ownFilters = shallowRef<DataTableFilters>(props.filters ?? {});
watch(
  () => props.filters,
  (value) => value && (ownFilters.value = value),
);
const filters = computed(() => ownFilters.value);
const ownPage = ref(props.page ?? 1);
watch(
  () => props.page,
  (value) => value !== undefined && (ownPage.value = value),
);
const page = computed(() => props.page ?? ownPage.value);
const ownRows = ref(props.rowsPerPage);
watch(
  () => props.rowsPerPage,
  (value) => (ownRows.value = value),
);
const perPage = computed(() => ownRows.value);

const groupBy = ref(props.groupBy);
watch(
  () => props.groupBy,
  (value) => (groupBy.value = value),
);
const groupColumn = computed(() => columnsAll.value.find((column) => column.key === groupBy.value));

const day = today();
const filtered = computed(() =>
  props.lazy ? rowsAll.value : filterRows(rowsAll.value, filters.value, columnsAll.value, day),
);
const effectiveSort = computed<readonly DataTableSort[]>(() => {
  if (!groupBy.value) return sort.value;
  const own = sort.value.find((item) => item.field === groupBy.value);
  return [
    own ?? { field: groupBy.value, order: "asc" },
    ...sort.value.filter((item) => item !== own),
  ];
});
const sorted = computed(() =>
  props.lazy ? rowsAll.value : sortRows(filtered.value, effectiveSort.value, columnsAll.value),
);
const total = computed(() => props.total ?? filtered.value.length);
const appending = computed(() => cards.value || props.paging === "load-more");
const visible = computed<readonly Row[]>(() => {
  if (props.lazy || props.paging === "none") return sorted.value;
  return pageOf(sorted.value, page.value, perPage.value, appending.value);
});
const anyFilter = computed(() => Object.values(filters.value).some(isActive));

let appendNext = false;
/** Load more: the first new row, focused once it is there. */
let focusFrom: number | undefined;
function query(): void {
  if (!props.lazy) return;
  emit("query", {
    page: page.value,
    rows: perPage.value,
    first: (page.value - 1) * perPage.value,
    sort: effectiveSort.value,
    filters: filters.value,
    append: appendNext,
  });
  appendNext = false;
}
onMounted(query);

function setSort(next: DataTableSort[]): void {
  rememberedSort.value = next;
  emit("update:sort", next);
  const words = next.map((item) => {
    const column = columnsAll.value.find((entry) => entry.key === item.field);
    return `${column?.label ?? item.field} ${t(item.order === "asc" ? "common.dataTable.ascending" : "common.dataTable.descending")}`;
  });
  announce(
    words.length
      ? t("common.dataTable.sortedBy", { columns: words.join(", ") })
      : t("common.dataTable.sortCleared"),
  );
  sortFade();
  goTo(1);
}

function setFilters(next: DataTableFilters): void {
  const kept = Object.fromEntries(Object.entries(next).filter(([, filter]) => isActive(filter)));
  ownFilters.value = kept;
  emit("update:filters", kept);
  goTo(1);
  if (!props.lazy) {
    nextTick(() =>
      announce(t("common.dataTable.results", { count: number(total.value) }, total.value)),
    );
  }
}

function setFilter(key: string, filter: ColumnFilter | undefined): void {
  setFilters({ ...filters.value, [key]: filter ?? {} });
}

function goTo(next: number, append = false): void {
  ownPage.value = next;
  emit("update:page", next);
  appendNext = append;
  query();
}

function setRows(rows: number): void {
  ownRows.value = rows;
  emit("update:rowsPerPage", rows);
}

function loadMore(): void {
  if (props.loading || visible.value.length >= total.value) return;
  focusFrom = visible.value.length;
  goTo(page.value + 1, true);
}

// The rows fade 0.6 → 1 after a re-sort (160).
const sorting = ref(false);
function sortFade(): void {
  sorting.value = false;
  requestAnimationFrame(() => (sorting.value = true));
}

// --- Grouping and the rows on screen ----------------------------------------------------

const collapsed = shallowRef(new Set<string>());
const groupTotals = computed(() =>
  groupColumn.value
    ? new Map(
        groupRows(filtered.value, groupColumn.value, columnsAll.value).map((group) => [
          group.key,
          group,
        ]),
      )
    : undefined,
);

type Entry =
  | { kind: "group"; key: string; value: unknown; count: number; totals: Record<string, number> }
  | { kind: "row"; row: Row; index: number };

const entries = computed<Entry[]>(() => {
  const list: Entry[] = [];
  let index = 0;
  const pushRows = (rows: readonly Row[]) => {
    for (const row of rows) list.push({ kind: "row", row, index: index++ });
  };
  if (!groupColumn.value) {
    pushRows(visible.value);
    return list;
  }
  for (const group of groupRows(visible.value, groupColumn.value, columnsAll.value)) {
    const whole = props.lazy ? group : (groupTotals.value?.get(group.key) ?? group);
    list.push({
      kind: "group",
      key: group.key,
      value: group.value,
      count: whole.rows.length,
      totals: whole.totals,
    });
    if (!collapsed.value.has(group.key)) pushRows(group.rows);
  }
  return list;
});
const dataRows = computed(() =>
  entries.value
    .filter((entry): entry is Extract<Entry, { kind: "row" }> => entry.kind === "row")
    .map((entry) => entry.row),
);
const pinned = computed(() => props.pinnedRows as readonly Row[]);
const byKey = computed(
  () => new Map([...dataRows.value, ...pinned.value].map((row) => [String(row.key), row])),
);

// A group row: its label spans up to the first column with a total; the
// totals then sit under their columns.
const firstTotal = computed(() => {
  const at = shown.value.findIndex((column) => column.aggregate);
  return at < 0 ? shown.value.length : at;
});
const groupSpan = computed(() => utilities.value.length + firstTotal.value);
const totalColumns = computed(() => shown.value.slice(firstTotal.value));

function toggleGroup(key: string): void {
  const next = new Set(collapsed.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  collapsed.value = next;
}

function setGroupBy(key: string | undefined): void {
  groupBy.value = key;
  collapsed.value = new Set();
  emit("update:groupBy", key);
  filterMenu.value = undefined;
  query();
}

const groupLabel = (entry: Extract<Entry, { kind: "group" }>) => {
  const column = groupColumn.value;
  if (!column) return String(entry.value ?? "");
  const text = cellText(entry.value, column, dataRows.value[0] as Row, locale.value, words.value);
  return text || "—";
};
const words = computed(() => ({ yes: t("common.dataTable.yes"), no: t("common.dataTable.no") }));

// --- Selection ---------------------------------------------------------------------------

const selected = shallowRef(new Set<DataTableKey>(props.selection ?? []));
watch(
  () => props.selection,
  (keys) => keys && (selected.value = new Set(keys)),
);
const allMatching = ref(false);
let anchorKey: DataTableKey | undefined;

function commitSelection(next: Set<DataTableKey>): void {
  selected.value = next;
  allMatching.value = false;
  emit("update:selection", [...next]);
  announce(t("common.dataTable.selectionCount", { count: number(next.size) }, next.size));
}

function selectRow(row: Row, how: { toggle?: boolean; range?: boolean; only?: boolean }): void {
  if (props.selectionMode === "none") return;
  if (props.selectionMode === "single" || how.only) {
    commitSelection(new Set([row.key]));
    anchorKey = row.key;
    return;
  }
  const next = new Set(selected.value);
  if (how.range && anchorKey !== undefined) {
    const keys = dataRows.value.map((item) => item.key);
    const from = keys.indexOf(anchorKey);
    const to = keys.indexOf(row.key);
    if (from >= 0 && to >= 0) {
      for (const key of keys.slice(Math.min(from, to), Math.max(from, to) + 1)) next.add(key);
      commitSelection(next);
      return;
    }
  }
  if (how.toggle) {
    if (next.has(row.key)) next.delete(row.key);
    else next.add(row.key);
  } else {
    next.clear();
    next.add(row.key);
  }
  anchorKey = row.key;
  commitSelection(next);
}

const pageKeys = computed(() => dataRows.value.map((row) => row.key));
const pageState = computed(() => {
  const count = pageKeys.value.filter((key) => selected.value.has(key)).length;
  return count === 0 ? "none" : count === pageKeys.value.length ? "all" : "some";
});

function togglePage(): void {
  const next = new Set(selected.value);
  if (pageState.value === "all") for (const key of pageKeys.value) next.delete(key);
  else for (const key of pageKeys.value) next.add(key);
  commitSelection(next);
}

function selectAllMatching(): void {
  if (props.lazy) {
    allMatching.value = true;
    emit("select-all");
    return;
  }
  commitSelection(new Set(filtered.value.map((row) => row.key)));
  allMatching.value = true;
}

const selectionCount = computed(() => (allMatching.value ? total.value : selected.value.size));
const selecting = computed(() => props.selectionMode === "multiple" && selected.value.size > 0);

/** With both rows and cells: what a drag selects (10.01.3). */
const unit = ref<"rows" | "cells">(
  props.cellSelection && props.selectionMode === "none" ? "cells" : "rows",
);
const cellsOn = computed(
  () => props.cellSelection && (props.selectionMode === "none" || unit.value === "cells"),
);

// --- Expansion ----------------------------------------------------------------------------

const expanded = shallowRef(new Set<DataTableKey>(props.expanded ?? []));
watch(
  () => props.expanded,
  (keys) => keys && (expanded.value = new Set(keys)),
);
function toggleExpand(row: Row): void {
  const next = new Set(expanded.value);
  if (next.has(row.key)) next.delete(row.key);
  else next.add(row.key);
  expanded.value = next;
  emit("update:expanded", [...next]);
}

// --- Locks ------------------------------------------------------------------------------------

const unlocked = shallowRef(new Set<DataTableKey>());
const rowName = (row: Row) => {
  const column = shown.value.find((item) => item.type === "id") ?? shown.value[0];
  return column
    ? cellText(cellValue(row, column), column, row, locale.value, words.value)
    : String(row.key);
};
function setUnlocked(row: Row, on: boolean): void {
  const next = new Set(unlocked.value);
  if (on) next.add(row.key);
  else next.delete(row.key);
  unlocked.value = next;
}
function unlock(row: Row): void {
  setUnlocked(row, true);
  emit("unlock", row as T);
  announce(t("common.dataTable.unlocked", { name: rowName(row) }));
}
function relock(row: Row): void {
  setUnlocked(row, false);
  emit("relock", row as T);
}
const lockReason = (row: Row) => props.locked?.(row as T);

// --- Editing -----------------------------------------------------------------------------

const editing = ref<{ key: DataTableKey; column?: string }>();
const draft = ref<Record<string, unknown>>({});
const errors = ref<Record<string, string>>({});

function canEdit(row: Row, column: Column): boolean {
  if (!props.editMode) return false;
  const reason = lockReason(row);
  if (reason && !unlocked.value.has(row.key)) return false;
  const editable = column.editable;
  return typeof editable === "function" ? editable(row) : !!editable;
}

function startEdit(row: Row, column?: string): void {
  if (!props.editMode || cards.value) return;
  const reason = lockReason(row);
  if (reason && !unlocked.value.has(row.key)) {
    announce(t("common.dataTable.locked", { reason }));
    return;
  }
  const columns = shown.value.filter((item) => canEdit(row, item));
  if (!columns.length) return;
  if (props.editMode === "cell" && !columns.some((item) => item.key === column)) return;
  editing.value = { key: row.key, column: props.editMode === "cell" ? column : undefined };
  draft.value = {};
  errors.value = {};
}

function setDraft(column: string, value: unknown): void {
  draft.value = { ...draft.value, [column]: value };
  if (column in errors.value) {
    errors.value = Object.fromEntries(
      Object.entries(errors.value).filter(([key]) => key !== column),
    );
  }
}

function stopEdit(row: Row | undefined): void {
  const was = editing.value;
  editing.value = undefined;
  draft.value = {};
  errors.value = {};
  if (row && unlocked.value.has(row.key)) relock(row);
  if (was && grid.value) nextTick(() => focusActive());
}

function saveEdit(move?: "next" | "previous"): void {
  const target = editing.value;
  if (!target) return;
  const row = byKey.value.get(String(target.key));
  if (!row) return stopEdit(undefined);
  const columns = shown.value.filter(
    (column) => canEdit(row, column) && (props.editMode === "row" || column.key === target.column),
  );
  const found: Record<string, string> = {};
  for (const column of columns) {
    const value = column.key in draft.value ? draft.value[column.key] : cellValue(row, column);
    const message = column.validate?.(value, row);
    if (message) found[column.key] = message;
  }
  if (Object.keys(found).length) {
    errors.value = found;
    return;
  }
  const changes = Object.fromEntries(
    Object.entries(draft.value).filter(([key, value]) => {
      const column = columns.find((item) => item.key === key);
      return column && value !== cellValue(row, column);
    }),
  );
  if (props.editMode === "cell" && target.column && target.column in changes) {
    emit("cell-edit", { row: row as T, column: target.column, value: changes[target.column] });
  } else if (props.editMode === "row" && Object.keys(changes).length) {
    emit("row-edit", { row: row as T, values: changes });
  }
  if (props.editMode === "cell" && move && target.column) {
    const editable = shown.value.filter((column) => canEdit(row, column));
    const at = editable.findIndex((column) => column.key === target.column);
    const next = editable[at + (move === "next" ? 1 : -1)];
    if (next) {
      editing.value = undefined;
      const col = shown.value.indexOf(next);
      if (active.value) active.value = { row: active.value.row, col };
      startEdit(row, next.key);
      return;
    }
  }
  stopEdit(props.editMode === "row" || !move ? row : undefined);
}

function cancelEdit(): void {
  const target = editing.value;
  stopEdit(target ? byKey.value.get(String(target.key)) : undefined);
}

// --- Grid: focus, ranges, copy ------------------------------------------------------------

const grid = computed(() => !cards.value && (!!props.editMode || props.cellSelection));
const active = ref<CellPosition>();
const rangeAnchor = ref<CellPosition>();
let pointerSelecting = false;

const isActiveCell = (row: number, col: number) =>
  grid.value &&
  row >= 0 &&
  (active.value ? active.value.row === row && active.value.col === col : row === 0 && col === 0);
const inCellRange = (row: number, col: number) =>
  cellsOn.value &&
  row >= 0 &&
  !!rangeAnchor.value &&
  !!active.value &&
  (rangeAnchor.value.row !== active.value.row || rangeAnchor.value.col !== active.value.col) &&
  inRange({ row, col }, rangeAnchor.value, active.value);

const table = ref<HTMLTableElement>();
function cellElement(position: CellPosition): HTMLElement | undefined {
  const column = shown.value[position.col];
  if (!column) return undefined;
  return (
    table.value?.querySelector<HTMLElement>(
      `tr.data-table-row[data-index="${position.row}"] > [data-column="${CSS.escape(column.key)}"]`,
    ) ?? undefined
  );
}
function focusActive(): void {
  cellElement(active.value ?? { row: 0, col: 0 })?.focus();
}

function cellPointerdown(event: PointerEvent, row: number, col: number): void {
  if (!grid.value || row < 0 || event.button > 0) return;
  if ((event.target as HTMLElement).closest(".data-table-editor")) return;
  if (event.shiftKey && cellsOn.value && active.value) {
    active.value = { row, col };
    event.preventDefault();
    return;
  }
  active.value = { row, col };
  rangeAnchor.value = { row, col };
  pointerSelecting = cellsOn.value;
  if (pointerSelecting)
    window.addEventListener("pointerup", () => (pointerSelecting = false), { once: true });
}
function cellPointerenter(row: number, col: number): void {
  if (pointerSelecting && row >= 0) active.value = { row, col };
}

function copyRange(): void {
  const from = rangeAnchor.value ?? active.value;
  const to = active.value;
  if (!from || !to) return;
  const bounds = rangeBounds(from, to);
  const lines: string[][] = [];
  for (let row = bounds.top; row <= bounds.bottom; row++) {
    const record = dataRows.value.at(row);
    if (!record) continue;
    const line: string[] = [];
    for (let col = bounds.left; col <= bounds.right; col++) {
      const column = shown.value.at(col);
      if (column)
        line.push(cellText(cellValue(record, column), column, record, locale.value, words.value));
    }
    lines.push(line);
  }
  const count = lines.reduce((sum, line) => sum + line.length, 0);
  void navigator.clipboard?.writeText(toTsv(lines));
  announce(t("common.dataTable.copied", { count }, count));
}

function onGridKeydown(event: KeyboardEvent): void {
  if (!grid.value) return;
  if (editing.value) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelEdit();
    } else if (
      event.key === "Enter" &&
      !(event.target as HTMLElement).closest("[aria-expanded=true]")
    ) {
      event.preventDefault();
      saveEdit();
    } else if (event.key === "Tab" && props.editMode === "cell") {
      event.preventDefault();
      saveEdit(event.shiftKey ? "previous" : "next");
    }
    return;
  }
  const target = event.target as HTMLElement;
  if (!target.closest("td, th") || target.closest("button, a, input, label")) {
    if (!target.matches("td[role=gridcell]")) return;
  }
  const at = active.value ?? { row: 0, col: 0 };
  const row = dataRows.value[at.row];
  const ctrl = event.ctrlKey || event.metaKey;
  if (ctrl && event.key.toLowerCase() === "c") {
    event.preventDefault();
    copyRange();
    return;
  }
  if ((event.key === "Enter" || event.key === "F2") && row) {
    event.preventDefault();
    startEdit(row, shown.value[at.col]?.key);
    return;
  }
  if (event.key === " " && row && props.selectionMode !== "none") {
    event.preventDefault();
    selectRow(row, { toggle: true });
    return;
  }
  if (event.key === "Escape" && rangeAnchor.value) {
    rangeAnchor.value = active.value;
    return;
  }
  const next = moveCell(at, event.key, dataRows.value.length, shown.value.length, ctrl);
  if (!next) return;
  event.preventDefault();
  if (!(event.shiftKey && cellsOn.value)) rangeAnchor.value = next;
  active.value = next;
  nextTick(focusActive);
}

// --- Context menu --------------------------------------------------------------------------

const menu = ref<{ row: Row; point?: { x: number; y: number }; anchor?: HTMLElement }>();
const menuOpen = ref(false);
const actionsOf = (row: Row) => props.rowActions?.(row as T) ?? [];

function rowFrom(target: EventTarget | null): Row | undefined {
  const key = (target as HTMLElement | null)?.closest<HTMLElement>("tr[data-key]")?.dataset.key;
  return key === undefined ? undefined : byKey.value.get(key);
}

function onContextmenu(event: MouseEvent): void {
  if (!props.contextMenu || event.shiftKey) return;
  const row = rowFrom(event.target);
  if (!row || !actionsOf(row).length) return;
  event.preventDefault();
  menu.value = { row, point: { x: event.clientX, y: event.clientY } };
  menuOpen.value = true;
}

function onBodyKeydown(event: KeyboardEvent): void {
  if (
    props.contextMenu &&
    ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")
  ) {
    const row = rowFrom(event.target);
    if (row && actionsOf(row).length) {
      event.preventDefault();
      menu.value = { row, anchor: event.target as HTMLElement };
      menuOpen.value = true;
      return;
    }
  }
  onGridKeydown(event);
}

// --- Header: sorting, filters, resize, reorder ------------------------------------------

const sortOf = (key: string) => sort.value.find((item) => item.field === key);
const sortIndex = (key: string) =>
  sort.value.length > 1
    ? sort.value.findIndex((item) => item.field === key) + 1 || undefined
    : undefined;

function onSort(column: Column, additive: boolean): void {
  if (swallowClick) {
    swallowClick = false;
    return;
  }
  setSort(nextSort(sort.value, column.key, additive && props.multiSort));
}

const filterMenu = ref<{ key: string; anchor: HTMLElement }>();
const filterColumn = computed(() =>
  columnsAll.value.find((column) => column.key === filterMenu.value?.key),
);
const filterOpen = computed({
  get: () => !!filterMenu.value,
  set: (open) => {
    if (!open) filterMenu.value = undefined;
  },
});

function countsFor(column: Column) {
  const type = filterTypeOf(column);
  if (type !== "values") return [];
  const others = props.lazy
    ? rowsAll.value
    : filterRows(rowsAll.value, filters.value, columnsAll.value, day, column.key);
  const counts = valueCounts(others, column);
  const source = column.filterOptions
    ? column.filterOptions.map((option) => ({
        value: option.value,
        count: counts.find((item) => String(item.value) === String(option.value))?.count ?? 0,
        label: option.label,
      }))
    : counts.map((item) => ({
        ...item,
        label: cellText(item.value, column, rowsAll.value[0] as Row, locale.value, words.value),
      }));
  return source;
}

function describe(column: Column, filter: ColumnFilter): string {
  const type = filterTypeOf(column) ?? "text";
  const parts: string[] = [];
  if (filter.values?.length) {
    const labels = countsFor(column);
    parts.push(
      filter.values
        .map(
          (value) =>
            labels.find((item) => String(item.value) === String(value))?.label ?? String(value),
        )
        .join(", "),
    );
  }
  const show = (value: unknown) =>
    type === "values" || type === "text"
      ? String(value ?? "")
      : cellText(value, column, rowsAll.value[0] as Row, locale.value, words.value) ||
        String(value ?? "");
  const conditions = (filter.conditions ?? []).map((condition) => {
    const word = t(
      `common.dataTable.operator.${type === "text" || type === "values" ? "" : `${type}.`}${condition.operator}`,
    );
    if (condition.operator === "empty" || condition.operator === "notEmpty") return word;
    if (condition.operator === "between")
      return `${word} ${show(condition.value)}–${show(condition.to)}`;
    if (condition.operator === "lastDays")
      return `${word} ${String(condition.value)} ${t("common.dataTable.days")}`;
    return `${word} ${show(condition.value)}`;
  });
  if (conditions.length) {
    parts.push(
      conditions.join(
        ` ${t(filter.join === "or" ? "common.dataTable.or" : "common.dataTable.and").toLocaleLowerCase()} `,
      ),
    );
  }
  return parts.join("; ");
}

const chips = computed(() =>
  columnsAll.value
    .filter((column) => isActive(filters.value[column.key]))
    .map((column) => ({
      key: column.key,
      label: t("common.dataTable.chip", {
        column: column.label,
        value: describe(column, filters.value[column.key] as ColumnFilter),
      }),
    })),
);

// The filter row: text columns as you type (300 ms), values columns on pick.
const rowFilterTimers = new Map<string, number>();
function rowFilterText(column: Column): string {
  const condition = filters.value[column.key]?.conditions?.[0];
  return condition?.operator === "contains" ? String(condition.value ?? "") : "";
}
function onRowFilterText(column: Column, value: string): void {
  window.clearTimeout(rowFilterTimers.get(column.key));
  rowFilterTimers.set(
    column.key,
    window.setTimeout(
      () =>
        setFilter(
          column.key,
          value ? { conditions: [{ operator: "contains", value }] } : undefined,
        ),
      300,
    ),
  );
}
const rowFilterValues = (column: Column) =>
  (filters.value[column.key]?.values ?? []).map((value) => String(value));
const rowFilterOptions = (column: Column) =>
  countsFor(column).map((item) => ({ value: String(item.value), label: item.label }));
function onRowFilterValues(column: Column, values: unknown): void {
  const list = Array.isArray(values) ? values.map((value) => String(value)) : [];
  setFilter(column.key, list.length ? { values: list } : undefined);
}

// Resize: drag the edge (the width in a tooltip), double-click fits, Alt + ← →.
function onResizeStart(event: PointerEvent, column: Column, cell: HTMLElement): void {
  const startX = event.clientX;
  const start = cell.getBoundingClientRect().width;
  const min = column.minWidth ?? 64;
  const sign = getComputedStyle(cell).direction === "rtl" ? -1 : 1;
  resizing.value = { key: column.key, width: Math.round(start) };
  const move = (moveEvent: PointerEvent) => {
    resizing.value = {
      key: column.key,
      width: Math.round(Math.max(min, start + sign * (moveEvent.clientX - startX))),
    };
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    if (resizing.value)
      setLayout(resizeColumn(layout.value, column as never, resizing.value.width));
    resizing.value = undefined;
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

function onResizeStep(column: Column, delta: number): void {
  const current =
    column.width ??
    table.value
      ?.querySelector<HTMLElement>(`th[data-column="${CSS.escape(column.key)}"]`)
      ?.getBoundingClientRect().width ??
    120;
  const next = resizeColumn(layout.value, column as never, current + delta);
  setLayout(next);
  announce(
    t("common.dataTable.columnResized", { column: column.label, width: next.widths[column.key] }),
  );
}

function onFit(column: Column): void {
  const cells = table.value?.querySelectorAll<HTMLElement>(
    `[data-column="${CSS.escape(column.key)}"] .data-table-value, th[data-column="${CSS.escape(column.key)}"] .data-table-header-inner`,
  );
  let widest = 0;
  for (const cell of cells ?? []) widest = Math.max(widest, cell.scrollWidth);
  if (widest)
    setLayout(
      resizeColumn(
        layout.value,
        column as never,
        widest + 2 * tokenPx("--size-data-table-cell-pad", 10) + 2,
      ),
    );
}

function onMove(column: Column, direction: -1 | 1): void {
  const next = stepColumn(layout.value, columnsAll.value as never, column.key, direction);
  setLayout(next);
  const position =
    arrange(columnsAll.value, next).shown.findIndex((item) => item.key === column.key) + 1;
  announce(t("common.dataTable.columnMoved", { column: column.label, position }));
  nextTick(() =>
    table.value
      ?.querySelector<HTMLElement>(`th[data-column="${CSS.escape(column.key)}"] button`)
      ?.focus(),
  );
}

const headerRow = ref<HTMLElement>();
let swallowClick = false;
const reorder = useDragSort<string>({
  zones: () => [headerRow.value],
  axis: "x",
  accept: (target, source) =>
    target.key !== source && !columnsAll.value.find((column) => column.key === target.key)?.locked,
  onDrop: (target, source) => {
    swallowClick = true;
    setTimeout(() => (swallowClick = false), 0);
    if (target.key && target.position !== "inside") {
      setLayout(
        moveColumn(layout.value, columnsAll.value as never, source, target.key, target.position),
      );
    }
  },
});

// --- Frozen columns ------------------------------------------------------------------------

const FROZEN_WIDTH = 160;
const frozenStart = computed(() =>
  shown.value.filter((column) => column.frozen === "start").slice(0, 2),
);
const frozenEnd = computed(() => shown.value.filter((column) => column.frozen === "end").slice(-1));
const hasActions = computed(() => !!props.rowActions || props.editMode === "row");

function frozenStyle(column: Column): Record<string, string> | undefined {
  const start = frozenStart.value.indexOf(column);
  if (start >= 0) {
    const before = frozenStart.value
      .slice(0, start)
      .reduce((sum, item) => sum + (item.width ?? FROZEN_WIDTH), 0);
    return { insetInlineStart: `calc(var(--data-table-utility) + ${before}px)` };
  }
  if (frozenEnd.value.includes(column))
    return { insetInlineEnd: "var(--data-table-actions-width)" };
  return undefined;
}
const frozenEdge = (column: Column) =>
  frozenStart.value.at(-1) === column ? "start" : frozenEnd.value[0] === column ? "end" : undefined;

const scrolled = ref<{ start: boolean; end: boolean }>({ start: false, end: false });
const scroller = ref<HTMLElement>();
function onScroll(): void {
  const element = scroller.value;
  if (!element) return;
  const left = Math.abs(element.scrollLeft);
  scrolled.value = {
    start: left > 4,
    end: left + element.clientWidth < element.scrollWidth - 4,
  };
}
onMounted(() => nextTick(onScroll));

const utilities = computed(() =>
  [
    props.selectionMode !== "none" ? "var(--size-data-table-select)" : "",
    props.expandable ? "var(--size-data-table-toggle)" : "",
    props.locked ? "var(--size-data-table-toggle)" : "",
  ].filter(Boolean),
);
const span = computed(
  () => utilities.value.length + shown.value.length + (hasActions.value ? 1 : 0),
);
const tableStyle = computed(() => {
  const known = shown.value.reduce(
    (sum, column) => sum + (column.width ?? (column.frozen ? FROZEN_WIDTH : 0)),
    0,
  );
  const auto = shown.value.filter((column) => !column.width && !column.frozen).length;
  return {
    "--data-table-utility": utilities.value.length ? `calc(${utilities.value.join(" + ")})` : "0px",
    minInlineSize: `calc(var(--data-table-utility) + ${known}px + ${auto} * var(--width-data-table-auto-column) + ${hasActions.value ? "var(--data-table-actions-width)" : "0px"})`,
  };
});

/** The column whose cell carries the row's link (the first text or id column). */
const linkColumn = computed(() =>
  props.rowLink
    ? shown.value.find((column) => !column.type || column.type === "text" || column.type === "id")
        ?.key
    : undefined,
);

// --- Loading and empty -----------------------------------------------------------------------

const skeleton = computed(() => props.loading && !visible.value.length);
const overlay = ref(false);
let overlayTimer = 0;
watch(
  () => props.loading,
  (loading) => {
    window.clearTimeout(overlayTimer);
    if (loading) {
      announce(t("common.dataTable.loading", { label: props.label.toLocaleLowerCase() }));
      overlayTimer = window.setTimeout(() => (overlay.value = !!visible.value.length), 200);
    } else {
      overlay.value = false;
      if (focusFrom !== undefined) nextTick(focusNew);
    }
  },
  { immediate: true },
);
const emptyTitle = computed(
  () =>
    props.emptyTitle ??
    (anyFilter.value
      ? t("common.dataTable.emptyFiltered")
      : t("common.dataTable.emptyTitle", { label: props.label.toLocaleLowerCase() })),
);
const skeletonRows = computed(() =>
  Math.min(10, Math.max(3, perPage.value > 10 ? 5 : perPage.value)),
);

// Load more: focus the first new row.
function focusNew(): void {
  const from = focusFrom;
  focusFrom = undefined;
  if (from === undefined) return;
  const target = root.value?.querySelectorAll<HTMLElement>("[data-entry]").item(from);
  (target?.querySelector<HTMLElement>("a, button, input") ?? target)?.focus();
}
watch(
  () => visible.value.length,
  () => {
    if (!props.lazy && focusFrom !== undefined) nextTick(focusNew);
  },
);

// --- Virtual rows -----------------------------------------------------------------------------

const virtualOn = computed(
  () =>
    props.virtual &&
    !!props.scrollHeight &&
    props.paging === "none" &&
    !groupBy.value &&
    !cards.value,
);
const rowPx = computed(() =>
  tokenPx(
    props.density === "compact"
      ? "--size-data-table-row-compact"
      : props.density === "comfortable"
        ? "--size-data-table-row-comfortable"
        : "--size-data-table-row",
    36,
  ),
);
const virtualizer = useVirtualizer(
  computed(() => ({
    count: virtualOn.value ? entries.value.length : 0,
    getScrollElement: () => scroller.value ?? null,
    estimateSize: () => rowPx.value,
    overscan: 10,
  })),
);
const virtualItems = computed(() => (virtualOn.value ? virtualizer.value.getVirtualItems() : []));
const shownEntries = computed(() =>
  virtualOn.value
    ? virtualItems.value
        .map((item) => entries.value[item.index])
        .filter((entry): entry is Entry => !!entry)
    : entries.value,
);
const padTop = computed(() => virtualItems.value[0]?.start ?? 0);
const padBottom = computed(() =>
  virtualOn.value ? virtualizer.value.getTotalSize() - (virtualItems.value.at(-1)?.end ?? 0) : 0,
);

// --- Context for rows and cells -----------------------------------------------------------

function onAction(item: MenuItem, row: Row): void {
  emit("action", item, row as T);
}

provide(tableKey, {
  id,
  label: props.label,
  columns: shown,
  span,
  rowTone: (row) => props.rowTone?.(row as T),
  grid,
  selectionMode: () => props.selectionMode,
  rowName,
  isSelected: (key) => allMatching.value || selected.value.has(key),
  selectRow,
  expandable: () => props.expandable,
  isExpanded: (key) => expanded.value.has(key),
  toggleExpand,
  lockReason: (row) => (unlocked.value.has(row.key) ? lockReason(row) : lockReason(row)),
  hasLocks: () => !!props.locked,
  isUnlocked: (key) => unlocked.value.has(key),
  canUnlock: (row) => !!props.canUnlock?.(row as T),
  unlock,
  relock,
  actions: actionsOf,
  hasActions: () => !!props.rowActions,
  onAction,
  rowLink: (row) => props.rowLink?.(row as T),
  linkColumn,
  editMode: () => props.editMode,
  editing,
  draft,
  errors,
  canEdit,
  startEdit,
  setDraft,
  saveEdit,
  cancelEdit,
  active,
  isActiveCell,
  inCellRange,
  cellPointerdown,
  cellPointerenter,
  frozenStyle,
  frozenEdge,
});

// --- Phones: the sort & filter sheet ------------------------------------------------------

const sheetOpen = ref(false);
const countFor = (next: DataTableFilters) =>
  props.lazy ? undefined : filterRows(rowsAll.value, next, columnsAll.value, day).length;
function applySheet(next: { sort: DataTableSort[]; filters: DataTableFilters }): void {
  ownFilters.value = next.filters;
  emit("update:filters", next.filters);
  setSort(next.sort);
  sheetOpen.value = false;
}

const showToolbar = computed(
  () =>
    !!slots.toolbar ||
    props.columnChooser ||
    props.refreshable ||
    (props.cellSelection && props.selectionMode !== "none") ||
    cards.value,
);
// Refresh (10.01.8): the toolbar button anywhere; on cards also a pull from
// the top of the page (touch only), the spinner above the first card.
const pageScroller = ref<HTMLElement | null>(null);
onMounted(() => {
  let node = root.value?.parentElement;
  while (node && !/(auto|scroll)/.test(getComputedStyle(node).overflowY)) node = node.parentElement;
  pageScroller.value = node ?? (document.scrollingElement as HTMLElement | null);
});
const pull = usePullToRefresh(pageScroller, {
  enabled: () => props.refreshable && cards.value,
  onRefresh: () => new Promise<void>((resolve) => emit("refresh", resolve)),
});

const unitOptions = computed(() => [
  { value: "rows", label: t("common.dataTable.rows"), icon: "table_rows" as const },
  { value: "cells", label: t("common.dataTable.cells"), icon: "grid_on" as const },
]);
</script>

<template>
  <section
    ref="root"
    class="data-table"
    :aria-labelledby="`${id}-caption`"
    :aria-busy="props.loading || undefined"
    :data-cards="cards || undefined"
    :data-density="props.density"
    :data-lines="props.lines"
    :data-scrolled-start="scrolled.start || undefined"
    :data-scrolled-end="scrolled.end || undefined"
    :data-sorting="sorting || undefined"
  >
    <Transition name="data-table-bar" mode="out-in">
      <div
        v-if="selecting && !cards"
        key="selection"
        class="data-table-selection"
        role="toolbar"
        :aria-label="t('common.dataTable.selected', { count: number(selectionCount) })"
      >
        <span class="data-table-selection-count">{{
          t("common.dataTable.selected", { count: number(selectionCount) })
        }}</span>
        <button
          v-if="!allMatching && selected.size < total"
          type="button"
          class="data-table-selection-all"
          @click="selectAllMatching"
        >
          {{ t("common.dataTable.selectAll", { total: number(total) }) }}
        </button>
        <span class="data-table-selection-actions">
          <slot name="selection-actions" :keys="[...selected]" :all="allMatching" />
        </span>
        <Button
          :label="t('common.dataTable.clearSelection')"
          icon="close"
          icon-only
          fill="text"
          size="s"
          class="data-table-selection-close"
          @click="commitSelection(new Set())"
        />
      </div>
      <div v-else-if="showToolbar" key="toolbar" class="data-table-toolbar">
        <div class="data-table-toolbar-slot"><slot name="toolbar" /></div>
        <SelectButton
          v-if="props.cellSelection && props.selectionMode !== 'none' && !cards"
          v-model="unit"
          :options="unitOptions"
          :aria-label="t('common.dataTable.selectUnit')"
          size="s"
        />
        <Button
          v-if="props.refreshable"
          :label="t('common.dataTable.refresh')"
          icon="refresh"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          :tooltip="t('common.dataTable.refresh')"
          :loading="pull.refreshing.value"
          :loading-label="t('common.dataTable.refreshing')"
          @click="pull.refresh()"
        />
        <Button
          v-if="cards"
          :label="t('common.dataTable.sortAndFilter')"
          icon="tune"
          icon-only
          fill="text"
          severity="secondary"
          :badge="chips.length || undefined"
          @click="sheetOpen = true"
        />
        <DataTableColumns
          v-if="props.columnChooser && !cards"
          :columns="arranged.all"
          :hidden="layout.hidden"
          @toggle="(key, on) => setLayout(toggleColumn(layout, key, on))"
          @move="
            (key, target, position) =>
              setLayout(moveColumn(layout, columnsAll as never, key, target, position))
          "
          @reset="setLayout(defaultLayout(props.columns))"
        />
      </div>
    </Transition>

    <DataTableChips
      v-if="chips.length"
      :chips="chips"
      :count="number(total)"
      :total="props.lazy ? undefined : number(rowsAll.length)"
      @remove="(key) => setFilter(key, undefined)"
      @clear="setFilters({})"
    />

    <div
      v-if="cards && (pull.distance.value || pull.refreshing.value)"
      class="data-table-pull"
      :style="{
        blockSize: pull.distance.value ? `${pull.distance.value}px` : 'var(--size-control-l)',
      }"
    >
      <Spinner size="s" immediate :label="t('common.dataTable.refreshing')" />
    </div>
    <DataTableCards
      v-if="cards"
      :rows="visible as Row[]"
      :columns="arranged.all"
      :loading="skeleton"
      :group-column="groupColumn"
      :empty-title="emptyTitle"
      :caption-id="`${id}-caption`"
      :label="props.label"
      :selected="selected"
      :selection-count="selectionCount"
      :total="total"
      :all-matching="allMatching"
      @touchstart.passive="pull.onTouchstart"
      @touchmove="pull.onTouchmove"
      @touchend="pull.onTouchend"
      @touchcancel="pull.onTouchend"
      @open="(row) => emit('row-click', row as T)"
      @select="(row, how) => selectRow(row, how)"
      @clear-selection="commitSelection(new Set())"
      @select-all="selectAllMatching"
    >
      <template #selection-actions>
        <slot name="selection-actions" :keys="[...selected]" :all="allMatching" />
      </template>
      <template #empty-action>
        <slot name="empty-action">
          <Button
            v-if="anyFilter"
            :label="t('common.dataTable.clearFilters')"
            fill="outlined"
            severity="secondary"
            size="s"
            @click="setFilters({})"
          />
        </slot>
      </template>
    </DataTableCards>

    <div
      v-else
      ref="scroller"
      class="data-table-scroll"
      :style="props.scrollHeight ? { maxBlockSize: props.scrollHeight } : undefined"
      :data-scrolls="props.scrollHeight ? '' : undefined"
      @scroll.passive="onScroll"
    >
      <table
        ref="table"
        class="data-table-table"
        :role="grid ? 'grid' : undefined"
        :aria-rowcount="grid ? total + 1 : undefined"
        :aria-multiselectable="grid && props.selectionMode === 'multiple' ? true : undefined"
        :style="tableStyle"
        :data-actions="hasActions || undefined"
        :data-freeze="frozenStart.length || frozenEnd.length ? '' : undefined"
        @contextmenu="onContextmenu"
        @keydown="onBodyKeydown"
      >
        <caption :id="`${id}-caption`" class="data-table-sr">
          {{
            !props.loading && !visible.length ? emptyTitle : props.label
          }}
        </caption>
        <colgroup>
          <col v-if="props.selectionMode !== 'none'" class="data-table-col-select" />
          <col v-if="props.expandable" class="data-table-col-toggle" />
          <col v-if="props.locked" class="data-table-col-toggle" />
          <col
            v-for="column in shown"
            :key="column.key"
            :style="
              column.width || column.frozen
                ? { inlineSize: `${column.width ?? FROZEN_WIDTH}px` }
                : undefined
            "
          />
          <col v-if="hasActions" class="data-table-col-actions" />
        </colgroup>
        <thead>
          <tr ref="headerRow" data-drop-zone="header" :role="grid ? 'row' : undefined">
            <th
              v-if="props.selectionMode !== 'none'"
              class="data-table-header data-table-utility data-table-select"
              scope="col"
              :role="grid ? 'columnheader' : undefined"
            >
              <Checkbox
                v-if="props.selectionMode === 'multiple'"
                :model-value="pageState === 'all'"
                :indeterminate="pageState === 'some'"
                :aria-label="t('common.dataTable.selectPage')"
                @update:model-value="togglePage"
              />
              <span v-else class="data-table-sr">{{ t("common.dataTable.selectUnit") }}</span>
            </th>
            <th
              v-if="props.expandable"
              class="data-table-header data-table-utility data-table-toggle"
              scope="col"
              :role="grid ? 'columnheader' : undefined"
            >
              <span class="data-table-sr">{{ t("common.dataTable.detailsColumn") }}</span>
            </th>
            <th
              v-if="props.locked"
              class="data-table-header data-table-utility data-table-lock"
              scope="col"
              :role="grid ? 'columnheader' : undefined"
            >
              <Icon name="lock" size="s" />
              <span class="data-table-sr">{{ t("common.dataTable.lockColumn") }}</span>
            </th>
            <DataTableHeaderCell
              v-for="column in shown"
              :key="column.key"
              :column="column"
              :sort="sortOf(column.key)"
              :sort-index="sortIndex(column.key)"
              :filterable="!!filterTypeOf(column) || !!column.groupable"
              :filter-active="isActive(filters[column.key])"
              :filter-open="filterMenu?.key === column.key"
              :grid="grid"
              :resizable="props.resizable"
              :movable="props.reorderable && !column.locked"
              :drop="
                reorder.target.value?.key === column.key &&
                reorder.target.value.position !== 'inside'
                  ? reorder.target.value.position
                  : undefined
              "
              :dragged="reorder.source.value === column.key"
              :frozen-style="frozenStyle(column)"
              :edge="frozenEdge(column)"
              :resizing="resizing?.key === column.key ? resizing.width : undefined"
              @sort="(additive) => onSort(column, additive)"
              @filter="
                (anchor) =>
                  (filterMenu =
                    filterMenu?.key === column.key ? undefined : { key: column.key, anchor })
              "
              @move="(direction) => onMove(column, direction)"
              @resize-step="(delta) => onResizeStep(column, delta)"
              @resize-start="(event, cell) => onResizeStart(event, column, cell)"
              @fit="onFit(column)"
              @drag-start="(event) => reorder.start(event, column.key)"
            />
            <th
              v-if="hasActions"
              class="data-table-header data-table-utility data-table-actions"
              scope="col"
              :role="grid ? 'columnheader' : undefined"
            >
              <span class="data-table-sr">{{ t("common.dataTable.actions") }}</span>
            </th>
          </tr>
          <tr v-if="props.filterRow" class="data-table-filter-row" :role="grid ? 'row' : undefined">
            <td v-for="utility in utilities" :key="utility" :role="grid ? 'gridcell' : undefined" />
            <td
              v-for="column in shown"
              :key="column.key"
              class="data-table-filter-cell"
              :data-frozen="column.frozen"
              :style="frozenStyle(column)"
              :role="grid ? 'gridcell' : undefined"
            >
              <InputText
                v-if="filterTypeOf(column) === 'text'"
                :model-value="rowFilterText(column)"
                :aria-label="t('common.dataTable.filterColumn', { column: column.label })"
                :placeholder="t('common.dataTable.contains')"
                variant="subtle"
                size="s"
                fluid
                @update:model-value="onRowFilterText(column, $event)"
              />
              <Select
                v-else-if="filterTypeOf(column) === 'values'"
                :model-value="rowFilterValues(column)"
                :options="rowFilterOptions(column)"
                :placeholder="t('common.dataTable.any')"
                multiple
                :aria-label="t('common.dataTable.filterColumn', { column: column.label })"
                variant="subtle"
                size="s"
                filter="none"
                fluid
                @update:model-value="onRowFilterValues(column, $event)"
              />
            </td>
            <td v-if="hasActions" :role="grid ? 'gridcell' : undefined" />
          </tr>
        </thead>

        <tbody v-if="skeleton" aria-hidden="true">
          <tr v-for="index in skeletonRows" :key="index" class="data-table-row data-table-skeleton">
            <td v-for="utility in utilities" :key="utility" />
            <td
              v-for="column in shown"
              :key="column.key"
              class="data-table-cell"
              :data-align="column.type === 'number' ? 'end' : 'start'"
            >
              <SkeletonShape :width="column.type === 'number' ? '50%' : '75%'" />
            </td>
            <td v-if="hasActions" />
          </tr>
        </tbody>

        <tbody v-else-if="!visible.length && !props.pinnedRows.length">
          <tr class="data-table-empty-row">
            <td :colspan="span">
              <div class="data-table-empty">
                <Icon
                  class="data-table-empty-icon"
                  :name="props.emptyIcon ?? (anyFilter ? 'filter_alt_off' : 'inbox')"
                  size="xl"
                />
                <p class="data-table-empty-title">{{ emptyTitle }}</p>
                <slot name="empty-action">
                  <Button
                    v-if="anyFilter"
                    :label="t('common.dataTable.clearFilters')"
                    fill="outlined"
                    severity="secondary"
                    size="s"
                    @click="setFilters({})"
                  />
                </slot>
              </div>
            </td>
          </tr>
        </tbody>

        <tbody v-else :data-dimmed="overlay || undefined">
          <DataTableRow
            v-for="row in pinned"
            :key="`pinned-${String(row.key)}`"
            :row="row"
            :index="-1"
            pinned
          >
            <template v-for="(_, name) in slots" #[name]="scope">
              <slot :name="name as 'detail'" v-bind="scope as { row: T }" />
            </template>
          </DataTableRow>
          <tr v-if="padTop" class="data-table-spacer" aria-hidden="true">
            <td :colspan="span" :style="{ blockSize: `${padTop}px` }" />
          </tr>
          <template
            v-for="entry in shownEntries"
            :key="entry.kind === 'group' ? `group-${entry.key}` : String(entry.row.key)"
          >
            <tr
              v-if="entry.kind === 'group'"
              class="data-table-group"
              :role="grid ? 'row' : undefined"
            >
              <th scope="rowgroup" :colspan="groupSpan" :role="grid ? 'rowheader' : undefined">
                <button
                  type="button"
                  class="data-table-group-toggle"
                  :aria-expanded="!collapsed.has(entry.key)"
                  :aria-label="
                    t('common.dataTable.groupLabel', {
                      value: groupLabel(entry),
                      count: entry.count,
                    })
                  "
                  @click="toggleGroup(entry.key)"
                >
                  <Icon
                    class="data-table-chevron"
                    name="chevron_right"
                    size="m"
                    :data-open="!collapsed.has(entry.key) || undefined"
                  />
                  <span class="data-table-group-label">{{ groupLabel(entry) }}</span>
                  <span class="data-table-group-count">{{ entry.count }}</span>
                </button>
              </th>
              <td
                v-for="column in totalColumns"
                :key="column.key"
                class="data-table-group-total"
                data-align="end"
                :role="grid ? 'gridcell' : undefined"
              >
                <template v-if="column.key in entry.totals">{{
                  t("common.dataTable.total", {
                    value: cellText(
                      entry.totals[column.key],
                      { ...column, type: "number" },
                      entry,
                      locale,
                      words,
                    ),
                  })
                }}</template>
              </td>
              <td v-if="hasActions" :role="grid ? 'gridcell' : undefined" />
            </tr>
            <DataTableRow v-else :row="entry.row" :index="entry.index" data-entry>
              <template v-for="(_, name) in slots" #[name]="scope">
                <slot :name="name as 'detail'" v-bind="scope as { row: T }" />
              </template>
            </DataTableRow>
          </template>
          <tr v-if="padBottom" class="data-table-spacer" aria-hidden="true">
            <td :colspan="span" :style="{ blockSize: `${padBottom}px` }" />
          </tr>
        </tbody>
      </table>

      <div v-if="overlay" class="data-table-overlay">
        <span class="data-table-overlay-card">
          <Spinner size="s" decorative immediate />
          {{ t("common.dataTable.loading", { label: props.label.toLocaleLowerCase() }) }}
        </span>
      </div>
    </div>

    <footer v-if="!skeleton && total > 0 && props.paging !== 'none'" class="data-table-footer">
      <LoadMore
        v-if="appending"
        :shown="visible.length"
        :total="total"
        :loading="props.loading && !!visible.length"
        @load="loadMore"
      />
      <Paginator
        v-else
        :page="page"
        :rows="perPage"
        :total="total"
        :rows-options="props.rowsOptions"
        @update:page="goTo"
        @update:rows="setRows"
      />
    </footer>

    <Popover
      v-model:open="filterOpen"
      :anchor="filterMenu?.anchor"
      :title="filterColumn?.label"
      placement="bottom-end"
    >
      <DataTableFilter
        v-if="filterColumn"
        :column="filterColumn"
        :type="filterTypeOf(filterColumn) ?? 'values'"
        :filter="filters[filterColumn.key]"
        :counts="countsFor(filterColumn)"
        :groupable="!!filterColumn.groupable"
        :grouped="groupBy === filterColumn.key"
        @apply="
          (filter) => {
            setFilter(filterColumn!.key, filter);
            filterMenu = undefined;
          }
        "
        @group="(on) => setGroupBy(on ? filterColumn!.key : undefined)"
      />
    </Popover>

    <Menu
      v-if="menu"
      v-model:open="menuOpen"
      :items="actionsOf(menu.row)"
      :label="t('common.dataTable.more', { name: rowName(menu.row) })"
      :subtitle="rowName(menu.row)"
      :point="menu.point ?? null"
      :anchor="menu.anchor ?? null"
      :focus="menu.anchor ? 'first' : 'menu'"
      @select="(item) => menu && onAction(item, menu.row)"
    />

    <DataTableSheet
      v-if="cards"
      v-model:open="sheetOpen"
      :columns="arranged.all"
      :sort="sort"
      :filters="filters"
      :count-for="countFor"
      :counts-for="countsFor"
      :describe="describe"
      @apply="applySheet"
    />
  </section>
</template>

<style scoped lang="scss" src="./DataTable.scss"></style>
