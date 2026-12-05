<script setup lang="ts">
// Slider (05.25): a value, or a range, chosen by dragging along a track,
// when the rough value matters more than the exact one (pair it with a
// number input otherwise). The thumb is the brand slash: a 10 × 20 bar
// leaning 10° with a 2 px accent edge, its halo and the ticks leaning with
// it. Click the track to jump (the thumb glides, 160); drag follows 1:1 with
// a value bubble above; arrows nudge by a step, Shift by ten, Home and End
// to the ends. Range thumbs cannot cross; the dragged one sits on top.
// Each thumb is a slider (aria-valuetext with the unit); a range has two,
// "Minimum" and "Maximum".
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

import { useFieldControl, usePointerDrag } from "@shared/composables";
import { decimalsOf, roundTo } from "@shared/utils";

import type { SliderProps } from "./Slider.types";

const props = withDefaults(defineProps<SliderProps>(), {
  modelValue: 0,
  min: 0,
  max: 100,
  step: 1,
  ticks: false,
  labels: false,
  format: undefined,
  orientation: "horizontal",
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  required: undefined,
  fluid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: number | [number, number]];
  /** Committed: the drag ended or a key moved it. */
  change: [value: number | [number, number]];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "slider");
const track = ref<HTMLElement>();
const thumbs = ref<HTMLElement[]>([]);

const isRange = computed(() => Array.isArray(props.modelValue));
const values = computed<number[]>(() =>
  Array.isArray(props.modelValue)
    ? [...(props.modelValue as readonly number[])]
    : [props.modelValue as number],
);
const vertical = computed(() => props.orientation === "vertical");
const span = computed(() => Math.max(props.max - props.min, Number.EPSILON));
const decimals = computed(() => Math.max(decimalsOf(props.step), decimalsOf(props.min)));

const percent = (value: number) => ((value - props.min) / span.value) * 100;
const text = (value: number) => (props.format ? props.format(value) : String(value));

function snap(value: number): number {
  const stepped = props.min + Math.round((value - props.min) / props.step) * props.step;
  return roundTo(Math.min(props.max, Math.max(props.min, stepped)), decimals.value);
}

function emitValues(next: number[], committed: boolean): void {
  const value: number | [number, number] = isRange.value
    ? [next.at(0) ?? props.min, next.at(1) ?? props.max]
    : (next.at(0) ?? props.min);
  emit("update:modelValue", value);
  if (committed) emit("change", value);
}

/** Set thumb INDEX to VALUE, never past the other thumb. */
function setThumb(index: number, value: number, committed: boolean): void {
  const next = [...values.value];
  let clamped = snap(value);
  if (isRange.value) {
    const low = next.at(0) ?? props.min;
    const high = next.at(1) ?? props.max;
    clamped = index === 0 ? Math.min(clamped, high) : Math.max(clamped, low);
  }
  if (clamped === next.at(index) && !committed) return;
  next.splice(index, 1, clamped);
  emitValues(next, committed);
}

// --- Pointer --------------------------------------------------------------------------

const dragging = ref<number>();
const gliding = ref(false);

function valueAt(point: { x: number; y: number }): number {
  const fraction = vertical.value ? 1 - point.y : point.x;
  return props.min + fraction * span.value;
}

function nearest(value: number): number {
  if (!isRange.value) return 0;
  const [low = props.min, high = props.max] = values.value;
  if (low === high) return value > high ? 1 : 0;
  return Math.abs(value - low) <= Math.abs(value - high) ? 0 : 1;
}

const { onPointerdown } = usePointerDrag(track, {
  onStart: (point) => {
    if (control.disabled.value) return false;
    const value = valueAt(point);
    const index = nearest(value);
    dragging.value = index;
    // A press on the track glides there; then it follows the pointer.
    gliding.value = !(point.event.target as HTMLElement).closest(".slider-thumb");
    setThumb(index, value, false);
    point.event.preventDefault();
    thumbs.value.at(index)?.focus();
    return true;
  },
  onMove: (point) => {
    gliding.value = false;
    if (dragging.value !== undefined) setThumb(dragging.value, valueAt(point), false);
  },
  onEnd: () => {
    if (dragging.value !== undefined)
      setThumb(dragging.value, values.value.at(dragging.value) ?? 0, true);
    dragging.value = undefined;
    gliding.value = false;
  },
});

// --- Keyboard ----------------------------------------------------------------------------

function onKeydown(event: KeyboardEvent, index: number): void {
  if (control.disabled.value) return;
  const current = values.value.at(index) ?? props.min;
  const step = props.step * (event.shiftKey ? 10 : 1);
  const targets = new Map<string, number>([
    ["ArrowRight", current + step],
    ["ArrowUp", current + step],
    ["ArrowLeft", current - step],
    ["ArrowDown", current - step],
    ["PageUp", current + props.step * 10],
    ["PageDown", current - props.step * 10],
    ["Home", props.min],
    ["End", props.max],
  ]);
  const target = targets.get(event.key);
  if (target === undefined) return;
  event.preventDefault();
  setThumb(index, target, true);
}

// --- Drawing ---------------------------------------------------------------------------

const fill = computed(() => {
  const [first = props.min, second] = values.value;
  const from = isRange.value ? percent(first) : 0;
  const to = isRange.value ? percent(second ?? props.max) : percent(first);
  return { from, to };
});

const tickValues = computed<number[]>(() => {
  if (Array.isArray(props.ticks)) return [...(props.ticks as readonly number[])];
  if (!props.ticks) return [];
  const count = Math.floor(span.value / props.step);
  if (count > 50) return [];
  return Array.from({ length: count + 1 }, (_, index) =>
    roundTo(props.min + index * props.step, decimals.value),
  );
});

/** A tick inside the chosen part of the track. */
function tickOn(tick: number): boolean {
  const [first = props.min, second] = values.value;
  const from = isRange.value ? first : props.min;
  const to = isRange.value ? (second ?? props.max) : first;
  return tick >= from && tick <= to;
}

function thumbLabel(index: number): string | undefined {
  if (!isRange.value) return control.ariaLabel.value;
  const name = index === 0 ? t("common.form.slider.minimum") : t("common.form.slider.maximum");
  return control.label.value ? `${control.label.value} ${name}` : name;
}

const position = (value: number) =>
  vertical.value ? { bottom: `${percent(value)}%` } : { left: `${percent(value)}%` };
</script>

<template>
  <div
    class="slider"
    :data-orientation="props.orientation"
    :data-disabled="control.disabled.value || undefined"
    :data-invalid="control.invalid.value || undefined"
    :data-fluid="control.fluid.value || undefined"
    :data-dragging="dragging !== undefined || undefined"
    :data-gliding="gliding || undefined"
  >
    <div ref="track" class="slider-track" @pointerdown="onPointerdown">
      <span
        class="slider-fill"
        :style="
          vertical
            ? { bottom: `${fill.from}%`, height: `${fill.to - fill.from}%` }
            : { left: `${fill.from}%`, width: `${fill.to - fill.from}%` }
        "
      />
      <span
        v-for="tick in tickValues"
        :key="tick"
        class="slider-tick"
        :data-on="tickOn(tick) || undefined"
        :style="position(tick)"
      />
      <span
        v-for="(value, index) in values"
        :key="index"
        :ref="(element) => element && (thumbs[index] = element as HTMLElement)"
        class="slider-thumb"
        role="slider"
        :tabindex="control.disabled.value ? -1 : 0"
        :aria-valuemin="isRange && index === 1 ? (values[0] ?? props.min) : props.min"
        :aria-valuemax="isRange && index === 0 ? (values[1] ?? props.max) : props.max"
        :aria-valuenow="value"
        :aria-valuetext="props.format ? text(value) : undefined"
        :aria-orientation="props.orientation"
        :aria-labelledby="
          !isRange && !control.ariaLabel.value ? control.labelledBy.value : undefined
        "
        :aria-label="thumbLabel(index)"
        :aria-describedby="control.describedBy.value"
        :aria-disabled="control.disabled.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :data-active="dragging === index || undefined"
        :style="position(value)"
        @keydown="onKeydown($event, index)"
      >
        <span v-if="dragging === index" class="slider-bubble" aria-hidden="true">{{
          text(value)
        }}</span>
      </span>
    </div>
    <div v-if="props.labels" class="slider-labels" aria-hidden="true">
      <span>{{ text(props.min) }}</span>
      <span>{{ text(props.max) }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss" src="./Slider.scss"></style>
