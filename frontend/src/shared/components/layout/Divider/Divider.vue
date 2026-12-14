<script setup lang="ts">
// Divider (06.03): a line that separates content when space and alignment
// alone are not enough. Space first; never next to a border or another
// divider. Horizontal 1 px --border (strong 1.5 ink, dashed), with an
// optional label 12 from the line; vertical 20 high centred in a 36 bar
// (24 in 44 on phones) or the full height; slanted 1 × 12 at 10° between
// path items. Decorative by default (aria-hidden); otherwise an <hr> or a
// vertical role separator. Slanted horizontal: a line broken by the stroke
// (around the label when there is one).
import { computed } from "vue";

import type { DividerProps } from "./Divider.types";

const props = withDefaults(defineProps<DividerProps>(), {
  variant: "default",
  orientation: undefined,
  label: undefined,
  labelPosition: "center",
  inset: false,
  spacing: "default",
  stretch: false,
  decorative: true,
});

const vertical = computed(
  () =>
    props.orientation === "vertical" ||
    (props.orientation === undefined && props.variant === "slanted"),
);
/** Slanted horizontal: strokes break the line (around the label). */
const slantBreak = computed(() => props.variant === "slanted" && !vertical.value);
const semantic = computed(() => {
  if (props.decorative) return { "aria-hidden": "true" as const, role: "none" };
  if (vertical.value) return { role: "separator", "aria-orientation": "vertical" as const };
  return props.label ? { role: "separator" } : {};
});
const tag = computed(() =>
  !props.decorative && !vertical.value && !props.label && !slantBreak.value ? "hr" : "div",
);
</script>

<template>
  <component
    :is="tag"
    class="divider"
    v-bind="semantic"
    :data-variant="props.variant"
    :data-orientation="vertical ? 'vertical' : 'horizontal'"
    :data-label-position="props.label ? props.labelPosition : undefined"
    :data-break="slantBreak || undefined"
    :data-inset="props.inset || undefined"
    :data-spacing="props.spacing"
    :data-stretch="props.stretch || undefined"
    :aria-label="!props.decorative && props.label ? props.label : undefined"
  >
    <span
      v-if="slantBreak && (!props.label || props.labelPosition === 'center')"
      class="divider-slant"
    ></span>
    <span v-if="props.label && tag !== 'hr'" class="divider-label">{{ props.label }}</span>
    <span v-if="slantBreak && props.label" class="divider-slant"></span>
  </component>
</template>

<style scoped lang="scss" src="./Divider.scss"></style>
