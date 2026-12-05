<script setup lang="ts">
// An add-on of an input group (05.06): a text (unit, currency, prefix) or
// icon box in surface-2, padding 12; a joined button (secondary outlined,
// square, never the primary cut) or select; or a checkbox that turns the
// input on or off — unchecked disables it, checking enables and focuses it
// and keeps the last value. Read-only: the boxes drop away and a unit stays
// as plain muted text.
import { computed, nextTick, onBeforeUnmount, watch } from "vue";

import { injectField, injectInputGroup, useFieldId } from "@shared/composables";

import { Icon } from "../../primitives/Icon";

import type { InputGroupAddonProps } from "./InputGroupAddon.types";

const props = withDefaults(defineProps<InputGroupAddonProps>(), {
  kind: "text",
  icon: undefined,
  modelValue: false,
  label: undefined,
});

const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();

defineSlots<{ default?: () => unknown }>();

const group = injectInputGroup();
const field = injectField();
const id = useFieldId("addon");

const disabled = computed(() => Boolean(field?.disabled.value));

if (props.kind === "text") {
  group?.addAddon(id);
  onBeforeUnmount(() => group?.removeAddon(id));
}

if (props.kind === "checkbox") {
  watch(
    () => props.modelValue,
    (on) => {
      if (group) group.off.value = !on;
    },
    { immediate: true },
  );
  onBeforeUnmount(() => {
    if (group) group.off.value = false;
  });
}

function onToggle(event: Event): void {
  const on = (event.target as HTMLInputElement).checked;
  emit("update:modelValue", on);
  if (!on || !group?.controlId.value) return;
  const controlId = group.controlId.value;
  void nextTick(() => document.getElementById(controlId)?.focus());
}
</script>

<template>
  <span
    :id="props.kind === 'text' ? id : undefined"
    class="input-group-addon"
    :data-kind="props.kind"
    :data-disabled="disabled || undefined"
    :data-readonly="field?.readonly.value || undefined"
  >
    <Icon v-if="props.kind === 'icon' && props.icon" :name="props.icon" size="l" />
    <span v-else-if="props.kind === 'checkbox'" class="input-group-addon-check">
      <input
        type="checkbox"
        class="input-group-addon-input"
        :checked="props.modelValue"
        :disabled="disabled || field?.readonly.value"
        :aria-label="props.label"
        :aria-controls="group?.controlId.value"
        @change="onToggle"
      />
      <Icon class="input-group-addon-tick" name="check" size="s" />
    </span>
    <slot v-else />
  </span>
</template>

<style scoped lang="scss" src="./InputGroupAddon.scss"></style>
