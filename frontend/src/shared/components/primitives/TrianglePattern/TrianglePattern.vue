<script setup lang="ts">
// The brand's low-poly pattern (the sign-in pages, the launcher's cover):
// decorative, drawn in currentColor at faint opacities, covering its
// positioned parent. Seeded: the same pattern everywhere.
import { triangles } from "./triangles";

const columns = 16;
const rows = 12;
const cell = 10;
const shapes = triangles({ columns, rows, cell, seed: 1977, min: 0.02, max: 0.08 });
</script>

<template>
  <svg
    class="triangle-pattern"
    :viewBox="`0 0 ${columns * cell} ${rows * cell}`"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <polygon
      v-for="(shape, index) in shapes"
      :key="index"
      :points="shape.points"
      fill="currentColor"
      :fill-opacity="shape.shade"
    />
  </svg>
</template>

<style scoped lang="scss" src="./TrianglePattern.scss"></style>
