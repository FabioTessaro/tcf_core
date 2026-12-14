<script setup lang="ts">
// Menu (07.05, 07.08): a list of actions and options. Inline it sits in a
// bordered panel in the page; as a popup it opens from its trigger on click
// (never on hover), 4 below it, bottom-start, flipping up and shifting to
// stay in view, with the menu shadow; 180–280 wide, ten rows tall, then it
// scrolls. Enter, Space or ↓ on the trigger open it on the first row, ↑ on
// the last; a click opens it with focus on the menu. Choosing an action
// closes it and returns focus to the trigger; toggling a check or radio
// keeps it open. Escape closes one level; a press outside closes all; Tab
// closes and moves on from the trigger.
//
// On phones a popup menu is a bottom sheet titled with its target, rows
// 44 high; submenus are levels of the sheet with a back row and the path
// (the tiered menu's drill-down). Over ten rows a filter field sits on top.
import { computed, getCurrentInstance, nextTick, ref, shallowRef, watch } from "vue";

import {
  tabbables,
  useDismiss,
  useFloating,
  useLayerTarget,
  usePhone,
  useTexts,
} from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { BottomSheet } from "../../overlays/BottomSheet";
import { Icon } from "../../primitives/Icon";

import type { MenuCloseReason, MenuItem, MenuProps, MenuTriggerProps } from "./Menu.types";
import { countRows, filterItems } from "./menu-model";
import MenuList from "./MenuList.vue";

const props = withDefaults(defineProps<MenuProps>(), {
  subtitle: undefined,
  inline: false,
  open: false,
  placement: "bottom-start",
  matchWidth: false,
  anchor: undefined,
  point: undefined,
  returnFocus: undefined,
  focus: "menu",
  filter: "auto",
  multipleExpand: false,
  noSheet: false,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  /** An action or link was chosen (after its run). */
  select: [item: MenuItem];
  /** A check or radio row was switched: update the item's checked. */
  toggle: [item: MenuItem, checked: boolean];
  close: [reason: MenuCloseReason];
  /** ← or → on the top level (menu bars move to the next menu). */
  edge: [direction: "left" | "right"];
}>();

defineSlots<{
  trigger?: (scope: { props: MenuTriggerProps; open: boolean }) => unknown;
  /** Above the rows. */
  header?: () => unknown;
  /** Under the rows. */
  footer?: () => unknown;
  /** Rows of kind custom. */
  item?: (scope: { item: MenuItem; close: () => void }) => unknown;
}>();

const { t } = useTexts(() => props.texts);
const uid = `menu-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const teleportTo = useLayerTarget();

// --- Trigger and anchor ------------------------------------------------------------

const triggerElement = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement>();
const list = ref<InstanceType<typeof MenuList>>();

function setTrigger(value: unknown): void {
  const element =
    value instanceof HTMLElement
      ? value
      : ((value as { $el?: unknown } | null)?.$el as HTMLElement | undefined);
  triggerElement.value = element instanceof HTMLElement ? element : null;
}

/** A point as a reference for floating-ui (context menus). */
const pointReference = computed(() => {
  const point = props.point;
  if (!point) return null;
  return {
    getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0),
  } as unknown as Element;
});

const anchor = computed<Element | null | undefined>(
  () => pointReference.value ?? props.anchor ?? triggerElement.value,
);

// Open: the v-model when given, else its own state.
const isOpen = ref(props.open);
watch(
  () => props.open,
  (open) => (isOpen.value = open),
);

const asSheet = computed(() => !props.inline && phone.value && !props.noSheet);
const floating = computed(() => !props.inline && isOpen.value && !asSheet.value);

// --- Focus on open --------------------------------------------------------------------

/** What the open focuses: the first row (keyboard), the last (↑) or the menu (pointer). */
let focusOnOpen: "first" | "last" | "menu" | undefined;

function setOpen(open: boolean, focus?: "first" | "last" | "menu"): void {
  focusOnOpen = focus;
  if (open === isOpen.value) return;
  isOpen.value = open;
  emit("update:open", open);
}

function returnTarget(): HTMLElement | null | undefined {
  return props.returnFocus ?? triggerElement.value ?? props.anchor;
}

function close(reason: MenuCloseReason): void {
  if (!isOpen.value) return;
  emit("close", reason);
  setOpen(false);
  if (reason !== "outside") returnTarget()?.focus();
}

const triggerProps = computed<MenuTriggerProps>(() => ({
  ref: setTrigger,
  "aria-haspopup": "menu",
  "aria-expanded": isOpen.value,
  "aria-controls": uid,
  onClick: (event: MouseEvent) => {
    if (isOpen.value) close("trigger");
    else setOpen(true, event.detail === 0 ? "first" : "menu");
  },
  onKeydown: (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true, event.key === "ArrowDown" ? "first" : "last");
    } else if ((event.key === "Enter" || event.key === " ") && !isOpen.value) {
      event.preventDefault();
      setOpen(true, "first");
    }
  },
}));

useFloating(anchor, panel, floating, {
  placement: () => props.placement,
  offset: () => (props.point ? 0 : tokenPx("--space-1", 4)),
  matchWidth: props.matchWidth,
});

const dismiss = useDismiss(panel, (reason) => close(reason), {
  trigger: computed(() => (props.point ? null : (anchor.value as HTMLElement | null))),
});

async function focusInitial(): Promise<void> {
  await nextTick();
  await nextTick();
  const focus = focusOnOpen ?? props.focus;
  focusOnOpen = undefined;
  if (focus === "first") list.value?.focusFirst();
  else if (focus === "last") list.value?.focusLast();
  else if (filterShown.value) filterInput.value?.focus();
  else (list.value?.root as HTMLElement | undefined)?.focus();
}

watch(
  floating,
  async (shown) => {
    if (!shown) {
      dismiss.deactivate();
      return;
    }
    await nextTick();
    dismiss.activate();
    await focusInitial();
  },
  { immediate: true },
);

watch(
  () => isOpen.value,
  (open) => {
    if (!open) {
      query.value = "";
      path.value = [];
    } else if (asSheet.value) void focusInitial();
  },
);

// --- Filter ----------------------------------------------------------------------------

const query = ref("");
const filterInput = ref<HTMLInputElement>();
const filterShown = computed(() =>
  props.filter === "auto" ? countRows(props.items) > 10 : props.filter,
);

function onFilterKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    list.value?.focusFirst();
  } else if (event.key === "Tab" && !props.inline) {
    onListClose("tab");
  }
}

// --- Drill-down (phones) ------------------------------------------------------------

const path = shallowRef<MenuItem[]>([]);
const levelItems = computed(() => path.value.at(-1)?.items ?? props.items);
const shownItems = computed(() => filterItems(levelItems.value, query.value));

function drill(item: MenuItem): void {
  path.value = [...path.value, item];
  void nextTick(() => list.value?.focusFirst());
}

function back(): void {
  path.value = path.value.slice(0, -1);
  void nextTick(() => list.value?.focusFirst());
}

// --- Rows chosen ---------------------------------------------------------------------

function onSelect(item: MenuItem): void {
  item.run?.(item);
  emit("select", item);
  if (!item.keepOpen && !props.inline) close("select");
}

function onToggle(item: MenuItem, checked: boolean): void {
  emit("toggle", item, checked);
  item.run?.({ ...item, checked });
}

function onListClose(reason: "left" | "escape" | "tab"): void {
  if (props.inline) return;
  if (reason === "left" && asSheet.value && path.value.length) {
    back();
    return;
  }
  if (reason !== "tab") return;
  // Tab: close and move on from the trigger.
  const from = returnTarget();
  emit("close", "tab");
  setOpen(false);
  if (!from) return;
  const order = tabbables(document.body);
  const index = order.indexOf(from);
  (order[index + 1] ?? from).focus();
}

const backLabel = computed(() =>
  t("common.menu.back", { label: path.value.at(-2)?.label ?? props.label }),
);

defineExpose({ close, focusFirst: () => list.value?.focusFirst() });
</script>

<template>
  <slot name="trigger" :props="triggerProps" :open="isOpen" />

  <!-- Inline: a bordered panel in the page. -->
  <div v-if="props.inline" class="menu-panel" data-inline>
    <slot name="header" />
    <input
      v-if="filterShown"
      ref="filterInput"
      v-model="query"
      class="menu-filter"
      type="search"
      :aria-label="t('common.menu.filter', { label: props.label })"
      :placeholder="t('common.menu.filterPlaceholder')"
      @keydown="onFilterKeydown"
    />
    <MenuList
      :id="uid"
      ref="list"
      :items="shownItems"
      :label="props.label"
      inline
      :multiple-expand="props.multipleExpand"
      @select="onSelect"
      @toggle="onToggle"
      @edge="(direction: 'left' | 'right') => emit('edge', direction)"
    >
      <template #item="scope"><slot name="item" v-bind="scope" /></template>
    </MenuList>
    <p v-if="query && !shownItems.length" class="menu-empty">
      {{ t("common.menu.noMatches", { query }) }}
    </p>
    <slot name="footer" />
  </div>

  <!-- Popup: under its trigger, at a point, or as a sheet on phones. -->
  <Teleport v-else-if="!asSheet" :to="teleportTo">
    <Transition name="menu-popup">
      <div v-if="floating" ref="panel" class="menu-panel" data-popup>
        <slot name="header" />
        <input
          v-if="filterShown"
          ref="filterInput"
          v-model="query"
          class="menu-filter"
          type="search"
          :aria-label="t('common.menu.filter', { label: props.label })"
          :placeholder="t('common.menu.filterPlaceholder')"
          @keydown="onFilterKeydown"
        />
        <MenuList
          :id="uid"
          ref="list"
          :items="shownItems"
          :label="props.label"
          :multiple-expand="props.multipleExpand"
          @select="onSelect"
          @toggle="onToggle"
          @close="onListClose"
          @edge="(direction: 'left' | 'right') => emit('edge', direction)"
        >
          <template #item="scope"><slot name="item" v-bind="scope" /></template>
        </MenuList>
        <p v-if="query && !shownItems.length" class="menu-empty">
          {{ t("common.menu.noMatches", { query }) }}
        </p>
        <slot name="footer" />
      </div>
    </Transition>
  </Teleport>

  <BottomSheet
    v-else
    :open="isOpen"
    :title="props.label"
    :subtitle="props.subtitle"
    :step="path.length"
    @update:open="(open: boolean) => !open && close('outside')"
  >
    <div class="menu-sheet" data-sheet>
      <slot v-if="!path.length" name="header" />
      <button v-if="path.length" type="button" class="menu-back" @click="back">
        <Icon name="arrow_back" size="m" />
        <span>{{ backLabel }}</span>
      </button>
      <p v-if="path.length" class="menu-path">
        {{ [props.label, ...path.map((item) => item.label)].join(" › ") }}
      </p>
      <input
        v-if="filterShown && !path.length"
        ref="filterInput"
        v-model="query"
        class="menu-filter"
        type="search"
        :aria-label="t('common.menu.filter', { label: props.label })"
        :placeholder="t('common.menu.filterPlaceholder')"
        @keydown="onFilterKeydown"
      />
      <MenuList
        :id="uid"
        ref="list"
        :key="path.length"
        :items="shownItems"
        :label="path.at(-1)?.label ?? props.label"
        drill
        :multiple-expand="props.multipleExpand"
        @select="onSelect"
        @toggle="onToggle"
        @close="onListClose"
        @drill="drill"
      >
        <template #item="scope"><slot name="item" v-bind="scope" /></template>
      </MenuList>
      <p v-if="query && !shownItems.length" class="menu-empty">
        {{ t("common.menu.noMatches", { query }) }}
      </p>
      <slot v-if="!path.length" name="footer" />
    </div>
  </BottomSheet>
</template>

<style scoped lang="scss" src="./Menu.scss"></style>
