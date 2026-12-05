<script setup lang="ts">
// Radio button (05.15): one choice from a short, visible set; round, the one
// circular selection control. A native radio restyled: an 18 px circle with
// a 1.5 border; chosen, the border grows to 5 (120). The label to the right,
// the whole row the target (24; 44 on phones). As a card (in a cards group):
// a white card with a 1 px border, chosen with an accent border and a 3 px
// accent edge on the left. Arrows move and choose within the group (native
// radios: one tab stop); a chosen radio is not cleared by clicking it.
import { computed, ref } from "vue";

import { useFieldId } from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import type { OptionValue } from "../OptionList";

import { injectRadioGroup } from "./context";
import type { RadioButtonProps } from "./RadioButton.types";

const props = withDefaults(defineProps<RadioButtonProps>(), {
  label: undefined,
  description: undefined,
  icon: undefined,
  disabled: false,
  id: undefined,
  modelValue: undefined,
  name: undefined,
});

const emit = defineEmits<{ "update:modelValue": [value: OptionValue] }>();

defineSlots<{ default?: () => unknown }>();

const group = injectRadioGroup();
const ownId = useFieldId("radio");
const id = computed(() => props.id ?? ownId);
const descriptionId = computed(() => `${id.value}-description`);
const input = ref<HTMLInputElement>();

const checked = computed(() => (group ? group.value.value : props.modelValue) === props.value);
const disabled = computed(() => props.disabled || Boolean(group?.disabled.value));
const readonly = computed(() => Boolean(group?.readonly.value));
const invalid = computed(() => Boolean(group?.invalid.value));
const card = computed(() => Boolean(group?.cards.value));

function onChange(): void {
  if (group) group.select(props.value);
  else emit("update:modelValue", props.value);
}

/** Read-only: the click (also an arrow key's) is undone before it lands. */
function onClick(event: MouseEvent): void {
  if (readonly.value) event.preventDefault();
}

const describedBy = computed(
  () =>
    [props.description ? descriptionId.value : undefined, group?.describedBy.value]
      .filter(Boolean)
      .join(" ") || undefined,
);

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <label
    class="radio"
    :data-card="card || undefined"
    :data-checked="checked || undefined"
    :data-invalid="invalid || undefined"
    :data-disabled="disabled || undefined"
    :data-readonly="readonly || undefined"
  >
    <span class="radio-circle">
      <input
        :id="id"
        ref="input"
        class="radio-input"
        type="radio"
        :name="group?.name.value ?? props.name"
        :value="props.value"
        :checked="checked"
        :disabled="disabled"
        :required="group?.required.value || undefined"
        :aria-describedby="describedBy"
        @click="onClick"
        @change="onChange"
      />
    </span>
    <Icon v-if="card && props.icon" class="radio-icon" :name="props.icon" size="l" />
    <span class="radio-text">
      <span class="radio-label"
        ><slot>{{ props.label }}</slot></span
      >
      <span v-if="props.description" :id="descriptionId" class="radio-description">{{
        props.description
      }}</span>
    </span>
  </label>
</template>

<style scoped lang="scss" src="./RadioButton.scss"></style>
