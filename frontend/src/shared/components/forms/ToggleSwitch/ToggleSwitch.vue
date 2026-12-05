<script setup lang="ts">
// Toggle switch (05.16): turns a setting on or off with immediate effect,
// no Save (in forms saved later, a checkbox). A square track (36 × 20; 44 ×
// 24 on phones) and thumb, a tick on the thumb when on; never a pill, or
// leaning 10° when slanted. Click or Space toggles; on phones the thumb can
// be dragged and snaps to the nearer side, with a light haptic on change.
// When the change goes to the server the thumb shows a spinner (aria-busy)
// and moves back with the error if it fails.
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

import { usePhone, usePointerDrag, useFieldControl } from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import type { ToggleSwitchProps } from "./ToggleSwitch.types";

const props = withDefaults(defineProps<ToggleSwitchProps>(), {
  modelValue: false,
  label: undefined,
  description: undefined,
  labelPlacement: "end",
  save: undefined,
  pending: false,
  slanted: false,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  change: [value: boolean];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "switch");
const phone = usePhone();
const track = ref<HTMLElement>();
const labelId = computed(() => `${control.id.value}-label`);
const descriptionId = computed(() => `${control.id.value}-description`);

const saving = ref(false);
/** While saving: the new value, shown before the server agrees. */
const optimistic = ref<boolean>();
const busy = computed(() => props.pending || saving.value);
const on = computed(() => optimistic.value ?? props.modelValue);
const locked = computed(() => control.disabled.value || control.readonly.value || busy.value);

async function set(next: boolean): Promise<void> {
  if (locked.value || next === on.value) return;
  if (phone.value) navigator.vibrate?.(10);
  if (!props.save) {
    emit("update:modelValue", next);
    emit("change", next);
    return;
  }
  optimistic.value = next;
  saving.value = true;
  control.setError(undefined);
  try {
    await props.save(next);
    emit("update:modelValue", next);
    emit("change", next);
  } catch (error) {
    control.setError(error instanceof Error ? error.message : String(error));
  } finally {
    saving.value = false;
    optimistic.value = undefined;
  }
}

// --- Dragging the thumb (phones) ----------------------------------------------------

const drag = ref<number>();
let dragged = false;
let startX = 0;

const { onPointerdown } = usePointerDrag(track, {
  onStart: (point) => {
    if (locked.value || point.event.pointerType !== "touch") return false;
    dragged = false;
    startX = point.x;
    return true;
  },
  onMove: (point) => {
    if (Math.abs(point.x - startX) > 0.1) dragged = true;
    if (dragged) drag.value = point.x;
  },
  onEnd: (point) => {
    if (dragged) void set(point.x >= 0.5);
    drag.value = undefined;
  },
});

function onClick(): void {
  // A drag already decided.
  if (dragged) {
    dragged = false;
    return;
  }
  void set(!on.value);
}

const describedBy = computed(
  () =>
    [props.description ? descriptionId.value : undefined, control.describedBy.value]
      .filter(Boolean)
      .join(" ") || undefined,
);
</script>

<template>
  <div
    class="toggle-switch"
    :data-on="on || undefined"
    :data-placement="props.labelPlacement"
    :data-slanted="props.slanted || undefined"
    :data-disabled="control.disabled.value || undefined"
    :data-readonly="control.readonly.value || undefined"
    :data-invalid="control.invalid.value || undefined"
    :data-busy="busy || undefined"
    :data-dragging="drag !== undefined || undefined"
  >
    <button
      :id="control.id.value"
      ref="track"
      type="button"
      class="toggle-switch-track"
      role="switch"
      :aria-checked="on"
      :aria-labelledby="props.label ? labelId : control.labelledBy.value"
      :aria-label="props.label ? undefined : control.ariaLabel.value"
      :aria-describedby="describedBy"
      :aria-busy="busy || undefined"
      :aria-invalid="control.invalid.value || undefined"
      :aria-readonly="control.readonly.value || undefined"
      :disabled="control.disabled.value"
      :style="drag !== undefined ? { '--switch-drag': drag } : undefined"
      @click="onClick"
      @pointerdown="onPointerdown"
    >
      <span class="toggle-switch-thumb">
        <Spinner v-if="busy" size="s" decorative />
        <Icon v-else class="toggle-switch-tick" name="check" size="xs" />
      </span>
    </button>
    <span v-if="props.label || props.description" class="toggle-switch-text">
      <label :id="labelId" class="toggle-switch-label" :for="control.id.value">{{
        props.label
      }}</label>
      <span v-if="props.description" :id="descriptionId" class="toggle-switch-description">{{
        props.description
      }}</span>
      <span v-if="busy" class="toggle-switch-saving" aria-hidden="true">{{
        t("common.form.switch.saving")
      }}</span>
    </span>
    <input v-if="props.name" type="hidden" :name="props.name" :value="on ? '1' : '0'" />
  </div>
</template>

<style scoped lang="scss" src="./ToggleSwitch.scss"></style>
