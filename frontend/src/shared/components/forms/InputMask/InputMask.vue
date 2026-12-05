<script setup lang="ts">
// Input mask (05.12): a field that shows the expected pattern and fills it
// as the user types (codes, dates, phone numbers); separators are typed for
// them and the caret jumps over them. At rest an example shows; on focus the
// empty slots appear after the text ("TCF-INL-04__", "_" in the disabled
// ink, 120 in), never read out. Pasted text is cleaned and fitted to the
// mask. Mono face so slots and characters line up; digit-only masks open
// the numeric keypad. Left incomplete, the field says so on blur.
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { useFieldControl } from "@shared/composables";
import {
  applyMask,
  caretAfter,
  isDigitMask,
  maskRemainder,
  parseMask,
  slotCharsBefore,
} from "@shared/utils";

import { FieldBox } from "../FieldBox";

import type { InputMaskProps } from "./InputMask.types";

const props = withDefaults(defineProps<InputMaskProps>(), {
  modelValue: "",
  placeholder: undefined,
  keepLiterals: false,
  showComplete: false,
  icon: undefined,
  chars: undefined,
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
  "update:modelValue": [value: string];
  /** Committed on blur after a change. */
  change: [value: string];
  /** Every slot is filled. */
  complete: [value: string];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "mask");
const input = ref<HTMLInputElement>();
const focused = ref(false);

const slots = computed(() => parseMask(props.mask));
const shown = ref(applyMask(props.modelValue, slots.value).masked);
const state = computed(() => applyMask(shown.value, slots.value));
const remainder = computed(() => maskRemainder(shown.value, slots.value));

watch(
  () => [props.modelValue, props.mask] as const,
  ([value]) => {
    const current = props.keepLiterals ? state.value.masked : state.value.raw;
    if (value !== current) shown.value = applyMask(value, slots.value).masked;
  },
);

function stored(result: { masked: string; raw: string }): string {
  return props.keepLiterals ? result.masked : result.raw;
}

function onInput(event: Event): void {
  const element = event.target as HTMLInputElement;
  const inputType = (event as InputEvent).inputType ?? "";
  const forward = inputType.startsWith("insert");
  const typedBefore = slotCharsBefore(
    element.value,
    element.selectionStart ?? element.value.length,
    slots.value,
  );
  const result = applyMask(element.value, slots.value, forward);
  element.value = result.masked;
  shown.value = result.masked;
  const caret = forward
    ? caretAfter(typedBefore, result.masked, slots.value)
    : Math.min(element.selectionStart ?? result.masked.length, result.masked.length);
  element.setSelectionRange(caret, caret);
  emit("update:modelValue", stored(result));
  if (result.complete) {
    control.setError(undefined);
    emit("complete", stored(result));
  }
}

let committed = props.modelValue;

function onBlur(): void {
  focused.value = false;
  // Trailing separators typed for the user go once the caret leaves.
  const result = applyMask(shown.value, slots.value);
  shown.value = result.masked;
  if (result.raw && !result.complete) {
    control.setError(t("common.form.mask.incomplete", { label: control.label.value ?? "" }));
  } else control.setError(undefined);
  const value = stored(result);
  if (value !== committed) {
    committed = value;
    emit("change", value);
  }
}

function onFocus(): void {
  focused.value = true;
}

onBeforeUnmount(() => control.setError(undefined));

const status = computed(() => (props.showComplete && state.value.complete ? "success" : undefined));
const ghost = computed(() => focused.value && !control.readonly.value && remainder.value !== "");

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <FieldBox
    :id="control.id.value"
    :size="control.size.value"
    :variant="control.variant.value"
    :invalid="control.invalid.value"
    :disabled="control.disabled.value"
    :readonly="control.readonly.value"
    :filled="shown !== ''"
    :label="control.label.value"
    :label-id="control.field?.labelId"
    :label-position="control.labelPosition.value"
    :float-placement="control.floatPlacement.value"
    :required="control.required.value"
    :icon="props.icon"
    :status="status"
    :fluid="control.fluid.value"
    mono
    :style="
      !control.fluid.value
        ? { width: `calc(${props.chars ?? slots.length + 1}ch + 2 * var(--field-pad))` }
        : undefined
    "
  >
    <span class="input-mask">
      <input
        :id="control.id.value"
        ref="input"
        class="field-box-input"
        type="text"
        autocomplete="off"
        spellcheck="false"
        :value="shown"
        :name="props.name"
        :placeholder="props.placeholder"
        :inputmode="isDigitMask(slots) ? 'numeric' : 'text'"
        :maxlength="slots.length"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value"
        :required="control.required.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="control.describedBy.value"
        :aria-label="control.ariaLabel.value"
        @input="onInput"
        @focus="onFocus"
        @blur="onBlur"
      />
      <Transition name="input-mask-ghost">
        <span v-if="ghost" class="field-box-input input-mask-ghost" aria-hidden="true"
          ><span class="input-mask-typed">{{ shown }}</span
          ><span class="input-mask-slots">{{ remainder }}</span></span
        >
      </Transition>
    </span>
  </FieldBox>
</template>

<style scoped lang="scss" src="./InputMask.scss"></style>
