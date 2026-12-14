<script setup lang="ts" generic="T extends PickItem">
// Pick list (10.06): two lists side by side; check items on the left and
// move them to build an ordered selection on the right. Buttons between
// the lists: move selected (primary, first), move all, back, back all;
// double-click (or Enter) moves one item. Each list has a header (select
// all, title, count) and an optional filter; rows 32 with an 18 checkbox,
// 6–10 rows then scrolling. Items can be dragged between the lists, and
// within the chosen one when its order matters: the accent line shows
// where they land. Items move in 200 (fade and slide). Phones: two tabs
// (the second shows the count); tapping a row adds it with +, or removes
// it with − (or a swipe left).
// Two multiselectable listboxes; the buttons say which way they move;
// "2 items moved" is announced.
import { computed, ref, shallowRef, watch } from "vue";

import {
  announce,
  useDragSort,
  useFieldId,
  usePhone,
  useRovingFocus,
  useTexts,
} from "@shared/composables";
import { formatNumber } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { dropItems, moveItems } from "../OrderList/order-moves";

import PickListPane from "./PickListPane.vue";
import type { PickItem, PickListProps } from "./PickList.types";

const props = withDefaults(defineProps<PickListProps<T>>(), {
  sourceTitle: undefined,
  targetTitle: undefined,
  filter: false,
  ordered: true,
  rows: 8,
  disabled: false,
});

const emit = defineEmits<{
  "update:source": [items: T[]];
  "update:target": [items: T[]];
}>();

const { t, locale } = useTexts(() => props.texts);
const number = (value: number) => formatNumber(value, locale.value);
const phone = usePhone();
const id = useFieldId("pick-list");

const titles = computed(() => ({
  source: props.sourceTitle ?? t("common.pickList.available"),
  target: props.targetTitle ?? t("common.pickList.selected"),
}));

type Zone = "source" | "target";
const checked = shallowRef<Record<Zone, Set<T["key"]>>>({ source: new Set(), target: new Set() });

const checkedIn = (zone: Zone) => (zone === "source" ? checked.value.source : checked.value.target);
const titleOf = (zone: Zone) => (zone === "source" ? titles.value.source : titles.value.target);

// Checks follow the items that are still in each list.
watch(
  () => [props.source, props.target] as const,
  ([source, target]) => {
    const keep = (set: Set<T["key"]>, items: readonly T[]) =>
      new Set([...set].filter((key) => items.some((item) => item.key === key)));
    checked.value = {
      source: keep(checked.value.source, source),
      target: keep(checked.value.target, target),
    };
  },
);

function toggle(zone: Zone, key: T["key"]): void {
  const next = new Set(checkedIn(zone));
  if (next.has(key)) next.delete(key);
  else next.add(key);
  checked.value = { ...checked.value, [zone]: next };
}

function toggleAll(zone: Zone, keys: T["key"][]): void {
  const set = checkedIn(zone);
  const all = keys.every((key) => set.has(key));
  const next = new Set(set);
  for (const key of keys) {
    if (all) next.delete(key);
    else next.add(key);
  }
  checked.value = { ...checked.value, [zone]: next };
}

function update(zone: Zone, items: T[]): void {
  if (zone === "source") emit("update:source", items);
  else emit("update:target", items);
}

/** Move ITEMS from one list to the other, at the end or at a drop position. */
function transfer(
  from: Zone,
  items: readonly T[],
  at?: { key: string | undefined; position: "before" | "after" | "inside" },
): void {
  if (props.disabled || !items.length) return;
  const keys = new Set(items.map((item) => item.key));
  const to: Zone = from === "source" ? "target" : "source";
  const fromList = (from === "source" ? props.source : props.target).filter(
    (item) => !keys.has(item.key),
  );
  const toList = from === "source" ? props.target : props.source;
  const targetKey = toList.find((item) => String(item.key) === at?.key)?.key;
  const nextTo = dropItems(toList, items, targetKey, at?.position ?? "inside");
  update(from, fromList);
  update(to, nextTo);
  checked.value = { ...checked.value, [from]: new Set() };
  announce(t("common.pickList.moved", { count: items.length, list: titleOf(to) }, items.length));
}

const chosen = (zone: Zone) =>
  (zone === "source" ? props.source : props.target).filter((item) => checkedIn(zone).has(item.key));

function reorder(item: T, direction: "up" | "down"): void {
  const keys = checked.value.target.has(item.key) ? checked.value.target : new Set([item.key]);
  const next = moveItems(props.target, keys, direction);
  emit("update:target", next);
  const position = next.findIndex((entry) => entry.key === item.key) + 1;
  announce(t("common.orderList.moved", { item: item.label, position, count: next.length }));
}

// --- Dragging between and within the lists ---------------------------------------

const panes = ref<Record<Zone, { list: HTMLElement | undefined } | undefined>>({
  source: undefined,
  target: undefined,
});

const drag = useDragSort<{ zone: Zone; items: T[] }>({
  zones: () => [panes.value.source?.list, panes.value.target?.list],
  // The available list keeps no order: drops land at its end.
  positions: (_key, zone) => (zone === "source" ? ["inside"] : ["before", "after"]),
  accept: (target, source) => {
    if (target.zone === source.zone)
      return (
        target.zone === "target" &&
        props.ordered &&
        !source.items.some((item) => String(item.key) === target.key)
      );
    return true;
  },
  onDrop: (target, source) => {
    const at = { key: target.key, position: target.position };
    if (target.zone === source.zone) {
      const targetKey = props.target.find((item) => String(item.key) === target.key)?.key;
      emit("update:target", dropItems(props.target, source.items, targetKey, target.position));
      return;
    }
    transfer(source.zone, source.items, target.zone === "source" ? undefined : at);
  },
});

function startDrag(zone: Zone, event: PointerEvent, item: T): void {
  const items = checkedIn(zone).has(item.key) ? chosen(zone) : [item];
  drag.start(event, { zone, items });
}

const draggedKeys = computed(() => new Set(drag.source.value?.items.map((item) => item.key) ?? []));
const dropFor = (zone: Zone) => {
  const target = drag.target.value;
  return target?.zone === zone ? target : undefined;
};

// --- Phones: two tabs ----------------------------------------------------------------

const tab = ref<Zone>("source");
const tabs = ref<HTMLElement>();
const roving = useRovingFocus(tabs, {
  selector: "[role=tab]",
  onMove: (item) => (tab.value = item.dataset.zone as Zone),
});

const paneProps = (zone: Zone) => ({
  id: `${id}-${zone}`,
  zone,
  title: titleOf(zone),
  items: zone === "source" ? props.source : props.target,
  checked: checkedIn(zone),
  filter: props.filter,
  ordered: props.ordered,
  rows: props.rows,
  disabled: props.disabled,
  other: titles.value[zone === "source" ? "target" : "source"],
  dropKey: dropFor(zone)?.key,
  dropPosition: dropFor(zone)?.position,
  dropEnd:
    Boolean(dropFor(zone) && dropFor(zone)?.key === undefined) ||
    (zone === "source" && dropFor(zone) !== undefined),
  dragged: draggedKeys.value,
});
</script>

<template>
  <div class="pick-list" :data-disabled="props.disabled || undefined">
    <template v-if="!phone">
      <PickListPane
        :ref="(pane) => (panes.source = pane as never)"
        v-bind="paneProps('source')"
        @toggle="(key) => toggle('source', key)"
        @toggle-all="(keys) => toggleAll('source', keys)"
        @transfer="(item) => transfer('source', [item as T])"
        @drag-start="(event, item) => startDrag('source', event, item as T)"
      />
      <div class="pick-list-buttons" role="group" :aria-label="t('common.orderList.move')">
        <Button
          :label="t('common.pickList.moveSelected', { list: titles.target })"
          icon="chevron_right"
          icon-only
          :fill="checked.source.size ? 'solid' : 'outlined'"
          :severity="checked.source.size ? 'primary' : 'secondary'"
          :cut="false"
          :disabled="props.disabled || !checked.source.size"
          @click="transfer('source', chosen('source'))"
        />
        <Button
          :label="t('common.pickList.moveAll', { list: titles.target })"
          icon="keyboard_double_arrow_right"
          icon-only
          fill="outlined"
          severity="secondary"
          :disabled="props.disabled || !props.source.length"
          @click="transfer('source', [...props.source])"
        />
        <Button
          :label="t('common.pickList.moveSelected', { list: titles.source })"
          icon="chevron_left"
          icon-only
          fill="outlined"
          severity="secondary"
          :disabled="props.disabled || !checked.target.size"
          @click="transfer('target', chosen('target'))"
        />
        <Button
          :label="t('common.pickList.moveAll', { list: titles.source })"
          icon="keyboard_double_arrow_left"
          icon-only
          fill="outlined"
          severity="secondary"
          :disabled="props.disabled || !props.target.length"
          @click="transfer('target', [...props.target])"
        />
      </div>
      <PickListPane
        :ref="(pane) => (panes.target = pane as never)"
        v-bind="paneProps('target')"
        @toggle="(key) => toggle('target', key)"
        @toggle-all="(keys) => toggleAll('target', keys)"
        @transfer="(item) => transfer('target', [item as T])"
        @reorder="(item, direction) => reorder(item as T, direction)"
        @drag-start="(event, item) => startDrag('target', event, item as T)"
      />
    </template>
    <template v-else>
      <div
        ref="tabs"
        class="pick-list-tabs"
        role="tablist"
        @keydown="roving.onKeydown"
        @focusin="roving.onFocusin"
      >
        <button
          v-for="zone in ['source', 'target'] as const"
          :id="`${id}-tab-${zone}`"
          :key="zone"
          type="button"
          class="pick-list-tab"
          role="tab"
          :data-zone="zone"
          :aria-selected="tab === zone"
          :aria-controls="`${id}-panel-${zone}`"
          :tabindex="tab === zone ? 0 : -1"
          @click="tab = zone"
        >
          {{ titles[zone] }}
          <span v-if="zone === 'target'" class="pick-list-tab-count">{{
            number(props.target.length)
          }}</span>
        </button>
      </div>
      <div
        :id="`${id}-panel-${tab}`"
        role="tabpanel"
        class="pick-list-panel"
        :aria-labelledby="`${id}-tab-${tab}`"
      >
        <PickListPane
          :key="tab"
          v-bind="paneProps(tab)"
          @toggle="(key) => toggle(tab, key)"
          @toggle-all="(keys) => toggleAll(tab, keys)"
          @transfer="(item) => transfer(tab, [item as T])"
        />
      </div>
    </template>
    <Teleport to="body">
      <div
        v-if="drag.source.value && drag.target.value"
        class="pick-list-ghost"
        aria-hidden="true"
        :style="{ left: `${drag.point.value.x}px`, top: `${drag.point.value.y}px` }"
      >
        {{
          drag.source.value.items.length === 1
            ? drag.source.value.items[0]?.label
            : t("common.pickList.items", { count: drag.source.value.items.length })
        }}
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss" src="./PickList.scss"></style>
