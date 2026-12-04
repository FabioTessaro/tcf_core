<script setup lang="ts">
// Spacer (02.09): empty space as an element, for the two jobs a gap cannot
// do: pushing items apart to opposite ends, and a one-off larger gap between
// groups. Use the gap of a stack, inline or grid first. Silent: no role, not
// announced; pushing items never changes their Tab order.
import type { SpacerProps } from "./Spacer.types";

const props = withDefaults(defineProps<SpacerProps>(), { size: undefined });
</script>

<template>
  <span class="spacer" :data-size="props.size" aria-hidden="true" />
</template>

<style scoped lang="scss" src="./Spacer.scss"></style>
