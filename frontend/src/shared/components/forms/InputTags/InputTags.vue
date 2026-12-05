<script setup lang="ts">
// Input tags (05.11): free-text values turned into chips as they are typed
// (keywords, part numbers, recipients). Enter, comma and Tab make a chip;
// a pasted list splits on commas, semicolons and new lines. A duplicate is
// ignored and its chip flashes once. Each chip is a list item whose button
// "Remove inlet" removes it; ← from the start of the text moves into the
// chips, arrows move between them, Backspace or Delete removes one,
// Backspace in the empty text goes to the last chip first. A value the check
// rejects gets an error icon and stays editable on click. Away from the
// field, chips past a few collapse to "+n". Suggestions drop in a list under
// the field (phones too: never a sheet). Changes are announced politely.
import { computed, nextTick, onBeforeUnmount, ref, watch, type ComponentPublicInstance } from "vue";
import { useI18n } from "vue-i18n";

import { announce, useFieldControl, useListbox, usePhone } from "@shared/composables";
import { tokenMs } from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";
import { FieldPanel } from "../FieldPanel";
import { OptionList, optionId, type SelectOption } from "../OptionList";

import type { InputTagsProps } from "./InputTags.types";

const props = withDefaults(defineProps<InputTagsProps>(), {
  modelValue: () => [],
  placeholder: undefined,
  suggestions: () => [],
  validate: undefined,
  max: undefined,
  collapseAfter: undefined,
  mono: false,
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
  "update:modelValue": [value: string[]];
  change: [value: string[]];
  add: [value: string];
  remove: [value: string];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "tags");
const phone = usePhone();

const box = ref<ComponentPublicInstance>();
const input = ref<HTMLInputElement>();
const chipButtons = ref<HTMLButtonElement[]>([]);
const anchor = computed(() => (box.value?.$el as HTMLElement | undefined) ?? null);
const listId = `${control.id.value}-suggestions`;

const text = ref("");
const focused = ref(false);
const flashing = ref<string>();
const chipFocus = ref(-1);

const locked = computed(() => control.disabled.value || control.readonly.value);
const full = computed(() => props.max !== undefined && props.modelValue.length >= props.max);

// --- Validation -----------------------------------------------------------------------

const errors = computed(() => props.modelValue.map((value) => props.validate?.(value)));
const firstError = computed(() => errors.value.find(Boolean));
watch(firstError, (message) => control.setError(message), { immediate: true });
onBeforeUnmount(() => control.setError(undefined));

// --- Adding and removing ------------------------------------------------------------

let flashTimer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(flashTimer));

function flash(value: string): void {
  clearTimeout(flashTimer);
  flashing.value = undefined;
  void nextTick(() => {
    flashing.value = value;
    flashTimer = setTimeout(() => (flashing.value = undefined), 2 * tokenMs("--dur-base", 160));
  });
}

function setValues(next: string[]): void {
  emit("update:modelValue", next);
  emit("change", next);
}

function add(values: readonly string[]): void {
  const next = [...props.modelValue];
  for (const raw of values) {
    const value = raw.trim();
    if (!value) continue;
    if (next.includes(value)) {
      flash(value);
      announce(t("common.form.tags.duplicate", { value }));
      continue;
    }
    if (props.max !== undefined && next.length >= props.max) break;
    next.push(value);
    emit("add", value);
    announce(t("common.form.tags.added", { value }));
  }
  if (next.length !== props.modelValue.length) setValues(next);
}

function commitText(): boolean {
  if (!text.value.trim()) return false;
  add([text.value]);
  text.value = "";
  return true;
}

function removeAt(index: number, focusAfter = false): void {
  const value = props.modelValue.at(index);
  if (value === undefined || locked.value) return;
  setValues(props.modelValue.filter((_, position) => position !== index));
  emit("remove", value);
  announce(t("common.form.tags.removed", { value }));
  if (!focusAfter) return;
  const count = props.modelValue.length - 1;
  void nextTick(() => {
    if (count > 0 && index > 0) focusChip(index - 1);
    else if (count > 0) focusChip(0);
    else focusInput();
  });
}

/** A rejected chip goes back into the text to be fixed. */
function edit(index: number): void {
  const value = props.modelValue.at(index);
  if (value === undefined || locked.value || !errors.value.at(index)) return;
  setValues(props.modelValue.filter((_, position) => position !== index));
  text.value = value;
  void nextTick(() => {
    focusInput();
    input.value?.select();
  });
}

function clear(): void {
  text.value = "";
  setValues([]);
}

// --- Focus between the text and the chips ----------------------------------------

function focusInput(): void {
  chipFocus.value = -1;
  input.value?.focus();
}

function focusChip(index: number): void {
  chipFocus.value = index;
  void nextTick(() => chipButtons.value.at(index)?.focus());
}

function onChipKeydown(event: KeyboardEvent, index: number): void {
  const last = props.modelValue.length - 1;
  if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    event.preventDefault();
    focusChip(Math.max(0, index - 1));
  } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    event.preventDefault();
    if (index >= last) focusInput();
    else focusChip(index + 1);
  } else if (event.key === "Home") {
    event.preventDefault();
    focusChip(0);
  } else if (event.key === "End") {
    event.preventDefault();
    focusInput();
  } else if (event.key === "Backspace" || event.key === "Delete") {
    event.preventDefault();
    removeAt(index, true);
  } else if (event.key === "Escape") {
    event.preventDefault();
    focusInput();
  }
}

// --- Suggestions -------------------------------------------------------------------

const matches = computed<SelectOption[]>(() => {
  const query = text.value.trim().toLowerCase();
  if (!query) return [];
  return props.suggestions
    .filter((value) => value.toLowerCase().includes(query) && !props.modelValue.includes(value))
    .slice(0, 8)
    .map((value) => ({ value, label: value }));
});
const open = ref(false);
watch(matches, (list) => {
  open.value = focused.value && list.length > 0;
  listbox.set(-1);
});

const listbox = useListbox({
  count: () => matches.value.length,
  label: (index) => matches.value.at(index)?.label ?? "",
});

function pickSuggestion(option: SelectOption): void {
  add([String(option.value)]);
  text.value = "";
  open.value = false;
  focusInput();
}

// --- The text -----------------------------------------------------------------------

function onKeydown(event: KeyboardEvent): void {
  if (locked.value) return;
  if (open.value) {
    if (event.key === "Escape") {
      event.preventDefault();
      open.value = false;
      return;
    }
    if (listbox.onKey(event)) return;
    if (event.key === "Enter" && listbox.active.value >= 0) {
      event.preventDefault();
      const option = matches.value.at(listbox.active.value);
      if (option) pickSuggestion(option);
      return;
    }
  }
  const atStart = input.value?.selectionStart === 0 && input.value.selectionEnd === 0;
  if (event.key === "Enter" || event.key === ",") {
    if (text.value.trim() || event.key === ",") event.preventDefault();
    commitText();
  } else if (event.key === "Tab" && !event.shiftKey && text.value.trim()) {
    event.preventDefault();
    commitText();
  } else if (event.key === "Backspace" && !text.value && props.modelValue.length) {
    event.preventDefault();
    focusChip(props.modelValue.length - 1);
  } else if (event.key === "ArrowLeft" && atStart && props.modelValue.length) {
    event.preventDefault();
    focusChip(props.modelValue.length - 1);
  }
}

function onInput(event: Event): void {
  text.value = (event.target as HTMLInputElement).value;
}

/**
 * Pasted lists split on commas, semicolons and new lines. Read from the
 * clipboard: a one-line input drops the new lines before input fires.
 */
function onPaste(event: ClipboardEvent): void {
  const pasted = event.clipboardData?.getData("text") ?? "";
  if (locked.value || !/[,;\n]/.test(pasted)) return;
  event.preventDefault();
  const element = event.target as HTMLInputElement;
  const start = element.selectionStart ?? text.value.length;
  const end = element.selectionEnd ?? start;
  const parts = (text.value.slice(0, start) + pasted + text.value.slice(end)).split(/[,;\r\n]/);
  const tail = parts.pop() ?? "";
  add(parts);
  text.value = tail.trim();
  element.value = text.value;
}

function onFocusin(): void {
  focused.value = true;
}

function onFocusout(event: FocusEvent): void {
  const root = anchor.value;
  const next = event.relatedTarget as Node | null;
  if (root && next && root.contains(next)) return;
  focused.value = false;
  chipFocus.value = -1;
  open.value = false;
  commitText();
}

// --- Display -------------------------------------------------------------------------

const collapseAt = computed(() => props.collapseAfter ?? (phone.value ? 3 : 5));
const shown = computed(() =>
  focused.value ? props.modelValue : props.modelValue.slice(0, collapseAt.value),
);
const hidden = computed(() => props.modelValue.length - shown.value.length);
const rovingIndex = computed(() => (chipFocus.value >= 0 ? chipFocus.value : -1));
const activeId = computed(() =>
  open.value && listbox.active.value >= 0 ? optionId(listId, listbox.active.value) : undefined,
);

function chipLabel(value: string, index: number): string {
  const error = errors.value.at(index);
  const remove = t("common.chip.remove", { label: value });
  return error ? `${remove}, ${error}` : remove;
}

defineExpose({ focus: focusInput });
</script>

<template>
  <div class="input-tags" :data-fluid="control.fluid.value || undefined">
    <FieldBox
      :id="control.id.value"
      ref="box"
      class="input-tags-box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value || Boolean(firstError)"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="props.modelValue.length > 0 || text !== ''"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :clearable="!control.required.value && props.modelValue.length > 1"
      :clear-label="t('common.form.clearAll')"
      :fluid="control.fluid.value"
      :mono="props.mono"
      :data-focused="focused || undefined"
      @clear="clear"
      @focusin="onFocusin"
      @focusout="onFocusout"
    >
      <template v-if="props.modelValue.length" #leading>
        <ul
          class="input-tags-chips"
          :aria-label="t('common.form.tags.list', { label: control.label.value ?? '' })"
        >
          <li
            v-for="(value, index) in shown"
            :key="value"
            class="input-tags-chip"
            :data-invalid="errors[index] ? true : undefined"
            :data-flash="flashing === value || undefined"
          >
            <Icon v-if="errors[index]" class="input-tags-error" name="error" size="s" filled />
            <span class="input-tags-label" @click="edit(index)">{{ value }}</span>
            <button
              :ref="(element) => element && (chipButtons[index] = element as HTMLButtonElement)"
              type="button"
              class="input-tags-remove"
              :tabindex="rovingIndex === index ? 0 : -1"
              :aria-label="chipLabel(value, index)"
              :disabled="locked"
              @click.stop="removeAt(index, true)"
              @keydown="onChipKeydown($event, index)"
            >
              <Icon v-if="!locked" name="close" size="s" />
            </button>
          </li>
          <li v-if="hidden > 0" class="input-tags-more">
            {{ t("common.form.tags.more", { count: hidden }) }}
          </li>
        </ul>
      </template>
      <input
        :id="control.id.value"
        ref="input"
        class="field-box-input"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        :value="text"
        :placeholder="props.modelValue.length ? undefined : props.placeholder"
        :spellcheck="props.mono ? false : undefined"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value || full"
        :aria-expanded="open"
        :aria-controls="open ? listId : undefined"
        :aria-activedescendant="activeId"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || Boolean(firstError) || undefined"
        :aria-describedby="control.describedBy.value"
        :aria-label="control.ariaLabel.value"
        @input="onInput"
        @paste="onPaste"
        @keydown="onKeydown"
      />
      <template v-if="props.name" #trailing>
        <input
          v-for="value in props.modelValue"
          :key="value"
          type="hidden"
          :name="props.name"
          :value="value"
        />
      </template>
    </FieldBox>
    <FieldPanel
      :id="`${listId}-panel`"
      :open="open"
      :anchor="anchor"
      :sheet="false"
      @update:open="(next: boolean) => (open = next)"
    >
      <OptionList
        :id="listId"
        :options="matches"
        :selected="[]"
        :active="listbox.active.value"
        :highlight="text"
        :label="control.label.value"
        @pick="pickSuggestion"
        @hover="listbox.set"
      />
    </FieldPanel>
  </div>
</template>

<style scoped lang="scss" src="./InputTags.scss"></style>
