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
// selection (docs/adr/0003). What it shares with the tree table is the
// table engine (use-table.ts); grouping and cards are its own.
import { computed, provide, ref, shallowRef, useSlots, watch } from "vue";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import DataTableCards from "./DataTableCards.vue";
import DataTableRow from "./DataTableRow.vue";
import type {
  DataTableFilters,
  DataTableKey,
  DataTableProps,
  DataTableQuery,
  DataTableRecord,
  DataTableSort,
  TableBaseProps,
} from "./DataTable.types";
import type { MenuItem } from "../../overlays/Menu";
import { type Row } from "./table-context";
import { cellText } from "./table-format";
import { filterRows, groupRows, pageOf, sortRows } from "./table-model";
import TableBars from "./TableBars.vue";
import TableFooter from "./TableFooter.vue";
import TableHead from "./TableHead.vue";
import TableLayers from "./TableLayers.vue";
import TableStatus from "./TableStatus.vue";
import { engineKey, useTable, type TableEntry } from "./use-table";

const props = withDefaults(defineProps<DataTableProps<T>>(), {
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

// --- Grouping (10.01.6) --------------------------------------------------------------------

const groupBy = ref(props.groupBy);
watch(
  () => props.groupBy,
  (value) => (groupBy.value = value),
);
const groupColumn = computed(() => props.columns.find((column) => column.key === groupBy.value));
const collapsed = shallowRef(new Set<string>());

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
  engine.closeFilterMenu();
  engine.query();
}

// --- The engine, with the data table's pipeline -------------------------------------------

const engine = useTable({
  props: props as unknown as TableBaseProps<Row>,
  emit: emit as (event: string, ...args: unknown[]) => void,
  idPrefix: "data-table",
  compact: { mode: () => props.cards, below: () => props.cardsBelow },
  role: ({ compact }) =>
    !compact && (!!props.editMode || props.cellSelection) ? "grid" : undefined,
  // The group column sorts first (its own direction, or ascending).
  sortFor: (sort) => {
    if (!groupBy.value) return sort;
    const own = sort.find((item) => item.field === groupBy.value);
    return [own ?? { field: groupBy.value, order: "asc" }, ...sort.filter((item) => item !== own)];
  },
  group: { by: groupBy, set: setGroupBy },
  pipeline: ({ rows, columns, filters, sort, page, perPage, appending, day, locale }) => {
    const matches = computed(() =>
      props.lazy
        ? rows.value
        : filterRows(rows.value, filters.value, columns.value, day, undefined, locale.value),
    );
    const sorted = computed(() =>
      props.lazy ? rows.value : sortRows(matches.value, sort.value, columns.value, locale.value),
    );
    const total = computed(() => props.total ?? matches.value.length);
    const visible = computed<readonly Row[]>(() =>
      props.lazy || props.paging === "none"
        ? sorted.value
        : pageOf(sorted.value, page.value, perPage.value, appending.value),
    );
    // Groups count and total the whole filtered set, not the page.
    const groupTotals = computed(() => {
      const column = groupColumn.value as Row extends never
        ? never
        : (typeof columns.value)[number];
      return column
        ? new Map(
            groupRows(matches.value, column, columns.value).map((group) => [group.key, group]),
          )
        : undefined;
    });
    const entries = computed<TableEntry[]>(() => {
      const list: TableEntry[] = [];
      let index = 0;
      const pushRows = (items: readonly Row[]) => {
        for (const row of items) list.push({ kind: "row", row, index: index++ });
      };
      const column = groupColumn.value as (typeof columns.value)[number] | undefined;
      if (!column) {
        pushRows(visible.value);
        return list;
      }
      for (const group of groupRows(visible.value, column, columns.value)) {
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
    return { matches, total, visible, entries };
  },
});
provide(engineKey, engine);
const { t } = engine;

// A group row: its label spans up to the first column with a total; the
// totals then sit under their columns.
const firstTotal = computed(() => {
  const at = engine.shown.findIndex((column) => column.aggregate);
  return at < 0 ? engine.shown.length : at;
});
const groupSpan = computed(() => engine.utilities.length + firstTotal.value);
const totalColumns = computed(() => engine.shown.slice(firstTotal.value));
const groupLabel = (value: unknown) => {
  const column = groupColumn.value as (typeof engine.shown)[number] | undefined;
  if (!column) return String(value ?? "");
  return cellText(value, column, engine.dataRows[0] as Row, engine.locale, engine.words) || "—";
};
const groupTotal = (value: number | undefined, column: (typeof engine.shown)[number]) =>
  t("common.dataTable.total", {
    value: cellText(value, { ...column, type: "number" }, {} as Row, engine.locale, engine.words),
  });

const rowSlots = computed(() =>
  Object.keys(slots).filter((name) => name === "detail" || name.startsWith("cell-")),
);
</script>

<template>
  <section
    :ref="(element) => (engine.root = element as HTMLElement)"
    class="data-table"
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
      <template #selection-actions>
        <slot name="selection-actions" :keys="[...engine.selected]" :all="engine.allMatching" />
      </template>
    </TableBars>

    <DataTableCards
      v-if="engine.compact"
      :rows="engine.visible as Row[]"
      :columns="engine.arranged.all"
      :loading="engine.skeleton"
      :group-column="groupColumn as never"
      :empty-title="engine.emptyTitle"
      :caption-id="`${engine.id}-caption`"
      :label="props.label"
      :selected="engine.selected"
      :selection-count="engine.selectionCount"
      :total="engine.total"
      :all-matching="engine.allMatching"
      @touchstart.passive="engine.pull.onTouchstart"
      @touchmove="engine.pull.onTouchmove"
      @touchend="engine.pull.onTouchend"
      @touchcancel="engine.pull.onTouchend"
      @open="(row) => emit('row-click', row as T)"
      @select="(row, how) => engine.selectRow(row, how)"
      @clear-selection="engine.clearSelection()"
      @select-all="engine.selectAllMatching()"
    >
      <template #selection-actions>
        <slot name="selection-actions" :keys="[...engine.selected]" :all="engine.allMatching" />
      </template>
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
    </DataTableCards>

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
        :aria-rowcount="engine.grid ? engine.total + 1 : undefined"
        :aria-multiselectable="engine.grid && props.selectionMode === 'multiple' ? true : undefined"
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

        <tbody v-else>
          <DataTableRow
            v-for="row in engine.pinned"
            :key="`pinned-${String(row.key)}`"
            :row="row"
            :index="-1"
            pinned
          >
            <template v-for="name in rowSlots" #[name]="scope">
              <slot :name="name as 'detail'" v-bind="scope as { row: T }" />
            </template>
          </DataTableRow>
          <tr v-if="engine.padTop" class="data-table-spacer" aria-hidden="true">
            <td :colspan="engine.span" :style="{ blockSize: `${engine.padTop}px` }" />
          </tr>
          <template
            v-for="entry in engine.shownEntries"
            :key="entry.kind === 'group' ? `group-${entry.key}` : String(entry.row.key)"
          >
            <tr
              v-if="entry.kind === 'group'"
              class="data-table-group"
              :role="engine.grid ? 'row' : undefined"
            >
              <th
                scope="rowgroup"
                :colspan="groupSpan"
                :role="engine.grid ? 'rowheader' : undefined"
              >
                <button
                  type="button"
                  class="data-table-group-toggle"
                  :aria-expanded="!collapsed.has(entry.key)"
                  :aria-label="
                    t('common.dataTable.groupLabel', {
                      value: groupLabel(entry.value),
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
                  <span class="data-table-group-label">{{ groupLabel(entry.value) }}</span>
                  <span class="data-table-group-count">{{ engine.number(entry.count) }}</span>
                </button>
              </th>
              <td
                v-for="column in totalColumns"
                :key="column.key"
                class="data-table-group-total"
                data-align="end"
                :role="engine.grid ? 'gridcell' : undefined"
              >
                <template v-if="column.key in entry.totals">{{
                  groupTotal(entry.totals[column.key], column)
                }}</template>
              </td>
              <td v-if="engine.hasActions" :role="engine.grid ? 'gridcell' : undefined" />
            </tr>
            <DataTableRow v-else :row="entry.row" :index="entry.index" data-entry>
              <template v-for="name in rowSlots" #[name]="scope">
                <slot :name="name as 'detail'" v-bind="scope as { row: T }" />
              </template>
            </DataTableRow>
          </template>
          <tr v-if="engine.padBottom" class="data-table-spacer" aria-hidden="true">
            <td :colspan="engine.span" :style="{ blockSize: `${engine.padBottom}px` }" />
          </tr>
        </tbody>
      </table>

      <div v-if="engine.overlay" class="data-table-overlay">
        <span class="data-table-overlay-card">
          <Spinner size="s" decorative immediate />
          {{ t("common.dataTable.loading", { label: props.label.toLocaleLowerCase() }) }}
        </span>
      </div>
    </div>

    <TableFooter />
    <TableLayers />
  </section>
</template>

<style scoped lang="scss" src="./DataTable.scss"></style>
