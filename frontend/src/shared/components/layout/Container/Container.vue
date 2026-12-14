<script setup lang="ts">
// Container (02.03): the box every page sits in, inside <main>. Margins grow
// with the space (16 · 24 · 32 · 64) and a maximum width keeps lines and
// tables from stretching across a wide monitor; above it the content
// centres. Measured inside the shell (side bar and detail panel), not the
// window: a container query. One container per page: the page header and
// the content share it, so their edges line up. Resizing never animates.
import type { ContainerProps } from "./Container.types";

const props = withDefaults(defineProps<ContainerProps>(), { size: "l", flushTop: false });
</script>

<template>
  <div class="page-container">
    <div
      class="page-container-body"
      :data-size="props.size"
      :data-flush-top="props.flushTop || undefined"
    >
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss" src="./Container.scss"></style>
