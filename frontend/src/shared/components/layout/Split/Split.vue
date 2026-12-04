<script setup lang="ts">
// Split (02.10): two panes side by side, one at a fixed width, the other
// taking what is left (or two halves). The fluid pane shrinks to 400 px; when
// the split's container is under 720 px the panes stack. Fixed by the
// layout, not resizable. The start pane comes first in the DOM, as seen.
import type { SplitProps } from "./Split.types";

const props = withDefaults(defineProps<SplitProps>(), {
  fixed: "start",
  paneSize: "m",
  divider: true,
  startLabel: undefined,
  endLabel: undefined,
});
</script>

<template>
  <div class="split">
    <div
      class="split-body"
      :data-fixed="props.fixed"
      :data-pane="props.paneSize"
      :data-divider="props.divider || undefined"
    >
      <div
        class="split-pane"
        data-pane-position="start"
        :role="props.startLabel ? 'region' : undefined"
        :aria-label="props.startLabel"
      >
        <slot name="start" />
      </div>
      <div
        class="split-pane"
        data-pane-position="end"
        :role="props.endLabel ? 'region' : undefined"
        :aria-label="props.endLabel"
      >
        <slot name="end" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss" src="./Split.scss"></style>
