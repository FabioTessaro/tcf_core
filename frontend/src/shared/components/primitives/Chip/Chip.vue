<script setup lang="ts">
// Chip (03.05): a compact, interactive value. A value chip is plain text with
// a × button "Remove <label>"; a filter chip is a toggle button (aria-pressed)
// that shows a check when on. Read-only labels are tags. On touch the chip
// is 32 tall and the × keeps a 44 px target.

import { useTexts } from "@shared/composables";
import { vRipple } from "@shared/directives";

import { Icon } from "../Icon";

import type { ChipProps } from "./Chip.types";

const props = withDefaults(defineProps<ChipProps>(), {
  kind: "value",
  selected: false,
  removable: true,
  disabled: false,
  icon: undefined,
});

const emit = defineEmits<{
  /** The × was pressed (value chips). */
  remove: [];
  "update:selected": [selected: boolean];
}>();

const { t } = useTexts(() => props.texts);

function toggle(): void {
  if (!props.disabled) emit("update:selected", !props.selected);
}
</script>

<template>
  <button
    v-if="props.kind === 'filter'"
    v-ripple
    type="button"
    class="chip"
    data-kind="filter"
    :aria-pressed="props.selected"
    :disabled="props.disabled"
    @click="toggle"
  >
    <Icon v-if="props.selected" name="check" size="s" />
    <Icon v-else-if="props.icon" :name="props.icon" size="s" />
    <span class="chip-label">{{ props.label }}</span>
  </button>
  <span v-else class="chip" data-kind="value" :aria-disabled="props.disabled || undefined">
    <Icon v-if="props.icon" :name="props.icon" size="s" />
    <span class="chip-label">{{ props.label }}</span>
    <button
      v-if="props.removable"
      v-ripple
      type="button"
      class="chip-remove"
      data-dismiss
      :aria-label="t('common.chip.remove', { label: props.label })"
      :disabled="props.disabled"
      @click="emit('remove')"
    >
      <Icon name="close" size="s" />
    </button>
  </span>
</template>

<style scoped lang="scss" src="./Chip.scss"></style>
