<script setup lang="ts">
// One level of a menu (07.05, 07.08): role menu with real focus on its rows.
// ↑ ↓ move (wrapping), Home End jump, letters jump to the next row starting
// with them; Enter runs, Space toggles a check or radio; → or Enter opens a
// submenu on its first row, ← closes it again (Escape too). Submenus open
// beside their row, overlapping it by 4, flipping left at the screen edge;
// with a pointer they open after 200 ms on the row and close 300 ms after
// leaving it, so a diagonal move towards the submenu keeps it open (hover
// intent). Inside a phone sheet a submenu drills in instead (drill).
//
// Groups carry a label (role group); expandable groups have a header row
// with aria-expanded, one open at a time unless multipleExpand. Custom rows
// are drawn by the item slot; the arrow keys reach their first control.
// Inline (in the page) the menu is one tab stop: the row last focused.
import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
} from "vue";

import { useDismiss, useFloating, useLayerTarget } from "@shared/composables";
import { tokenMs } from "@shared/utils";

import type { MenuItem } from "./Menu.types";
import { hasSubmenu, itemKey, kindOf } from "./menu-model";
import MenuRow from "./MenuRow.vue";

const props = withDefaults(
  defineProps<{
    items: readonly MenuItem[];
    label?: string;
    labelledby?: string;
    id?: string;
    /** 0 for the top level. */
    level?: number;
    /** In the page: one tab stop (roving). */
    inline?: boolean;
    /** Phone sheet: submenus drill in (emit drill) instead of popping up. */
    drill?: boolean;
    multipleExpand?: boolean;
  }>(),
  {
    label: undefined,
    labelledby: undefined,
    id: undefined,
    level: 0,
    inline: false,
    drill: false,
    multipleExpand: false,
  },
);

const emit = defineEmits<{
  /** An action or link was chosen: close the whole menu. */
  select: [item: MenuItem];
  toggle: [item: MenuItem, checked: boolean];
  /** This level asks to close: ← or Escape (back to the parent), Tab (all). */
  close: [reason: "left" | "escape" | "tab"];
  /** ← or → at the top level, with no submenu to open (menu bars move on). */
  edge: [direction: "left" | "right"];
  drill: [item: MenuItem];
}>();

defineSlots<{
  item?: (scope: { item: MenuItem; close: () => void }) => unknown;
}>();

const uid = props.id ?? `menu-${getCurrentInstance()?.uid ?? 0}`;
const root = ref<HTMLElement>();
const rowId = (item: MenuItem, index: number, parent = "") =>
  `${uid}-${parent}${itemKey(item, index)}`.replace(/\s+/g, "-");

// --- Expandable groups --------------------------------------------------------------

function openGroups(items: readonly MenuItem[]): string[] {
  return items
    .map((item, index) => ({ item, key: itemKey(item, index) }))
    .filter(({ item }) => kindOf(item) === "group" && item.open)
    .map(({ key }) => key);
}

const expanded = ref(new Set(openGroups(props.items)));
watch(
  () => props.items,
  (items) => {
    const open = openGroups(items);
    if (open.length) expanded.value = new Set(open);
  },
);

function isOpen(item: MenuItem, index: number): boolean {
  return !item.expandable || expanded.value.has(itemKey(item, index));
}

function toggleGroup(item: MenuItem, index: number): void {
  const key = itemKey(item, index);
  const next = new Set(props.multipleExpand ? expanded.value : []);
  if (expanded.value.has(key)) next.delete(key);
  else next.add(key);
  expanded.value = next;
}

// --- Rows and focus -------------------------------------------------------------------

const focusableInside = "input, select, textarea, button, a[href], [tabindex]";

/** The rows the arrow keys reach, in order. */
function entries(): HTMLElement[] {
  if (!root.value) return [];
  return [...root.value.querySelectorAll<HTMLElement>("[data-menu-entry], [data-menu-custom]")]
    .map((element) =>
      element.hasAttribute("data-menu-custom")
        ? element.querySelector<HTMLElement>(focusableInside)
        : element,
    )
    .filter((element): element is HTMLElement => Boolean(element) && !element?.closest("[hidden]"));
}

const tabStop = shallowRef<HTMLElement>();

function syncTabStop(): void {
  const all = entries();
  if (!props.inline) {
    for (const element of all) element.setAttribute("tabindex", "-1");
    return;
  }
  if (!tabStop.value || !all.includes(tabStop.value)) tabStop.value = all[0];
  for (const element of all)
    element.setAttribute("tabindex", element === tabStop.value ? "0" : "-1");
}

function focusEntry(element: HTMLElement | undefined): void {
  if (!element) return;
  tabStop.value = element;
  syncTabStop();
  element.focus({ preventScroll: false });
}

const focusFirst = () => focusEntry(entries()[0]);
const focusLast = () => focusEntry(entries().at(-1));

watch(
  () => props.items,
  () => void nextTick(syncTabStop),
  { flush: "post" },
);
watch(root, () => void nextTick(syncTabStop), { flush: "post" });
watch(expanded, () => void nextTick(syncTabStop), { flush: "post" });

let typed = "";
let typedAt = 0;

function typeahead(key: string, from: HTMLElement | undefined): boolean {
  if (key.length !== 1 || key === " ") return false;
  const now = Date.now();
  typed = now - typedAt > 500 ? key.toLowerCase() : typed + key.toLowerCase();
  typedAt = now;
  const all = entries();
  const start = from ? all.indexOf(from) : -1;
  const offset = typed.length === 1 ? 1 : 0;
  for (let step = 0; step < all.length; step += 1) {
    const element = all[(start + offset + step + all.length) % all.length];
    const text =
      element?.querySelector(".menu-row-label")?.textContent ?? element?.textContent ?? "";
    if (text.trim().toLowerCase().startsWith(typed)) {
      focusEntry(element);
      return true;
    }
  }
  return true;
}

// --- Activation -------------------------------------------------------------------------

type Found = { item: MenuItem; index: number; element: HTMLElement; group?: MenuItem };

/** The item behind a row element. */
function find(element: Element | null): Found | undefined {
  if (!(element instanceof HTMLElement) || !element.id) return undefined;
  for (const [index, item] of props.items.entries()) {
    if (rowId(item, index) === element.id) return { item, index, element };
    if (kindOf(item) === "group") {
      for (const [inner, child] of (item.items ?? []).entries()) {
        if (rowId(child, inner, `${itemKey(item, index)}-`) === element.id)
          return { item: child, index: inner, element, group: item };
      }
    }
  }
  return undefined;
}

function activate(found: Found, keyboard: boolean): void {
  const { item, index, element } = found;
  if (item.disabled) return;
  const kind = kindOf(item);
  if (kind === "group") {
    toggleGroup(item, index);
    return;
  }
  if (hasSubmenu(item)) {
    if (props.drill) emit("drill", item);
    else openSub(item, element, keyboard);
    return;
  }
  if (kind === "checkbox") {
    emit("toggle", item, !item.checked);
    return;
  }
  if (kind === "radio") {
    if (!item.checked) emit("toggle", item, true);
    return;
  }
  emit("select", item);
}

function onRowActivate(event: MouseEvent): void {
  const found = find(event.currentTarget as Element);
  if (!found) return;
  if (found.item.disabled) {
    event.preventDefault();
    return;
  }
  // Keyboard Enter on a link fires a click too (detail 0).
  activate(found, event.detail === 0);
}

function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement;
  const all = entries();
  const current = all.find((element) => element === target || element.contains(target));
  const onRow = target.hasAttribute("data-menu-entry");
  const inField = target.matches("input, textarea, select");
  switch (event.key) {
    case "ArrowDown":
    case "ArrowUp": {
      if (target.matches("textarea")) return;
      event.preventDefault();
      const from = current ? all.indexOf(current) : -1;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next =
        from < 0 ? (step > 0 ? 0 : all.length - 1) : (from + step + all.length) % all.length;
      focusEntry(all.at(next));
      return;
    }
    case "Home":
    case "End":
      if (inField) return;
      event.preventDefault();
      if (event.key === "Home") focusFirst();
      else focusLast();
      return;
    case "ArrowRight": {
      if (inField) return;
      const found = onRow ? find(target) : undefined;
      if (found && hasSubmenu(found.item) && !found.item.disabled) {
        event.preventDefault();
        activate(found, true);
      } else if (props.level === 0) {
        event.preventDefault();
        emit("edge", "right");
      }
      return;
    }
    case "ArrowLeft":
      if (inField) return;
      event.preventDefault();
      if (props.level > 0) emit("close", "left");
      else emit("edge", "left");
      return;
    case "Enter":
    case " ": {
      if (!onRow) return;
      const found = find(target);
      if (!found) return;
      // Links follow natively on Enter (their click runs activate).
      if (event.key === "Enter" && target.matches("a")) return;
      event.preventDefault();
      activate(found, true);
      return;
    }
    case "Tab":
      if (!props.inline) emit("close", "tab");
      return;
    default:
      if (!inField && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (typeahead(event.key, current)) event.preventDefault();
      }
  }
}

function onFocusin(event: FocusEvent): void {
  const target = event.target as HTMLElement;
  const entry = entries().find((element) => element === target);
  if (entry && props.inline) {
    tabStop.value = entry;
    syncTabStop();
  }
}

// --- Submenus ------------------------------------------------------------------------------

const sub = shallowRef<{ item: MenuItem; element: HTMLElement } | null>(null);
const subPanel = ref<HTMLElement>();
const subList = ref<{ focusFirst: () => void }>();
const subAnchor = computed(() => sub.value?.element);
const subShown = computed(() => Boolean(sub.value));
const teleportTo = useLayerTarget();
const subId = `${uid}-sub`;

useFloating(subAnchor, subPanel, subShown, {
  placement: "right-start",
  offset: () => -4,
});

const subDismiss = useDismiss(subPanel, (reason) => closeSub(reason === "escape"), {
  trigger: subAnchor,
});

function openSub(item: MenuItem, element: HTMLElement, keyboard: boolean): void {
  clearTimers();
  if (sub.value?.item !== item) sub.value = { item, element };
  if (keyboard) void nextTick(() => nextTick(() => subList.value?.focusFirst()));
}

function closeSub(focusParent: boolean): void {
  clearTimers();
  const element = sub.value?.element;
  sub.value = null;
  if (focusParent) focusEntry(element);
}

watch(subShown, async (shown) => {
  if (!shown) {
    subDismiss.deactivate();
    return;
  }
  await nextTick();
  subDismiss.activate();
});

let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

function clearTimers(): void {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  openTimer = undefined;
  closeTimer = undefined;
}

function onRowHover(event: PointerEvent): void {
  if (event.pointerType !== "mouse") return;
  const found = find(event.currentTarget as Element);
  if (!found) return;
  found.element.focus({ preventScroll: true });
  if (props.inline) {
    tabStop.value = found.element;
    syncTabStop();
  }
  if (props.drill) return;
  clearTimeout(openTimer);
  if (hasSubmenu(found.item) && !found.item.disabled) {
    if (sub.value?.item === found.item) {
      clearTimeout(closeTimer);
      return;
    }
    openTimer = setTimeout(
      () => openSub(found.item, found.element, false),
      tokenMs("--delay-menu-open", 200),
    );
  }
  if (sub.value && sub.value.item !== found.item && !closeTimer) {
    closeTimer = setTimeout(
      () => {
        closeTimer = undefined;
        if (sub.value && sub.value.item !== found.item) sub.value = null;
      },
      tokenMs("--delay-menu-close", 300),
    );
  }
}

function onSubEnter(): void {
  clearTimeout(closeTimer);
  closeTimer = undefined;
  clearTimeout(openTimer);
}

function onSubClose(reason: "left" | "escape" | "tab"): void {
  if (reason === "tab") {
    sub.value = null;
    emit("close", "tab");
  } else closeSub(true);
}

onBeforeUnmount(clearTimers);

defineExpose({ focusFirst, focusLast, root, entries });
</script>

<template>
  <ul
    :id="uid"
    ref="root"
    class="menu-list"
    role="menu"
    :aria-label="props.labelledby ? undefined : props.label"
    :aria-labelledby="props.labelledby"
    :tabindex="props.inline ? undefined : -1"
    @keydown="onKeydown"
    @focusin="onFocusin"
  >
    <template v-for="(item, index) in props.items" :key="itemKey(item, index)">
      <li v-if="kindOf(item) === 'separator'" role="separator" class="menu-separator" />
      <template v-else-if="kindOf(item) === 'group'">
        <MenuRow
          v-if="item.expandable"
          :id="rowId(item, index)"
          :item="item"
          :expanded="isOpen(item, index)"
          :controls="`${rowId(item, index)}-rows`"
          @activate="onRowActivate"
          @hover="onRowHover"
        />
        <li v-else :id="`${rowId(item, index)}-heading`" role="presentation" class="menu-heading">
          {{ item.label }}
        </li>
        <li role="none" class="menu-group-item" :hidden="!isOpen(item, index) || undefined">
          <ul
            :id="`${rowId(item, index)}-rows`"
            role="group"
            class="menu-group"
            :aria-label="item.label"
            :data-expandable="item.expandable || undefined"
          >
            <template v-for="(child, inner) in item.items ?? []" :key="itemKey(child, inner)">
              <li v-if="kindOf(child) === 'separator'" role="separator" class="menu-separator" />
              <li
                v-else-if="kindOf(child) === 'custom'"
                role="none"
                class="menu-custom"
                data-menu-custom
              >
                <slot name="item" :item="child" :close="() => emit('select', child)" />
              </li>
              <MenuRow
                v-else
                :id="rowId(child, inner, `${itemKey(item, index)}-`)"
                :item="child"
                :expanded="sub?.item === child"
                :controls="sub?.item === child ? subId : undefined"
                @activate="onRowActivate"
                @hover="onRowHover"
              />
            </template>
          </ul>
        </li>
      </template>
      <li v-else-if="kindOf(item) === 'custom'" role="none" class="menu-custom" data-menu-custom>
        <slot name="item" :item="item" :close="() => emit('select', item)" />
      </li>
      <MenuRow
        v-else
        :id="rowId(item, index)"
        :item="item"
        :expanded="sub?.item === item"
        :controls="sub?.item === item ? subId : undefined"
        @activate="onRowActivate"
        @hover="onRowHover"
      />
    </template>
  </ul>
  <Teleport v-if="!props.drill" :to="teleportTo">
    <Transition name="menu-tier">
      <div v-if="sub" ref="subPanel" class="menu-panel" data-tier @pointerenter="onSubEnter">
        <MenuList
          :id="subId"
          ref="subList"
          :items="sub.item.items ?? []"
          :label="sub.item.label"
          :level="props.level + 1"
          :multiple-expand="props.multipleExpand"
          @select="(item: MenuItem) => emit('select', item)"
          @toggle="(item: MenuItem, checked: boolean) => emit('toggle', item, checked)"
          @close="onSubClose"
        >
          <template #item="scope"><slot name="item" v-bind="scope" /></template>
        </MenuList>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./Menu.scss"></style>
