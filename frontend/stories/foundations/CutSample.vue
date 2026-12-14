<script setup lang="ts">
// A sample of the cut mixins (foundations story only): a primary-like action
// with the 10° cut, its ring following the cut, hover, pressed and ripple.
import { vRipple } from "../../src/shared/directives";

defineProps<{ outlined?: boolean }>();
</script>

<template>
  <button v-ripple type="button" :class="['sample', 'type-button', { outlined }]">
    <slot />
  </button>
</template>

<style scoped lang="scss">
@use "@/styles/abstracts" as *;

.sample {
  --cut-fill: var(--color-accent);
  --ripple-tint: var(--color-ripple-on-fill);

  @include cut(var(--density-control-height));
  @include cut-focus-ring(var(--density-control-height));
  @include state-transition(color);

  height: var(--density-control-height);
  padding: 0
    calc(var(--density-control-padding-x) + var(--density-control-height) * var(--cut-slope)) 0
    var(--density-control-padding-x);
  color: var(--color-on-accent);
  border: 0;
  cursor: pointer;

  @include hover {
    --cut-fill: var(--color-accent-hover);
  }

  @include pressed {
    --cut-fill: var(--color-accent-pressed);
  }
}

.outlined {
  --cut-line: var(--color-accent);
  --ripple-tint: var(--color-ripple);

  @include cut-outline(var(--density-control-height));

  color: var(--color-accent);
}
</style>
