<script setup lang="ts">
// Fluid (03.06): a container whose fields fill the available width, at any
// depth; set once on a form or column instead of on every field. Only the
// width changes; a field can still opt out (fluid false). Forms in dialogs,
// drawers and narrow columns use it; on phones every field is fluid
// anyway. Layout only: no role, nothing announced.
import { toRef } from "vue";

import { provideFluid } from "@shared/composables";

import type { FluidProps } from "./Fluid.types";

const props = withDefaults(defineProps<FluidProps>(), { fluid: true });

defineSlots<{ default?: () => unknown }>();

provideFluid(toRef(props, "fluid"));
</script>

<template>
  <div class="fluid" :data-fluid="props.fluid || undefined"><slot /></div>
</template>

<style scoped lang="scss">
.fluid[data-fluid] {
  width: 100%;
  min-width: 0;
}
</style>
