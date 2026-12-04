<script setup lang="ts">
// Life bar (03.12): runs along the bottom of a message or toast while it
// waits to close: 4 px, no track, a 10° end, in the severity colour,
// emptying linearly over DURATION. Decorative: the message says what it is.
import type { LifeBarProps } from "./LifeBar.types";

const props = withDefaults(defineProps<LifeBarProps>(), { tone: "info", paused: false });

const emit = defineEmits<{
  /** The life ran out. */
  end: [];
}>();
</script>

<template>
  <span
    class="life-bar"
    :data-tone="props.tone"
    :data-paused="props.paused || undefined"
    :style="{ '--life': `${props.duration}ms` }"
    aria-hidden="true"
    @animationend="emit('end')"
  />
</template>

<style scoped lang="scss" src="./LifeBar.scss"></style>
