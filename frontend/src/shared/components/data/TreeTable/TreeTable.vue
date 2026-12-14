<script setup lang="ts" generic="T extends TreeTableRecord">
// Tree table (10.09): a tree with columns: assemblies and their parts,
// budgets and their lines. Every data table option (the table engine,
// use-table.ts), with nesting in place of grouping.
//
// Anatomy and expansion (10.09.1): the first column carries the indent (18
// per level), the toggle (chevron 16, a spinner while children load) and
// the icon; parents sum their leaves in the aggregate columns; an optional
// totals row. Always a treegrid: rows carry aria-level, aria-setsize,
// aria-posinset and aria-expanded; → opens, ← closes or moves to the
// parent, * opens the siblings. Selection, sort and filter respect the
// hierarchy (10.09.2): cascading checkboxes (optional, mixed parents),
// siblings sort among themselves, a filter keeps the path to each match
// (muted, open) or shows the matches alone with their path. Columns
// (10.09.3): the tree column is first, locked, at least 140; pages count
// roots. Structure (10.09.4): Add child, Indent, Outdent and Delete in the
// row's actions, Alt + ↑ ↓, Tab and Shift+Tab while editing the tree
// column, drag to move; the owner applies them (applyTreeMove helps).
// Phones (10.09.5): a drill-down list, or an indented list for shallow
// trees (TreeTableDrill).
import { computed, nextTick, provide, ref, shallowRef, watch, type ComputedRef } from "vue";

import { announce, useDragSort } from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { SelectButton } from "../../forms/SelectButton";
import { Menu, type MenuItem } from "../../overlays/Menu";
import { Button } from "../../primitives/Button";
import { Spinner } from "../../primitives/Spinner";
import { SkeletonShape } from "../../feedback/SkeletonShape";
import type {
  DataTableFilters,
  DataTableKey,
  DataTableQuery,
  DataTableSort,
  TableBaseProps,
} from "../DataTable";
import DataTableRow from "../DataTable/DataTableRow.vue";
import type { Column, Row, TreeRowInfo } from "../DataTable/table-context";
import { cellText } from "../DataTable/table-format";
import { filterRows, isActive, pageOf, sortRows } from "../DataTable/table-model";
import TableBars from "../DataTable/TableBars.vue";
import TableFooter from "../DataTable/TableFooter.vue";
import TableHead from "../DataTable/TableHead.vue";
import TableLayers from "../DataTable/TableLayers.vue";
import TableStatus from "../DataTable/TableStatus.vue";
import { engineKey, useTable, type TableEntry } from "../DataTable/use-table";

import TreeTableDrill from "./TreeTableDrill.vue";
import {
  canMoveTo,
  canOpen,
  cascadeSelect,
  childrenIn,
  depthOf,
  flattenTree,
  matchTree,
  cascadeStates,
  parentTotals,
  siblingsOf,
  structureMove,
  treeCellValue,
  treeTotals,
  walkRows,
  type TreeEntry,
  type TreeMatches,
  type TreeTableMove,
} from "./tree-table-model";
import type { TreeFilterMode, TreeTableProps, TreeTableRecord } from "./TreeTable.types";

const props = withDefaults(defineProps<TreeTableProps<T>>(), {
  total: undefined,
  lazy: false,
  loading: false,
  sort: undefined,
  multiSort: true,
  filters: undefined,
  filterRow: false,
  filterRowChips: false,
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
  emptyTitle: undefined,
  emptyIcon: undefined,
  refreshable: false,
  childrenField: "children",
  expandedRows: undefined,
  openLevel: 1,
  rootsLabel: undefined,
  expandTools: false,
  cascade: false,
  filterMode: "path",
  totalRow: false,
  structure: false,
  draggable: false,
  rowIcon: undefined,
  mobile: "drill",
  mobileWhen: "auto",
  mobileBelow: undefined,
});

const emit = defineEmits<{
  "update:sort": [sort: DataTableSort[]];
  "update:filters": [filters: DataTableFilters];
  "update:page": [page: number];
  "update:rowsPerPage": [rows: number];
  "update:selection": [keys: DataTableKey[]];
  "update:expanded": [keys: DataTableKey[]];
  "update:expandedRows": [keys: DataTableKey[]];
  "update:filterMode": [mode: TreeFilterMode];
  /** Lazy mode: load these roots. */
  query: [query: DataTableQuery];
  /** A parent with `hasChildren` opened: load its children, then call done (with them, or after adding them to the rows). */
  "load-children": [row: T, done: (children?: readonly T[]) => void];
  /** A row (a leaf on phones) was opened. */
  "row-click": [row: T];
  action: [item: MenuItem, row: T];
  "select-all": [];
  refresh: [done: () => void];
  "cell-edit": [edit: { row: T; column: string; value: unknown }];
  "row-edit": [edit: { row: T; values: Record<string, unknown> }];
  unlock: [row: T];
  relock: [row: T];
  /** Structure (10.09.4): move ROW before, after or inside TARGET. The owner applies it. */
  move: [move: TreeTableMove<T>];
  "add-child": [parent: T];
  delete: [row: T];
}>();

defineSlots<
  {
    toolbar?(): unknown;
    "selection-actions"?(props: { keys: DataTableKey[]; all: boolean }): unknown;
    detail?(props: { row: T }): unknown;
    "empty-action"?(): unknown;
  } & Partial<
    Record<`cell-${string}`, (props: { row: T; value: unknown; text: string }) => unknown>
  >
>();

// --- Children, loaded and opened ----------------------------------------------------------

const loaded = shallowRef(new Map<string, readonly Row[]>());
const loading = shallowRef(new Set<string>());
const childrenOf = computed(() => childrenIn<Row>(props.childrenField, loaded.value));
const children = (row: Row) => childrenOf.value(row);
const roots = computed(() => props.rows as readonly Row[]);
const allRows = computed(() => [...walkRows(roots.value, children)]);
const parentOf = computed(
  () =>
    new Map(
      allRows.value
        .filter((entry) => entry.ancestors.length)
        .map((entry) => [String(entry.row.key), entry.ancestors.at(-1) as Row]),
    ),
);
const depth = computed(() => depthOf(roots.value, children));

function initialOpen(): Set<DataTableKey> {
  if (props.expandedRows) return new Set(props.expandedRows);
  return new Set(
    allRows.value
      .filter((entry) => entry.ancestors.length + 1 < props.openLevel)
      .map((entry) => entry.row.key),
  );
}
const opened = shallowRef(initialOpen());
watch(
  () => props.expandedRows,
  (keys) => keys && (opened.value = new Set(keys)),
);
function setOpened(next: Set<DataTableKey>): void {
  opened.value = next;
  emit("update:expandedRows", [...next]);
}

/** Skeleton rows under a parent whose children are loading. */
const lazySkeletonRows = 2;

function load(row: Row): void {
  const key = String(row.key);
  if (loading.value.has(key)) return;
  loading.value = new Set([...loading.value, key]);
  emit("load-children", row as T, (found) => {
    if (found) loaded.value = new Map([...loaded.value, [key, found as readonly Row[]]]);
    loading.value = new Set([...loading.value].filter((item) => item !== key));
    setOpened(new Set([...opened.value, row.key]));
  });
}

function setOpen(row: Row, open: boolean): void {
  if (open && !children(row) && canOpen(row, children)) return load(row);
  const next = new Set(opened.value);
  if (open) next.add(row.key);
  else next.delete(row.key);
  setOpened(next);
}
const toggle = (row: Row) => setOpen(row, !opened.value.has(row.key));

function expandAll(): void {
  setOpened(
    new Set(
      allRows.value.filter((entry) => children(entry.row)?.length).map((entry) => entry.row.key),
    ),
  );
}
const collapseAll = () => setOpened(new Set());
function openToLevel(level: number): void {
  setOpened(
    new Set(
      allRows.value
        .filter((entry) => entry.ancestors.length + 1 < level && children(entry.row)?.length)
        .map((entry) => entry.row.key),
    ),
  );
}
function openSiblings(row: Row): void {
  const place = siblingsOf(roots.value, row.key, children);
  if (!place) return;
  const next = new Set(opened.value);
  for (const sibling of place.siblings) if (children(sibling)?.length) next.add(sibling.key);
  setOpened(next);
  for (const sibling of place.siblings)
    if (!children(sibling) && canOpen(sibling, children)) load(sibling);
}

// --- Columns: the tree column first and locked; parents sum their leaves ----------------

const totals = computed(() =>
  parentTotals(roots.value, children, props.columns as readonly Column[]),
);
const columns = computed<Column[]>(() =>
  (props.columns as readonly Column[]).map((column, index) => {
    let next: Column = column;
    if (index === 0) {
      next = {
        ...next,
        locked: true,
        hidden: false,
        minWidth: Math.max(column.minWidth ?? 0, tokenPx("--width-tree-table-column", 140)),
      };
    }
    if (column.aggregate) {
      next = { ...next, field: (row: Row) => treeCellValue(row, column, totals.value) };
    }
    return next;
  }),
);
// The engine reads the props; the columns are the tree's own.
const engineProps = new Proxy(props, {
  get: (target, key) => (key === "columns" ? columns.value : Reflect.get(target, key)),
}) as unknown as TableBaseProps<Row>;

// --- Filter mode --------------------------------------------------------------------------

const filterMode = ref<TreeFilterMode>(props.filterMode);
watch(
  () => props.filterMode,
  (mode) => (filterMode.value = mode),
);
function setFilterMode(mode: TreeFilterMode): void {
  filterMode.value = mode;
  emit("update:filterMode", mode);
}

// --- The tree's place for each row on screen ------------------------------------------------

// Set by the pipeline (below): the filter's matches and the body's rows.
let found!: ComputedRef<TreeMatches | undefined>;
let flat!: ComputedRef<TreeEntry<Row>[]>;
const filtering = computed(() => !!found.value);
const matchesOnly = computed(() => filtering.value && filterMode.value === "matches");

const iconOf = (row: Row, open: boolean, expandable: boolean) => {
  if (props.rowIcon === false) return undefined;
  if (props.rowIcon) return props.rowIcon(row as T, open);
  return expandable ? (open ? "folder_open" : "folder") : undefined;
};
const pathText = (ancestors: readonly Row[]) =>
  ancestors.map((row) => engine.rowName(row)).join(" › ");
function parentChain(row: Row): Row[] {
  const chain: Row[] = [];
  for (let at = parentOf.value.get(String(row.key)); at; at = parentOf.value.get(String(at.key)))
    chain.unshift(at);
  return chain;
}

const infos = computed(
  () =>
    new Map<string, TreeRowInfo & { entry: TreeEntry<Row> }>(
      flat.value.map((entry) => [
        String(entry.row.key),
        {
          level: entry.level,
          setsize: entry.setsize,
          posinset: entry.posinset,
          expandable: entry.expandable,
          expanded: entry.expanded,
          loading: loading.value.has(String(entry.row.key)),
          pathOnly: entry.pathOnly,
          path: matchesOnly.value && entry.ancestors.length ? pathText(entry.ancestors) : undefined,
          icon: iconOf(entry.row, entry.expanded, entry.expandable),
          entry,
        },
      ]),
    ),
);

// --- The engine ---------------------------------------------------------------------------

const structureOn = (row: Row) =>
  typeof props.structure === "function" ? props.structure(row as T) : props.structure;

const engine = useTable({
  props: engineProps,
  emit: emit as (event: string, ...args: unknown[]) => void,
  idPrefix: "tree-table",
  compact: { mode: () => props.mobileWhen, below: () => props.mobileBelow },
  role: ({ compact }) => (compact ? undefined : "treegrid"),
  pipeline: ({ rows, columns: shown, filters, sort, page, perPage, appending, day, locale }) => {
    const order = (list: readonly Row[]) =>
      props.lazy ? list : sortRows(list, sort.value, shown.value, locale.value);
    found = computed(() => {
      const active = !props.lazy && Object.values(filters.value).some(isActive);
      if (!active) return undefined;
      const passing = new Set(
        filterRows(
          allRows.value.map((entry) => entry.row),
          filters.value,
          shown.value,
          day,
          undefined,
          locale.value,
        ).map((row) => row.key),
      );
      return matchTree(rows.value, children, (row) => passing.has(row.key));
    });

    const tops = computed<readonly Row[]>(() => {
      const match = found.value;
      if (!match) return order(rows.value);
      if (filterMode.value === "matches")
        return order(
          allRows.value.filter((entry) => match.matches.has(entry.row.key)).map((e) => e.row),
        );
      return order(rows.value.filter((row) => match.shown.has(row.key)));
    });
    const total = computed(() =>
      props.lazy ? (props.total ?? rows.value.length) : tops.value.length,
    );
    const visible = computed<readonly Row[]>(() =>
      props.lazy || props.paging === "none"
        ? tops.value
        : pageOf(tops.value, page.value, perPage.value, appending.value),
    );
    flat = computed<TreeEntry<Row>[]>(() => {
      const match = found.value;
      if (match && filterMode.value === "matches") {
        return visible.value.map((row, index) => ({
          row,
          level: 1,
          parent: undefined,
          setsize: visible.value.length,
          posinset: index + 1,
          expandable: false,
          expanded: false,
          pathOnly: false,
          ancestors: allRows.value.find((entry) => entry.row.key === row.key)?.ancestors ?? [],
        }));
      }
      return flattenTree(visible.value, {
        children,
        isOpen: (row) => opened.value.has(row.key),
        shown: match?.shown,
        pathOnly: match?.path,
        order,
      });
    });
    const entries = computed<TableEntry[]>(() =>
      flat.value.map((entry, index) => ({ kind: "row", row: entry.row, index })),
    );
    const matches = computed(() => {
      const match = found.value;
      const every = allRows.value.map((entry) => entry.row);
      return match ? every.filter((row) => match.matches.has(row.key)) : every;
    });
    const counts = computed(() => ({
      matches: found.value ? found.value.matches.size : allRows.value.length,
      of: props.lazy ? undefined : allRows.value.length,
    }));
    return { matches, total, visible, entries, counts };
  },
  onKeydown: onTreeKeydown,
  context: {
    // Cascading: a parent shows checked when all its rows below are.
    isSelected: (key) =>
      engine.allMatching ||
      (states.value ? states.value.get(key) === "checked" : engine.selected.has(key)),
    selectRow: (row, how) => {
      if (props.cascade && engine.selectionMode === "multiple" && how.toggle) cascadeToggle(row);
      else engine.selectRow(row, how);
    },
    ...(props.locked
      ? {
          // A locked parent locks its rows below (10.09.4).
          lockReason: (row: Row) => {
            for (let at: Row | undefined = row; at; at = parentOf.value.get(String(at.key))) {
              const reason = props.locked?.(at as T);
              if (reason) return reason;
            }
            return undefined;
          },
        }
      : {}),
    ...(props.rowActions || props.structure
      ? {
          actions: actionsFor,
          onAction: onRowAction,
          // Structure actions live in the row's more menu (10.09.4), never inline.
          menuOnly: (item: MenuItem) => String(item.key ?? "").startsWith("tree-"),
        }
      : {}),
    tree: {
      column: computed(() => columns.value[0]?.key),
      info: (row) => infos.value.get(String(row.key)),
      toggle,
      mixed: (row) => states.value?.get(row.key) === "mixed",
      draggable: (row) =>
        !engine.compact &&
        !filtering.value &&
        (typeof props.draggable === "function" ? props.draggable(row as T) : props.draggable),
      dragStart: (event, row) => drag.start(event, row),
      drop: computed(() =>
        drag.target.value?.key === undefined
          ? undefined
          : { key: drag.target.value.key, position: drag.target.value.position },
      ),
      dragged: computed(() =>
        drag.source.value === undefined ? undefined : String(drag.source.value.key),
      ),
    },
  },
});
provide(engineKey, engine);
const { t } = engine;

// --- Selection: cascading ------------------------------------------------------------------

const cascading = computed(() => props.cascade && engine.selectionMode === "multiple");
const states = computed(() =>
  cascading.value ? cascadeStates(roots.value, engine.selected, children) : undefined,
);
function cascadeToggle(row: Row): void {
  engine.commitSelection(new Set(cascadeSelect(roots.value, engine.selected, row, children)));
}

// --- Structure: actions, keys, drag ---------------------------------------------------------

const rowAt = (key: DataTableKey) => engine.byKey.get(String(key));

function actionsFor(row: Row): readonly MenuItem[] {
  const own = props.rowActions?.(row as T) ?? [];
  if (!structureOn(row)) return own;
  const indent = structureMove(roots.value, row, "indent", children);
  const outdent = structureMove(roots.value, row, "outdent", children);
  const tree: MenuItem[] = [
    { key: "tree-add-child", label: t("common.treeTable.addChild"), icon: "add" },
    {
      key: "tree-indent",
      label: t("common.treeTable.indent"),
      icon: "format_indent_increase",
      disabled: !indent,
    },
    {
      key: "tree-outdent",
      label: t("common.treeTable.outdent"),
      icon: "format_indent_decrease",
      disabled: !outdent,
    },
    { key: "tree-delete", label: t("common.treeTable.delete"), icon: "delete", danger: true },
  ];
  return own.length ? [...own, { kind: "separator" }, ...tree] : tree;
}

function onRowAction(item: MenuItem, row: Row): void {
  switch (item.key) {
    case "tree-add-child":
      emit("add-child", row as T);
      break;
    case "tree-indent":
    case "tree-outdent":
      moveBy(row, item.key === "tree-indent" ? "indent" : "outdent");
      break;
    case "tree-delete":
      emit("delete", row as T);
      break;
    default:
      emit("action", item, row as T);
  }
}

function emitMove(move: TreeTableMove<Row>): void {
  emit("move", move as TreeTableMove<T>);
  const parent =
    move.position === "inside" ? move.target : parentOf.value.get(String(move.target.key));
  announce(
    parent
      ? t("common.tree.movedInto", {
          node: engine.rowName(move.row),
          parent: engine.rowName(parent),
        })
      : t("common.tree.moved", { node: engine.rowName(move.row) }),
  );
  // The owner applies it; the moved row keeps the focus (and its parent opens).
  if (move.position === "inside") setOpened(new Set([...opened.value, move.target.key]));
  const col = engine.active?.col ?? 0;
  nextTick(() => {
    const index = engine.dataRows.findIndex((item) => item.key === move.row.key);
    if (index >= 0 && engine.grid) engine.focusCell({ row: index, col });
  });
}

function moveBy(row: Row, kind: "indent" | "outdent" | "up" | "down"): boolean {
  const move = structureMove(roots.value, row, kind, children);
  if (move) emitMove(move);
  return !!move;
}

function onTreeKeydown(
  event: KeyboardEvent,
  at: { row: number; col: number },
  row: Row | undefined,
): boolean {
  if (!row) return false;
  const info = infos.value.get(String(row.key));
  if (engine.editing) {
    // Tab and Shift+Tab while editing the tree column: indent, outdent.
    if (event.key !== "Tab" || at.col !== 0 || !structureOn(row)) return false;
    event.preventDefault();
    engine.saveEdit();
    if (!engine.editing) moveBy(row, event.shiftKey ? "outdent" : "indent");
    return true;
  }
  const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
    if (!structureOn(row) || filtering.value) return false;
    event.preventDefault();
    moveBy(row, event.key === "ArrowUp" ? "up" : "down");
    return true;
  }
  if (event.key === "*") {
    event.preventDefault();
    openSiblings(row);
    return true;
  }
  if (event.key === " " && props.cascade && engine.selectionMode === "multiple") {
    event.preventDefault();
    cascadeToggle(row);
    return true;
  }
  if (!plain || at.col !== 0 || !info) return false;
  const rtl = getComputedStyle(event.target as HTMLElement).direction === "rtl";
  const key =
    rtl && (event.key === "ArrowLeft" || event.key === "ArrowRight")
      ? event.key === "ArrowLeft"
        ? "ArrowRight"
        : "ArrowLeft"
      : event.key;
  if (key === "ArrowRight" && info.expandable && !info.expanded) {
    event.preventDefault();
    setOpen(row, true);
    return true;
  }
  if (key === "ArrowLeft") {
    if (info.expanded && !info.pathOnly) {
      event.preventDefault();
      setOpen(row, false);
      return true;
    }
    const parent = info.entry?.parent;
    if (parent) {
      event.preventDefault();
      engine.focusCell({ row: engine.dataRows.indexOf(parent), col: 0 });
      return true;
    }
  }
  return false;
}

const body = ref<HTMLElement>();
const drag = useDragSort<Row>({
  zones: () => [body.value],
  positions: () => ["before", "inside", "after"],
  accept: (target, row) => {
    const over = target.key === undefined ? undefined : rowAt(target.key);
    return !!over && canMoveTo(row, over, children);
  },
  onDrop: (target, row) => {
    const over = target.key === undefined ? undefined : rowAt(target.key);
    if (over) emitMove({ row, target: over, position: target.position });
  },
});

// --- Toolbar tools, totals, phones ----------------------------------------------------------

const levelItems = computed<MenuItem[]>(() =>
  Array.from({ length: Math.max(1, depth.value - 1) }, (_, index) => ({
    key: `level-${index + 2}`,
    label: t("common.treeTable.level", { level: index + 2 }),
    run: () => openToLevel(index + 2),
  })),
);
const levelsOpen = ref(false);
const filterModes = computed(() => [
  { value: "path", label: t("common.treeTable.withPath"), icon: "account_tree" as const },
  { value: "matches", label: t("common.treeTable.matchesOnly"), icon: "list" as const },
]);

const totalValues = computed(() =>
  treeTotals(engine.visible, children, props.columns as readonly Column[]),
);
const totalLabel = computed(() =>
  t("common.treeTable.total", {
    count: engine.number(engine.visible.length),
    label: (props.rootsLabel ?? props.label).toLocaleLowerCase(),
  }),
);
const totalText = (column: Column) =>
  column.key in totalValues.value
    ? cellText(
        totalValues.value[column.key],
        { ...column, type: "number" },
        {} as Row,
        engine.locale,
        engine.words,
      )
    : "";

const drillDepth = ref(0);
const entryKey = (entry: TableEntry) =>
  entry.kind === "row" ? String(entry.row.key) : `group-${entry.key}`;
const rowSlots = (names: Record<string, unknown>) =>
  Object.keys(names).filter((name) => name === "detail" || name.startsWith("cell-"));
</script>

<template>
  <section
    :ref="(element) => (engine.root = element as HTMLElement)"
    class="data-table tree-table"
    :aria-labelledby="`${engine.id}-caption`"
    :aria-busy="props.loading || engine.pull.refreshing.value || undefined"
    :data-cards="engine.compact || undefined"
    :data-density="props.density"
    :data-lines="props.lines"
    :data-scrolled-start="engine.scrolled.start || undefined"
    :data-scrolled-end="engine.scrolled.end || undefined"
    :data-sorting="engine.sorting || undefined"
    :data-cells="engine.cellsOn || undefined"
  >
    <TableBars>
      <template v-if="$slots.toolbar" #toolbar><slot name="toolbar" /></template>
      <template v-if="(props.expandTools || engine.anyFilter) && !engine.compact" #tools>
        <SelectButton
          v-if="engine.anyFilter"
          :model-value="filterMode"
          :options="filterModes"
          :aria-label="t('common.treeTable.show')"
          size="s"
          @update:model-value="(mode) => setFilterMode(mode as TreeFilterMode)"
        />
        <template v-if="props.expandTools">
          <Button
            :label="t('common.treeTable.expandAll')"
            icon="unfold_more"
            fill="text"
            severity="secondary"
            size="s"
            @click="expandAll()"
          />
          <Button
            :label="t('common.treeTable.collapseAll')"
            icon="unfold_less"
            fill="text"
            severity="secondary"
            size="s"
            @click="collapseAll()"
          />
          <Menu
            v-if="depth > 2"
            v-model:open="levelsOpen"
            :items="levelItems"
            :label="t('common.treeTable.openToLevel')"
            placement="bottom-end"
          >
            <template #trigger="{ props: trigger }">
              <Button
                v-bind="trigger"
                :label="t('common.treeTable.openToLevel')"
                icon="expand_more"
                icon-position="end"
                fill="text"
                severity="secondary"
                size="s"
              />
            </template>
          </Menu>
        </template>
      </template>
      <template #selection-actions>
        <slot name="selection-actions" :keys="[...engine.selected]" :all="engine.allMatching" />
      </template>
    </TableBars>

    <TreeTableDrill
      v-if="engine.compact"
      v-model:depth="drillDepth"
      :roots="engine.visible"
      :children="children"
      :mode="props.mobile"
      :matches="filtering ? engine.matches : undefined"
      :chain-of="parentChain"
      :total-row="props.totalRow"
      @touchstart.passive="engine.pull.onTouchstart"
      @touchmove="engine.pull.onTouchmove"
      @touchend="engine.pull.onTouchend"
      @touchcancel="engine.pull.onTouchend"
      @open="(row) => emit('row-click', row as T)"
      @load="(row: Row) => setOpen(row, true)"
    >
      <template #empty-action>
        <slot name="empty-action">
          <Button
            v-if="engine.anyFilter"
            :label="t('common.dataTable.clearFilters')"
            fill="outlined"
            severity="secondary"
            size="s"
            @click="engine.setFilters({})"
          />
        </slot>
      </template>
    </TreeTableDrill>

    <div
      v-else
      :ref="(element) => (engine.scroller = element as HTMLElement)"
      class="data-table-scroll"
      :style="props.scrollHeight ? { maxBlockSize: props.scrollHeight } : undefined"
      :data-scrolls="props.scrollHeight ? '' : undefined"
      @scroll.passive="engine.onScroll()"
    >
      <table
        :ref="(element) => (engine.table = element as HTMLTableElement)"
        class="data-table-table"
        :role="engine.role"
        :aria-multiselectable="props.selectionMode === 'multiple' ? true : undefined"
        :style="engine.tableStyle"
        :data-actions="engine.hasActions || undefined"
        :data-freeze="engine.frozenStart.length || engine.frozenEnd.length ? '' : undefined"
        @contextmenu="engine.onContextmenu"
        @keydown="engine.onBodyKeydown"
      >
        <caption :id="`${engine.id}-caption`" class="data-table-sr">
          {{
            !props.loading && !engine.visible.length ? engine.emptyTitle : props.label
          }}
        </caption>
        <TableHead />

        <TableStatus v-if="engine.skeleton || (!engine.visible.length && !engine.pinned.length)">
          <template v-if="$slots['empty-action']" #empty-action>
            <slot name="empty-action" />
          </template>
        </TableStatus>

        <tbody
          v-else
          :ref="(element) => (body = element as HTMLElement)"
          data-drop-zone="tree"
          :data-dragging="drag.source.value ? '' : undefined"
        >
          <DataTableRow
            v-for="row in engine.pinned"
            :key="`pinned-${String(row.key)}`"
            :row="row"
            :index="-1"
            pinned
          >
            <template v-for="name in rowSlots($slots)" #[name]="scope">
              <slot :name="name as 'detail'" v-bind="scope as { row: T }" />
            </template>
          </DataTableRow>
          <tr v-if="engine.padTop" class="data-table-spacer" aria-hidden="true">
            <td :colspan="engine.span" :style="{ blockSize: `${engine.padTop}px` }" />
          </tr>
          <template v-for="entry in engine.shownEntries" :key="entryKey(entry)">
            <DataTableRow
              v-if="entry.kind === 'row'"
              :row="entry.row"
              :index="entry.index"
              data-entry
            >
              <template v-for="name in rowSlots($slots)" #[name]="scope">
                <slot :name="name as 'detail'" v-bind="scope as { row: T }" />
              </template>
            </DataTableRow>
            <!-- Lazy children (10.09.1): skeleton rows one level in while they load. -->
            <template v-if="entry.kind === 'row' && loading.has(String(entry.row.key))">
              <tr
                v-for="index in lazySkeletonRows"
                :key="`${entryKey(entry)}-skeleton-${index}`"
                class="tree-table-skeleton"
                aria-hidden="true"
              >
                <td v-for="utility in engine.utilities" :key="utility" />
                <td
                  v-for="(column, columnIndex) in engine.shown"
                  :key="column.key"
                  :data-align="column.type === 'number' ? 'end' : undefined"
                  :data-tree="columnIndex === 0 || undefined"
                  :style="
                    columnIndex === 0
                      ? { '--tree-level': (infos.get(String(entry.row.key))?.level ?? 1) + 1 }
                      : undefined
                  "
                >
                  <SkeletonShape :width="column.type === 'number' ? '40%' : '60%'" />
                </td>
                <td v-if="engine.hasActions" />
              </tr>
            </template>
          </template>
          <tr v-if="engine.padBottom" class="data-table-spacer" aria-hidden="true">
            <td :colspan="engine.span" :style="{ blockSize: `${engine.padBottom}px` }" />
          </tr>
        </tbody>

        <tfoot v-if="props.totalRow && engine.visible.length && !engine.skeleton">
          <tr class="tree-table-total" :role="engine.grid ? 'row' : undefined">
            <th
              scope="row"
              :colspan="engine.utilities.length + 1"
              :role="engine.grid ? 'rowheader' : undefined"
            >
              {{ totalLabel }}
            </th>
            <td
              v-for="column in engine.shown.slice(1)"
              :key="column.key"
              class="data-table-cell"
              :data-align="column.key in totalValues ? 'end' : undefined"
              :role="engine.grid ? 'gridcell' : undefined"
            >
              {{ totalText(column) }}
            </td>
            <td v-if="engine.hasActions" :role="engine.grid ? 'gridcell' : undefined" />
          </tr>
        </tfoot>
      </table>

      <div v-if="engine.overlay" class="data-table-overlay">
        <span class="data-table-overlay-card">
          <Spinner size="s" decorative immediate />
          {{ t("common.dataTable.loading", { label: props.label.toLocaleLowerCase() }) }}
        </span>
      </div>
    </div>

    <TableFooter v-if="!(engine.compact && drillDepth > 0)" :items-label="props.rootsLabel" />
    <TableLayers />
  </section>
</template>

<style scoped lang="scss" src="../DataTable/DataTable.scss"></style>
<style scoped lang="scss" src="./TreeTable.scss"></style>
