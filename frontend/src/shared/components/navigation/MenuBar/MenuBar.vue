<script setup lang="ts">
// Menu bar (07.06): application menus for tools with few sections (the 3D
// viewer): the brand, then File-style menus, then any elements on the right
// (the end slot: search, the primary action before the account). 40 high
// (48 on phones), triggers 12 / 600 with 10 padding; a menu opens under its
// trigger with no gap. role menubar with menuitem triggers (the right-hand
// elements stay outside it): ← → move between triggers, ↓ Enter Space open,
// ← → inside an open menu switch to the neighbouring one, and once a menu
// is open pointing at another trigger opens it. Tab leaves the bar. One
// line, never wrapping: menus fold into More from the right.
//
// On phones: a menu button, the brand and up to two icons (mobile-end
// slot); the button opens a drawer ("Menu", focus on close) where each menu
// is an accordion section; search goes on top (drawer-top slot), the
// primary action at the foot (drawer-foot slot).
import { computed, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { useOverflow, usePhone, useRovingFocus } from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { Button } from "../../primitives/Button";
import Accordion from "../../layout/Accordion/Accordion.vue";
import AccordionItem from "../../layout/AccordionItem/AccordionItem.vue";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";
import NavDrawer from "../NavDrawer/NavDrawer.vue";

import type { MenuBarMenu, MenuBarProps } from "./MenuBar.types";

const props = withDefaults(defineProps<MenuBarProps>(), { dark: false });

const emit = defineEmits<{ select: [item: MenuItem, menu: MenuBarMenu] }>();

defineSlots<{
  brand?: () => unknown;
  end?: () => unknown;
  "mobile-end"?: () => unknown;
  "drawer-top"?: () => unknown;
  "drawer-foot"?: () => unknown;
}>();

const { t } = useI18n();
const phone = usePhone();
const bar = ref<HTMLElement>();
const triggers = ref<HTMLElement>();

const open = ref<number | null>(null);
const focusMode = ref<"first" | "menu">("menu");

const roving = useRovingFocus(bar, { selector: "[role='menuitem']:not([data-folded])" });

const overflow = useOverflow(triggers, {
  items: () => [...(triggers.value?.querySelectorAll<HTMLElement>("[data-bar-trigger]") ?? [])],
  reserve: () => tokenPx("--space-8", 64),
});
const visible = computed(() => Math.min(overflow.visible.value, props.menus.length));
const folded = computed(() => props.menus.slice(visible.value));
const moreIndex = computed(() => (folded.value.length ? props.menus.length : -1));
const moreItems = computed<MenuItem[]>(() =>
  folded.value.map((menu) => ({
    key: menu.key ?? menu.label,
    label: menu.label,
    items: menu.items,
  })),
);

watch(
  () => props.menus,
  () => void nextTick(overflow.update),
  { deep: true },
);

/** The visible triggers' indexes, More last. */
const order = computed(() => [
  ...props.menus.slice(0, visible.value).map((_, index) => index),
  ...(moreIndex.value >= 0 ? [moreIndex.value] : []),
]);

function setOpen(index: number, value: boolean): void {
  if (value) open.value = index;
  else if (open.value === index) open.value = null;
}

function step(direction: "left" | "right"): void {
  if (open.value === null) return;
  const at = order.value.indexOf(open.value);
  const next = order.value.at((at + (direction === "right" ? 1 : -1)) % order.value.length);
  if (next === undefined) return;
  focusMode.value = "first";
  open.value = next;
  const element = bar.value?.querySelector<HTMLElement>(`[data-bar-index="${next}"]`);
  if (element) roving.sync(element);
}

function onTriggerEnter(index: number): void {
  if (open.value === null || open.value === index) return;
  focusMode.value = "menu";
  open.value = index;
}

function onSelect(item: MenuItem, menu: MenuBarMenu): void {
  emit("select", item, menu);
}

function onMoreSelect(item: MenuItem): void {
  const menu = folded.value.find((entry) =>
    entry.items.some((child) => child === item || child.key === item.key),
  );
  emit("select", item, menu ?? { label: "", items: [] });
}

// --- Phones -------------------------------------------------------------------------

const drawer = ref(false);
const section = ref<string | null>(null);

function onDrawerSelect(item: MenuItem, menu: MenuBarMenu): void {
  onSelect(item, menu);
  drawer.value = false;
}
</script>

<template>
  <header class="menu-bar" :data-dark="props.dark || undefined" :data-phone="phone || undefined">
    <template v-if="phone">
      <Button
        :label="t('common.menuBar.open')"
        icon="menu"
        icon-only
        fill="text"
        aria-haspopup="dialog"
        :aria-expanded="drawer"
        @click="drawer = true"
      />
      <div class="menu-bar-brand"><slot name="brand" /></div>
      <div class="menu-bar-end"><slot name="mobile-end" /></div>
      <NavDrawer v-model:open="drawer" :label="t('common.menuBar.drawer')">
        <template #header><slot name="brand" /></template>
        <div v-if="$slots['drawer-top']" class="menu-bar-drawer-top">
          <slot name="drawer-top" />
        </div>
        <Accordion v-model="section" :multiple="false" variant="subtle">
          <AccordionItem
            v-for="menu in props.menus"
            :key="menu.key ?? menu.label"
            :value="menu.key ?? menu.label"
            :title="menu.label"
          >
            <div class="menu-bar-drawer-menu">
              <Menu
                inline
                no-sheet
                :items="menu.items"
                :label="menu.label"
                @select="(item: MenuItem) => onDrawerSelect(item, menu)"
              />
            </div>
          </AccordionItem>
        </Accordion>
        <template v-if="$slots['drawer-foot']" #footer><slot name="drawer-foot" /></template>
      </NavDrawer>
    </template>

    <template v-else>
      <div v-if="$slots.brand" class="menu-bar-brand"><slot name="brand" /></div>
      <div
        ref="bar"
        class="menu-bar-menus"
        role="menubar"
        :aria-label="props.label"
        @keydown="
          (event: KeyboardEvent) =>
            (event.key === 'ArrowLeft' ||
              event.key === 'ArrowRight' ||
              event.key === 'Home' ||
              event.key === 'End') &&
            open === null &&
            roving.onKeydown(event)
        "
        @focusin="roving.onFocusin"
      >
        <div ref="triggers" class="menu-bar-triggers">
          <Menu
            v-for="(menu, index) in props.menus"
            :key="menu.key ?? menu.label"
            :open="open === index"
            :focus="focusMode"
            :items="menu.items"
            :label="menu.label"
            @update:open="(value: boolean) => setOpen(index, value)"
            @edge="step"
            @select="(item: MenuItem) => onSelect(item, menu)"
          >
            <template #trigger="{ props: trigger }">
              <button
                v-bind="trigger"
                type="button"
                class="menu-bar-trigger"
                role="menuitem"
                data-bar-trigger
                :data-bar-index="index"
                :data-folded="index >= visible || undefined"
                :aria-hidden="index >= visible || undefined"
                @pointerenter="onTriggerEnter(index)"
                @focus="open !== null && open !== index && (focusMode = 'menu')"
              >
                {{ menu.label }}
              </button>
            </template>
          </Menu>
        </div>
        <Menu
          v-if="folded.length"
          :open="open === moreIndex"
          :focus="focusMode"
          :items="moreItems"
          :label="t('common.menu.more')"
          placement="bottom-end"
          @update:open="(value: boolean) => setOpen(moreIndex, value)"
          @edge="step"
          @select="onMoreSelect"
        >
          <template #trigger="{ props: trigger }">
            <button
              v-bind="trigger"
              type="button"
              class="menu-bar-trigger"
              role="menuitem"
              :data-bar-index="moreIndex"
              @pointerenter="onTriggerEnter(moreIndex)"
            >
              {{ t("common.menu.more") }}
            </button>
          </template>
        </Menu>
      </div>
      <div v-if="$slots.end" class="menu-bar-end"><slot name="end" /></div>
    </template>
  </header>
</template>

<style scoped lang="scss" src="./MenuBar.scss"></style>
