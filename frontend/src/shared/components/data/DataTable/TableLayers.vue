<script setup lang="ts">
// A table's floating layers: the header filter (a popover with the column's
// filter, and Group by where the table groups), the rows' context menu
// (right-click, Shift + F10), and on phones the sort & filter sheet. Shared
// by the data and tree tables (the table engine). Internal.
import { computed, inject } from "vue";

import { Menu } from "../../overlays/Menu";
import { Popover } from "../../overlays/Popover";

import DataTableFilter from "./DataTableFilter.vue";
import DataTableSheet from "./DataTableSheet.vue";
import { filterTypeOf } from "./table-model";
import { engineKey } from "./use-table";

const engine = inject(engineKey);
if (!engine) throw new Error("TableLayers is internal to the tables");
const { t } = engine;

const filterOpen = computed({
  get: () => !!engine.filterMenu,
  set: (open) => {
    if (!open) engine.closeFilterMenu();
  },
});
</script>

<template>
  <Popover
    v-model:open="filterOpen"
    :anchor="engine.filterMenu?.anchor"
    :title="engine.filterColumn?.label"
    placement="bottom-end"
  >
    <DataTableFilter
      v-if="engine.filterColumn"
      :column="engine.filterColumn"
      :type="filterTypeOf(engine.filterColumn) ?? 'values'"
      :filter="engine.filters[engine.filterColumn.key]"
      :counts="engine.countsFor(engine.filterColumn)"
      :groupable="!!engine.filterColumn.groupable && !!engine.group"
      :grouped="engine.group?.by.value === engine.filterColumn.key"
      @apply="
        (filter) => {
          if (engine?.filterColumn) engine.setFilter(engine.filterColumn.key, filter);
          engine?.closeFilterMenu();
        }
      "
      @group="(on) => engine?.group?.set(on ? engine.filterColumn?.key : undefined)"
    />
  </Popover>

  <Menu
    v-if="engine.menu"
    v-model:open="engine.menuOpen"
    :items="engine.actionsOf(engine.menu.row)"
    :label="t('common.dataTable.more', { name: engine.rowName(engine.menu.row) })"
    :subtitle="engine.rowName(engine.menu.row)"
    :point="engine.menu.point ?? null"
    :anchor="engine.menu.anchor ?? null"
    :focus="engine.menu.anchor ? 'first' : 'menu'"
    @select="(item) => engine?.menu && engine.onAction(item, engine.menu.row)"
  />

  <DataTableSheet
    v-if="engine.compact"
    v-model:open="engine.sheetOpen"
    :columns="engine.arranged.all"
    :sort="engine.sort"
    :filters="engine.filters"
    :count-for="engine.countFor"
    :counts-for="engine.countsFor"
    :describe="engine.describe"
    @apply="engine.applySheet"
  />
</template>
