<script setup lang="ts">
// Input text (05.04): the single-line field every text-like field builds on.
// Its type sets the keyboard and autofill (email, tel, url, search). Optional
// clear button (05.04.2): it empties the field, keeps focus in it and fires
// one change; Escape also clears search fields. Codes use the mono face with
// spellcheck off. A key filter (05.13) drops characters outside a set as
// they are typed or pasted: after the third blocked key in a row a hint chip
// says what is allowed (2 s); a paste that lost characters says so under the
// field (4 s). Both are announced politely.
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { announce, useFieldControl } from "@shared/composables";
import { filterText, keyFilterInputMode, tokenMs } from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";

import type { InputTextProps } from "./InputText.types";

const props = withDefaults(defineProps<InputTextProps>(), {
  modelValue: "",
  type: "text",
  placeholder: undefined,
  autocomplete: undefined,
  inputmode: undefined,
  clearable: false,
  icon: undefined,
  prefix: undefined,
  suffix: undefined,
  loading: false,
  status: undefined,
  mono: false,
  chars: undefined,
  maxlength: undefined,
  counter: false,
  keyFilter: undefined,
  align: "start",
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
  /** Committed: on blur after a change, or on clear. */
  change: [value: string];
  clear: [];
  keydown: [event: KeyboardEvent];
  blur: [event: FocusEvent];
  focus: [event: FocusEvent];
}>();

defineSlots<{
  /** One trailing action (05.05): an icon button. */
  trailing?: () => unknown;
  leading?: () => unknown;
}>();

const { t } = useI18n();
const control = useFieldControl(props, "input");
const input = ref<HTMLInputElement>();

const autoModes = {
  text: "text",
  email: "email",
  tel: "tel",
  url: "url",
  search: "search",
} as const;
const inputmode = computed(() => {
  if (props.inputmode) return props.inputmode;
  if (props.keyFilter) return keyFilterInputMode(props.keyFilter);
  return autoModes[props.type];
});
const autocomplete = computed(
  () => props.autocomplete ?? (props.type === "search" || props.mono ? "off" : undefined),
);

// --- Counter in the label row --------------------------------------------------------

watch(
  () => [props.modelValue, props.counter, props.maxlength] as const,
  ([value, counter, max]) => {
    if (!counter || !max) {
      control.setCounter(undefined);
      return;
    }
    control.setCounter({
      text: t("common.form.counter", { count: value.length, max }),
      full: value.length >= max,
      placement: "label",
    });
  },
  { immediate: true },
);
onBeforeUnmount(() => control.setCounter(undefined));

// --- Typing, key filter --------------------------------------------------------------

let committed = props.modelValue;
let blocked = 0;
const hint = ref(false);
let hintTimer: ReturnType<typeof setTimeout> | undefined;

const hintText = computed(() =>
  props.keyFilter
    ? t(`common.form.keyFilter.${typeof props.keyFilter === "string" ? props.keyFilter : "custom"}`)
    : "",
);

function showHint(): void {
  clearTimeout(hintTimer);
  hint.value = true;
  announce(hintText.value);
  hintTimer = setTimeout(() => (hint.value = false), tokenMs("--delay-key-filter-hint", 2000));
}

onBeforeUnmount(() => clearTimeout(hintTimer));

function onInput(event: Event): void {
  const element = event.target as HTMLInputElement;
  const inputEvent = event as InputEvent;
  let value = element.value;
  if (props.keyFilter && !inputEvent.isComposing) {
    const filtered = filterText(value, props.keyFilter);
    if (filtered.removed) {
      const caret = (element.selectionStart ?? value.length) - filtered.removed;
      value = filtered.text;
      element.value = value;
      element.setSelectionRange(Math.max(0, caret), Math.max(0, caret));
      if (inputEvent.inputType === "insertFromPaste") {
        control.notify(
          t("common.form.keyFilter.removed", { count: filtered.removed }, filtered.removed),
          tokenMs("--delay-paste-notice", 4000),
        );
      } else {
        blocked += 1;
        if (blocked >= 3) showHint();
      }
    } else if (inputEvent.inputType?.startsWith("insert")) blocked = 0;
  }
  emit("update:modelValue", value);
}

function commit(): void {
  if (props.modelValue === committed) return;
  committed = props.modelValue;
  emit("change", props.modelValue);
}

function clear(): void {
  emit("update:modelValue", "");
  emit("clear");
  committed = "";
  emit("change", "");
}

function onKeydown(event: KeyboardEvent): void {
  emit("keydown", event);
  if (event.key === "Escape" && props.type === "search" && props.modelValue) {
    event.preventDefault();
    event.stopPropagation();
    clear();
  }
}

function onBlur(event: FocusEvent): void {
  blocked = 0;
  commit();
  emit("blur", event);
}

watch(
  () => props.modelValue,
  (value) => {
    if (document.activeElement !== input.value) committed = value;
  },
);

defineExpose({ focus: () => input.value?.focus(), input });
</script>

<template>
  <FieldBox
    :id="control.id.value"
    :size="control.size.value"
    :variant="control.variant.value"
    :invalid="control.invalid.value"
    :disabled="control.disabled.value"
    :readonly="control.readonly.value"
    :filled="props.modelValue !== ''"
    :label="control.label.value"
    :label-id="control.field?.labelId"
    :label-position="control.labelPosition.value"
    :float-placement="control.floatPlacement.value"
    :required="control.required.value"
    :icon="props.icon"
    :prefix="props.prefix"
    :suffix="props.suffix"
    :loading="props.loading"
    :status="props.status"
    :clearable="props.clearable && !control.required.value"
    :clear-label="t('common.form.clear', { label: control.label.value })"
    :fluid="control.fluid.value"
    :mono="props.mono"
    :align="props.align"
    :style="
      props.chars && !control.fluid.value
        ? { width: `calc(${props.chars}ch + 2 * var(--field-pad))` }
        : undefined
    "
    @clear="clear"
  >
    <template v-if="$slots.leading" #leading><slot name="leading" /></template>
    <input
      :id="control.id.value"
      ref="input"
      class="field-box-input"
      :type="props.type"
      :value="props.modelValue"
      :name="props.name"
      :placeholder="props.placeholder"
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      :spellcheck="props.mono ? false : undefined"
      :maxlength="props.maxlength"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :required="control.required.value"
      :aria-required="control.required.value || undefined"
      :aria-invalid="control.invalid.value || undefined"
      :aria-describedby="control.describedBy.value"
      :aria-label="control.ariaLabel.value"
      @input="onInput"
      @keydown="onKeydown"
      @blur="onBlur"
      @focus="emit('focus', $event)"
    />
    <template #trailing>
      <Transition name="input-text-hint">
        <span v-if="hint" class="input-text-hint" aria-hidden="true">
          <Icon name="block" size="s" />{{ hintText }}
        </span>
      </Transition>
      <slot name="trailing" />
    </template>
  </FieldBox>
</template>

<style scoped lang="scss" src="./InputText.scss"></style>
