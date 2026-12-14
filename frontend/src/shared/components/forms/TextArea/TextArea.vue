<script setup lang="ts">
// Text area (05.07): plain multi-line text. Starts at 3 rows and grows with
// its content to 10 (6 on phones), then scrolls; growth is instant. A fixed
// height instead shows the resize handle (not on phones). The counter sits
// under the area, right-aligned, from 80 % of the limit (or always), sharing
// the line with an error; danger at the limit, announced politely near it.
// Enter adds a line; Ctrl / ⌘ + Enter submits when the area is the form's
// main input. Read-only: a rule on the left, the text selectable.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { FunctionalComponent } from "vue";

import { announce, useFieldControl, usePhone, usePlatform, useTexts } from "@shared/composables";

import { FieldBox } from "../FieldBox";

import type { TextAreaProps } from "./TextArea.types";

const props = withDefaults(defineProps<TextAreaProps>(), {
  modelValue: "",
  placeholder: undefined,
  rows: 3,
  maxRows: undefined,
  autoGrow: true,
  maxlength: undefined,
  counter: "auto",
  submitOnModEnter: false,
  name: undefined,
  autocomplete: undefined,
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
  change: [value: string];
  /** Ctrl / ⌘ + Enter (submitOnModEnter). */
  submit: [];
}>();

const { t } = useTexts(() => props.texts);
const control = useFieldControl(props, "textarea");
const phone = usePhone();
const { isMac } = usePlatform();
const area = ref<HTMLTextAreaElement>();

/** Renders its slot as is: the root when the counter is the FormField's. */
const Bare: FunctionalComponent = (_, { slots }) => slots.default?.();
/** Outside a FormField the area shows its own counter, in a wrapper under it. */
const ownCounter = computed(
  () => !control.field && Boolean(props.maxlength) && props.counter !== "never",
);
const counterId = computed(() => `${control.id.value}-counter`);
const counterInfo = ref<{ text: string; full: boolean }>();
const describedBy = computed(
  () =>
    [control.describedBy.value, ownCounter.value && counterInfo.value ? counterId.value : undefined]
      .filter(Boolean)
      .join(" ") || undefined,
);

const maxRows = computed(() => props.maxRows ?? (phone.value ? 6 : 10));

// --- Auto-grow -------------------------------------------------------------------------

function grow(): void {
  const element = area.value;
  if (!element || !props.autoGrow) return;
  const style = getComputedStyle(element);
  const line = Number.parseFloat(style.lineHeight) || 20;
  element.style.height = "auto";
  const min = line * props.rows;
  const max = line * maxRows.value;
  const height = Math.min(max, Math.max(min, element.scrollHeight));
  element.style.height = `${height}px`;
  element.style.overflowY = element.scrollHeight > max ? "auto" : "hidden";
}

onMounted(grow);
watch(
  () => [props.modelValue, maxRows.value] as const,
  () => void nextTick(grow),
);

// --- Counter ----------------------------------------------------------------------------

const count = computed(() => props.modelValue.length);
const showCounter = computed(() => {
  if (!props.maxlength || props.counter === "never") return false;
  return props.counter === "always" || count.value >= props.maxlength * 0.8;
});

watch(
  () => [count.value, showCounter.value] as const,
  ([value, shown], previous) => {
    const max = props.maxlength;
    if (!shown || !max) {
      counterInfo.value = undefined;
      control.setCounter(undefined);
      return;
    }
    counterInfo.value = {
      text: t("common.form.counter", { count: value, max }),
      full: value >= max,
    };
    control.setCounter({ ...counterInfo.value, placement: "below" });
    // Near the limit: the remaining count, politely, at most every 2 s.
    const [before] = previous ?? [0];
    if (value !== before && value >= max * 0.9) {
      announce(t("common.form.remaining", { count: max - value }), {
        key: control.id.value,
        interval: 2000,
      });
    }
  },
  { immediate: true },
);
onBeforeUnmount(() => control.setCounter(undefined));

let committed = props.modelValue;

function onInput(event: Event): void {
  emit("update:modelValue", (event.target as HTMLTextAreaElement).value);
}

function onBlur(): void {
  if (props.modelValue === committed) return;
  committed = props.modelValue;
  emit("change", props.modelValue);
}

function onKeydown(event: KeyboardEvent): void {
  const mod = isMac ? event.metaKey : event.ctrlKey;
  if (props.submitOnModEnter && event.key === "Enter" && mod) {
    event.preventDefault();
    emit("submit");
  }
}

defineExpose({ focus: () => area.value?.focus() });
</script>

<template>
  <component
    :is="ownCounter ? 'div' : Bare"
    :class="ownCounter ? 'text-area-wrap' : undefined"
    :data-fluid="ownCounter && control.fluid.value ? true : undefined"
  >
    <FieldBox
      :id="control.id.value"
      class="text-area"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="props.modelValue !== ''"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="
        control.labelPosition.value === 'float' ? 'ifta' : control.labelPosition.value
      "
      :required="control.required.value"
      :fluid="control.fluid.value"
      :data-fixed="!props.autoGrow || undefined"
      multiline
    >
      <textarea
        :id="control.id.value"
        ref="area"
        class="field-box-input text-area-input"
        :value="props.modelValue"
        :name="props.name"
        :rows="props.rows"
        :placeholder="props.placeholder"
        :maxlength="props.maxlength"
        :autocomplete="props.autocomplete"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value"
        :required="control.required.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="describedBy"
        :aria-label="control.ariaLabel.value"
        :aria-keyshortcuts="
          props.submitOnModEnter ? (isMac ? 'Meta+Enter' : 'Control+Enter') : undefined
        "
        @input="onInput"
        @blur="onBlur"
        @keydown="onKeydown"
      ></textarea>
    </FieldBox>
    <span
      v-if="ownCounter && counterInfo"
      :id="counterId"
      class="text-area-counter"
      :data-full="counterInfo.full || undefined"
      >{{ counterInfo.text }}</span
    >
  </component>
</template>

<style scoped lang="scss" src="./TextArea.scss"></style>
