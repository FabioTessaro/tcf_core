<script setup lang="ts">
// Checkbox (05.14): an independent yes / no, or several choices from a list.
// A native checkbox restyled: an 18 px square, 1.5 border, the tick drawn in
// on check (120 fill, then 80 tick), a bar for mixed. The label sits to the
// right and the whole row is the target (24 high; 44 on phones). Mixed is
// only for a parent of partly chosen children: clicking it chooses all.
// Never an action: for an immediate effect use a toggle switch. Several of
// them go in a FormField group (a fieldset with its legend).
import { computed, ref, watchEffect } from "vue";

import { useFieldControl } from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import type { OptionValue } from "../OptionList";

import type { CheckboxProps } from "./Checkbox.types";

const props = withDefaults(defineProps<CheckboxProps>(), {
  modelValue: false,
  value: undefined,
  label: undefined,
  description: undefined,
  indeterminate: false,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean | OptionValue[]];
  change: [checked: boolean];
}>();

defineSlots<{ default?: () => unknown }>();

const control = useFieldControl(props, "checkbox");
const input = ref<HTMLInputElement>();
const descriptionId = computed(() => `${control.id.value}-description`);

const checked = computed(() =>
  Array.isArray(props.modelValue)
    ? props.value !== undefined &&
      (props.modelValue as readonly OptionValue[]).includes(props.value)
    : Boolean(props.modelValue),
);

watchEffect(() => {
  if (input.value) input.value.indeterminate = props.indeterminate;
});

function onChange(event: Event): void {
  const element = event.target as HTMLInputElement;
  if (control.readonly.value) {
    element.checked = checked.value;
    element.indeterminate = props.indeterminate;
    return;
  }
  const next = element.checked;
  if (Array.isArray(props.modelValue) && props.value !== undefined) {
    const list = props.modelValue as readonly OptionValue[];
    const value = props.value;
    emit("update:modelValue", next ? [...list, value] : list.filter((item) => item !== value));
  } else emit("update:modelValue", next);
  emit("change", next);
}

const describedBy = computed(
  () =>
    [props.description ? descriptionId.value : undefined, control.describedBy.value]
      .filter(Boolean)
      .join(" ") || undefined,
);

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <label
    class="checkbox"
    :data-checked="checked || undefined"
    :data-mixed="props.indeterminate || undefined"
    :data-invalid="control.invalid.value || undefined"
    :data-disabled="control.disabled.value || undefined"
    :data-readonly="control.readonly.value || undefined"
  >
    <span class="checkbox-box">
      <input
        :id="control.id.value"
        ref="input"
        class="checkbox-input"
        type="checkbox"
        :checked="checked"
        :value="props.value"
        :name="props.name"
        :disabled="control.disabled.value"
        :required="control.required.value"
        :aria-readonly="control.readonly.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="describedBy"
        :aria-label="control.ariaLabel.value"
        @change="onChange"
      />
      <Icon v-if="props.indeterminate" class="checkbox-mark" name="remove" size="s" />
      <Icon v-else class="checkbox-mark" name="check" size="s" />
    </span>
    <span v-if="props.label || $slots.default || props.description" class="checkbox-text">
      <span class="checkbox-label"
        ><slot>{{ props.label }}</slot></span
      >
      <span v-if="props.description" :id="descriptionId" class="checkbox-description">{{
        props.description
      }}</span>
    </span>
  </label>
</template>

<style scoped lang="scss" src="./Checkbox.scss"></style>
