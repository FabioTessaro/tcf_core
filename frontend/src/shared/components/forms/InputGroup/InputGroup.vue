<script setup lang="ts">
// Input group (05.06): add-ons joined to one control. Units, currency and
// fixed prefixes go in add-ons so the value stays a clean number; a select
// or a button can sit beside the input; a checkbox add-on turns the field
// on or off. Borders are shared (−1 overlap); only the input takes the
// accent or error edge, and the message sits under the whole group. Text
// add-ons are part of the control's description. On one line; on phones the
// input keeps about 120 px and only then does a button wrap under it, full
// width.
import { ref } from "vue";

import { injectField, provideInputGroup, useFluid } from "@shared/composables";

import type { InputGroupProps } from "./InputGroup.types";

const props = withDefaults(defineProps<InputGroupProps>(), { fluid: undefined });

defineSlots<{ default?: () => unknown }>();

const field = injectField();
const fluid = useFluid(() => props.fluid);
const addonIds = ref<string[]>([]);
const off = ref(false);
const controlId = ref<string>();

provideInputGroup({
  addonIds,
  addAddon: (id) => {
    if (!addonIds.value.includes(id)) addonIds.value = [...addonIds.value, id];
  },
  removeAddon: (id) => (addonIds.value = addonIds.value.filter((item) => item !== id)),
  off,
  controlId,
});
</script>

<template>
  <div
    class="input-group"
    :data-fluid="fluid || undefined"
    :data-disabled="field?.disabled.value || undefined"
    :data-readonly="field?.readonly.value || undefined"
    :data-frame="field?.labelPosition.value"
  >
    <slot />
  </div>
</template>

<style scoped lang="scss" src="./InputGroup.scss"></style>
