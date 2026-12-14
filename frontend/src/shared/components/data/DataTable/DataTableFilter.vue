<script setup lang="ts">
// A column's filter (10.01.5): a checklist of its values with their counts
// (values columns), or conditions for its type (text: contains, doesn't
// contain, starts, ends, equals; numbers: =, ≠, <, >, between; dates:
// before, after, between, last n days; any: empty, not empty) joined with
// And / Or, "Add condition". Clear and Apply at the foot; the filter
// applies on Apply only. Optional: "Group by" for groupable columns. Used
// in the header's popover and the phones' sort & filter sheet. Internal to
// DataTable.
import { computed, ref, watch } from "vue";

import { Checkbox } from "../../forms/Checkbox";
import { DatePicker } from "../../forms/DatePicker";
import { InputNumber } from "../../forms/InputNumber";
import { InputText } from "../../forms/InputText";
import { RadioButton } from "../../forms/RadioButton";
import { Select } from "../../forms/Select";
import { Button } from "../../primitives/Button";

import { useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";
import type { ColumnFilter, FilterCondition, FilterOperator, FilterType } from "./DataTable.types";
import type { Column } from "./table-context";
import type { ValueCount } from "./table-model";

const props = defineProps<{
  column: Column;
  type: FilterType;
  filter: ColumnFilter | undefined;
  /** Values columns: the values with their counts. */
  counts: readonly (ValueCount & { label: string })[];
  groupable: boolean;
  grouped: boolean;
  /** In a sheet: no own footer (the sheet applies everything at once). */
  live?: boolean;
}>();

const emit = defineEmits<{
  apply: [filter: ColumnFilter | undefined];
  group: [on: boolean];
}>();

const { t, locale } = useTexts();
const number = (value: number) => formatNumber(value, locale.value);

const operators: Record<Exclude<FilterType, "values">, FilterOperator[]> = {
  text: ["contains", "notContains", "startsWith", "endsWith", "equals", "empty", "notEmpty"],
  number: ["equals", "notEquals", "lt", "gt", "between", "empty", "notEmpty"],
  date: ["before", "after", "between", "lastDays", "empty", "notEmpty"],
};

const operatorOptions = computed(() =>
  props.type === "values"
    ? []
    : operators[props.type].map((value) => ({
        value,
        label: t(
          `common.dataTable.operator.${props.type === "text" ? "" : `${props.type}.`}${value}`,
        ),
      })),
);

const blank = (): FilterCondition => ({
  operator: props.type === "date" ? "after" : props.type === "number" ? "equals" : "contains",
  value: null,
});

const values = ref<(string | number | boolean)[]>([]);
const conditions = ref<FilterCondition[]>([]);
const join = ref<"and" | "or">("and");

function reset(): void {
  values.value = [...(props.filter?.values ?? [])];
  conditions.value = props.filter?.conditions?.length
    ? props.filter.conditions.map((condition) => ({ ...condition }))
    : [blank()];
  join.value = props.filter?.join ?? "and";
}
watch(() => [props.filter, props.column.key], reset, { immediate: true });

function current(): ColumnFilter | undefined {
  if (props.type === "values")
    return values.value.length ? { values: [...values.value] } : undefined;
  const kept = conditions.value.filter(
    (condition) =>
      condition.operator === "empty" ||
      condition.operator === "notEmpty" ||
      (condition.value !== null && condition.value !== undefined && condition.value !== ""),
  );
  return kept.length ? { conditions: kept, join: join.value } : undefined;
}

// In a sheet every change counts at once.
watch(
  [values, conditions, join],
  () => {
    if (!props.live) return;
    // Only real changes: the filter coming back from the owner resets the draft to itself.
    const next = current();
    if (JSON.stringify(next) !== JSON.stringify(props.filter)) emit("apply", next);
  },
  { deep: true },
);

function toggleValue(value: string | number | boolean, on: boolean): void {
  values.value = on ? [...values.value, value] : values.value.filter((item) => item !== value);
}

function setCondition(index: number, change: Partial<FilterCondition>): void {
  conditions.value = conditions.value.map((condition, at) =>
    at === index ? { ...condition, ...change } : condition,
  );
}

function clear(): void {
  values.value = [];
  conditions.value = [blank()];
  emit("apply", undefined);
}

const needsValue = (condition: FilterCondition) =>
  condition.operator !== "empty" && condition.operator !== "notEmpty";
const textValue = (value: unknown) => (value === null || value === undefined ? "" : String(value));
const numberValue = (value: unknown) => (typeof value === "number" ? value : null);
const dateValue = (value: unknown) => (typeof value === "string" && value ? value : null);
</script>

<template>
  <div class="data-table-filter" @keydown.enter.prevent="!props.live && emit('apply', current())">
    <Button
      v-if="props.groupable"
      class="data-table-filter-group"
      :label="
        props.grouped
          ? t('common.dataTable.ungroup')
          : t('common.dataTable.groupBy', { column: props.column.label })
      "
      icon="segment"
      fill="text"
      severity="secondary"
      size="s"
      @click="emit('group', !props.grouped)"
    />

    <ul
      v-if="props.type === 'values'"
      class="data-table-filter-values"
      :aria-label="props.column.label"
    >
      <li v-for="item in props.counts" :key="String(item.value)" class="data-table-filter-value">
        <Checkbox
          :model-value="values.includes(item.value)"
          :label="item.label"
          @update:model-value="toggleValue(item.value, !!$event)"
        />
        <span class="data-table-filter-count">{{ number(item.count) }}</span>
      </li>
    </ul>

    <template v-else>
      <fieldset v-for="(condition, index) in conditions" :key="index" class="data-table-condition">
        <legend class="data-table-sr">
          {{ t("common.dataTable.condition", { index: index + 1 }) }}
        </legend>
        <Select
          :model-value="condition.operator"
          :options="operatorOptions"
          :aria-label="t('common.dataTable.operatorLabel', { column: props.column.label })"
          size="s"
          filter="none"
          fluid
          @update:model-value="setCondition(index, { operator: $event as FilterOperator })"
        />
        <template v-if="needsValue(condition)">
          <InputNumber
            v-if="props.type === 'number' || condition.operator === 'lastDays'"
            :model-value="numberValue(condition.value)"
            :aria-label="t('common.dataTable.valueLabel', { column: props.column.label })"
            :suffix="
              condition.operator === 'lastDays' ? ` ${t('common.dataTable.days')}` : undefined
            "
            stepper="none"
            size="s"
            fluid
            @update:model-value="setCondition(index, { value: $event })"
          />
          <DatePicker
            v-else-if="props.type === 'date'"
            :model-value="dateValue(condition.value)"
            :aria-label="t('common.dataTable.valueLabel', { column: props.column.label })"
            size="s"
            fluid
            @update:model-value="setCondition(index, { value: $event as string | null })"
          />
          <InputText
            v-else
            :model-value="textValue(condition.value)"
            :aria-label="t('common.dataTable.valueLabel', { column: props.column.label })"
            size="s"
            fluid
            @update:model-value="setCondition(index, { value: $event })"
          />
          <template v-if="condition.operator === 'between'">
            <InputNumber
              v-if="props.type === 'number'"
              :model-value="numberValue(condition.to)"
              :aria-label="t('common.dataTable.toLabel', { column: props.column.label })"
              stepper="none"
              size="s"
              fluid
              @update:model-value="setCondition(index, { to: $event })"
            />
            <DatePicker
              v-else
              :model-value="dateValue(condition.to)"
              :aria-label="t('common.dataTable.toLabel', { column: props.column.label })"
              size="s"
              fluid
              @update:model-value="setCondition(index, { to: $event as string | null })"
            />
          </template>
        </template>
        <Button
          v-if="conditions.length > 1"
          class="data-table-condition-remove"
          :label="t('common.dataTable.removeCondition')"
          icon="close"
          icon-only
          fill="text"
          severity="secondary"
          size="s"
          @click="conditions = conditions.filter((_, at) => at !== index)"
        />
        <div
          v-if="index === 0 && conditions.length > 1"
          class="data-table-join"
          role="radiogroup"
          :aria-label="t('common.dataTable.join')"
        >
          <RadioButton
            v-model="join"
            value="and"
            :name="`join-${props.column.key}`"
            :label="t('common.dataTable.and')"
          />
          <RadioButton
            v-model="join"
            value="or"
            :name="`join-${props.column.key}`"
            :label="t('common.dataTable.or')"
          />
        </div>
      </fieldset>
      <Button
        class="data-table-add-condition"
        :label="t('common.dataTable.addCondition')"
        icon="add"
        fill="text"
        size="s"
        @click="conditions = [...conditions, blank()]"
      />
    </template>

    <div v-if="!props.live" class="data-table-filter-foot">
      <Button
        :label="t('common.dataTable.clear')"
        fill="text"
        severity="secondary"
        size="s"
        @click="clear"
      />
      <Button :label="t('common.dataTable.apply')" size="s" @click="emit('apply', current())" />
    </div>
  </div>
</template>

<style scoped lang="scss" src="./DataTableFilter.scss"></style>
