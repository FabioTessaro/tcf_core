<script setup lang="ts">
// Center (02.02): places content in the middle of the space it is given,
// across for readable text, or across and down for one message in an empty
// region. Not for data: tables, forms and lists start at the left edge.
// Centring never changes reading order; 16 px stays on each side.
import type { CenterProps } from "./Center.types";

const props = withDefaults(defineProps<CenterProps>(), { axis: "across", measure: "text" });
</script>

<template>
  <div class="center" :data-axis="props.axis">
    <div class="center-body" :data-measure="props.measure">
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss" src="./Center.scss"></style>
