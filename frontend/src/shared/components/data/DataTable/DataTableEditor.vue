<script setup lang="ts">
// A cell's editor (10.01.7): the column type's control, small (28: the
// fields' S size, not a 26 of its own); invalid: the field's danger line,
// the message under the row.
// Text and ids a text field (ids mono), numbers a number field, dates a
// date picker, yes/no a checkbox, values (options) a select. Focused when
// it opens. Keys (Enter, Esc, Tab) are the row's. Internal to DataTable.
import { computed, onMounted, ref } from "vue";

import { Checkbox } from "../../forms/Checkbox";
import { DatePicker } from "../../forms/DatePicker";
import { InputNumber } from "../../forms/InputNumber";
import { InputText } from "../../forms/InputText";
import { Select } from "../../forms/Select";

import type { Column } from "./table-context";

const props = defineProps<{
  column: Column;
  value: unknown;
  /** The validation message (the row shows it, announced). */
  error?: string;
  /** Take focus when shown (the edited cell, or a row's first). */
  autofocus?: boolean;
}>();

const emit = defineEmits<{ update: [value: unknown] }>();

const root = ref<HTMLElement>();
const label = computed(() =>
  props.column.unit ? `${props.column.label} (${props.column.unit})` : props.column.label,
);
const kind = computed(() => {
  if (props.column.options) return "select";
  switch (props.column.type) {
    case "number":
      return "number";
    case "date":
      return "date";
    case "boolean":
      return "boolean";
    default:
      return "text";
  }
});

onMounted(() => {
  if (!props.autofocus) return;
  const control = root.value?.querySelector<HTMLElement>("input, button, [tabindex='0']");
  control?.focus();
  if (control instanceof HTMLInputElement) control.select();
});
</script>

<template>
  <span
    ref="root"
    class="data-table-editor"
    :data-invalid="props.error ? '' : undefined"
    @click.stop
    @dblclick.stop
  >
    <InputNumber
      v-if="kind === 'number'"
      :model-value="typeof props.value === 'number' ? props.value : null"
      :aria-label="label"
      :invalid="!!props.error"
      :min-fraction-digits="props.column.decimals"
      :max-fraction-digits="props.column.decimals"
      stepper="none"
      size="s"
      align="end"
      fluid
      @update:model-value="emit('update', $event)"
    />
    <DatePicker
      v-else-if="kind === 'date'"
      :model-value="typeof props.value === 'string' ? props.value.slice(0, 10) : null"
      :aria-label="label"
      :invalid="!!props.error"
      size="s"
      fluid
      @update:model-value="emit('update', $event)"
    />
    <Checkbox
      v-else-if="kind === 'boolean'"
      :model-value="!!props.value"
      :aria-label="label"
      @update:model-value="emit('update', $event)"
    />
    <Select
      v-else-if="kind === 'select'"
      :model-value="(props.value as string | number | null) ?? null"
      :options="props.column.options ?? []"
      :aria-label="label"
      :invalid="!!props.error"
      size="s"
      filter="none"
      fluid
      @update:model-value="emit('update', $event)"
    />
    <InputText
      v-else
      :model-value="props.value === undefined || props.value === null ? '' : String(props.value)"
      :aria-label="label"
      :invalid="!!props.error"
      :mono="props.column.type === 'id'"
      size="s"
      fluid
      @update:model-value="emit('update', $event)"
    />
  </span>
</template>
