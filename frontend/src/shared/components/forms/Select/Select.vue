<script setup lang="ts">
// Select (05.19): one value, or several, from a list that opens on demand,
// for 6+ options (fewer: radios or a select button). A combobox (ARIA APG
// "select-only"): the field keeps focus, ↑ ↓ move through the menu, Enter
// picks, Escape closes; typing jumps to an option (closed, it picks it).
// The menu drops under the field (at least its width, at most 360, 8 rows
// and the filter tall), flips up near the bottom; on phones it is a bottom
// sheet with 44 px rows. From 10 options a filter heads the menu and bolds
// the match; nothing found: "No matches", or "Create '…'" when allowed. Async
// selects filter in the field itself and ask the server after 300 ms.
// Multiple: chips in the field, each with its × (44 hit on touch), Backspace
// removes the last, clear-all before the chevron, more than three collapse to
// "+N"; the menu stays open while picking. The chosen value shows in the
// field before the menu closes (05.28.2).
import { computed, nextTick, onBeforeUnmount, ref, watch, type ComponentPublicInstance } from "vue";

import { useFieldControl, useListbox, usePhone, useTexts } from "@shared/composables";
import { tokenMs } from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import { FieldBox } from "../FieldBox";
import { FieldPanel } from "../FieldPanel";
import { OptionList, optionId, type OptionValue, type SelectOption } from "../OptionList";

import type { SelectProps } from "./Select.types";

const props = withDefaults(defineProps<SelectProps>(), {
  modelValue: null,
  multiple: false,
  multipleDisplay: "chips",
  placeholder: undefined,
  filter: "auto",
  remote: false,
  loading: false,
  creatable: false,
  clearable: false,
  icon: undefined,
  rich: false,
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
  "update:modelValue": [value: OptionValue | OptionValue[] | null];
  change: [value: OptionValue | OptionValue[] | null];
  /** Remote selects: the typed text, 300 ms after typing stops. */
  search: [query: string];
  /** "Create '…'" was picked. */
  create: [query: string];
  "update:open": [open: boolean];
}>();

const { t } = useTexts(() => props.texts);
const control = useFieldControl(props, "select");
const phone = usePhone();

const box = ref<ComponentPublicInstance>();
const trigger = ref<HTMLElement>();
const filterInput = ref<HTMLInputElement>();
const anchor = computed(() => (box.value?.$el as HTMLElement | undefined) ?? null);
const listId = `${control.id.value}-list`;

const open = ref(false);
const query = ref("");

// --- Values --------------------------------------------------------------------------

const values = computed<OptionValue[]>(() => {
  const value = props.modelValue;
  if (value === null || value === undefined) return [];
  return Array.isArray(value) ? [...(value as OptionValue[])] : [value as OptionValue];
});
const byValue = computed(() => new Map(props.options.map((option) => [option.value, option])));
const chosen = computed(() =>
  values.value
    .map((value) => byValue.value.get(value))
    .filter((option): option is SelectOption => Boolean(option)),
);
const filled = computed(() => values.value.length > 0);

function setValue(next: OptionValue | OptionValue[] | null): void {
  emit("update:modelValue", next);
  emit("change", next);
}

// --- Filtering ----------------------------------------------------------------------------

const filterMode = computed(() => {
  if (props.filter === "auto") return props.options.length >= 10 ? "panel" : "none";
  return props.filter;
});
const typing = computed(() => filterMode.value === "field");

const visible = computed(() => {
  const text = query.value.trim().toLowerCase();
  if (!text || props.remote) return props.options;
  return props.options.filter((option) => option.label.toLowerCase().includes(text));
});

const createValue = Symbol("create");
const canCreate = computed(
  () =>
    props.creatable &&
    query.value.trim() !== "" &&
    !props.options.some(
      (option) => option.label.toLowerCase() === query.value.trim().toLowerCase(),
    ),
);
const rows = computed<readonly SelectOption[]>(() =>
  canCreate.value
    ? [
        ...visible.value,
        {
          value: createValue as unknown as OptionValue,
          label: t("common.form.select.create", { value: query.value.trim() }),
          icon: "add",
        },
      ]
    : visible.value,
);

let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(query, (text) => {
  if (!props.remote) return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => emit("search", text), tokenMs("--delay-search", 300));
});
onBeforeUnmount(() => clearTimeout(searchTimer));

// --- The menu ----------------------------------------------------------------------------

const listbox = useListbox({
  count: () => rows.value.length,
  disabled: (index) => Boolean(rows.value.at(index)?.disabled),
  label: (index) => rows.value.at(index)?.label ?? "",
});

watch(rows, () => {
  if (listbox.active.value >= rows.value.length) listbox.set(rows.value.length ? 0 : -1);
});

function setOpen(next: boolean, focusFilter = true): void {
  if (next === open.value || control.disabled.value || control.readonly.value) return;
  open.value = next;
  emit("update:open", next);
  if (next) {
    const selected = rows.value.findIndex((option) => values.value.includes(option.value));
    if (selected >= 0) listbox.set(selected);
    else listbox.first();
    if (filterMode.value === "panel" && focusFilter)
      void nextTick(() => filterInput.value?.focus());
  } else {
    if (!typing.value) query.value = "";
    listbox.set(-1);
  }
}

function focusTrigger(): void {
  (typing.value ? (trigger.value as HTMLInputElement | undefined) : trigger.value)?.focus();
}

function pick(option: SelectOption): void {
  if (option.disabled) return;
  if ((option.value as unknown) === createValue) {
    emit("create", query.value.trim());
    query.value = "";
    setOpen(false);
    focusTrigger();
    return;
  }
  if (props.multiple) {
    const next = values.value.includes(option.value)
      ? values.value.filter((value) => value !== option.value)
      : [...values.value, option.value];
    setValue(next);
    if (typing.value) query.value = "";
    return;
  }
  setValue(option.value);
  query.value = "";
  // The value shows in the field first, then the menu closes.
  void nextTick(() => {
    setOpen(false);
    focusTrigger();
  });
}

function remove(value: OptionValue): void {
  setValue(values.value.filter((item) => item !== value));
}

function clear(): void {
  query.value = "";
  setValue(props.multiple ? [] : null);
}

function onDismiss(reason: "escape" | "outside"): void {
  setOpen(false);
  if (reason === "escape") focusTrigger();
}

// --- Keyboard -------------------------------------------------------------------------

function onKeydown(event: KeyboardEvent): void {
  if (control.disabled.value || control.readonly.value) return;
  if (!open.value) {
    if (
      ["ArrowDown", "ArrowUp"].includes(event.key) ||
      (!typing.value && ["Enter", " "].includes(event.key))
    ) {
      event.preventDefault();
      setOpen(true);
      return;
    }
    if (event.key === "Backspace" && props.multiple && values.value.length && !query.value) {
      event.preventDefault();
      const last = values.value.at(-1);
      if (last !== undefined) remove(last);
      return;
    }
    // Closed, single: typing picks the next match (like a native select).
    if (!typing.value && !props.multiple && listbox.typeahead(event.key)) {
      event.preventDefault();
      const option = rows.value.at(listbox.active.value);
      if (option && !option.disabled) setValue(option.value);
    }
    return;
  }
  if (listbox.onKey(event)) return;
  if (
    event.key === "Enter" ||
    (event.key === " " && !typing.value && event.target === trigger.value)
  ) {
    event.preventDefault();
    const option = rows.value.at(listbox.active.value);
    if (option) pick(option);
    return;
  }
  if (event.key === "Tab") {
    setOpen(false);
    if (event.target === filterInput.value) {
      event.preventDefault();
      focusTrigger();
    }
    return;
  }
  if (!typing.value && event.target === trigger.value) listbox.typeahead(event.key);
}

function onFieldInput(event: Event): void {
  query.value = (event.target as HTMLInputElement).value;
  if (!open.value) setOpen(true, false);
}

function onFieldBlur(): void {
  // Typed text that was not picked gives way to the value again.
  if (!open.value) query.value = "";
}

function toggle(): void {
  setOpen(!open.value);
}

// --- Display ----------------------------------------------------------------------------

const textDisplay = computed(() => props.multiple && props.multipleDisplay === "text");
const display = computed(() => {
  if (props.multiple && !textDisplay.value) return "";
  if (chosen.value.length > 1)
    return t("common.form.select.selected", { count: chosen.value.length });
  return chosen.value[0]?.label ?? "";
});
const fieldText = computed(() =>
  typing.value && (open.value || query.value) ? query.value : display.value,
);
const visibleChips = computed(() => chosen.value.slice(0, 3));
const hiddenChips = computed(() => Math.max(0, chosen.value.length - 3));
const activeId = computed(() =>
  open.value && listbox.active.value >= 0 ? optionId(listId, listbox.active.value) : undefined,
);
const showSheetFilter = computed(() => phone.value && filterMode.value !== "none");
</script>

<template>
  <div class="select" :data-fluid="control.fluid.value || undefined">
    <FieldBox
      :id="control.id.value"
      ref="box"
      class="select-box"
      :size="control.size.value"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="filled || query !== ''"
      :label="control.label.value"
      :label-id="control.field?.labelId"
      :label-position="control.labelPosition.value"
      :float-placement="control.floatPlacement.value"
      :required="control.required.value"
      :icon="props.icon"
      :loading="props.loading"
      :clearable="props.clearable && !control.required.value"
      :clear-label="t('common.form.clearAll')"
      :fluid="control.fluid.value"
      :data-open="open || undefined"
      :data-multiple="props.multiple || undefined"
      :style="
        props.chars && !control.fluid.value
          ? { width: `calc(${props.chars}ch + 2 * var(--field-pad) + var(--size-icon-l))` }
          : undefined
      "
      @clear="clear"
      @click="!typing && toggle()"
    >
      <template v-if="props.multiple && !textDisplay && chosen.length" #leading>
        <span class="select-chips">
          <span v-for="option in visibleChips" :key="String(option.value)" class="select-chip">
            {{ option.label }}
            <button
              type="button"
              class="select-chip-remove"
              tabindex="-1"
              :aria-label="t('common.chip.remove', { label: option.label })"
              :disabled="control.disabled.value || control.readonly.value"
              @click.stop="remove(option.value)"
            >
              <Icon name="close" size="s" />
            </button>
          </span>
          <span v-if="hiddenChips" class="select-more">{{
            t("common.form.select.more", { count: hiddenChips })
          }}</span>
        </span>
      </template>
      <input
        v-if="typing"
        :id="control.id.value"
        ref="trigger"
        class="field-box-input"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        :value="fieldText"
        :placeholder="
          props.multiple && !textDisplay && chosen.length ? undefined : props.placeholder
        "
        :name="props.name"
        :disabled="control.disabled.value"
        :readonly="control.readonly.value"
        :aria-expanded="open"
        :aria-controls="open ? listId : undefined"
        :aria-activedescendant="activeId"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-describedby="control.describedBy.value"
        :aria-label="control.ariaLabel.value"
        @input="onFieldInput"
        @keydown="onKeydown"
        @blur="onFieldBlur"
        @click="setOpen(true, false)"
      />
      <div
        v-else
        :id="control.id.value"
        ref="trigger"
        class="field-box-input select-value"
        role="combobox"
        :tabindex="control.disabled.value ? -1 : 0"
        aria-haspopup="listbox"
        :aria-expanded="open"
        :aria-controls="open ? listId : undefined"
        :aria-activedescendant="filterMode === 'panel' ? undefined : activeId"
        :aria-labelledby="control.labelledBy.value"
        :aria-label="control.ariaLabel.value"
        :aria-describedby="control.describedBy.value"
        :aria-required="control.required.value || undefined"
        :aria-invalid="control.invalid.value || undefined"
        :aria-disabled="control.disabled.value || undefined"
        :aria-readonly="control.readonly.value || undefined"
        :data-placeholder="!filled || undefined"
        @keydown="onKeydown"
      >
        <template v-if="!props.multiple || textDisplay || !chosen.length">{{
          display || (control.labelPosition.value === "float" ? "" : props.placeholder)
        }}</template>
      </div>
      <template #trailing>
        <Icon v-if="!control.readonly.value" class="select-chevron" name="expand_more" size="l" />
      </template>
    </FieldBox>
    <FieldPanel
      :id="`${listId}-panel`"
      :open="open"
      :anchor="anchor"
      :title="control.label.value"
      @update:open="(next: boolean) => setOpen(next)"
      @dismiss="onDismiss"
    >
      <div v-if="filterMode === 'panel' || showSheetFilter" class="select-filter">
        <Icon name="search" size="m" />
        <input
          ref="filterInput"
          v-model="query"
          class="select-filter-input"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          :aria-label="t('common.form.select.filter')"
          :placeholder="t('common.form.select.filter')"
          aria-expanded="true"
          :aria-controls="listId"
          :aria-activedescendant="activeId"
          @keydown="onKeydown"
        />
      </div>
      <OptionList
        v-if="rows.length"
        :id="listId"
        :options="rows"
        :selected="values"
        :active="listbox.active.value"
        :multiple="props.multiple"
        :highlight="query"
        :rich="props.rich"
        :label="control.label.value || props.ariaLabel"
        @pick="pick"
        @hover="listbox.set"
      />
      <p v-if="props.loading" class="select-note">{{ t("common.form.select.loading") }}</p>
      <p v-else-if="!rows.length" class="select-note">{{ t("common.form.select.noMatches") }}</p>
      <template v-if="props.multiple" #footer>
        <button type="button" class="select-done" @click="setOpen(false)">
          {{ t("common.form.select.done") }}
        </button>
      </template>
    </FieldPanel>
  </div>
</template>

<style scoped lang="scss" src="./Select.scss"></style>
