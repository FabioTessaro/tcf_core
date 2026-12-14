<script setup lang="ts">
// One list of the pick list (10.06): the header (select all, title, count,
// how many are checked), the filter, and a multiselectable listbox whose
// rows carry a checkbox (desktop) or an add / remove button (phones).
// Internal to PickList.
import { computed, ref, watch, type ComponentPublicInstance } from "vue";

import { type DropPosition, useListbox, usePhone, useTexts } from "@shared/composables";
import { formatNumber } from "@shared/utils";
import { vRipple } from "@shared/directives";

import { Icon } from "../../primitives/Icon";

import type { PickItem } from "./PickList.types";

const props = defineProps<{
  id: string;
  zone: "source" | "target";
  title: string;
  items: readonly PickItem[];
  checked: ReadonlySet<PickItem["key"]>;
  filter: boolean;
  ordered: boolean;
  rows: number;
  disabled: boolean;
  /** The other list's title, for the phone hint. */
  other: string;
  dropKey?: string;
  dropPosition?: DropPosition;
  /** A drop into the empty part of this list. */
  dropEnd: boolean;
  dragged: ReadonlySet<PickItem["key"]>;
}>();

const emit = defineEmits<{
  toggle: [key: PickItem["key"]];
  "toggle-all": [keys: PickItem["key"][]];
  transfer: [item: PickItem];
  reorder: [item: PickItem, direction: "up" | "down"];
  "drag-start": [event: PointerEvent, item: PickItem];
}>();

const { t, locale } = useTexts();
const number = (value: number) => formatNumber(value, locale.value);
const phone = usePhone();
const group = ref<ComponentPublicInstance>();
const list = computed(() => group.value?.$el as HTMLElement | undefined);
defineExpose({ list });

const query = ref("");
const visible = computed(() => {
  const text = query.value.trim().toLowerCase();
  return text ? props.items.filter((item) => item.label.toLowerCase().includes(text)) : props.items;
});
const visibleKeys = computed(() => visible.value.map((item) => item.key));
const checkedCount = computed(
  () => props.items.filter((item) => props.checked.has(item.key)).length,
);
const allState = computed(() => {
  const count = visibleKeys.value.filter((key) => props.checked.has(key)).length;
  if (!count) return "unchecked";
  return count === visibleKeys.value.length ? "checked" : "mixed";
});

const listbox = useListbox({
  count: () => visible.value.length,
  label: (index) => visible.value.at(index)?.label ?? "",
  page: props.rows,
});
watch(visible, () => {
  if (listbox.active.value >= visible.value.length) listbox.set(visible.value.length - 1);
});
const active = computed(() => visible.value.at(listbox.active.value));
const optionId = (item: PickItem) => `${props.id}-${String(item.key)}`;

function onKeydown(event: KeyboardEvent): void {
  const item = active.value;
  if (props.ordered && props.zone === "target" && (event.ctrlKey || event.metaKey) && item) {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      emit("reorder", item, event.key === "ArrowUp" ? "up" : "down");
      return;
    }
  }
  if (listbox.onKey(event)) return;
  if (!item) return;
  if (event.key === " ") {
    event.preventDefault();
    emit("toggle", item.key);
  } else if (event.key === "Enter") {
    event.preventDefault();
    emit("transfer", item);
  }
}

function onFocus(): void {
  if (listbox.active.value < 0) listbox.first();
}

let swallowClick = false;

function onClick(item: PickItem, index: number): void {
  if (swallowClick) {
    swallowClick = false;
    return;
  }
  listbox.set(index);
  // Phones: a tap adds or removes the item (the + or − on the row).
  if (phone.value) emit("transfer", item);
  else emit("toggle", item.key);
  list.value?.focus();
}

// Phones: swipe a chosen row left to remove it.
let swipe: { key: PickItem["key"]; x: number } | undefined;
const swiped = ref<{ key: PickItem["key"]; dx: number }>();

function onPointerdown(event: PointerEvent, item: PickItem): void {
  if (phone.value && props.zone === "target" && event.pointerType === "touch") {
    swipe = { key: item.key, x: event.clientX };
    return;
  }
  if (!phone.value && !props.disabled) emit("drag-start", event, item);
}

function onPointermove(event: PointerEvent): void {
  if (!swipe) return;
  const dx = Math.min(0, event.clientX - swipe.x);
  swiped.value = { key: swipe.key, dx };
}

function onPointerup(item: PickItem): void {
  if (!swipe) return;
  const width = list.value?.clientWidth ?? 300;
  if (swiped.value && swiped.value.dx < -width * 0.3) {
    swallowClick = true;
    emit("transfer", item);
  } else if (swiped.value && swiped.value.dx < -10) {
    swallowClick = true;
  }
  swipe = undefined;
  swiped.value = undefined;
}

const activeId = computed(() => (active.value ? optionId(active.value) : undefined));
</script>

<template>
  <section class="pick-list-pane" :aria-labelledby="`${props.id}-title`">
    <div class="pick-list-head">
      <button
        v-if="!phone"
        type="button"
        class="pick-list-check pick-list-all"
        role="checkbox"
        :aria-checked="allState === 'mixed' ? 'mixed' : allState === 'checked'"
        :aria-label="t('common.pickList.selectAll', { list: props.title })"
        :data-state="allState"
        :disabled="props.disabled || !visible.length"
        @click="emit('toggle-all', visibleKeys)"
      >
        <Icon v-if="allState === 'checked'" name="check" size="s" />
        <Icon v-else-if="allState === 'mixed'" name="remove" size="s" />
      </button>
      <span :id="`${props.id}-title`" class="pick-list-title">{{ props.title }}</span>
      <span class="pick-list-count">{{ number(props.items.length) }}</span>
      <span v-if="checkedCount && !phone" class="pick-list-checked">{{
        t("common.selection.count", { count: checkedCount }, checkedCount)
      }}</span>
    </div>
    <label v-if="props.filter" class="pick-list-filter">
      <Icon name="search" size="m" />
      <input
        v-model="query"
        class="pick-list-filter-input"
        type="search"
        :aria-label="t('common.pickList.filter', { list: props.title })"
        :placeholder="t('common.orderList.filter')"
        :aria-controls="props.id"
      />
    </label>
    <TransitionGroup
      :id="props.id"
      ref="group"
      tag="ul"
      name="pick-list-item"
      class="pick-list-items"
      role="listbox"
      aria-multiselectable="true"
      :aria-labelledby="`${props.id}-title`"
      :aria-activedescendant="activeId"
      :aria-describedby="phone ? `${props.id}-hint` : undefined"
      :aria-disabled="props.disabled || undefined"
      :tabindex="props.disabled ? -1 : 0"
      :style="{ '--pick-list-rows': props.rows }"
      :data-drop-zone="props.zone"
      :data-drop-end="props.dropEnd || undefined"
      @keydown="onKeydown"
      @focus="onFocus"
    >
      <li
        v-for="(item, index) in visible"
        :id="optionId(item)"
        :key="item.key"
        v-ripple
        class="pick-list-item"
        role="option"
        :aria-selected="props.checked.has(item.key)"
        :data-active="listbox.active.value === index || undefined"
        :data-drop="props.dropKey === String(item.key) ? props.dropPosition : undefined"
        :data-dragged="props.dragged.has(item.key) || undefined"
        :data-drag-key="String(item.key)"
        :style="swiped?.key === item.key ? { translate: `${swiped.dx}px 0` } : undefined"
        @mousedown.prevent
        @click="onClick(item, index)"
        @dblclick="!phone && emit('transfer', item)"
        @pointerdown="onPointerdown($event, item)"
        @pointermove="onPointermove"
        @pointerup="onPointerup(item)"
        @pointercancel="onPointerup(item)"
      >
        <span
          v-if="!phone"
          class="pick-list-check"
          :data-state="props.checked.has(item.key) ? 'checked' : undefined"
          aria-hidden="true"
          ><Icon v-if="props.checked.has(item.key)" name="check" size="s"
        /></span>
        <span class="pick-list-label">{{ item.label }}</span>
        <Icon
          v-if="!phone && props.ordered && props.zone === 'target'"
          class="pick-list-handle"
          name="drag_indicator"
          size="s"
        />
        <Icon
          v-if="phone"
          class="pick-list-transfer"
          :name="props.zone === 'source' ? 'add_circle' : 'remove_circle'"
          size="l"
        />
      </li>
    </TransitionGroup>
    <p v-if="phone" :id="`${props.id}-hint`" class="pick-list-hint">
      {{
        t(props.zone === "source" ? "common.pickList.tapAdd" : "common.pickList.tapRemove", {
          list: props.other,
        })
      }}
    </p>
  </section>
</template>

<style scoped lang="scss" src="./PickListPane.scss"></style>
