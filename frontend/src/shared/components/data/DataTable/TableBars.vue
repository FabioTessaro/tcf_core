<script setup lang="ts">
// The bars above a table (10.01.3, 10.01.5, 10.01.8): the toolbar (the
// owner's slot, the Rows / Cells toggle, Refresh, Sort & filter on phones,
// the column chooser), replaced by the ink selection bar while rows are
// selected (not in the phone form, which has its own bars); the filter
// chips; the pull-to-refresh spinner. Shared by the data and tree tables
// (the table engine). Internal.
import { computed, inject } from "vue";

import { SelectButton } from "../../forms/SelectButton";
import { Button } from "../../primitives/Button";
import { Spinner } from "../../primitives/Spinner";

import DataTableChips from "./DataTableChips.vue";
import DataTableColumns from "./DataTableColumns.vue";
import { engineKey } from "./use-table";

const slots = defineSlots<{
  toolbar?(): unknown;
  /** More toolbar buttons, before the column chooser (the tree's Expand all). */
  tools?(): unknown;
  "selection-actions"?(): unknown;
}>();

const engine = inject(engineKey);
if (!engine) throw new Error("TableBars is internal to the tables");
const { t } = engine;

const showToolbar = computed(
  () =>
    !!slots.toolbar ||
    !!slots.tools ||
    !!engine.props.columnChooser ||
    !!engine.props.refreshable ||
    (!!engine.props.cellSelection && engine.selectionMode !== "none") ||
    engine.compact,
);
const unitOptions = computed(() => [
  { value: "rows", label: t("common.dataTable.rows"), icon: "table_rows" as const },
  { value: "cells", label: t("common.dataTable.cells"), icon: "grid_on" as const },
]);
</script>

<template>
  <Transition name="data-table-bar" mode="out-in">
    <div
      v-if="engine.selecting && !engine.compact"
      key="selection"
      class="data-table-selection"
      role="toolbar"
      :aria-label="t('common.dataTable.selected', { count: engine.number(engine.selectionCount) })"
    >
      <span class="data-table-selection-count">{{
        t("common.dataTable.selected", { count: engine.number(engine.selectionCount) })
      }}</span>
      <button
        v-if="!engine.allMatching && engine.selected.size < engine.total"
        type="button"
        class="data-table-selection-all"
        @click="engine.selectAllMatching()"
      >
        {{ t("common.dataTable.selectAll", { total: engine.number(engine.total) }) }}
      </button>
      <span class="data-table-selection-actions">
        <slot name="selection-actions" />
      </span>
      <Button
        :label="t('common.dataTable.clearSelection')"
        icon="close"
        icon-only
        fill="text"
        size="s"
        class="data-table-selection-close"
        @click="engine.clearSelection()"
      />
    </div>
    <div v-else-if="showToolbar" key="toolbar" class="data-table-toolbar">
      <div class="data-table-toolbar-slot"><slot name="toolbar" /></div>
      <SelectButton
        v-if="engine.props.cellSelection && engine.selectionMode !== 'none' && !engine.compact"
        v-model="engine.unit"
        :options="unitOptions"
        :aria-label="t('common.dataTable.selectUnit')"
        size="s"
      />
      <slot name="tools" />
      <Button
        v-if="engine.props.refreshable"
        :label="t('common.dataTable.refresh')"
        icon="refresh"
        icon-only
        fill="text"
        severity="secondary"
        size="s"
        :tooltip="t('common.dataTable.refresh')"
        :loading="engine.pull.refreshing.value"
        :loading-label="t('common.dataTable.refreshing')"
        @click="engine.pull.refresh()"
      />
      <Button
        v-if="engine.compact"
        :label="t('common.dataTable.sortAndFilter')"
        icon="tune"
        icon-only
        fill="text"
        severity="secondary"
        :badge="engine.chips.length || undefined"
        @click="engine.sheetOpen = true"
      />
      <DataTableColumns
        v-if="engine.props.columnChooser && !engine.compact"
        :columns="engine.arranged.all"
        :hidden="engine.layout.hidden"
        @toggle="engine.toggleLayoutColumn"
        @move="engine.moveLayoutColumn"
        @reset="engine.resetLayout()"
      />
    </div>
  </Transition>

  <DataTableChips
    v-if="engine.chips.length"
    :chips="engine.chips"
    :count="engine.number(engine.counts.matches)"
    :total="engine.counts.of === undefined ? undefined : engine.number(engine.counts.of)"
    @remove="(key) => engine?.setFilter(key, undefined)"
    @clear="engine.setFilters({})"
  />

  <div
    v-if="engine.compact && (engine.pull.distance.value || engine.pull.refreshing.value)"
    class="data-table-pull"
    :style="{
      blockSize: engine.pull.distance.value
        ? `${engine.pull.distance.value}px`
        : 'var(--size-control-l)',
    }"
  >
    <Spinner size="s" immediate :label="t('common.dataTable.refreshing')" />
  </div>
</template>

<style scoped lang="scss" src="./TableBars.scss"></style>
