<script setup lang="ts">
// A table's column widths and head (10.01.1, 10.01.4, 10.01.5): the utility
// headers (select page, details, lock), a header cell per shown column
// (sort, filter, resize, reorder), the actions header, and the optional
// filter row. Shared by the data and tree tables (the table engine).
// Internal.
import { inject } from "vue";

import { Checkbox } from "../../forms/Checkbox";
import { InputText } from "../../forms/InputText";
import { Select } from "../../forms/Select";
import { Icon } from "../../primitives/Icon";

import DataTableHeaderCell from "./DataTableHeaderCell.vue";
import { filterTypeOf, isActive } from "./table-model";
import { engineKey, FROZEN_WIDTH } from "./use-table";

const engine = inject(engineKey);
if (!engine) throw new Error("TableHead is internal to the tables");
const { t } = engine;

const headerRole = (role: string) => (engine.grid ? role : undefined);
</script>

<template>
  <colgroup>
    <col v-if="engine.selectionMode !== 'none'" class="data-table-col-select" />
    <col v-if="engine.props.expandable" class="data-table-col-toggle" />
    <col v-if="engine.hasLocks" class="data-table-col-toggle" />
    <col
      v-for="column in engine.shown"
      :key="column.key"
      :style="
        column.width || column.frozen
          ? { inlineSize: `${column.width ?? FROZEN_WIDTH}px` }
          : undefined
      "
    />
    <col v-if="engine.hasActions" class="data-table-col-actions" />
  </colgroup>
  <thead>
    <tr
      :ref="(element) => (engine!.headerRow = element as HTMLElement)"
      data-drop-zone="header"
      :role="headerRole('row')"
    >
      <th
        v-if="engine.selectionMode !== 'none'"
        class="data-table-header data-table-utility data-table-select"
        scope="col"
        :role="headerRole('columnheader')"
      >
        <Checkbox
          v-if="engine.selectionMode === 'multiple'"
          :model-value="engine.pageState === 'all'"
          :indeterminate="engine.pageState === 'some'"
          :aria-label="t('common.dataTable.selectPage')"
          @update:model-value="engine.togglePage()"
        />
        <span v-else class="data-table-sr">{{ t("common.dataTable.selectUnit") }}</span>
      </th>
      <th
        v-if="engine.props.expandable"
        class="data-table-header data-table-utility data-table-toggle"
        scope="col"
        :role="headerRole('columnheader')"
      >
        <span class="data-table-sr">{{ t("common.dataTable.detailsColumn") }}</span>
      </th>
      <th
        v-if="engine.hasLocks"
        class="data-table-header data-table-utility data-table-lock"
        scope="col"
        :role="headerRole('columnheader')"
      >
        <Icon name="lock" size="s" />
        <span class="data-table-sr">{{ t("common.dataTable.lockColumn") }}</span>
      </th>
      <DataTableHeaderCell
        v-for="column in engine.shown"
        :key="column.key"
        :column="column"
        :sort="engine.sortOf(column.key)"
        :sort-index="engine.sortIndex(column.key)"
        :filterable="!!filterTypeOf(column) || (!!column.groupable && !!engine.group)"
        :filter-active="isActive(engine.filters[column.key])"
        :filter-open="engine.filterMenu?.key === column.key"
        :grid="engine.grid"
        :resizable="!!engine.props.resizable"
        :movable="!!engine.props.reorderable && !column.locked"
        :drop="
          engine.reorder.target.value?.key === column.key &&
          engine.reorder.target.value.position !== 'inside'
            ? engine.reorder.target.value.position
            : undefined
        "
        :dragged="engine.reorder.source.value === column.key"
        :frozen-style="engine.frozenStyle(column)"
        :edge="engine.frozenEdge(column)"
        :resizing="engine.resizing?.key === column.key ? engine.resizing.width : undefined"
        @sort="(additive) => engine?.onSort(column, additive)"
        @filter="(anchor) => engine?.toggleFilterMenu(column, anchor)"
        @move="(direction) => engine?.onMove(column, direction)"
        @resize-step="(delta) => engine?.onResizeStep(column, delta)"
        @resize-start="(event, cell) => engine?.onResizeStart(event, column, cell)"
        @fit="engine.onFit(column)"
        @drag-start="(event) => engine?.reorder.start(event, column.key)"
      />
      <th
        v-if="engine.hasActions"
        class="data-table-header data-table-utility data-table-actions"
        scope="col"
        :role="headerRole('columnheader')"
      >
        <span class="data-table-sr">{{ t("common.dataTable.actions") }}</span>
      </th>
    </tr>
    <tr v-if="engine.props.filterRow" class="data-table-filter-row" :role="headerRole('row')">
      <td v-for="utility in engine.utilities" :key="utility" :role="headerRole('gridcell')" />
      <td
        v-for="column in engine.shown"
        :key="column.key"
        class="data-table-filter-cell"
        :data-frozen="column.frozen"
        :style="engine.frozenStyle(column)"
        :role="headerRole('gridcell')"
      >
        <InputText
          v-if="filterTypeOf(column) === 'text'"
          :model-value="engine.rowFilterText(column)"
          :aria-label="t('common.dataTable.filterColumn', { column: column.label })"
          :placeholder="t('common.dataTable.contains')"
          variant="subtle"
          size="s"
          fluid
          @update:model-value="engine.onRowFilterText(column, $event)"
        />
        <Select
          v-else-if="filterTypeOf(column) === 'values'"
          :model-value="engine.rowFilterValues(column)"
          :options="engine.rowFilterOptions(column)"
          :placeholder="t('common.dataTable.any')"
          multiple
          :multiple-display="engine.props.filterRowChips ? 'chips' : 'text'"
          :aria-label="t('common.dataTable.filterColumn', { column: column.label })"
          variant="subtle"
          size="s"
          filter="none"
          fluid
          @update:model-value="engine.onRowFilterValues(column, $event)"
        />
      </td>
      <td v-if="engine.hasActions" :role="headerRole('gridcell')" />
    </tr>
  </thead>
</template>

<style scoped lang="scss" src="./TableHead.scss"></style>
