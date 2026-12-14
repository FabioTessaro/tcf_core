<script setup lang="ts">
// Input OTP (05.10): a one-time code, one character per box. It is one
// labelled input (autocomplete one-time-code, the numeric keypad) and the
// boxes only draw it, so typing, Backspace (clears and moves back), paste
// (fills every box) and the platform's code suggestions all work as in any
// field. The last character emits complete: the code is verified at once.
// Verifying: locked, a line runs under the boxes (1200, linear) and "Verifying
// code…" is said; verified: success boxes and "Code accepted" (160, held
// 800). Errors turn the boxes danger, without a shake. Boxes 40 × 48 (44 ×
// 52), 8 apart (6), mono 20 (22), grouped by 3 from 6 characters.
import { computed, ref, watch } from "vue";

import { useFieldControl, useTexts } from "@shared/composables";

import { Icon } from "../../primitives/Icon";

import type { InputOtpProps } from "./InputOtp.types";

const props = withDefaults(defineProps<InputOtpProps>(), {
  modelValue: "",
  length: 6,
  mode: "numeric",
  groupBy: undefined,
  groups: undefined,
  verifying: false,
  verified: false,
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
  /** Every box is filled: verify now. */
  complete: [value: string];
}>();

const { t } = useTexts(() => props.texts);
const control = useFieldControl(props, "otp");
const input = ref<HTMLInputElement>();
const focused = ref(false);
const caret = ref(0);

const group = computed(() => props.groupBy ?? (props.length >= 6 ? 3 : 0));
// Indexes that start a new group: from `groups` when given, else every `group`.
const breaks = computed(() => {
  if (props.groups?.length) {
    const starts = new Set<number>();
    let at = 0;
    for (const size of props.groups.slice(0, -1)) starts.add((at += size));
    return starts;
  }
  return null;
});
const allowed = computed(() => (props.mode === "numeric" ? /\d/ : /[\da-z]/i));
const locked = computed(() => props.verifying || props.verified || control.readonly.value);

const boxes = computed(() =>
  Array.from({ length: props.length }, (_, index) => ({
    char: props.modelValue.charAt(index),
    separator: breaks.value
      ? breaks.value.has(index)
      : group.value > 0 && index > 0 && index % group.value === 0,
    active: focused.value && !locked.value && index === Math.min(caret.value, props.length - 1),
  })),
);

function clean(text: string): string {
  let kept = "";
  for (const char of text) if (allowed.value.test(char)) kept += char;
  return (props.mode === "numeric" ? kept : kept.toUpperCase()).slice(0, props.length);
}

function syncCaret(): void {
  const element = input.value;
  if (!element) return;
  caret.value = Math.min(element.selectionStart ?? element.value.length, props.length);
}

function onInput(event: Event): void {
  const element = event.target as HTMLInputElement;
  const value = clean(element.value);
  if (value !== element.value) element.value = value;
  syncCaret();
  emit("update:modelValue", value);
  if (value.length === props.length && value !== props.modelValue) emit("complete", value);
}

watch(
  () => props.modelValue,
  () => queueMicrotask(syncCaret),
);
</script>

<template>
  <div
    class="input-otp"
    :data-variant="control.variant.value"
    :data-invalid="control.invalid.value || undefined"
    :data-disabled="control.disabled.value || undefined"
    :data-verifying="props.verifying || undefined"
    :data-verified="props.verified || undefined"
  >
    <div class="input-otp-boxes">
      <template v-for="(box, index) in boxes" :key="index">
        <span v-if="box.separator" class="input-otp-separator" aria-hidden="true" />
        <span
          class="input-otp-box"
          :data-filled="box.char ? true : undefined"
          :data-active="box.active || undefined"
          aria-hidden="true"
          >{{ box.char }}</span
        >
      </template>
      <input
        :id="control.id.value"
        ref="input"
        class="input-otp-input"
        type="text"
        :value="props.modelValue"
        :name="props.name"
        autocomplete="one-time-code"
        :inputmode="props.mode === 'numeric' ? 'numeric' : 'text'"
        :pattern="props.mode === 'numeric' ? '[0-9]*' : undefined"
        :maxlength="props.length"
        spellcheck="false"
        autocapitalize="characters"
        :disabled="control.disabled.value"
        :readonly="locked"
        :required="control.required.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="control.describedBy.value"
        :aria-label="control.ariaLabel.value"
        :aria-busy="props.verifying || undefined"
        @input="onInput"
        @focus="focused = true"
        @blur="focused = false"
        @keyup="syncCaret"
        @click="syncCaret"
        @select="syncCaret"
      />
    </div>
    <div v-if="props.verifying" class="input-otp-progress" aria-hidden="true" />
    <p class="input-otp-status" role="status">
      <template v-if="props.verifying">{{ t("common.form.otp.verifying") }}</template>
      <template v-else-if="props.verified">
        <Icon name="check_circle" size="s" filled />{{ t("common.form.otp.verified") }}
      </template>
    </p>
  </div>
</template>

<style scoped lang="scss" src="./InputOtp.scss"></style>
