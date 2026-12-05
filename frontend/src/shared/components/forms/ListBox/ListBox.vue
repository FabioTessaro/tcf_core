<script setup lang="ts">
// List box (05.22): a list that is always open on the page, to choose from a
// medium-length list while seeing the options, often driving the content
// beside it (master–detail). 5–8 rows, then it scrolls inside (5 on
// phones). One tab stop: arrows move, Space or Enter chooses, typing jumps
// (aria-activedescendant). Multiple: check boxes by default; highlight-only
// for dense lists, with the count on top; Shift-click chooses a range. An
// optional filter sits on top and keeps the focus; nothing found says so.
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { useFieldControl, useListbox } from "@shared/composables";

import { Icon } from "../../primitives/Icon";
import { OptionList, optionId, type OptionValue, type SelectOption } from "../OptionList";

import type { ListBoxProps } from "./ListBox.types";

const props = withDefaults(defineProps<ListBoxProps>(), {
  modelValue: null,
  multiple: false,
  checkboxes: true,
  filter: false,
  rich: false,
  rows: 6,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  variant: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: OptionValue | OptionValue[] | null];
  change: [value: OptionValue | OptionValue[] | null];
}>();

const { t } = useI18n();
const control = useFieldControl(props, "listbox");
const listId = computed(() => `${control.id.value}-list`);
const query = ref("");

const values = computed<readonly OptionValue[]>(() => {
  const value = props.modelValue;
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? (value as readonly OptionValue[]) : [value as OptionValue];
});

const visible = computed(() => {
  const text = query.value.trim().toLowerCase();
  if (!text) return props.options;
  return props.options.filter((option) => option.label.toLowerCase().includes(text));
});

const optionList = ref<InstanceType<typeof OptionList>>();
const list = computed(() => optionList.value?.$el as HTMLElement | undefined);

const locked = computed(() => control.disabled.value || control.readonly.value);

const listbox = useListbox({
  count: () => visible.value.length,
  disabled: (index) => Boolean(visible.value.at(index)?.disabled),
  label: (index) => visible.value.at(index)?.label ?? "",
  page: props.rows,
});

watch(visible, () => {
  if (listbox.active.value >= visible.value.length) listbox.set(visible.value.length ? 0 : -1);
});

function setValue(next: OptionValue | OptionValue[] | null): void {
  emit("update:modelValue", next);
  emit("change", next);
}

let anchor = -1;

function choose(option: SelectOption, index: number, range = false): void {
  if (locked.value || option.disabled) return;
  listbox.set(index);
  if (!props.multiple) {
    if (option.value !== props.modelValue) setValue(option.value);
    return;
  }
  if (range && anchor >= 0) {
    const [from, to] = anchor < index ? [anchor, index] : [index, anchor];
    const span = visible.value
      .slice(from, to + 1)
      .filter((item) => !item.disabled)
      .map((item) => item.value);
    setValue([...new Set([...values.value, ...span])]);
    return;
  }
  anchor = index;
  setValue(
    values.value.includes(option.value)
      ? values.value.filter((value) => value !== option.value)
      : [...values.value, option.value],
  );
}

function onPick(option: SelectOption, index: number, event: MouseEvent): void {
  choose(option, index, event.shiftKey);
  if (!props.filter) list.value?.focus();
}

function onKeydown(event: KeyboardEvent): void {
  if (listbox.onKey(event)) return;
  if (event.key === "Enter" || (event.key === " " && !props.filter)) {
    const option = visible.value.at(listbox.active.value);
    if (!option) return;
    event.preventDefault();
    choose(option, listbox.active.value, event.shiftKey);
    return;
  }
  if (!props.filter && listbox.typeahead(event.key)) {
    event.preventDefault();
    // Single: moving is choosing (like a native list).
    const option = visible.value.at(listbox.active.value);
    if (!props.multiple && option) choose(option, listbox.active.value);
  }
}

function onFocus(): void {
  if (listbox.active.value >= 0) return;
  const selected = visible.value.findIndex((option) => values.value.includes(option.value));
  if (selected >= 0) listbox.set(selected);
  else listbox.first();
}

const activeId = computed(() =>
  listbox.active.value >= 0 ? optionId(listId.value, listbox.active.value) : undefined,
);
const showCount = computed(() => props.multiple && !props.checkboxes);
</script>

<template>
  <div
    class="list-box"
    :data-variant="control.variant.value"
    :data-invalid="control.invalid.value || undefined"
    :data-disabled="control.disabled.value || undefined"
    :data-readonly="control.readonly.value || undefined"
    :data-rich="props.rich || undefined"
    :style="{ '--list-box-rows': props.rows }"
  >
    <div v-if="props.filter || showCount" class="list-box-head">
      <label v-if="props.filter" class="list-box-filter">
        <Icon name="search" size="m" />
        <input
          v-model="query"
          class="list-box-filter-input"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          aria-expanded="true"
          :aria-label="t('common.form.select.filter')"
          :placeholder="t('common.form.select.filter')"
          :aria-controls="listId"
          :aria-activedescendant="activeId"
          :disabled="control.disabled.value"
          @keydown="onKeydown"
          @focus="onFocus"
        />
      </label>
      <span v-if="showCount" class="list-box-count" aria-live="polite">
        {{ t("common.form.listbox.selected", { count: values.length }) }}
        <button
          v-if="values.length && !locked"
          type="button"
          class="list-box-clear"
          @click="setValue([])"
        >
          {{ t("common.form.listbox.clear") }}
        </button>
      </span>
    </div>
    <OptionList
      v-if="visible.length"
      :id="listId"
      ref="optionList"
      class="list-box-list"
      :options="visible"
      :selected="values"
      :active="listbox.active.value"
      :multiple="props.multiple"
      :checkboxes="props.checkboxes"
      :highlight="query"
      :rich="props.rich"
      :focusable="!props.filter && !control.disabled.value"
      :label="control.ariaLabel.value"
      :labelledby="control.ariaLabel.value ? undefined : control.labelledBy.value"
      :aria-activedescendant="props.filter ? undefined : activeId"
      :aria-describedby="control.describedBy.value"
      :aria-invalid="control.invalid.value || undefined"
      :aria-required="control.required.value || undefined"
      :aria-readonly="control.readonly.value || undefined"
      :aria-disabled="control.disabled.value || undefined"
      @pick="onPick"
      @keydown="onKeydown"
      @focus="onFocus"
    />
    <p v-else class="list-box-empty" role="status">
      {{ t("common.form.listbox.noMatches", { query: query.trim() }) }}
    </p>
  </div>
</template>

<style scoped lang="scss" src="./ListBox.scss"></style>
