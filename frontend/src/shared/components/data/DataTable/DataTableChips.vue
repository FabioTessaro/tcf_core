<script setup lang="ts">
// Active filters (10.01.5): a bar above the rows (8 · 10 padding) with the
// filter icon, a removable chip per filtered column ("Status: Released, In
// review"), Clear all, and the match count on the right (mono, "136 of
// 240"). Chips fade in and out (120). On phones the chips scroll sideways.
// Internal to DataTable.

import { Chip } from "../../primitives/Chip";
import { Icon } from "../../primitives/Icon";

import { textSegments, useTexts } from "@shared/composables";

const props = defineProps<{
  chips: readonly { key: string; label: string }[];
  count: string;
  /** Client mode: every record ("136 of 240"); lazy: only the matches. */
  total?: string;
}>();

const emit = defineEmits<{ remove: [key: string]; clear: [] }>();

const { t } = useTexts();
</script>

<template>
  <div class="data-table-chips" role="group" :aria-label="t('common.dataTable.activeFilters')">
    <Icon class="data-table-chips-icon" name="filter_alt" size="s" filled />
    <TransitionGroup name="data-table-chip" tag="ul" class="data-table-chips-list">
      <li v-for="chip in props.chips" :key="chip.key">
        <Chip :label="chip.label" removable @remove="emit('remove', chip.key)" />
      </li>
    </TransitionGroup>
    <button type="button" class="data-table-chips-clear" @click="emit('clear')">
      {{ t("common.dataTable.clearAll") }}
    </button>
    <span v-if="props.total" class="data-table-chips-count">
      <template
        v-for="(part, index) in textSegments(t, 'common.dataTable.matchCount', ['count', 'total'])"
        :key="index"
      >
        <span v-if="part.slot === 'count'" class="data-table-chips-number">{{ props.count }}</span>
        <template v-else-if="part.slot">{{ props.total }}</template>
        <template v-else>{{ part.text }}</template>
      </template>
    </span>
    <span v-else class="data-table-chips-count"
      ><span class="data-table-chips-number">{{ props.count }}</span></span
    >
  </div>
</template>

<style scoped lang="scss" src="./DataTableChips.scss"></style>
