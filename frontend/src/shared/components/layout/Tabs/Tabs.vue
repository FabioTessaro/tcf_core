<script setup lang="ts">
// Tabs (06.09): switch between views of the same object without leaving
// the page. One row of short labels (13 / 600), an optional icon and count;
// a 2 px accent indicator with a slash end slides between tabs (200) on a
// 1 px base rule. Contained tabs are for open documents the user can close
// (× or Delete), never for navigation. ← → move and activate, Home End jump,
// Tab goes into the panel (tablist, tab, tabpanel; aria-selected and
// aria-controls). Panels cross-fade (120).
//
// When tabs don't fit the row scrolls with arrows (buttons out of the tab
// order; the wheel scrolls it sideways), or the last tabs fold into More (at
// most 8); never both. The active tab stays visible: it scrolls into view,
// or moves out of More into the row. Vertical tabs (140–220 wide, 36 high,
// the 2 px accent edge) are for settings pages; on phones they become a
// list that opens each section, with a back row. On phones the row scrolls
// edge to edge with the active tab centred, 2–3 tabs share the width, and
// swiping the panel changes tab.
import { computed, getCurrentInstance, nextTick, onMounted, ref, watch } from "vue";

import {
  useOverflow,
  usePhone,
  useReducedMotion,
  useRovingFocus,
  useScrollEdges,
  useTexts,
} from "@shared/composables";
import { formatNumber, tokenPx } from "@shared/utils";

import { Icon } from "../../primitives/Icon";
import Menu from "../../overlays/Menu/Menu.vue";
import type { MenuItem } from "../../overlays/Menu/Menu.types";

import type { TabItem, TabsProps, TabValue } from "./Tabs.types";

const props = withDefaults(defineProps<TabsProps>(), {
  modelValue: undefined,
  variant: "line",
  orientation: "horizontal",
  overflow: "scroll",
  lazy: true,
  swipe: true,
});

const emit = defineEmits<{
  "update:modelValue": [value: TabValue];
  close: [value: TabValue];
}>();

const slots = defineSlots<
  Record<string, (scope: { tab: TabItem }) => unknown> & {
    panel?: (scope: { tab: TabItem }) => unknown;
  }
>();

const { t, locale } = useTexts(() => props.texts);
const number = (value: number) => formatNumber(value, locale.value);
const uid = `tabs-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const reduced = useReducedMotion();

const list = ref<HTMLElement>();
const scroller = ref<HTMLElement>();
const indicator = ref<{ left: number; top: number; width: number; height: number } | null>(null);

// --- Active tab ---------------------------------------------------------------------

const local = ref<TabValue | undefined>(
  props.modelValue ?? props.tabs.find((tab) => !tab.disabled)?.value,
);
watch(
  () => props.modelValue,
  (value) => {
    if (value !== undefined) local.value = value;
  },
);
const active = computed(() => local.value);
const visited = ref(new Set<TabValue>(local.value === undefined ? [] : [local.value]));

function select(value: TabValue): void {
  const tab = props.tabs.find((item) => item.value === value);
  if (!tab || tab.disabled) return;
  local.value = value;
  visited.value = new Set([...visited.value, value]);
  emit("update:modelValue", value);
}

const tabId = (tab: TabItem) => `${uid}-tab-${String(tab.value)}`;
const panelId = (tab: TabItem) => `${uid}-panel-${String(tab.value)}`;

// --- Layout -------------------------------------------------------------------------

const vertical = computed(() => props.orientation === "vertical");
const asList = computed(() => vertical.value && phone.value);
const equal = computed(() => phone.value && !vertical.value && props.tabs.length <= 3);
const useMore = computed(() => props.overflow === "more" && !phone.value && !vertical.value);

const bar = ref<HTMLElement>();
const overflow = useOverflow(bar, {
  items: () => [...(list.value?.querySelectorAll<HTMLElement>("[role='tab']") ?? [])],
  reserve: () => tokenPx("--space-8", 64) + tokenPx("--space-4", 16),
});

/**
 * Folded tabs (More): the last ones that don't fit; an active tab that would
 * fold takes the place of the last one that fits. Folded tabs stay rendered,
 * hidden and out of flow, so the row can measure them again.
 */
const folded = computed<TabItem[]>(() => {
  if (!useMore.value) return [];
  const visible = Math.max(1, Math.min(overflow.visible.value, props.tabs.length));
  if (visible >= props.tabs.length) return [];
  const kept = props.tabs.slice(0, visible);
  const current = props.tabs.find((tab) => tab.value === active.value);
  if (current && !kept.includes(current)) kept[kept.length - 1] = current;
  return props.tabs.filter((tab) => !kept.includes(tab));
});
const isFolded = (tab: TabItem) => folded.value.includes(tab);
const moreItems = computed<MenuItem[]>(() =>
  folded.value.slice(0, 8).map((tab) => ({
    key: String(tab.value),
    label: tab.label,
    icon: tab.icon,
    badge: tab.count,
    disabled: tab.disabled,
  })),
);

function onMore(item: MenuItem): void {
  const tab = folded.value.find((entry) => String(entry.value) === item.key);
  if (!tab) return;
  select(tab.value);
  void nextTick(() => document.getElementById(tabId(tab))?.focus());
}

const edges = useScrollEdges(scroller, () => (vertical.value ? "vertical" : "horizontal"));
const showArrows = computed(
  () => props.overflow === "scroll" && !vertical.value && !phone.value && edges.overflows.value,
);

// --- Indicator and scrolling into view ---------------------------------------------------

function place(): void {
  const element = list.value?.querySelector<HTMLElement>("[role='tab'][aria-selected='true']");
  indicator.value = element
    ? {
        left: element.offsetLeft,
        top: element.offsetTop,
        width: element.offsetWidth,
        height: element.offsetHeight,
      }
    : null;
  if (!element || !scroller.value) return;
  element.scrollIntoView?.({
    block: "nearest",
    inline: phone.value ? "center" : "nearest",
    behavior: reduced.value ? "auto" : "smooth",
  });
}

watch([active, folded, () => props.tabs.length], () => void nextTick(place), { flush: "post" });
onMounted(() => {
  place();
  if (typeof ResizeObserver !== "undefined" && list.value)
    new ResizeObserver(place).observe(list.value);
});

// Mouse wheel scrolls the row sideways.
function onWheel(event: WheelEvent): void {
  const node = scroller.value;
  if (
    !node ||
    vertical.value ||
    !edges.overflows.value ||
    Math.abs(event.deltaX) > Math.abs(event.deltaY)
  )
    return;
  node.scrollLeft += event.deltaY;
  event.preventDefault();
}

// --- Keyboard -------------------------------------------------------------------------------

const roving = useRovingFocus(list, {
  selector: "[role='tab']:not([data-folded])",
  orientation: () => (vertical.value ? "vertical" : "horizontal"),
  onMove: (item) => {
    const tab = props.tabs.find((entry) => tabId(entry) === item.id);
    if (tab) select(tab.value);
  },
});

watch(
  active,
  () =>
    void nextTick(() => {
      const element = list.value?.querySelector<HTMLElement>("[role='tab'][aria-selected='true']");
      if (element) roving.sync(element);
    }),
  { flush: "post" },
);

function onKeydown(event: KeyboardEvent, tab: TabItem): void {
  if (event.key === "Delete" && tab.closable) {
    event.preventDefault();
    close(tab);
    return;
  }
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    select(tab.value);
    return;
  }
  roving.onKeydown(event);
}

function close(tab: TabItem): void {
  const index = props.tabs.indexOf(tab);
  if (tab.value === active.value) {
    const next = props.tabs[index + 1] ?? props.tabs[index - 1];
    if (next) select(next.value);
    void nextTick(() => {
      const element = next ? document.getElementById(tabId(next)) : null;
      element?.focus();
    });
  }
  emit("close", tab.value);
}

// --- Phones: swipe and the vertical list --------------------------------------------------

let swipeStart: { x: number; y: number } | undefined;

function onPanelPointerdown(event: PointerEvent): void {
  if (!props.swipe || !phone.value || event.pointerType === "mouse" || vertical.value) return;
  swipeStart = { x: event.clientX, y: event.clientY };
}

function onPanelPointerup(event: PointerEvent): void {
  if (!swipeStart) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(dx) < tokenPx("--space-7", 48) || Math.abs(dx) < Math.abs(dy) * 2) return;
  const enabled = props.tabs.filter((tab) => !tab.disabled);
  const index = enabled.findIndex((tab) => tab.value === active.value);
  const next = enabled[index + (dx < 0 ? 1 : -1)];
  if (next) select(next.value);
}

const listOpen = ref(false);

function openSection(tab: TabItem): void {
  select(tab.value);
  listOpen.value = true;
}

const activeTab = computed(() => props.tabs.find((tab) => tab.value === active.value));
const panelSlot = (tab: TabItem) => slots[String(tab.value)] ?? slots.panel;
</script>

<template>
  <div
    class="tabs"
    :data-variant="props.variant"
    :data-orientation="props.orientation"
    :data-equal="equal || undefined"
  >
    <!-- Phones, vertical: a list of sections, each opening its panel. -->
    <template v-if="asList">
      <ul v-if="!listOpen" class="tabs-list" :aria-label="props.label">
        <li v-for="tab in props.tabs" :key="tab.value">
          <button
            type="button"
            class="tabs-list-item"
            :disabled="tab.disabled || undefined"
            @click="openSection(tab)"
          >
            <Icon v-if="tab.icon" :name="tab.icon" size="l" />
            <span class="tabs-label">{{ tab.label }}</span>
            <span v-if="tab.count !== undefined" class="tabs-count">{{ number(tab.count) }}</span>
            <Icon class="tabs-list-chevron" name="chevron_right" size="l" />
          </button>
        </li>
      </ul>
      <section v-else-if="activeTab" class="tabs-section" :aria-label="activeTab.label">
        <button type="button" class="tabs-back" @click="listOpen = false">
          <Icon name="arrow_back" size="l" />
          <span>{{ t("common.tabs.back", { label: props.label }) }}</span>
        </button>
        <component :is="panelSlot(activeTab)" :tab="activeTab" />
      </section>
    </template>

    <template v-else>
      <div ref="bar" class="tabs-bar">
        <button
          v-if="showArrows && !edges.atStart.value"
          type="button"
          class="tabs-arrow"
          data-edge="start"
          tabindex="-1"
          :aria-label="t('common.scroll.back')"
          @click="edges.page(-1)"
        >
          <Icon name="chevron_left" size="m" />
        </button>
        <div ref="scroller" class="tabs-scroller" @wheel="onWheel">
          <div
            ref="list"
            class="tabs-tablist"
            role="tablist"
            :aria-label="props.label"
            :aria-orientation="vertical ? 'vertical' : undefined"
            @focusin="roving.onFocusin"
          >
            <div
              v-for="tab in props.tabs"
              :id="tabId(tab)"
              :key="tab.value"
              class="tabs-tab"
              role="tab"
              :data-folded="isFolded(tab) || undefined"
              :tabindex="tab.value === active ? 0 : -1"
              :aria-selected="tab.value === active"
              :aria-controls="panelId(tab)"
              :aria-disabled="tab.disabled || undefined"
              :aria-keyshortcuts="tab.closable ? 'Delete' : undefined"
              @click="select(tab.value)"
              @keydown="onKeydown($event, tab)"
            >
              <Icon
                v-if="tab.icon"
                class="tabs-icon"
                :name="tab.icon"
                size="m"
                :filled="tab.value === active"
              />
              <span class="tabs-label">{{ tab.label }}</span>
              <span v-if="tab.count !== undefined" class="tabs-count">{{ number(tab.count) }}</span>
              <span
                v-if="tab.closable"
                class="tabs-close"
                aria-hidden="true"
                :title="t('common.tabs.close', { label: tab.label })"
                @click.stop="close(tab)"
              >
                <Icon name="close" size="s" />
              </span>
            </div>
            <span
              v-if="indicator"
              class="tabs-indicator"
              aria-hidden="true"
              :style="
                vertical
                  ? { top: `${indicator.top}px`, height: `${indicator.height}px` }
                  : { left: `${indicator.left}px`, width: `${indicator.width}px` }
              "
            />
          </div>
        </div>
        <button
          v-if="showArrows && !edges.atEnd.value"
          type="button"
          class="tabs-arrow"
          data-edge="end"
          tabindex="-1"
          :aria-label="t('common.scroll.forward')"
          @click="edges.page(1)"
        >
          <Icon name="chevron_right" size="m" />
        </button>
        <Menu
          v-if="folded.length"
          :items="moreItems"
          :label="t('common.tabs.more', { label: props.label })"
          placement="bottom-end"
          @select="onMore"
        >
          <template #trigger="{ props: trigger }">
            <button v-bind="trigger" type="button" class="tabs-tab tabs-more">
              <span class="tabs-label">{{ t("common.menu.more") }}</span>
              <Icon name="expand_more" size="m" />
            </button>
          </template>
        </Menu>
      </div>
      <div class="tabs-panels" @pointerdown="onPanelPointerdown" @pointerup="onPanelPointerup">
        <template v-for="tab in props.tabs" :key="tab.value">
          <div
            v-if="!props.lazy || visited.has(tab.value) || tab.value === active"
            v-show="tab.value === active"
            :id="panelId(tab)"
            class="tabs-panel"
            role="tabpanel"
            :aria-labelledby="tabId(tab)"
            tabindex="0"
          >
            <component :is="panelSlot(tab)" :tab="tab" />
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss" src="./Tabs.scss"></style>
