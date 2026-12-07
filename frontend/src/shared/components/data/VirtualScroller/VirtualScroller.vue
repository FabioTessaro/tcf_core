<script setup lang="ts" generic="T">
// Virtual scroller (10.10): draws only the items on screen plus a buffer
// (10 each side, 5 on phones), so lists of tens of thousands stay smooth;
// used inside the tree and the tables. Items have one fixed
// height; the total height is reserved so the scrollbar is honest, and
// scrolling is native. Under 200 items everything is drawn. A grid draws
// whole rows of cards. Lazy loading asks for chunks (200, 100 on phones) as
// the end comes near; items not loaded yet are skeleton placeholders that
// fade to the item in 80. While scrolling fast a label says where you are
// (the "thumb tooltip": native scrollbars do not report a thumb drag).
// Every item has aria-setsize and aria-posinset; the focused item is never
// recycled while it has focus.
import { useVirtualizer, defaultRangeExtractor, type Range } from "@tanstack/vue-virtual";
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { usePhone, useScrollable } from "@shared/composables";
import { formatNumber, tokenPx } from "@shared/utils";

import { SkeletonShape } from "../../feedback/SkeletonShape";

import type { VirtualRange, VirtualScrollerProps } from "./VirtualScroller.types";

const props = withDefaults(defineProps<VirtualScrollerProps<T>>(), {
  total: undefined,
  columns: 1,
  gap: 0,
  buffer: undefined,
  threshold: 200,
  chunk: undefined,
  height: undefined,
  role: "list",
  itemRole: "listitem",
  ariaLabel: undefined,
  itemKey: undefined,
});

const emit = defineEmits<{
  /** Lazy loading: load the items of RANGE (a chunk not loaded yet). */
  load: [range: VirtualRange];
  /** The drawn range changed. */
  range: [range: VirtualRange];
}>();

defineSlots<{
  default?(props: { item: T; index: number; setsize: number; posinset: number }): unknown;
  placeholder?(props: { index: number }): unknown;
}>();

const { t, locale } = useI18n();
const phone = usePhone();
const scroller = ref<HTMLElement>();
const { scrollable } = useScrollable(scroller);

const total = computed(() => props.total ?? props.items.length);
const columns = computed(() => Math.max(1, props.columns));
const rowCount = computed(() => Math.ceil(total.value / columns.value));
const virtual = computed(() => total.value >= props.threshold);
const size = computed(() =>
  typeof props.itemSize === "number" ? props.itemSize : tokenPx(props.itemSize, 36),
);
const buffer = computed(() => props.buffer ?? (phone.value ? 5 : 10));
const chunk = computed(() => props.chunk ?? (phone.value ? 100 : 200));

/** The row of the focused item: kept drawn while it has focus. */
const focusedRow = ref(-1);

const virtualizer = useVirtualizer(
  computed(() => ({
    count: virtual.value ? rowCount.value : 0,
    getScrollElement: () => scroller.value ?? null,
    estimateSize: () => size.value + props.gap,
    overscan: Math.ceil(buffer.value / columns.value),
    initialRect: { width: 0, height: size.value * 20 },
    rangeExtractor: (range: Range) => {
      const rows = defaultRangeExtractor(range);
      const focused = focusedRow.value;
      if (focused >= 0 && focused < rowCount.value && !rows.includes(focused)) {
        rows.push(focused);
        rows.sort((a, b) => a - b);
      }
      return rows;
    },
  })),
);

const virtualRows = computed(() => (virtual.value ? virtualizer.value.getVirtualItems() : []));

interface Cell {
  index: number;
  item: T | undefined;
  loaded: boolean;
}

/** Indices drawn as placeholders: they fade in when their item arrives. */
const wasPlaceholder = new Set<number>();

function cellsOf(row: number): Cell[] {
  const cells: Cell[] = [];
  for (let column = 0; column < columns.value; column += 1) {
    const index = row * columns.value + column;
    if (index >= total.value) break;
    const item = props.items.at(index);
    const loaded = index < props.items.length && item !== undefined;
    if (!loaded) wasPlaceholder.add(index);
    cells.push({ index, item, loaded });
  }
  return cells;
}

const allRows = computed(() =>
  virtual.value ? [] : Array.from({ length: rowCount.value }, (_, row) => row),
);

const keyOf = (cell: Cell) => props.itemKey?.(cell.item, cell.index) ?? cell.index;

// --- Lazy loading: ask for the chunks the drawn range needs ------------------------

const requested = new Set<number>();
watch(
  () => props.items.length,
  (length, before) => {
    // Items replaced (a new query): forget what was asked for.
    if (before !== undefined && length < before) {
      requested.clear();
      wasPlaceholder.clear();
    }
  },
);

watch(
  virtualRows,
  (rows) => {
    if (!rows.length) return;
    const start = (rows[0]?.index ?? 0) * columns.value;
    const end = Math.min(total.value, ((rows.at(-1)?.index ?? 0) + 1) * columns.value);
    emit("range", { start, end });
    for (let index = start; index < end; index += 1) {
      if (index < props.items.length && props.items.at(index) !== undefined) continue;
      const first = Math.floor(index / chunk.value) * chunk.value;
      if (requested.has(first)) continue;
      requested.add(first);
      emit("load", { start: first, end: Math.min(total.value, first + chunk.value) });
    }
  },
  { immediate: true },
);

// --- Focus: the focused item stays drawn -------------------------------------------------

function onFocusin(event: FocusEvent): void {
  const element = (event.target as HTMLElement).closest<HTMLElement>("[data-virtual-index]");
  focusedRow.value = element
    ? Math.floor(Number(element.dataset.virtualIndex) / columns.value)
    : -1;
}

function onFocusout(event: FocusEvent): void {
  if (!scroller.value?.contains(event.relatedTarget as Node | null)) focusedRow.value = -1;
}

// --- Fast scrolling: where you are --------------------------------------------------

const position = ref<string>();
const positionTop = ref(0);
let lastTop = 0;
let lastTime = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function onScroll(): void {
  const element = scroller.value;
  if (!element || !virtual.value || phone.value) return;
  const now = performance.now();
  const speed = Math.abs(element.scrollTop - lastTop) / Math.max(1, now - lastTime);
  lastTop = element.scrollTop;
  lastTime = now;
  // Faster than about a screen in 200 ms.
  if (speed * 200 < element.clientHeight && !position.value) return;
  const first = Math.min(
    total.value,
    Math.floor(element.scrollTop / (size.value + props.gap)) * columns.value + 1,
  );
  position.value = t("common.virtualScroller.position", {
    index: formatNumber(first, locale.value),
    total: formatNumber(total.value, locale.value),
  });
  const ratio = element.scrollTop / Math.max(1, element.scrollHeight - element.clientHeight);
  positionTop.value = ratio * 100;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => (position.value = undefined), 600);
}

onBeforeUnmount(() => clearTimeout(hideTimer));

/** Scroll so INDEX is in view (keyboard movement in lists that own their focus). */
function scrollToIndex(index: number): void {
  const row = Math.floor(index / columns.value);
  if (virtual.value) virtualizer.value.scrollToIndex(row, { align: "auto" });
  else
    scroller.value
      ?.querySelector(`[data-virtual-index="${index}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
}

defineExpose({ scrollToIndex, element: scroller });
</script>

<template>
  <div
    class="virtual-scroller"
    :style="{
      '--virtual-item': `${size}px`,
      '--virtual-columns': columns,
      '--virtual-gap': `${props.gap}px`,
    }"
    :data-grid="columns > 1 || undefined"
  >
    <div
      ref="scroller"
      class="virtual-scroller-viewport"
      :style="{ height: props.height }"
      :tabindex="scrollable && props.itemRole === 'listitem' ? 0 : undefined"
      data-scroller
      @scroll.passive="onScroll"
      @focusin="onFocusin"
      @focusout="onFocusout"
    >
      <div
        class="virtual-scroller-body"
        :role="props.role"
        :aria-label="props.ariaLabel"
        :style="virtual ? { height: `${virtualizer.getTotalSize()}px` } : undefined"
        :data-virtual="virtual || undefined"
      >
        <template v-if="virtual">
          <div
            v-for="row in virtualRows"
            :key="row.key as number"
            class="virtual-scroller-row"
            role="none"
            :style="{ transform: `translateY(${row.start}px)` }"
          >
            <div
              v-for="cell in cellsOf(row.index)"
              :key="keyOf(cell)"
              class="virtual-scroller-item"
              :role="props.itemRole === 'none' ? undefined : props.itemRole"
              :aria-setsize="props.itemRole === 'none' ? undefined : total"
              :aria-posinset="props.itemRole === 'none' ? undefined : cell.index + 1"
              :aria-busy="cell.loaded ? undefined : 'true'"
              :data-virtual-index="cell.index"
              :data-fresh="(cell.loaded && wasPlaceholder.has(cell.index)) || undefined"
            >
              <slot
                v-if="cell.loaded"
                :item="cell.item as T"
                :index="cell.index"
                :setsize="total"
                :posinset="cell.index + 1"
              />
              <slot v-else name="placeholder" :index="cell.index">
                <span class="virtual-scroller-placeholder"><SkeletonShape width="60%" /></span>
              </slot>
            </div>
          </div>
        </template>
        <template v-else>
          <div v-for="row in allRows" :key="row" class="virtual-scroller-row" role="none">
            <div
              v-for="cell in cellsOf(row)"
              :key="keyOf(cell)"
              class="virtual-scroller-item"
              :role="props.itemRole === 'none' ? undefined : props.itemRole"
              :aria-setsize="props.itemRole === 'none' ? undefined : total"
              :aria-posinset="props.itemRole === 'none' ? undefined : cell.index + 1"
              :data-virtual-index="cell.index"
              :data-fresh="(cell.loaded && wasPlaceholder.has(cell.index)) || undefined"
            >
              <slot
                v-if="cell.loaded"
                :item="cell.item as T"
                :index="cell.index"
                :setsize="total"
                :posinset="cell.index + 1"
              />
              <slot v-else name="placeholder" :index="cell.index">
                <span class="virtual-scroller-placeholder"><SkeletonShape width="60%" /></span>
              </slot>
            </div>
          </div>
        </template>
      </div>
    </div>
    <span
      v-if="position"
      class="virtual-scroller-position"
      aria-hidden="true"
      :style="{ top: `${positionTop}%` }"
      >{{ position }}</span
    >
  </div>
</template>

<style scoped lang="scss" src="./VirtualScroller.scss"></style>
