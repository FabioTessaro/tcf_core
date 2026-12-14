<script setup lang="ts" generic="T extends OrderItem">
// Order list (10.03): a list whose order matters (steps, priorities,
// columns). Items move by dragging the handle (an accent line shows where
// they land) or with the stacked buttons on the right: top, up, down,
// bottom, acting on the selected item or, with checkboxes, the checked
// ones as a block. Ctrl + ↑ ↓ moves the focused item. The header shows the
// title and the count; an optional filter highlights matches and turns
// moving off. Rows 36 with a 16 handle and mono numbers. Moves take 200, a
// drop settles in 160. Phones: rows 44, no buttons; Edit shows the handles
// on the right, dragging reorders, Done saves.
// A listbox (one tab stop, aria-activedescendant) described by the
// keyboard help; every move is announced ("… moved to position 2 of 6").
import { computed, ref, shallowRef, watch, type ComponentPublicInstance } from "vue";

import {
  announce,
  useDragSort,
  useFieldId,
  useListbox,
  usePhone,
  useTexts,
} from "@shared/composables";
import { vRipple } from "@shared/directives";
import { formatNumber } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";

import { dropItems, moveItems, type MoveDirection } from "./order-moves";
import type { OrderItem, OrderListProps } from "./OrderList.types";

const props = withDefaults(defineProps<OrderListProps<T>>(), {
  checkboxes: false,
  filter: false,
  numbered: true,
  disabled: false,
});

const emit = defineEmits<{ "update:modelValue": [items: T[]] }>();

defineSlots<{ item?(props: { item: T; index: number }): unknown }>();

const { t, locale } = useTexts(() => props.texts);
const countText = (value: number) => formatNumber(value, locale.value);
const phone = usePhone();
const id = useFieldId("order-list");
const group = ref<ComponentPublicInstance>();
const list = computed(() => group.value?.$el as HTMLElement | undefined);

// Phones: changes wait in a draft until Done.
const editing = ref(false);
const draft = shallowRef<T[] | null>(null);
const items = computed<readonly T[]>(() => draft.value ?? props.modelValue);

function commit(next: T[]): void {
  if (phone.value) draft.value = next;
  else emit("update:modelValue", next);
}

function toggleEdit(): void {
  if (editing.value && draft.value) emit("update:modelValue", draft.value);
  draft.value = null;
  editing.value = !editing.value;
}

// --- Filter ---------------------------------------------------------------------------

const query = ref("");
const filtering = computed(() => query.value.trim().length > 0);
const visible = computed(() => {
  const text = query.value.trim().toLowerCase();
  return text ? items.value.filter((item) => item.label.toLowerCase().includes(text)) : items.value;
});
const canMove = computed(() => !filtering.value && !props.disabled);

function parts(label: string) {
  const text = query.value.trim().toLowerCase();
  const at = text ? label.toLowerCase().indexOf(text) : -1;
  if (at < 0) return [{ text: label, match: false }];
  return [
    { text: label.slice(0, at), match: false },
    { text: label.slice(at, at + text.length), match: true },
    { text: label.slice(at + text.length), match: false },
  ].filter((part) => part.text);
}

// --- Selection: one, or checked ones --------------------------------------------------

const selected = shallowRef(new Set<T["key"]>());
watch(
  () => props.modelValue,
  (value) => {
    const keys = new Set(value.map((item) => item.key));
    selected.value = new Set([...selected.value].filter((key) => keys.has(key)));
  },
);

function choose(item: T): void {
  if (props.disabled) return;
  const next = new Set(props.checkboxes ? selected.value : []);
  if (props.checkboxes && next.has(item.key)) next.delete(item.key);
  else next.add(item.key);
  selected.value = next;
}

const listbox = useListbox({
  count: () => visible.value.length,
  label: (index) => visible.value.at(index)?.label ?? "",
});
const active = computed(() => visible.value.at(listbox.active.value));
const optionId = (item: T) => `${id}-${String(item.key)}`;

// --- Moving ----------------------------------------------------------------------------

function announceMove(moved: readonly T[], next: readonly T[]): void {
  const first = moved.at(0);
  if (!first) return;
  const position = next.findIndex((item) => item.key === first.key) + 1;
  announce(
    moved.length === 1
      ? t("common.orderList.moved", { item: first.label, position, count: next.length })
      : t("common.orderList.movedBlock", { count: moved.length, position, total: next.length }),
  );
}

function move(direction: MoveDirection, keys: ReadonlySet<T["key"]> = selected.value): void {
  if (!canMove.value || !keys.size) return;
  const next = moveItems(items.value, keys, direction);
  if (next.every((item, index) => item === items.value.at(index))) return;
  commit(next);
  announceMove(
    next.filter((item) => keys.has(item.key)),
    next,
  );
}

const selectionEdges = computed(() => {
  const indices = items.value
    .map((item, index) => (selected.value.has(item.key) ? index : -1))
    .filter((index) => index >= 0);
  const count = indices.length;
  return {
    none: !count,
    atTop: count > 0 && indices.every((index, position) => index === position),
    atBottom:
      count > 0 &&
      indices.every((index, position) => index === items.value.length - count + position),
  };
});

function onKeydown(event: KeyboardEvent): void {
  if ((event.ctrlKey || event.metaKey) && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
    event.preventDefault();
    const item = active.value;
    if (!item) return;
    const keys = selected.value.has(item.key) ? selected.value : new Set([item.key]);
    move(event.key === "ArrowUp" ? "up" : "down", keys);
    listbox.set(visible.value.findIndex((entry) => entry.key === item.key));
    return;
  }
  if (listbox.onKey(event)) return;
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (active.value) choose(active.value);
    return;
  }
  if (event.target === list.value && listbox.typeahead(event.key)) event.preventDefault();
}

function onFocus(): void {
  if (listbox.active.value >= 0) return;
  const index = visible.value.findIndex((item) => selected.value.has(item.key));
  if (index >= 0) listbox.set(index);
  else listbox.first();
}

function onClick(item: T, index: number): void {
  listbox.set(index);
  if (!(phone.value && editing.value)) choose(item);
  list.value?.focus();
}

// --- Dragging -----------------------------------------------------------------------------

const byKey = (key: string | undefined) => items.value.find((item) => String(item.key) === key);

const drag = useDragSort<T>({
  zones: () => [list.value],
  accept: (target, item) => target.key !== String(item.key),
  onDrop: (target, item) => {
    const moved =
      props.checkboxes && selected.value.has(item.key)
        ? items.value.filter((entry) => selected.value.has(entry.key))
        : [item];
    const next = dropItems(items.value, moved, byKey(target.key)?.key, target.position);
    commit(next);
    announceMove(moved, next);
  },
});

const handles = computed(() => canMove.value && (!phone.value || editing.value));

function onHandleDown(event: PointerEvent, item: T): void {
  if (!handles.value) return;
  drag.start(event, item);
}

const number = (item: T) =>
  String(items.value.findIndex((entry) => entry.key === item.key) + 1).padStart(2, "0");
const dropOn = (item: T) =>
  drag.target.value?.key === String(item.key) ? drag.target.value.position : undefined;
const activeId = computed(() => (active.value ? optionId(active.value) : undefined));
</script>

<template>
  <div
    class="order-list"
    :data-disabled="props.disabled || undefined"
    :data-editing="editing || undefined"
  >
    <div class="order-list-main">
      <div class="order-list-head">
        <span :id="`${id}-title`" class="order-list-title">{{ props.title }}</span>
        <span class="order-list-count">{{ countText(items.length) }}</span>
        <Button
          v-if="phone && !props.disabled"
          class="order-list-edit"
          :label="editing ? t('common.orderList.done') : t('common.orderList.edit')"
          fill="text"
          size="s"
          @click="toggleEdit"
        />
      </div>
      <p v-if="phone && editing" class="order-list-hint">
        <Icon name="drag_handle" size="m" />{{ t("common.orderList.dragHint") }}
      </p>
      <label v-if="props.filter" class="order-list-filter">
        <Icon name="search" size="m" />
        <input
          v-model="query"
          class="order-list-filter-input"
          type="search"
          :aria-label="t('common.orderList.filter')"
          :placeholder="t('common.orderList.filter')"
          :aria-controls="id"
        />
        <button
          v-if="query"
          type="button"
          class="order-list-filter-clear"
          :aria-label="t('common.tree.clearFilter')"
          @click="query = ''"
        >
          <Icon name="close" size="s" />
        </button>
      </label>
      <TransitionGroup
        :id="id"
        ref="group"
        tag="ul"
        name="order-list-item"
        class="order-list-items"
        role="listbox"
        :aria-labelledby="`${id}-title`"
        :aria-describedby="`${id}-help`"
        :aria-multiselectable="props.checkboxes || undefined"
        :aria-activedescendant="activeId"
        :aria-disabled="props.disabled || undefined"
        :tabindex="props.disabled ? -1 : 0"
        data-drop-zone="order"
        @keydown="onKeydown"
        @focus="onFocus"
      >
        <li
          v-for="(item, index) in visible"
          :id="optionId(item)"
          :key="item.key"
          v-ripple
          class="order-list-item"
          role="option"
          :aria-selected="selected.has(item.key)"
          :data-active="listbox.active.value === index || undefined"
          :data-drop="dropOn(item)"
          :data-dragged="drag.source.value?.key === item.key || undefined"
          :data-drag-key="String(item.key)"
          @mousedown.prevent
          @click="onClick(item, index)"
        >
          <span
            v-if="handles"
            class="order-list-handle"
            aria-hidden="true"
            @pointerdown="onHandleDown($event, item)"
          >
            <Icon :name="phone ? 'drag_handle' : 'drag_indicator'" size="s" />
          </span>
          <span
            v-if="props.checkboxes"
            class="order-list-check"
            :data-checked="selected.has(item.key) || undefined"
            aria-hidden="true"
            ><Icon v-if="selected.has(item.key)" name="check" size="s"
          /></span>
          <span v-if="props.numbered" class="order-list-number" aria-hidden="true">{{
            number(item)
          }}</span>
          <span class="order-list-label">
            <slot name="item" :item="item" :index="index"
              ><template v-for="(part, partIndex) in parts(item.label)" :key="partIndex"
                ><mark v-if="part.match" class="order-list-match">{{ part.text }}</mark
                ><template v-else>{{ part.text }}</template></template
              ></slot
            >
          </span>
        </li>
      </TransitionGroup>
      <p v-if="filtering" class="order-list-note">
        <Icon name="info" size="s" />{{ t("common.orderList.filtered") }}
      </p>
      <p :id="`${id}-help`" class="order-list-help">{{ t("common.orderList.help") }}</p>
    </div>
    <div
      v-if="!phone"
      class="order-list-buttons"
      role="group"
      :aria-label="t('common.orderList.move')"
    >
      <Button
        :label="t('common.orderList.top')"
        icon="vertical_align_top"
        icon-only
        fill="outlined"
        severity="secondary"
        :disabled="!canMove || selectionEdges.none || selectionEdges.atTop"
        @click="move('top')"
      />
      <Button
        :label="t('common.orderList.up')"
        icon="keyboard_arrow_up"
        icon-only
        fill="outlined"
        severity="secondary"
        :disabled="!canMove || selectionEdges.none || selectionEdges.atTop"
        @click="move('up')"
      />
      <Button
        :label="t('common.orderList.down')"
        icon="keyboard_arrow_down"
        icon-only
        fill="outlined"
        severity="secondary"
        :disabled="!canMove || selectionEdges.none || selectionEdges.atBottom"
        @click="move('down')"
      />
      <Button
        :label="t('common.orderList.bottom')"
        icon="vertical_align_bottom"
        icon-only
        fill="outlined"
        severity="secondary"
        :disabled="!canMove || selectionEdges.none || selectionEdges.atBottom"
        @click="move('bottom')"
      />
    </div>
    <Teleport to="body">
      <div
        v-if="drag.source.value && drag.target.value"
        class="order-list-ghost"
        aria-hidden="true"
        :style="{ left: `${drag.point.value.x}px`, top: `${drag.point.value.y}px` }"
      >
        <Icon name="drag_indicator" size="s" />
        <span v-if="props.numbered" class="order-list-number">{{ number(drag.source.value) }}</span>
        {{ drag.source.value.label }}
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss" src="./OrderList.scss"></style>
