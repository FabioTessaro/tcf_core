<script setup lang="ts">
// Skeleton shape (03.14): a grey shape in the place and size of content still
// loading, square, never rounded, with a shimmer (still with reduced motion).
// Hidden from screen readers: the region around it is aria-busy (Skeleton).
import { computed } from "vue";

import type { SkeletonShapeProps } from "./SkeletonShape.types";

const props = withDefaults(defineProps<SkeletonShapeProps>(), {
  shape: "line",
  width: undefined,
  height: undefined,
  onDark: false,
});

const style = computed(() => ({
  width: props.width ?? (props.shape === "square" ? props.height : undefined),
  height: props.shape === "block" || props.shape === "square" ? props.height : undefined,
}));
</script>

<template>
  <span
    class="skeleton-shape"
    :data-shape="props.shape"
    :data-on-dark="props.onDark || undefined"
    :style="style"
    aria-hidden="true"
  />
</template>

<style scoped lang="scss" src="./SkeletonShape.scss"></style>
