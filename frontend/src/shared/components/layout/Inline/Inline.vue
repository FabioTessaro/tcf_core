<script setup lang="ts">
// Inline (02.05): a row of items with one gap that wraps when it runs out of
// room; toolbars, button rows, tag lists, headers. The order on screen is the
// reading and Tab order.
import type { InlineProps } from "./Inline.types";

const props = withDefaults(defineProps<InlineProps>(), {
  gap: "2",
  align: "start",
  cross: "center",
  wrap: true,
  stackOnPhone: false,
  as: "div",
});
</script>

<template>
  <component
    :is="props.as"
    class="inline"
    :data-gap="props.gap"
    :data-align="props.align"
    :data-cross="props.cross"
    :data-nowrap="props.wrap ? undefined : ''"
    :data-stack-on-phone="props.stackOnPhone || undefined"
  >
    <slot />
  </component>
</template>

<style scoped lang="scss" src="./Inline.scss"></style>
