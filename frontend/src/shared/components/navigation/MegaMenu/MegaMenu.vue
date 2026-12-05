<script setup lang="ts">
// Mega menu (07.04): a whole section at once — groups of links side by
// side — for sections with more than about ten destinations. A disclosure:
// each trigger is a button with aria-expanded (not role menu); links are in
// lists; Tab goes through them, Escape closes and returns to the trigger, a
// press outside closes. One panel at a time; moving to another trigger
// swaps it without closing (content cross-fades 120). Opens on click; hover
// opening is optional (150 in, 300 out, never on touch). Horizontal panels
// open under the bar across the page (or content width under the trigger),
// 14 padding, 2–4 columns 14 apart, column heads 10 / 700 caps, links
// 6 · 8 padding with an optional icon and line, an optional featured last
// column. The page never dims. Vertical: a category list (34 rows, 150
// wide); hover or → opens the panel to the right (3 columns, 12 padding)
// and the category stays highlighted.
//
// On phones a menu button opens the drawer: the sections as an accordion
// (one open at a time) or as drill-down levels with a back row; column heads
// become group labels and featured content is dropped.
import { computed, getCurrentInstance, nextTick, onScopeDispose, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";

import { useDismiss, useFloating, useHoverPointer, usePhone } from "@shared/composables";
import { tokenMs } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import Accordion from "../../layout/Accordion/Accordion.vue";
import AccordionItem from "../../layout/AccordionItem/AccordionItem.vue";
import NavDrawer from "../NavDrawer/NavDrawer.vue";

import type { MegaMenuLink, MegaMenuProps, MegaMenuSection } from "./MegaMenu.types";

const props = withDefaults(defineProps<MegaMenuProps>(), {
  orientation: "horizontal",
  width: "full",
  mobile: "accordion",
  hover: false,
});

defineSlots<{
  /** A featured area beside the columns (desktop only). */
  featured?: (scope: { section: MegaMenuSection }) => unknown;
}>();

const { t } = useI18n();
const uid = `mega-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const hover = useHoverPointer();
const root = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const open = ref<number | null>(null);
const triggerEls = ref<HTMLElement[]>([]);

const keyOf = (section: MegaMenuSection, index: number) =>
  section.key ?? `${section.label}-${index}`;
const current = computed(() => (open.value === null ? undefined : props.sections.at(open.value)));
const anchor = computed(() =>
  open.value === null ? null : (triggerEls.value.at(open.value) ?? null),
);

// Content width floats under its trigger; the panel is part of the nav, so
// Escape and outside presses are measured against the whole bar.
const floatingOpen = computed(
  () =>
    open.value !== null &&
    props.orientation === "horizontal" &&
    props.width === "content" &&
    !phone.value,
);
useFloating(anchor, panel, floatingOpen, { placement: "bottom-start" });

const dismiss = useDismiss(root, (reason) => {
  const trigger = anchor.value;
  open.value = null;
  if (reason === "escape") trigger?.focus();
});
watch(open, (value) => {
  if (value === null) dismiss.deactivate();
  else void nextTick(() => dismiss.activate());
});

function toggle(index: number): void {
  open.value = open.value === index ? null : index;
}

let hoverTimer: ReturnType<typeof setTimeout> | undefined;

// Moving to another trigger while one is open swaps at once; hover opening
// (optional, vertical lists always) waits 150 and closes 300 after leaving.
function onTriggerEnter(index: number): void {
  if (!hover.value) return;
  clearTimeout(hoverTimer);
  if (open.value !== null) open.value = index;
  else if (props.hover || props.orientation === "vertical")
    hoverTimer = setTimeout(() => (open.value = index), tokenMs("--delay-mega-open", 150));
}

function onLeave(): void {
  clearTimeout(hoverTimer);
  if (!hover.value || (!props.hover && props.orientation !== "vertical")) return;
  hoverTimer = setTimeout(() => (open.value = null), tokenMs("--delay-menu-close", 300));
}

function onEnterRoot(): void {
  clearTimeout(hoverTimer);
}

onScopeDispose(() => clearTimeout(hoverTimer));

function onTriggerKeydown(event: KeyboardEvent, index: number): void {
  if (props.orientation === "vertical" && event.key === "ArrowRight") {
    event.preventDefault();
    open.value = index;
    void nextTick(() => panel.value?.querySelector<HTMLElement>("a")?.focus());
  } else if (
    event.key === "ArrowDown" &&
    props.orientation === "horizontal" &&
    open.value === index
  ) {
    event.preventDefault();
    panel.value?.querySelector<HTMLElement>("a")?.focus();
  }
}

function onPanelKeydown(event: KeyboardEvent): void {
  if (props.orientation === "vertical" && event.key === "ArrowLeft") {
    event.preventDefault();
    anchor.value?.focus();
  }
}

function linkOf(link: MegaMenuLink) {
  if (link.to) return { is: RouterLink, attrs: { to: link.to } };
  return { is: "a", attrs: { href: link.href } };
}

// --- Phones -------------------------------------------------------------------------

const drawer = ref(false);
const section = ref<string | null>(null);
const drilled = ref<MegaMenuSection | null>(null);

function setRef(element: unknown, index: number): void {
  if (element instanceof HTMLElement) triggerEls.value.splice(index, 1, element);
}

// A reopened drawer starts at the top level.
watch(drawer, (value) => {
  if (!value) drilled.value = null;
});
</script>

<template>
  <!-- Phones: a menu button and the drawer. -->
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
    <NavDrawer v-model:open="drawer" :label="props.label" initial-focus="first">
      <Accordion
        v-if="props.mobile === 'accordion'"
        v-model="section"
        :multiple="false"
        variant="subtle"
      >
        <AccordionItem
          v-for="(item, index) in props.sections"
          :key="keyOf(item, index)"
          :value="keyOf(item, index)"
          :title="item.label"
          :icon="item.icon"
        >
          <nav class="mega-mobile" :aria-label="item.label">
            <template v-for="column in item.columns" :key="column.heading">
              <p class="mega-heading">{{ column.heading }}</p>
              <ul class="mega-links">
                <li v-for="link in column.links" :key="link.label">
                  <component
                    :is="linkOf(link).is"
                    v-bind="linkOf(link).attrs"
                    class="mega-link"
                    @click="drawer = false"
                  >
                    {{ link.label }}
                  </component>
                </li>
              </ul>
            </template>
          </nav>
        </AccordionItem>
      </Accordion>
      <template v-else>
        <ul v-if="!drilled" class="mega-drill">
          <li v-for="(item, index) in props.sections" :key="keyOf(item, index)">
            <button type="button" class="mega-drill-row" @click="drilled = item">
              <Icon v-if="item.icon" :name="item.icon" size="l" />
              <span>{{ item.label }}</span>
              <Icon name="chevron_right" size="l" />
            </button>
          </li>
        </ul>
        <nav v-else class="mega-mobile" :aria-label="drilled.label">
          <button type="button" class="mega-drill-row" data-back @click="drilled = null">
            <Icon name="arrow_back" size="l" />
            <span>{{ t("common.menu.back", { label: props.label }) }}</span>
          </button>
          <template v-for="column in drilled.columns" :key="column.heading">
            <p class="mega-heading">{{ column.heading }}</p>
            <ul class="mega-links">
              <li v-for="link in column.links" :key="link.label">
                <component
                  :is="linkOf(link).is"
                  v-bind="linkOf(link).attrs"
                  class="mega-link"
                  @click="drawer = false"
                >
                  {{ link.label }}
                </component>
              </li>
            </ul>
          </template>
        </nav>
      </template>
    </NavDrawer>
  </template>

  <nav
    v-else
    ref="root"
    class="mega"
    :aria-label="props.label"
    :data-orientation="props.orientation"
    :data-width="props.width"
    @pointerleave="onLeave"
    @pointerenter="onEnterRoot"
  >
    <ul class="mega-triggers">
      <li v-for="(item, index) in props.sections" :key="keyOf(item, index)">
        <button
          :ref="(element) => setRef(element, index)"
          type="button"
          class="mega-trigger"
          :aria-expanded="open === index"
          :aria-controls="`${uid}-panel`"
          @click="toggle(index)"
          @keydown="onTriggerKeydown($event, index)"
          @pointerenter="onTriggerEnter(index)"
        >
          <Icon v-if="item.icon && props.orientation === 'vertical'" :name="item.icon" size="m" />
          <span>{{ item.label }}</span>
          <Icon
            class="mega-chevron"
            :name="props.orientation === 'vertical' ? 'chevron_right' : 'expand_more'"
            size="m"
          />
        </button>
      </li>
    </ul>
    <Transition name="mega-panel">
      <div
        v-if="current"
        :id="`${uid}-panel`"
        ref="panel"
        class="mega-panel"
        @keydown="onPanelKeydown"
      >
        <Transition name="mega-swap" mode="out-in">
          <div :key="open ?? -1" class="mega-content">
            <div class="mega-columns">
              <section
                v-for="column in current.columns"
                :key="column.heading"
                class="mega-column"
                :aria-label="column.heading"
              >
                <p class="mega-heading" aria-hidden="true">{{ column.heading }}</p>
                <ul class="mega-links">
                  <li v-for="link in column.links" :key="link.label">
                    <component
                      :is="linkOf(link).is"
                      v-bind="linkOf(link).attrs"
                      class="mega-link"
                      @click="open = null"
                    >
                      <Icon v-if="link.icon" :name="link.icon" size="m" />
                      <span class="mega-link-text">
                        <span>{{ link.label }}</span>
                        <span v-if="link.description" class="mega-link-description">{{
                          link.description
                        }}</span>
                      </span>
                    </component>
                  </li>
                </ul>
              </section>
            </div>
            <aside v-if="$slots.featured" class="mega-featured">
              <slot name="featured" :section="current" />
            </aside>
          </div>
        </Transition>
      </div>
    </Transition>
  </nav>
</template>

<style scoped lang="scss" src="./MegaMenu.scss"></style>
