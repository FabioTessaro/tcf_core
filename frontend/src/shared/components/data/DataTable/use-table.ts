// The table engine: what the data table and the tree table share (docs/adr/0003).
// Column layout, sort, filters and page, selection, locks, editing, the grid
// keys, the context menu, the header's tools, frozen columns, loading,
// virtual rows, refresh, and the context the rows and cells read. Each
// table brings what differs: its pipeline (how filtered, sorted and paged
// rows become the body's entries), its role, and its own keys.
//
// The engine is returned through proxyRefs (refs unwrapped one level, as a
// component's setup) and provided to the shared template parts
// (TableBars, TableHead, TableStatus, TableFooter, TableLayers).
import { useVirtualizer } from "@tanstack/vue-virtual";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  proxyRefs,
  ref,
  shallowRef,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";

import {
  announce,
  useDragSort,
  useFieldId,
  usePersistedState,
  usePhone,
  usePullToRefresh,
  useTexts,
} from "@shared/composables";
import { formatList, formatNumber, today, tokenPx } from "@shared/utils";

import type { MenuItem } from "../../overlays/Menu";

import type {
  CardsMode,
  ColumnFilter,
  ColumnLayout,
  DataTableFilters,
  DataTableKey,
  DataTableSort,
  TableBaseProps,
} from "./DataTable.types";
import { tableKey, type Column, type Row, type TableContext } from "./table-context";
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
  isActive,
  nextSort,
  toTsv,
  valueCounts,
} from "./table-model";

/** One line of the body: a record, or a table's own kind (a group, …). */
export type TableEntry =
  | { kind: "row"; row: Row; index: number }
  | { kind: "group"; key: string; value: unknown; count: number; totals: Record<string, number> };

export interface PipelineInput {
  rows: ComputedRef<readonly Row[]>;
  columns: ComputedRef<readonly Column[]>;
  filters: ComputedRef<DataTableFilters>;
  /** The sort as applied (with the table's own first, such as the group column). */
  sort: ComputedRef<readonly DataTableSort[]>;
  page: ComputedRef<number>;
  perPage: ComputedRef<number>;
  /** Load more (pages add up) instead of the paginator. */
  appending: ComputedRef<boolean>;
  day: string;
  /** The portal's language, for the order of text. */
  locale: ComputedRef<string>;
}

export interface TablePipeline {
  /** The records matching the filters (client mode), for "All 240". */
  matches: ComputedRef<readonly Row[]>;
  /** What the paginator counts (records, or a tree's roots). */
  total: ComputedRef<number>;
  /** The records of the page (cards, the empty state, Load more). */
  visible: ComputedRef<readonly Row[]>;
  /** The body, in order. */
  entries: ComputedRef<readonly TableEntry[]>;
  /** The chips' count: matches of all (default: total of the rows given). */
  counts?: ComputedRef<{ matches: number; of: number | undefined }>;
}

type Emit = (event: string, ...args: unknown[]) => void;

export interface TableEngineOptions {
  props: TableBaseProps<Row>;
  emit: Emit;
  idPrefix: string;
  /** When the table takes its phone form (cards, the drill-down). */
  compact: { mode: () => CardsMode; below: () => number | undefined };
  pipeline: (input: PipelineInput) => TablePipeline;
  /** The table's role: grid or treegrid (one tab stop, arrow keys), or a plain table. */
  role: (state: { compact: boolean }) => "grid" | "treegrid" | undefined;
  /** The sort as applied (default: the user's). */
  sortFor?: (sort: readonly DataTableSort[]) => readonly DataTableSort[];
  /** Grouping, offered in the header filter (the data table's). */
  group?: { by: Ref<string | undefined>; set: (key: string | undefined) => void };
  /** Keys before the grid's own (a treegrid's → ← *): true when handled. */
  onKeydown?: (event: KeyboardEvent, at: CellPosition, row: Row | undefined) => boolean;
  /** More for the rows and cells (the tree's level, toggle, …). */
  context?: Partial<TableContext>;
}

export const FROZEN_WIDTH = 160;

export function useTable(options: TableEngineOptions) {
  const { props, emit } = options;
  const { t, locale } = useTexts(() => options.props.texts);
  const phone = usePhone();
  const id = useFieldId(options.idPrefix);
  const number = (value: number) => formatNumber(value, locale.value);
  const columnsAll = computed(() => props.columns as readonly Column[]);
  const rowsAll = computed(() => props.rows as readonly Row[]);
  const words = computed(() => ({ yes: t("common.dataTable.yes"), no: t("common.dataTable.no") }));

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
  const toggleLayoutColumn = (key: string, on: boolean) =>
    setLayout(toggleColumn(layout.value, key, on));
  const moveLayoutColumn = (key: string, target: string, position: "before" | "after") =>
    setLayout(moveColumn(layout.value, columnsAll.value as never, key, target, position));
  const resetLayout = () => setLayout(defaultLayout(props.columns));

  // --- The phone form: by phone, or by the table's own width -------------------------------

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

  const compactBelow = computed(
    () => options.compact.below() ?? tokenPx("--width-data-table-cards", 600),
  );
  const compact = computed(() => {
    switch (options.compact.mode()) {
      case "always":
        return true;
      case "never":
        return false;
      case "phone":
        return phone.value;
      default:
        return phone.value || width.value < compactBelow.value;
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
  const ownRows = ref(props.rowsPerPage ?? 20);
  watch(
    () => props.rowsPerPage,
    (value) => value !== undefined && (ownRows.value = value),
  );
  const perPage = computed(() => ownRows.value);
  const effectiveSort = computed(() => options.sortFor?.(sort.value) ?? sort.value);
  const appending = computed(() => compact.value || props.paging === "load-more");

  const day = today();
  const pipeline = options.pipeline({
    rows: rowsAll,
    columns: columnsAll,
    filters,
    sort: effectiveSort,
    page,
    perPage,
    appending,
    day,
    locale: computed(() => locale.value),
  });
  const { matches, total, visible, entries } = pipeline;
  const anyFilter = computed(() => Object.values(filters.value).some(isActive));
  const counts = computed(
    () =>
      pipeline.counts?.value ?? {
        matches: total.value,
        of: props.lazy ? undefined : rowsAll.value.length,
      },
  );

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

  // The rows fade 0.6 → 1 after a re-sort (160).
  const sorting = ref(false);
  function sortFade(): void {
    sorting.value = false;
    requestAnimationFrame(() => (sorting.value = true));
  }

  function goTo(next: number, append = false): void {
    ownPage.value = next;
    emit("update:page", next);
    appendNext = append;
    query();
  }

  function setSort(next: DataTableSort[]): void {
    rememberedSort.value = next;
    emit("update:sort", next);
    const parts = next.map((item) => {
      const column = columnsAll.value.find((entry) => entry.key === item.field);
      return t(
        item.order === "asc" ? "common.dataTable.sortAscending" : "common.dataTable.sortDescending",
        { column: column?.label ?? item.field },
      );
    });
    announce(
      parts.length
        ? t("common.dataTable.sortedBy", { columns: formatList(parts, locale.value) })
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
      nextTick(() => {
        const found = counts.value.matches;
        announce(found ? t("common.dataTable.results", found) : t("common.dataTable.resultsNone"));
      });
    }
  }

  function setFilter(key: string, filter: ColumnFilter | undefined): void {
    setFilters({ ...filters.value, [key]: filter ?? {} });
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

  // --- The rows on screen ----------------------------------------------------------------------

  const dataRows = computed(() =>
    entries.value
      .filter((entry): entry is Extract<TableEntry, { kind: "row" }> => entry.kind === "row")
      .map((entry) => entry.row),
  );
  const pinned = computed(() => (props.pinnedRows ?? []) as readonly Row[]);
  const byKey = computed(
    () => new Map([...dataRows.value, ...pinned.value].map((row) => [String(row.key), row])),
  );

  // --- Selection ---------------------------------------------------------------------------

  const selectionMode = computed(() => props.selectionMode ?? "none");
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
    announce(
      next.size
        ? t("common.dataTable.selectionCount", next.size)
        : t("common.dataTable.selectionCountNone"),
    );
  }
  const clearSelection = () => commitSelection(new Set());

  function selectRow(row: Row, how: { toggle?: boolean; range?: boolean; only?: boolean }): void {
    if (selectionMode.value === "none") return;
    if (selectionMode.value === "single" || how.only) {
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
    commitSelection(new Set(matches.value.map((row) => row.key)));
    allMatching.value = true;
  }

  const selectionCount = computed(() => (allMatching.value ? total.value : selected.value.size));
  const selecting = computed(() => selectionMode.value === "multiple" && selected.value.size > 0);

  /** With both rows and cells: what a drag selects (10.01.3). */
  const unit = ref<"rows" | "cells">(
    props.cellSelection && selectionMode.value === "none" ? "cells" : "rows",
  );
  const cellsOn = computed(
    () => !!props.cellSelection && (selectionMode.value === "none" || unit.value === "cells"),
  );

  // --- Expansion (the detail row) -----------------------------------------------------------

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
    emit("unlock", row);
    announce(t("common.dataTable.unlocked", { name: rowName(row) }));
  }
  function relock(row: Row): void {
    setUnlocked(row, false);
    emit("relock", row);
  }
  const lockReason = (row: Row) => options.context?.lockReason?.(row) ?? props.locked?.(row);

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
    if (!props.editMode || compact.value) return;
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
      (column) =>
        canEdit(row, column) && (props.editMode === "row" || column.key === target.column),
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
      emit("cell-edit", { row, column: target.column, value: changes[target.column] });
    } else if (props.editMode === "row" && Object.keys(changes).length) {
      emit("row-edit", { row, values: changes });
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

  const role = computed(() => options.role({ compact: compact.value }));
  const grid = computed(() => !!role.value);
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

  /** The range's outer edges this cell sits on ("t b s e"), drawn as one frame. */
  function cellRangeEdges(row: number, col: number): string | undefined {
    if (!inCellRange(row, col) || !rangeAnchor.value || !active.value) return undefined;
    const bounds = rangeBounds(rangeAnchor.value, active.value);
    const edges = [
      row === bounds.top && "t",
      row === bounds.bottom && "b",
      col === bounds.left && "s",
      col === bounds.right && "e",
    ].filter(Boolean);
    return edges.length ? edges.join(" ") : "in";
  }

  const table = ref<HTMLTableElement>();
  function cellElement(position: CellPosition): HTMLElement | undefined {
    const column = shown.value.at(position.col);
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
  /** Move the grid's focus to a cell (a treegrid's parent, a moved row). */
  function focusCell(position: CellPosition): void {
    active.value = position;
    rangeAnchor.value = position;
    nextTick(focusActive);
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
        const at = active.value ?? { row: 0, col: 0 };
        if (options.onKeydown?.(event, at, dataRows.value.at(at.row))) return;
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
    const row = dataRows.value.at(at.row);
    if (options.onKeydown?.(event, at, row)) return;
    const ctrl = event.ctrlKey || event.metaKey;
    if (ctrl && event.key.toLowerCase() === "c") {
      event.preventDefault();
      copyRange();
      return;
    }
    if ((event.key === "Enter" || event.key === "F2") && row) {
      event.preventDefault();
      startEdit(row, shown.value.at(at.col)?.key);
      return;
    }
    if (event.key === " " && row && selectionMode.value !== "none") {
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
  const actionsOf = (row: Row): readonly MenuItem[] =>
    options.context?.actions?.(row) ?? props.rowActions?.(row) ?? [];

  function rowFrom(target: EventTarget | null): Row | undefined {
    const key = (target as HTMLElement | null)?.closest<HTMLElement>("tr[data-key]")?.dataset.key;
    return key === undefined ? undefined : byKey.value.get(key);
  }

  function openMenu(row: Row, at: { point?: { x: number; y: number }; anchor?: HTMLElement }) {
    menu.value = { row, ...at };
    menuOpen.value = true;
  }

  function onContextmenu(event: MouseEvent): void {
    if (!props.contextMenu || event.shiftKey) return;
    const row = rowFrom(event.target);
    if (!row || !actionsOf(row).length) return;
    event.preventDefault();
    openMenu(row, { point: { x: event.clientX, y: event.clientY } });
  }

  function onBodyKeydown(event: KeyboardEvent): void {
    if (
      props.contextMenu &&
      ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")
    ) {
      const row = rowFrom(event.target);
      if (row && actionsOf(row).length) {
        event.preventDefault();
        openMenu(row, { anchor: event.target as HTMLElement });
        return;
      }
    }
    onGridKeydown(event);
  }

  function onAction(item: MenuItem, row: Row): void {
    const own = options.context?.onAction;
    if (own) own(item, row);
    else emit("action", item, row);
  }

  // --- Header: sorting, filters, resize, reorder ------------------------------------------

  const sortOf = (key: string) => sort.value.find((item) => item.field === key);
  const sortIndex = (key: string) =>
    sort.value.length > 1
      ? sort.value.findIndex((item) => item.field === key) + 1 || undefined
      : undefined;

  let swallowClick = false;
  function onSort(column: Column, additive: boolean): void {
    if (swallowClick) {
      swallowClick = false;
      return;
    }
    setSort(nextSort(sort.value, column.key, additive && props.multiSort !== false));
  }

  const filterMenu = ref<{ key: string; anchor: HTMLElement }>();
  const filterColumn = computed(() =>
    columnsAll.value.find((column) => column.key === filterMenu.value?.key),
  );
  function toggleFilterMenu(column: Column, anchor: HTMLElement): void {
    filterMenu.value =
      filterMenu.value?.key === column.key ? undefined : { key: column.key, anchor };
  }
  function closeFilterMenu(): void {
    filterMenu.value = undefined;
  }

  function countsFor(column: Column) {
    const type = filterTypeOf(column);
    if (type !== "values") return [];
    const others = props.lazy
      ? rowsAll.value
      : filterRows(rowsAll.value, filters.value, columnsAll.value, day, column.key, locale.value);
    const found = valueCounts(others, column);
    return column.filterOptions
      ? column.filterOptions.map((option) => ({
          value: option.value,
          count: found.find((item) => String(item.value) === String(option.value))?.count ?? 0,
          label: option.label,
        }))
      : found.map((item) => ({
          ...item,
          label: cellText(item.value, column, rowsAll.value[0] as Row, locale.value, words.value),
        }));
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
  const reorder = useDragSort<string>({
    zones: () => [headerRow.value],
    axis: "x",
    accept: (target, source) =>
      target.key !== source &&
      !columnsAll.value.find((column) => column.key === target.key)?.locked,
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

  // --- Frozen columns and utilities -------------------------------------------------------

  const frozenStart = computed(() =>
    shown.value.filter((column) => column.frozen === "start").slice(0, 2),
  );
  const frozenEnd = computed(() =>
    shown.value.filter((column) => column.frozen === "end").slice(-1),
  );
  const hasActions = computed(
    () => !!props.rowActions || !!options.context?.actions || props.editMode === "row",
  );

  function frozenStyle(column: Column): Record<string, string> | undefined {
    const start = frozenStart.value.findIndex((item) => item.key === column.key);
    if (start >= 0) {
      const before = frozenStart.value
        .slice(0, start)
        .reduce((sum, item) => sum + (item.width ?? FROZEN_WIDTH), 0);
      return { insetInlineStart: `calc(var(--data-table-utility) + ${before}px)` };
    }
    if (frozenEnd.value.some((item) => item.key === column.key))
      return { insetInlineEnd: "var(--data-table-actions-width)" };
    return undefined;
  }
  const frozenEdge = (column: Column) =>
    frozenStart.value.at(-1)?.key === column.key
      ? "start"
      : frozenEnd.value[0]?.key === column.key
        ? "end"
        : undefined;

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

  const hasLocks = computed(() => !!props.locked || !!options.context?.lockReason);
  const utilities = computed(() =>
    [
      selectionMode.value !== "none" ? "var(--size-data-table-select)" : "",
      props.expandable ? "var(--size-data-table-toggle)" : "",
      hasLocks.value ? "var(--size-data-table-toggle)" : "",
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
      "--data-table-utility": utilities.value.length
        ? `calc(${utilities.value.join(" + ")})`
        : "0px",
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

  const skeleton = computed(() => !!props.loading && !visible.value.length);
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
      !!props.virtual &&
      !!props.scrollHeight &&
      props.paging === "none" &&
      !options.group?.by.value &&
      !compact.value,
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
          .filter((entry): entry is TableEntry => !!entry)
      : entries.value,
  );
  const padTop = computed(() => virtualItems.value[0]?.start ?? 0);
  const padBottom = computed(() =>
    virtualOn.value ? virtualizer.value.getTotalSize() - (virtualItems.value.at(-1)?.end ?? 0) : 0,
  );

  // --- Context for rows and cells -----------------------------------------------------------

  provide(tableKey, {
    id,
    label: props.label,
    columns: shown,
    span,
    rowTone: (row) => props.rowTone?.(row),
    grid,
    selectionMode: () => selectionMode.value,
    rowName,
    isSelected: (key) => allMatching.value || selected.value.has(key),
    selectRow,
    expandable: () => !!props.expandable,
    isExpanded: (key) => expanded.value.has(key),
    toggleExpand,
    lockReason,
    hasLocks: () => hasLocks.value,
    isUnlocked: (key) => unlocked.value.has(key),
    canUnlock: (row) => !!props.canUnlock?.(row),
    unlock,
    relock,
    actions: actionsOf,
    hasActions: () => !!props.rowActions || !!options.context?.actions,
    onAction,
    rowLink: (row) => props.rowLink?.(row),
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
    cellRangeEdges,
    cellPointerdown,
    cellPointerenter,
    frozenStyle,
    frozenEdge,
    ...options.context,
  } satisfies TableContext);

  // --- Phones: the sort & filter sheet, refresh --------------------------------------------

  const sheetOpen = ref(false);
  const countFor = (next: DataTableFilters) =>
    props.lazy
      ? undefined
      : filterRows(rowsAll.value, next, columnsAll.value, day, undefined, locale.value).length;
  function applySheet(next: { sort: DataTableSort[]; filters: DataTableFilters }): void {
    ownFilters.value = next.filters;
    emit("update:filters", next.filters);
    setSort(next.sort);
    sheetOpen.value = false;
  }

  // Refresh (10.01.8): the toolbar button anywhere; on phones also a pull from
  // the top of the nearest scrolling ancestor (touch only).
  const pageScroller = ref<HTMLElement | null>(null);
  onMounted(() => {
    let node = root.value?.parentElement;
    while (node && !/(auto|scroll)/.test(getComputedStyle(node).overflowY))
      node = node.parentElement;
    pageScroller.value = node ?? (document.scrollingElement as HTMLElement | null);
  });
  const pull = usePullToRefresh(pageScroller, {
    enabled: () => !!props.refreshable && compact.value,
    onRefresh: () => new Promise<void>((resolve) => emit("refresh", resolve)),
  });

  const overlay = ref(false);
  let overlayTimer = 0;
  // A refresh (the toolbar button) replaces the rows too: the same overlay.
  watch(
    () => !!props.loading || (!compact.value && pull.refreshing.value),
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

  return proxyRefs({
    props,
    id,
    t,
    locale,
    words,
    number,
    columnsAll,
    rowsAll,
    // layout
    layout,
    arranged,
    shown,
    resizing,
    setLayout,
    toggleLayoutColumn,
    moveLayoutColumn,
    resetLayout,
    // phone form
    root,
    compact,
    // sort, filters, page
    sort,
    filters,
    page,
    perPage,
    appending,
    matches,
    total,
    visible,
    entries,
    counts,
    anyFilter,
    sorting,
    setSort,
    setFilters,
    setFilter,
    goTo,
    setRows,
    loadMore,
    query,
    group: options.group,
    // rows
    dataRows,
    pinned,
    byKey,
    // selection
    selectionMode,
    selected,
    allMatching,
    selectRow,
    commitSelection,
    clearSelection,
    pageState,
    togglePage,
    selectAllMatching,
    selectionCount,
    selecting,
    unit,
    cellsOn,
    // expansion, locks, editing
    expanded,
    toggleExpand,
    rowName,
    lockReason,
    unlocked,
    unlock,
    relock,
    editing,
    startEdit,
    saveEdit,
    cancelEdit,
    // grid
    role,
    grid,
    active,
    table,
    focusCell,
    focusActive,
    onBodyKeydown,
    onContextmenu,
    // menus and actions
    menu,
    menuOpen,
    openMenu,
    actionsOf,
    onAction,
    // header
    sortOf,
    sortIndex,
    onSort,
    filterMenu,
    filterColumn,
    toggleFilterMenu,
    closeFilterMenu,
    countsFor,
    describe,
    chips,
    rowFilterText,
    onRowFilterText,
    rowFilterValues,
    rowFilterOptions,
    onRowFilterValues,
    onResizeStart,
    onResizeStep,
    onFit,
    onMove,
    headerRow,
    reorder,
    // frozen and utilities
    frozenStart,
    frozenEnd,
    frozenStyle,
    frozenEdge,
    hasActions,
    scrolled,
    scroller,
    onScroll,
    utilities,
    hasLocks,
    span,
    tableStyle,
    linkColumn,
    // loading and empty
    skeleton,
    overlay,
    emptyTitle,
    skeletonRows,
    // virtual
    virtualOn,
    shownEntries,
    padTop,
    padBottom,
    // phones
    sheetOpen,
    countFor,
    applySheet,
    pull,
  });
}

export type TableEngine = ReturnType<typeof useTable>;

/** The engine, for the shared template parts. */
export const engineKey: InjectionKey<TableEngine> = Symbol("table-engine");
