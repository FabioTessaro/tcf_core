<script setup lang="ts">
// Input number (05.08): numbers with units, limits and steps, formatted for
// the user's locale on blur (1.240,50 in Italian, 1,240.50 in English) and
// stored unformatted; typing and pasting accept both marks. Tabular figures.
// Out-of-range values are kept and flagged, never silently clamped; the
// steppers stop at the limit and grey out that button. Keyboard: ↑ ↓ by
// step, Shift ×10, Page Up / Down ×10, Home / End to the limits; the wheel
// only while focused. Steppers are shortcuts (tabindex −1), never the only
// way: stacked arrows inside the box, side buttons, or vertical; held, they
// repeat after 400 every 60 (80 on phones). Read-only: no box, no buttons.
// role spinbutton with aria-valuetext including the unit.
import { computed, onBeforeUnmount, ref, watch } from "vue";

import { useFieldControl, usePhone, useTexts } from "@shared/composables";
import {
  currencySymbol,
  decimalsOf,
  formatNumber,
  parseNumber,
  roundTo,
  tokenMs,
} from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";

import type { InputNumberProps } from "./InputNumber.types";

const props = withDefaults(defineProps<InputNumberProps>(), {
  modelValue: null,
  min: undefined,
  max: undefined,
  step: 1,
  stepper: "none",
  minFractionDigits: undefined,
  maxFractionDigits: undefined,
  currency: undefined,
  grouping: true,
  prefix: undefined,
  suffix: undefined,
  placeholder: undefined,
  chars: undefined,
  align: undefined,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  size: undefined,
  variant: undefined,
  fluid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: number | null];
  /** Committed on blur, by the keyboard or a stepper. */
  change: [value: number | null];
}>();

const { t, locale } = useTexts(() => props.texts);
const control = useFieldControl(props, "number");
const phone = usePhone();
const input = ref<HTMLInputElement>();

const stepper = computed(() =>
  phone.value && props.stepper === "stacked" ? "side" : props.stepper,
);
const align = computed(
  () =>
    props.align ?? (stepper.value === "side" || stepper.value === "vertical" ? "center" : "start"),
);
const prefix = computed(
  () => props.prefix ?? (props.currency ? currencySymbol(props.currency, locale.value) : undefined),
);
const options = computed(() => ({
  minFractionDigits: props.minFractionDigits,
  maxFractionDigits: props.maxFractionDigits,
  grouping: props.grouping,
  currency: props.currency,
}));
const decimals = computed(() =>
  Math.max(decimalsOf(props.step), props.maxFractionDigits ?? 0, props.minFractionDigits ?? 0),
);

const format = (value: number | null) =>
  value === null ? "" : formatNumber(value, locale.value, options.value);

// Vertical steppers are as wide as the longest value and its affixes (at
// least a large control): the limits as they are shown (grouping, decimals,
// sign), a space and each affix, the side padding and the 2 px focus border,
// with one character spare so the caret never pushes the value out.
const verticalWidth = computed(() => {
  if (stepper.value !== "vertical" || control.fluid.value) return undefined;
  const limits = [props.min, props.max].filter((limit): limit is number => limit !== undefined);
  const digits = props.chars ?? Math.max(2, ...limits.map((limit) => format(limit).length)) + 1;
  const affixes = [prefix.value, props.suffix].reduce(
    (sum, affix) => sum + (affix ? affix.length + 1 : 0),
    0,
  );
  return {
    width: `max(var(--size-control-l), calc(${digits + affixes}ch + 2 * var(--space-3) + 2 * var(--line-select)))`,
  };
});

// --- Text and value -----------------------------------------------------------------

const focused = ref(false);
const text = ref(format(props.modelValue));
let committed = props.modelValue;

watch(
  () => [props.modelValue, locale.value] as const,
  ([value]) => {
    if (!focused.value) text.value = format(value);
  },
);

const outOfRange = computed(() => {
  const value = props.modelValue;
  if (value === null) return undefined;
  if (props.min !== undefined && value < props.min)
    return t("common.form.number.min", { min: format(props.min) });
  if (props.max !== undefined && value > props.max)
    return t("common.form.number.max", { max: format(props.max) });
  return undefined;
});
const unreadable = ref(false);

watch(
  () => [outOfRange.value, unreadable.value] as const,
  ([range, bad]) => control.setError(bad ? t("common.form.number.invalid") : range),
  { immediate: true },
);
onBeforeUnmount(() => control.setError(undefined));

function onInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value;
  text.value = value;
  const parsed = parseNumber(value, locale.value);
  unreadable.value = value.trim() !== "" && parsed === null;
  if (!unreadable.value) emit("update:modelValue", parsed);
}

function commit(value: number | null): void {
  if (value === committed) return;
  committed = value;
  emit("change", value);
}

function onFocus(): void {
  focused.value = true;
}

function onBlur(): void {
  focused.value = false;
  reformat();
}

// --- Stepping -----------------------------------------------------------------------

const atMin = computed(
  () => props.min !== undefined && props.modelValue !== null && props.modelValue <= props.min,
);
const atMax = computed(
  () => props.max !== undefined && props.modelValue !== null && props.modelValue >= props.max,
);

function setValue(value: number): void {
  const next = roundTo(value, decimals.value);
  unreadable.value = false;
  text.value = format(next);
  emit("update:modelValue", next);
  commit(next);
}

function stepBy(count: number): void {
  if (control.disabled.value || control.readonly.value) return;
  // From empty, the first step lands on the minimum (or 0).
  const current =
    props.modelValue ?? (props.min ?? Math.min(0, props.max ?? 0)) - Math.sign(count) * props.step;
  let next = current + count * props.step;
  // Steppers stop at the limits (typed values are only flagged).
  if (props.max !== undefined && count > 0) next = Math.min(next, Math.max(props.max, current));
  if (props.min !== undefined && count < 0) next = Math.max(next, Math.min(props.min, current));
  setValue(next);
}

function onKeydown(event: KeyboardEvent): void {
  const times = event.shiftKey ? 10 : 1;
  switch (event.key) {
    case "ArrowUp":
      stepBy(times);
      break;
    case "ArrowDown":
      stepBy(-times);
      break;
    case "PageUp":
      stepBy(10);
      break;
    case "PageDown":
      stepBy(-10);
      break;
    case "Home":
      if (props.min === undefined) return;
      setValue(props.min);
      break;
    case "End":
      if (props.max === undefined) return;
      setValue(props.max);
      break;
    case "Enter":
      reformat();
      return;
    default:
      return;
  }
  event.preventDefault();
}

function reformat(): void {
  if (!unreadable.value) text.value = format(props.modelValue);
  commit(props.modelValue);
}

function onWheel(event: WheelEvent): void {
  if (!focused.value || !event.deltaY) return;
  event.preventDefault();
  stepBy(event.deltaY < 0 ? 1 : -1);
}

// Held steppers repeat after --delay-stepper-repeat, every --delay-stepper-interval.
let holdTimer: ReturnType<typeof setTimeout> | undefined;
let repeatTimer: ReturnType<typeof setInterval> | undefined;

function stopHold(): void {
  clearTimeout(holdTimer);
  clearInterval(repeatTimer);
  holdTimer = repeatTimer = undefined;
}

function startHold(direction: 1 | -1, event: PointerEvent): void {
  if (event.button !== 0) return;
  event.preventDefault();
  input.value?.focus();
  stepBy(direction);
  stopHold();
  holdTimer = setTimeout(
    () => {
      const interval = tokenMs(
        phone.value ? "--delay-stepper-interval-phone" : "--delay-stepper-interval",
        60,
      );
      repeatTimer = setInterval(() => {
        if ((direction > 0 && atMax.value) || (direction < 0 && atMin.value)) stopHold();
        else stepBy(direction);
      }, interval);
    },
    tokenMs("--delay-stepper-repeat", 400),
  );
}

onBeforeUnmount(stopHold);

const valueText = computed(() => {
  if (props.modelValue === null) return undefined;
  return [prefix.value, format(props.modelValue), props.suffix].filter(Boolean).join(" ");
});
const label = computed(() => control.label.value);
const showSteppers = computed(() => stepper.value !== "none" && !control.readonly.value);
const inputmode = computed(() =>
  (props.maxFractionDigits ?? decimalsOf(props.step)) === 0 && (props.min ?? 0) >= 0
    ? "numeric"
    : "decimal",
);
</script>

<template>
  <div
    class="input-number"
    :data-stepper="showSteppers ? stepper : 'none'"
    :data-variant="control.variant.value"
    :data-fluid="control.fluid.value || undefined"
    :data-size="control.size.value"
    :style="verticalWidth"
  >
    <button
      v-if="showSteppers && stepper !== 'stacked'"
      type="button"
      class="input-number-button"
      data-direction="up"
      tabindex="-1"
      :aria-label="t('common.form.number.increment', { label })"
      :disabled="control.disabled.value || atMax"
      @pointerdown="startHold(1, $event)"
      @pointerup="stopHold"
      @pointerleave="stopHold"
      @pointercancel="stopHold"
    >
      <Icon name="add" size="m" />
    </button>
    <FieldBox
      :id="control.id.value"
      class="input-number-box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="props.modelValue !== null || text !== ''"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :prefix="prefix"
      :suffix="props.suffix"
      :fluid="control.fluid.value || stepper === 'vertical'"
      :align="align"
      :style="
        props.chars && !control.fluid.value
          ? { width: `calc(${props.chars}ch + 2 * var(--field-pad))` }
          : undefined
      "
    >
      <input
        :id="control.id.value"
        ref="input"
        class="field-box-input input-number-input"
        type="text"
        role="spinbutton"
        :value="text"
        :name="props.name"
        :placeholder="props.placeholder"
        :inputmode="inputmode"
        autocomplete="off"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value"
        :required="control.required.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="control.describedBy.value"
        :aria-label="control.ariaLabel.value"
        :aria-valuemin="props.min"
        :aria-valuemax="props.max"
        :aria-valuenow="props.modelValue ?? undefined"
        :aria-valuetext="valueText"
        @input="onInput"
        @focus="onFocus"
        @blur="onBlur"
        @keydown="onKeydown"
        @wheel="onWheel"
      />
      <template v-if="showSteppers && stepper === 'stacked'" #trailing>
        <span class="input-number-stack">
          <button
            type="button"
            class="input-number-arrow"
            tabindex="-1"
            :aria-label="t('common.form.number.increment', { label })"
            :disabled="control.disabled.value || atMax"
            @pointerdown="startHold(1, $event)"
            @pointerup="stopHold"
            @pointerleave="stopHold"
            @pointercancel="stopHold"
          >
            <Icon name="expand_less" size="s" />
          </button>
          <button
            type="button"
            class="input-number-arrow"
            tabindex="-1"
            :aria-label="t('common.form.number.decrement', { label })"
            :disabled="control.disabled.value || atMin"
            @pointerdown="startHold(-1, $event)"
            @pointerup="stopHold"
            @pointerleave="stopHold"
            @pointercancel="stopHold"
          >
            <Icon name="expand_more" size="s" />
          </button>
        </span>
      </template>
    </FieldBox>
    <button
      v-if="showSteppers && stepper !== 'stacked'"
      type="button"
      class="input-number-button"
      data-direction="down"
      tabindex="-1"
      :aria-label="t('common.form.number.decrement', { label })"
      :disabled="control.disabled.value || atMin"
      @pointerdown="startHold(-1, $event)"
      @pointerup="stopHold"
      @pointerleave="stopHold"
      @pointercancel="stopHold"
    >
      <Icon name="remove" size="m" />
    </button>
  </div>
</template>

<style scoped lang="scss" src="./InputNumber.scss"></style>
