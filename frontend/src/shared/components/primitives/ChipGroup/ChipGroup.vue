<script setup lang="ts">
// Chip group (03.05, 02.05): a row of chips that wraps, with one gap across
// and down, and is a list for screen readers. Chips fade and widen in
// (120 ms) as they are added and fade out (80 ms) as they are removed.
import { Chip, type ChipProps } from "../Chip";

import { useTexts } from "@shared/composables";
import type { ChipGroupProps, ChipItem } from "./ChipGroup.types";

/** A chip item without its key: the Chip's props. */
function chipProps(item: ChipItem): ChipProps {
  const props: Partial<ChipItem> = { ...item };
  delete props.key;
  return props as ChipProps;
}

const props = withDefaults(defineProps<ChipGroupProps>(), { label: undefined });
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

const emit = defineEmits<{
  /** The × of a value chip was pressed. */
  remove: [key: ChipItem["key"]];
  /** A filter chip was switched. */
  "update:selected": [key: ChipItem["key"], selected: boolean];
}>();
</script>

<template>
  <TransitionGroup tag="ul" name="chip" class="chip-group" :aria-label="props.label">
    <li v-for="chip in props.chips" :key="chip.key" class="chip-group-item">
      <Chip
        v-bind="chipProps(chip)"
        @remove="emit('remove', chip.key)"
        @update:selected="(on: boolean) => emit('update:selected', chip.key, on)"
      />
    </li>
  </TransitionGroup>
</template>

<style scoped lang="scss" src="./ChipGroup.scss"></style>
