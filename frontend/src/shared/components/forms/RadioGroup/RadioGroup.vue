<script setup lang="ts">
// Radio group (05.15): 2 to 6 choices, one always chosen (pre-choose the
// safest or most common; add "Not decided" when none fits). Stacked, 8
// apart; side by side only for 2–3 short options, stacked again on phones.
// Cards for choices that need a line of detail (one column on phones). One
// tab stop; arrows move and choose (native radios). In a FormField with
// group, the fieldset's legend names it and carries its messages.
import { computed, toRef } from "vue";

import { useFieldControl, useFieldId } from "@shared/composables";

import type { OptionValue } from "../OptionList";
import { provideRadioGroup, RadioButton } from "../RadioButton";

import type { RadioGroupProps } from "./RadioGroup.types";

const props = withDefaults(defineProps<RadioGroupProps>(), {
  modelValue: null,
  options: undefined,
  orientation: "vertical",
  cards: false,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: OptionValue];
  change: [value: OptionValue];
}>();

defineSlots<{ default?: () => unknown }>();

const control = useFieldControl(props, "radios");
const ownName = useFieldId("radio-name");
const name = computed(() => props.name ?? ownName);
// In a group field the fieldset names it; alone, its own name.
const inFieldset = computed(() => Boolean(control.field?.group));

provideRadioGroup({
  name,
  value: toRef(props, "modelValue"),
  select: (value) => {
    if (value === props.modelValue) return;
    emit("update:modelValue", value);
    emit("change", value);
  },
  disabled: control.disabled,
  readonly: control.readonly,
  invalid: control.invalid,
  required: control.required,
  cards: toRef(props, "cards"),
  describedBy: computed(() => (inFieldset.value ? undefined : control.describedBy.value)),
});
</script>

<template>
  <div
    :id="control.id.value"
    class="radio-group"
    role="radiogroup"
    :data-orientation="props.orientation"
    :data-cards="props.cards || undefined"
    :aria-label="inFieldset ? undefined : control.ariaLabel.value"
    :aria-labelledby="inFieldset || control.ariaLabel.value ? undefined : control.labelledBy.value"
    :aria-required="control.required.value || undefined"
    :aria-invalid="control.invalid.value || undefined"
    :aria-readonly="control.readonly.value || undefined"
    :aria-disabled="control.disabled.value || undefined"
  >
    <slot>
      <RadioButton
        v-for="option in props.options"
        :key="String(option.value)"
        :value="option.value"
        :label="option.label"
        :description="option.description"
        :disabled="option.disabled"
      />
    </slot>
  </div>
</template>

<style scoped lang="scss" src="./RadioGroup.scss"></style>
