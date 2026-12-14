<script setup lang="ts">
// Toggle button (05.17): a button that stays pressed, to switch a mode or a
// filter in toolbars and views. On: the shared selected look (accent-subtle
// fill, accent border and text, the icon filled; 120). Square in every
// state, never the cut. aria-pressed with one fixed label, or the label
// swaps to the past tense ("Following") and aria-pressed is left out.
// Icon-only toggles have their label as aria-label and tooltip. If only one
// may be on, use a select button.
import { computed } from "vue";

import { vRipple, vTooltip } from "@shared/directives";

import { Icon } from "../../primitives/Icon";

import type { ToggleButtonProps } from "./ToggleButton.types";

const props = withDefaults(defineProps<ToggleButtonProps>(), {
  modelValue: false,
  onLabel: undefined,
  icon: undefined,
  iconOnly: false,
  variant: "outlined",
  size: undefined,
  disabled: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  change: [value: boolean];
}>();

const swaps = computed(() => props.onLabel !== undefined);
const text = computed(() => (props.modelValue && props.onLabel ? props.onLabel : props.label));

function toggle(): void {
  if (props.disabled) return;
  emit("update:modelValue", !props.modelValue);
  emit("change", !props.modelValue);
}
</script>

<template>
  <button
    v-ripple
    v-tooltip="props.iconOnly ? text : undefined"
    type="button"
    class="toggle-button"
    :data-on="props.modelValue || undefined"
    :data-size="props.size"
    :data-variant="props.variant"
    :data-icon-only="props.iconOnly || undefined"
    :aria-pressed="swaps ? undefined : props.modelValue"
    :aria-label="props.iconOnly ? text : undefined"
    :disabled="props.disabled"
    @click="toggle"
  >
    <Icon v-if="props.icon" :name="props.icon" :filled="props.modelValue" size="m" />
    <span v-if="!props.iconOnly" class="toggle-button-label">{{ text }}</span>
  </button>
</template>

<style scoped lang="scss" src="./ToggleButton.scss"></style>
