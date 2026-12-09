<script setup lang="ts">
// Loading and empty (10.01.8): skeleton rows while there is nothing yet (3 to
// 10, the columns' shapes), or the empty state: an icon, the title ("No
// parts", "No matches" while filtered) and one action (Clear filters while
// filtered, or the owner's). A tbody, inside the table. Shared by the data
// and tree tables (the table engine). Internal.
import { inject } from "vue";

import { SkeletonShape } from "../../feedback/SkeletonShape";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import { engineKey } from "./use-table";

defineSlots<{ "empty-action"?(): unknown }>();

const engine = inject(engineKey);
if (!engine) throw new Error("TableStatus is internal to the tables");
const { t } = engine;
</script>

<template>
  <tbody v-if="engine.skeleton" aria-hidden="true">
    <tr
      v-for="index in engine.skeletonRows"
      :key="index"
      class="data-table-row data-table-skeleton"
    >
      <td v-for="utility in engine.utilities" :key="utility" />
      <td
        v-for="column in engine.shown"
        :key="column.key"
        class="data-table-cell"
        :data-align="column.type === 'number' ? 'end' : 'start'"
      >
        <SkeletonShape :width="column.type === 'number' ? '50%' : '75%'" />
      </td>
      <td v-if="engine.hasActions" />
    </tr>
  </tbody>
  <tbody v-else>
    <tr class="data-table-empty-row">
      <td :colspan="engine.span">
        <div class="data-table-empty">
          <Icon
            class="data-table-empty-icon"
            :name="engine.props.emptyIcon ?? (engine.anyFilter ? 'filter_alt_off' : 'inbox')"
            size="xl"
          />
          <p class="data-table-empty-title">{{ engine.emptyTitle }}</p>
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
        </div>
      </td>
    </tr>
  </tbody>
</template>

<style scoped lang="scss" src="./TableStatus.scss"></style>
