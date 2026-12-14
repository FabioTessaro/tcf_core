<script setup lang="ts">
// Stack (02.11): items one under another with one gap between them. Spacing
// lives on the stack, never as margins on the children; nest stacks for the
// rhythm of a page. Visual order is reading order.
import type { StackProps } from "./Stack.types";

const props = withDefaults(defineProps<StackProps>(), {
  gap: "4",
  align: "stretch",
  dividers: false,
  as: "div",
});
</script>

<template>
  <component
    :is="props.as"
    class="stack"
    :data-gap="props.gap"
    :data-align="props.align"
    :data-dividers="props.dividers || undefined"
  >
    <slot />
  </component>
</template>

<style scoped lang="scss" src="./Stack.scss"></style>
