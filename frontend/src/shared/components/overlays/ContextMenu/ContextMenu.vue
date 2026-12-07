<script setup lang="ts">
// Context menu (07.03): the actions of one target (a row, card, node or
// file) at the pointer. Right-click opens it at the pointer, kept inside the
// window; Shift+F10 or the Menu key open it at the focused element, on its
// first row; a long-press (500) opens it on touch, as a bottom sheet titled
// with the target, while the row darkens. Shift+right-click, text fields
// and selected text keep the browser's menu. Escape closes one level and
// focus returns to the target; a click outside closes all. Optionally the
// global menu's page groups follow the target's rows (pageGroup).
//
// Every action here must also be reachable another way (a more menu on the
// row or the title bar): long-press is not discoverable.
import { computed, ref, shallowRef } from "vue";
import { useI18n } from "vue-i18n";

import { useLongPress } from "@shared/composables";
import { tokenMs } from "@shared/utils";

import Menu from "../Menu/Menu.vue";
import type { MenuItem } from "../Menu/Menu.types";

import type { ContextMenuProps } from "./ContextMenu.types";
import { pageGroups, pageMenuState, wantsBrowserMenu } from "./page-menu";

const props = withDefaults(defineProps<ContextMenuProps>(), {
  subtitle: undefined,
  as: "div",
  pageGroup: false,
  disabled: false,
});

const emit = defineEmits<{
  select: [item: MenuItem];
  toggle: [item: MenuItem, checked: boolean];
  "update:open": [open: boolean];
}>();

defineSlots<{ default?: (scope: { open: boolean }) => unknown }>();

const { t } = useI18n();
const root = ref<HTMLElement>();
const open = ref(false);
const point = shallowRef<{ x: number; y: number } | null>(null);
const anchor = shallowRef<HTMLElement | null>(null);
const returnFocus = shallowRef<HTMLElement | null>(null);
const focus = ref<"first" | "menu">("menu");

const items = computed<readonly MenuItem[]>(() => {
  if (!props.pageGroup || !pageMenuState.enabled) return props.items;
  const groups = pageGroups(t("common.contextMenu.thisPage"), t("common.contextMenu.anywhere"));
  return groups.length ? [...props.items, { kind: "separator" }, ...groups] : props.items;
});

function setOpen(value: boolean): void {
  open.value = value;
  emit("update:open", value);
}

function focusTarget(event: Event): HTMLElement {
  const active = document.activeElement;
  if (active instanceof HTMLElement && root.value?.contains(active)) return active;
  return (event.target as HTMLElement | null) ?? (root.value as HTMLElement);
}

function openAt(x: number, y: number, from: HTMLElement): void {
  anchor.value = null;
  point.value = { x, y };
  returnFocus.value = from;
  focus.value = "menu";
  setOpen(true);
}

function onContextmenu(event: MouseEvent): void {
  if (props.disabled || wantsBrowserMenu(event)) return;
  // Claimed: the global menu leaves it alone.
  event.preventDefault();
  if (longPress.pressing.value) return;
  openAt(event.clientX, event.clientY, focusTarget(event));
}

function onKeydown(event: KeyboardEvent): void {
  if (props.disabled) return;
  if (!(event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey))) return;
  if ((event.target as Element | null)?.closest("input, textarea, [contenteditable]")) return;
  event.preventDefault();
  event.stopPropagation();
  const target = focusTarget(event);
  point.value = null;
  anchor.value = target;
  returnFocus.value = target;
  focus.value = "first";
  setOpen(true);
}

const longPress = useLongPress(
  (event) => {
    if (props.disabled) return;
    openAt(event.clientX, event.clientY, focusTarget(event));
  },
  { delay: tokenMs("--delay-long-press", 500) },
);
</script>

<template>
  <component
    :is="props.as"
    ref="root"
    class="context-menu-target"
    :data-pressing="longPress.pressing.value || undefined"
    @contextmenu="onContextmenu"
    @keydown="onKeydown"
    @pointerdown="longPress.onPointerdown"
    @pointermove="longPress.onPointermove"
    @pointerup="longPress.onPointerup"
    @pointercancel="longPress.onPointercancel"
    @click.capture="longPress.onClick"
  >
    <slot :open="open" />
  </component>
  <Menu
    :open="open"
    :focus="focus"
    :items="items"
    :label="props.label"
    :subtitle="props.subtitle"
    :point="point"
    :anchor="anchor"
    :return-focus="returnFocus"
    @update:open="setOpen"
    @select="(item: MenuItem) => emit('select', item)"
    @toggle="(item: MenuItem, checked: boolean) => emit('toggle', item, checked)"
  />
</template>

<style scoped lang="scss">
.context-menu-target[data-pressing] {
  background-color: var(--color-ripple);
  transition: background-color var(--dur-fast) var(--ease-standard);
}
</style>
