<script setup lang="ts">
// The box of a text-like field (05.04): every input, select, picker and tag
// field draws its value inside one. It carries the states (hover, focus,
// error, disabled, read-only, loading), the sizes (28 · 36 · 44; 44 on
// phones), the boxed and subtle variants, float and ifta labels, a leading
// icon, prefix and suffix text, the clear button and a status icon. The
// control itself (an <input>, a combobox) is the default slot and carries
// the class field-box-input; its own buttons (stepper, eye, chevron, calendar)
// go in the trailing slot. A press anywhere on the box focuses the control.
//
// Boxed: 1 px border (line-strong), darker on hover, 2 px accent on focus,
// danger on error; the border is drawn by a fieldset so a float label can
// sit in a notch on it. Subtle: no box and no side padding; a 1 px rule
// beneath on hover, 2 px accent on focus, danger on error. Read-only: no box,
// a dashed rule; the value stays selectable. Disabled: surface-2 fill.
import { computed } from "vue";

import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";

import { useTexts } from "@shared/composables";
import type { FieldBoxProps } from "./FieldBox.types";

const props = withDefaults(defineProps<FieldBoxProps>(), {
  size: "m",
  variant: "boxed",
  invalid: false,
  disabled: false,
  readonly: false,
  filled: false,
  label: undefined,
  labelId: undefined,
  labelPosition: "top",
  floatPlacement: "border",
  required: false,
  icon: undefined,
  prefix: undefined,
  suffix: undefined,
  loading: false,
  status: undefined,
  clearable: false,
  clearLabel: undefined,
  fluid: false,
  multiline: false,
  mono: false,
  align: "start",
});
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

const emit = defineEmits<{ clear: [] }>();

defineSlots<{
  default?: () => unknown;
  /** Before the value, after the icon: a colour swatch, chips. */
  leading?: () => unknown;
  /** After the value: the control's own buttons (chevron, eye, stepper). */
  trailing?: () => unknown;
}>();

const inBox = computed(() => props.labelPosition === "float" || props.labelPosition === "ifta");
// Subtle fields have no box: a border label has nothing to sit on, and a
// label above would float further from the underline than the others. Every
// subtle float label sits inside, so label, value and underline keep one
// spacing whatever the placement.
const placement = computed(() => (props.variant === "subtle" ? "inside" : props.floatPlacement));
const frame = computed(() => {
  if (props.labelPosition === "ifta") return "ifta";
  if (props.labelPosition === "float") return `float-${placement.value}`;
  return "plain";
});
const notch = computed(() => frame.value === "float-border" && !props.readonly);
const showClear = computed(
  () => props.clearable && props.filled && !props.disabled && !props.readonly,
);

function focusControl(event: PointerEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target || props.disabled) return;
  if (target.closest("input, textarea, button, a, [tabindex], [contenteditable], label")) return;
  const control = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
    ".field-box-input",
  );
  if (!control) return;
  event.preventDefault();
  control.focus();
}

function clear(event: MouseEvent): void {
  emit("clear");
  // Focus stays in the field.
  (event.currentTarget as HTMLElement)
    .closest(".field-box")
    ?.querySelector<HTMLElement>(".field-box-input")
    ?.focus();
}
</script>

<template>
  <div
    class="field-box"
    :data-size="props.size"
    :data-variant="props.variant"
    :data-frame="frame"
    :data-invalid="props.invalid || undefined"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
    :data-filled="props.filled || undefined"
    :data-fluid="props.fluid || undefined"
    :data-multiline="props.multiline || undefined"
    :data-mono="props.mono || undefined"
    :data-align="props.align"
    @pointerdown="focusControl"
  >
    <fieldset
      v-if="props.variant === 'boxed' && !props.readonly"
      class="field-box-outline"
      aria-hidden="true"
    >
      <legend v-if="notch" class="field-box-notch">
        <span>{{ props.label }}{{ props.required ? " *" : "" }}</span>
      </legend>
    </fieldset>
    <span v-if="props.icon" class="field-box-icon"><Icon :name="props.icon" size="l" /></span>
    <slot name="leading" />
    <span v-if="props.prefix" class="field-box-affix" data-side="start">{{ props.prefix }}</span>
    <div class="field-box-main">
      <label v-if="inBox && props.label" :id="props.labelId" class="field-box-label" :for="props.id"
        >{{ props.label
        }}<span v-if="props.required" class="field-box-required" aria-hidden="true"> *</span></label
      >
      <slot />
    </div>
    <span v-if="props.suffix" class="field-box-affix" data-side="end">{{ props.suffix }}</span>
    <Transition name="field-box-fade">
      <button
        v-if="showClear"
        type="button"
        class="field-box-clear"
        tabindex="-1"
        :aria-label="props.clearLabel"
        @click="clear"
      >
        <Icon name="close" size="m" />
      </button>
    </Transition>
    <Spinner v-if="props.loading" class="field-box-spinner" size="s" decorative />
    <span v-if="props.status" class="field-box-status" :data-status="props.status">
      <Icon :name="props.status === 'success' ? 'check_circle' : 'error'" size="l" filled />
    </span>
    <slot name="trailing" />
  </div>
</template>

<style scoped lang="scss" src="./FieldBox.scss"></style>
