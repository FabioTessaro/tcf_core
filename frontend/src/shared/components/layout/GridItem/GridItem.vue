<script setup lang="ts">
// Grid item (02.04): a block of a Grid spanning columns per breakpoint.
import { computed } from "vue";

import type { GridItemProps } from "./GridItem.types";
import { resolveSpans } from "./spans";

const props = withDefaults(defineProps<GridItemProps>(), { span: undefined, as: "div" });

const style = computed(() => {
  const spans = resolveSpans(props.span);
  return {
    "--span-desktop": spans.desktop,
    "--span-tablet": spans.tablet,
    "--span-phone": spans.phone,
  };
});
</script>

<template>
  <component :is="props.as" class="grid-item" :style="style">
    <slot />
  </component>
</template>

<style scoped lang="scss" src="./GridItem.scss"></style>
