<script setup lang="ts">
// A data table cell's content (10.01.2, 10.01.6): the value drawn for its
// column's type: ids mono, numbers mono and tabular, yes/no a check or a
// dash with the word for screen readers, a status indicator (the bar is
// decorative, the label is the text), a 20 avatar with the name. The title
// column carries the row's link. Conditional styling adds a tone and an
// icon, or an in-cell bar 6 high with its percentage. Internal to DataTable.
import { computed, inject } from "vue";
import { RouterLink } from "vue-router";

import { Avatar } from "../../primitives/Avatar";
import { Icon } from "../../primitives/Icon";
import { StatusIndicator } from "../StatusIndicator";

import { useTexts } from "@shared/composables";
import { tableKey, type Column, type Row } from "./table-context";
import { cellText } from "./table-format";
import { cellValue } from "./table-model";

const props = defineProps<{
  row: Row;
  column: Column;
  /** No link (cards carry one link, on the title). */
  plain?: boolean;
}>();

defineSlots<{ default?: (scope: { row: Row; value: unknown; text: string }) => unknown }>();

const { t, locale } = useTexts();
const table = inject(tableKey);

const value = computed(() => cellValue(props.row, props.column));
const text = computed(() =>
  cellText(value.value, props.column, props.row, locale.value, {
    yes: t("common.dataTable.yes"),
    no: t("common.dataTable.no"),
  }),
);
const style = computed(() => props.column.style?.(value.value, props.row));
const link = computed(() =>
  !props.plain && table?.linkColumn.value === props.column.key
    ? table.rowLink(props.row)
    : undefined,
);
const bar = computed(() =>
  style.value?.bar === undefined ? undefined : Math.min(1, Math.max(0, style.value.bar)),
);
</script>

<template>
  <span class="data-table-value" :data-type="props.column.type ?? 'text'" :data-tone="style?.tone">
    <Icon v-if="style?.icon" class="data-table-value-icon" :name="style.icon" size="s" filled />
    <slot :row="props.row" :value="value" :text="text">
      <template v-if="bar !== undefined">
        <span class="data-table-bar" aria-hidden="true">
          <span class="data-table-bar-fill" :style="{ inlineSize: `${bar * 100}%` }" />
        </span>
        <span class="data-table-bar-value">{{ text || `${Math.round(bar * 100)} %` }}</span>
      </template>
      <StatusIndicator
        v-else-if="
          props.column.type === 'status' &&
          props.column.statusRules &&
          value !== '' &&
          value != null
        "
        :value="value"
        :rules="props.column.statusRules"
        :record="props.row as unknown as Record<string, unknown>"
      />
      <template v-else-if="props.column.type === 'boolean'">
        <Icon v-if="value" name="check" size="s" />
        <span v-else aria-hidden="true">—</span>
        <span class="data-table-sr">{{ text }}</span>
      </template>
      <template v-else-if="props.column.type === 'avatar' && text">
        <Avatar :name="text" size="xs" decorative />
        <span class="data-table-text">{{ text }}</span>
      </template>
      <RouterLink v-else-if="link && typeof link !== 'string'" class="data-table-link" :to="link">{{
        text
      }}</RouterLink>
      <a v-else-if="link" class="data-table-link" :href="link">{{ text }}</a>
      <span v-else class="data-table-text">{{ text }}</span>
    </slot>
  </span>
</template>

<style scoped lang="scss" src="./DataTableCell.scss"></style>
