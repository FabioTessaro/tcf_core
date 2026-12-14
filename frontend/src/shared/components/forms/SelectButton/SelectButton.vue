<script setup lang="ts">
// Select button (05.18): a row of joined options that holds a value, for 2–5
// short options (views, units). Single: always one chosen, a radio group
// (one tab stop, arrows move and choose); multiple: toggle buttons with
// aria-pressed, none allowed. Changes apply at once and stay visible. The
// selection slides to the chosen option (160; 200 on phones), the label
// colours swapping at the midpoint. Three looks: default (accent-subtle,
// accent line), contrast (ink fill) and subtle (accent text, 2 px
// underline). On phones it spans the width in equal segments.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { useFieldControl } from "@shared/composables";
import { vRipple, vTooltip } from "@shared/directives";

import { Icon } from "../../primitives/Icon";
import type { OptionValue } from "../OptionList";

import type { SelectButtonOption, SelectButtonProps } from "./SelectButton.types";

const props = withDefaults(defineProps<SelectButtonProps>(), {
  modelValue: null,
  multiple: false,
  look: "default",
  iconOnly: false,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  required: undefined,
  size: undefined,
  fluid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: OptionValue | OptionValue[]];
  change: [value: OptionValue | OptionValue[]];
}>();

const control = useFieldControl(props, "select-button");
const root = ref<HTMLElement>();
const buttons = ref<HTMLButtonElement[]>([]);

const values = computed<readonly OptionValue[]>(() => {
  const value = props.modelValue;
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? (value as readonly OptionValue[]) : [value as OptionValue];
});
const isOn = (option: SelectButtonOption) => values.value.includes(option.value);
const optionDisabled = (option: SelectButtonOption) =>
  control.disabled.value || Boolean(option.disabled);

const chosenIndex = computed(() =>
  props.multiple ? -1 : props.options.findIndex((option) => option.value === props.modelValue),
);
/** The single tab stop of a radio group: the chosen option, else the first enabled. */
const tabStop = computed(() => {
  if (chosenIndex.value >= 0) return chosenIndex.value;
  return props.options.findIndex((option) => !optionDisabled(option));
});

function choose(option: SelectButtonOption): void {
  if (optionDisabled(option)) return;
  if (props.multiple) {
    const next = isOn(option)
      ? values.value.filter((value) => value !== option.value)
      : [...values.value, option.value];
    emit("update:modelValue", next);
    emit("change", next);
    return;
  }
  if (option.value === props.modelValue) return;
  emit("update:modelValue", option.value);
  emit("change", option.value);
}

function onKeydown(event: KeyboardEvent, index: number): void {
  if (props.multiple) return;
  const steps = new Map([
    ["ArrowRight", 1],
    ["ArrowDown", 1],
    ["ArrowLeft", -1],
    ["ArrowUp", -1],
  ]);
  const step = steps.get(event.key);
  if (step === undefined) return;
  event.preventDefault();
  const count = props.options.length;
  for (let offset = 1; offset <= count; offset += 1) {
    const next = (index + step * offset + count) % count;
    const option = props.options.at(next);
    if (option && !optionDisabled(option)) {
      choose(option);
      buttons.value.at(next)?.focus();
      return;
    }
  }
}

// --- The sliding selection (single) --------------------------------------------------

const indicator = ref<{ left: number; width: number }>();
const ready = ref(false);

function measure(): void {
  const button = buttons.value.at(chosenIndex.value);
  if (props.multiple || !button) {
    indicator.value = undefined;
    return;
  }
  indicator.value = { left: button.offsetLeft, width: button.offsetWidth };
}

let observer: ResizeObserver | undefined;
onMounted(() => {
  measure();
  // No slide on the first paint.
  requestAnimationFrame(() => (ready.value = true));
  if (typeof ResizeObserver !== "undefined" && root.value) {
    observer = new ResizeObserver(measure);
    observer.observe(root.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());
watch(
  () => [chosenIndex.value, props.options.length],
  () => void nextTick(measure),
);
</script>

<template>
  <div
    :id="control.id.value"
    ref="root"
    class="select-button"
    :role="props.multiple ? 'group' : 'radiogroup'"
    :data-look="props.look"
    :data-size="control.size.value"
    :data-fluid="control.fluid.value || undefined"
    :data-ready="ready || undefined"
    :data-invalid="control.invalid.value || undefined"
    :aria-labelledby="control.ariaLabel.value ? undefined : control.labelledBy.value"
    :aria-label="control.ariaLabel.value"
    :aria-describedby="control.describedBy.value"
    :aria-invalid="(!props.multiple && control.invalid.value) || undefined"
    :aria-required="(!props.multiple && control.required.value) || undefined"
  >
    <span
      v-if="indicator"
      class="select-button-indicator"
      aria-hidden="true"
      :style="{ translate: `${indicator.left}px 0`, width: `${indicator.width}px` }"
    />
    <button
      v-for="(option, index) in props.options"
      :key="String(option.value)"
      :ref="(element) => element && (buttons[index] = element as HTMLButtonElement)"
      v-ripple
      v-tooltip="props.iconOnly ? option.label : undefined"
      type="button"
      class="select-button-option"
      :role="props.multiple ? undefined : 'radio'"
      :aria-checked="props.multiple ? undefined : isOn(option)"
      :aria-pressed="props.multiple ? isOn(option) : undefined"
      :aria-label="props.iconOnly ? option.label : undefined"
      :tabindex="props.multiple || index === tabStop ? 0 : -1"
      :disabled="optionDisabled(option)"
      :data-on="isOn(option) || undefined"
      @click="choose(option)"
      @keydown="onKeydown($event, index)"
    >
      <Icon v-if="option.icon" :name="option.icon" :filled="isOn(option)" size="m" />
      <span v-if="!props.iconOnly">{{ option.label }}</span>
    </button>
  </div>
</template>

<style scoped lang="scss" src="./SelectButton.scss"></style>
