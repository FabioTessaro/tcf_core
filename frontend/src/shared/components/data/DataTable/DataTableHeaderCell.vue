<script setup lang="ts">
// A data table header cell (10.01.1, 10.01.4, 10.01.5): the label (11 / 600)
// with the unit, a sort button (14 accent arrow; a small order number when
// several columns sort; a muted double arrow on hover while unsorted), the
// filter button (14, filled when active), the resize handle (8 hit, a 2
// accent line, the width in a tooltip while dragging; double-click fits),
// and the accent line where a dragged header would land. Keys: Ctrl + ← →
// moves the column, Alt + ← → resizes it. Internal to DataTable.
import { computed, ref } from "vue";

import { Icon } from "../../primitives/Icon";

import { useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";
import type { DataTableSort } from "./DataTable.types";
import type { Column } from "./table-context";
import { alignOf } from "./table-format";

const props = defineProps<{
  column: Column;
  sort: DataTableSort | undefined;
  /** 1-based place among several sorted columns; undefined with one. */
  sortIndex: number | undefined;
  filterable: boolean;
  filterActive: boolean;
  filterOpen: boolean;
  grid: boolean;
  resizable: boolean;
  /** Can be dragged (reorderable and not locked). */
  movable: boolean;
  /** Where a dragged header would land. */
  drop: "before" | "after" | undefined;
  dragged: boolean;
  frozenStyle: Record<string, string> | undefined;
  edge: "start" | "end" | undefined;
  /** The live width while resizing, for the tooltip. */
  resizing: number | undefined;
}>();

const emit = defineEmits<{
  sort: [additive: boolean];
  filter: [anchor: HTMLElement];
  move: [direction: -1 | 1];
  "resize-step": [delta: number];
  "resize-start": [event: PointerEvent, cell: HTMLElement];
  fit: [];
  "drag-start": [event: PointerEvent];
}>();

const { t, locale } = useTexts();
const number = (value: number) => formatNumber(value, locale.value);
const cell = ref<HTMLElement>();

const ariaSort = computed(() =>
  props.sort ? (props.sort.order === "asc" ? "ascending" : "descending") : undefined,
);
const filterLabel = computed(() =>
  t(props.filterActive ? "common.dataTable.filterActive" : "common.dataTable.filterColumn", {
    column: props.column.label,
  }),
);

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const direction = event.key === "ArrowLeft" ? -1 : 1;
  if (event.ctrlKey && props.movable) emit("move", direction);
  else if (event.altKey && props.resizable) emit("resize-step", direction * 8);
  else return;
  event.preventDefault();
  event.stopPropagation();
}

function onPointerdown(event: PointerEvent): void {
  if (
    !props.movable ||
    (event.target as HTMLElement).closest(".data-table-resize, .data-table-filter-button")
  ) {
    return;
  }
  emit("drag-start", event);
}
</script>

<template>
  <th
    ref="cell"
    class="data-table-header"
    scope="col"
    :role="props.grid ? 'columnheader' : undefined"
    :aria-sort="ariaSort"
    :data-column="props.column.key"
    :data-align="alignOf(props.column)"
    :data-frozen="props.column.frozen"
    :data-edge="props.edge"
    :data-drop="props.drop"
    :data-dragged="props.dragged || undefined"
    :data-drag-key="props.movable ? props.column.key : undefined"
    :data-sorted="props.sort ? '' : undefined"
    :style="props.frozenStyle"
    @keydown="onKeydown"
    @pointerdown="onPointerdown"
  >
    <span class="data-table-header-inner">
      <button
        v-if="props.column.sortable"
        type="button"
        class="data-table-sort"
        @click="emit('sort', $event.shiftKey)"
      >
        <span class="data-table-header-label">{{ props.column.label }}</span>
        <span v-if="props.column.unit" class="data-table-unit"
          ><span class="data-table-sr">(</span>{{ props.column.unit
          }}<span class="data-table-sr">)</span></span
        >
        <Icon
          v-if="props.sort"
          class="data-table-sort-icon"
          :name="props.sort.order === 'asc' ? 'arrow_upward' : 'arrow_downward'"
          size="s"
        />
        <Icon v-else class="data-table-sort-hint" name="unfold_more" size="s" />
        <span
          v-if="props.sort && props.sortIndex"
          class="data-table-sort-index"
          aria-hidden="true"
          >{{ number(props.sortIndex) }}</span
        >
      </button>
      <span v-else class="data-table-header-label"
        >{{ props.column.label
        }}<span v-if="props.column.unit" class="data-table-unit"
          ><span class="data-table-sr">(</span>{{ props.column.unit
          }}<span class="data-table-sr">)</span></span
        ></span
      >
      <button
        v-if="props.filterable"
        type="button"
        class="data-table-filter-button"
        aria-haspopup="dialog"
        :aria-expanded="props.filterOpen"
        :aria-label="filterLabel"
        :data-active="props.filterActive || undefined"
        @click="emit('filter', $event.currentTarget as HTMLElement)"
      >
        <Icon name="filter_alt" size="s" :filled="props.filterActive" />
      </button>
    </span>
    <span
      v-if="props.resizable"
      class="data-table-resize"
      aria-hidden="true"
      :data-resizing="props.resizing !== undefined || undefined"
      @pointerdown.stop="cell && emit('resize-start', $event, cell)"
      @dblclick.stop="emit('fit')"
    >
      <span v-if="props.resizing !== undefined" class="data-table-resize-tip">{{
        t("common.dataTable.width", { width: props.resizing })
      }}</span>
    </span>
  </th>
</template>

<style scoped lang="scss" src="./DataTableHeaderCell.scss"></style>
