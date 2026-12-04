<script setup lang="ts">
// Grid (02.04): columns for arranging blocks side by side, 12 on desktop, 8
// on tablets, 4 on phones, with gutters as gaps (blocks add no outer margin).
// GridItem sets each block's span per breakpoint. Visual order always
// matches the DOM; spans never reorder content. Reflows instantly.
import type { GridProps } from "./Grid.types";

const props = withDefaults(defineProps<GridProps>(), { autoFit: false, as: "div" });
</script>

<template>
  <component :is="props.as" class="grid" :data-auto-fit="props.autoFit || undefined">
    <slot />
  </component>
</template>

<style scoped lang="scss" src="./Grid.scss"></style>
