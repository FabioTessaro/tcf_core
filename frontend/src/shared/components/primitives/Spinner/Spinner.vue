<script setup lang="ts">
// Spinner (03.15): a short wait of unknown length. Three 10° slashes fill
// from the bottom in turn, left to right, hold, then drain in the same order,
// the light running out over the top (1.8 s). Nothing shows for the first
// 300 ms, so fast answers do not flicker. With reduced motion the slashes
// stand still, half lit.
import { computed } from "vue";

import { useTexts } from "@shared/composables";
import type { SpinnerProps } from "./Spinner.types";

const props = withDefaults(defineProps<SpinnerProps>(), {
  size: "m",
  tone: "accent",
  label: undefined,
  decorative: false,
  immediate: false,
});

const { t } = useTexts(() => props.texts);
const name = computed(() => props.label ?? t("common.loading"));

// The slashes on a 36-unit box: each size/9 wide and 0.8 × size tall,
// leaning forward 10° (tan 10° × 28.8 ≈ 5.08), centred.
const slashes = [5.46, 13.46, 21.46].map(
  (x) => `${x + 5.08},3.6 ${x + 9.08},3.6 ${x + 4},32.4 ${x},32.4`,
);
</script>

<template>
  <span
    class="spinner"
    :data-size="props.size"
    :data-tone="props.tone"
    :data-immediate="props.immediate || undefined"
    :role="props.decorative ? undefined : 'status'"
    :aria-label="props.decorative ? undefined : name"
    :aria-hidden="props.decorative ? 'true' : undefined"
  >
    <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <!-- The dim track, then the lit slashes that fill over it. -->
      <polygon
        v-for="(points, i) in slashes"
        :key="`track-${i}`"
        class="spinner-track"
        :points="points"
      />
      <polygon
        v-for="(points, i) in slashes"
        :key="i"
        class="spinner-lit"
        :points="points"
        :data-slash="i"
      />
    </svg>
  </span>
</template>

<style scoped lang="scss" src="./Spinner.scss"></style>
