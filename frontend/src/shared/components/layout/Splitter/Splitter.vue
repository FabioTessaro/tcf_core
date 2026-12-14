<script setup lang="ts">
// Splitter (06.07): two or more panes with a draggable gutter between them:
// list and detail, model and console. The gutter is a 1 px line (2 on hover
// and drag) in a 9 px hit area with a grip of two 10° strokes; it is a
// focusable separator with aria-valuenow (% of the first pane), min and max,
// controlling the pane before it. Each pane has a minimum (240; 96 stacked) and an
// optional maximum; dragging stops there. Dragging 48 px past the minimum
// shows a snap preview and collapses the pane to its edge on release
// (unless required); releasing earlier springs back. A collapsed pane
// leaves a 20 px button on the gutter to bring it back. Double-click
// resets the default split. ← → (↑ ↓) move 16, Shift 64; Home / End jump
// to min / max; Enter collapses or restores. The size shows in a tooltip
// while dragging. Sizes are remembered per user and page (persist).
// Splitters nest; each checks only its own panes.
//
// Phones: no splitter. The panes stack, or the first is the screen and the
// others open as a sheet from a button.
import { computed, getCurrentInstance, onMounted, ref } from "vue";

import { usePersistedState, usePhone, useTexts } from "@shared/composables";
import { tokenPx } from "@shared/utils";

import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { BottomSheet } from "../../overlays/BottomSheet";

import type { SplitterProps } from "./Splitter.types";

const props = withDefaults(defineProps<SplitterProps>(), {
  orientation: "horizontal",
  persist: undefined,
  mobile: "stack",
});

const emit = defineEmits<{
  /** Sizes in % after a drag, a key, a reset or a collapse. */
  resize: [sizes: number[]];
}>();

defineSlots<Record<string, () => unknown>>();

const { t } = useTexts(() => props.texts);
const uid = `splitter-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const root = ref<HTMLElement>();
const horizontal = computed(() => props.orientation === "horizontal");

// --- Sizes ---------------------------------------------------------------------------

function defaults(): number[] {
  const given = props.panes.reduce((sum, pane) => sum + (pane.size ?? 0), 0);
  const rest = props.panes.filter((pane) => pane.size === undefined).length;
  const share = rest ? Math.max(0, 100 - given) / rest : 0;
  return props.panes.map((pane) => pane.size ?? share);
}

const isSizes = (value: unknown): value is number[] =>
  Array.isArray(value) &&
  value.length === props.panes.length &&
  value.every((item) => typeof item === "number" && item >= 0);

const sizes = usePersistedState(
  props.persist ? `splitter:${props.persist}` : undefined,
  defaults(),
  { validate: isSizes },
);
/** Sizes before a collapse, to restore. */
const before = ref<number[] | null>(null);

const GUTTER = () => tokenPx("--space-2", 8) + 1;
const SNAP = () => tokenPx("--space-7", 48);
const STEP = () => tokenPx("--space-4", 16);

function available(): number {
  const node = root.value;
  if (!node) return 0;
  const total = horizontal.value ? node.clientWidth : node.clientHeight;
  return Math.max(0, total - GUTTER() * (props.panes.length - 1));
}

const px = (percent: number) => (percent / 100) * available();
const percent = (pixels: number) => (available() ? (pixels / available()) * 100 : 0);
/** Default minimum: 240 wide side by side, 96 tall stacked (--space-8 + --space-6). */
const minOf = (index: number) =>
  props.panes.at(index)?.min ??
  (horizontal.value ? 240 : tokenPx("--space-8", 64) + tokenPx("--space-6", 32));
const maxOf = (index: number) => props.panes.at(index)?.max ?? Number.POSITIVE_INFINITY;
const collapsible = (index: number) => !props.panes.at(index)?.required;

/** Limits of pane INDEX against its neighbour, in px. */
function limits(index: number): { min: number; max: number } {
  const pair = px((sizes.value.at(index) ?? 0) + (sizes.value.at(index + 1) ?? 0));
  const min = Math.max(minOf(index), pair - maxOf(index + 1));
  const max = Math.min(maxOf(index), pair - minOf(index + 1));
  // The two minimums do not fit in the pair (a short splitter): the limits
  // would cross and pin the gutter at one end, so the whole pair is free.
  if (min > max) return { min: 0, max: Math.max(0, pair) };
  return { min: Math.max(0, min), max: Math.max(0, max) };
}

/** Set pane INDEX to PIXELS, its neighbour taking the rest of the pair. */
function setPane(index: number, pixels: number): void {
  const pair = (sizes.value.at(index) ?? 0) + (sizes.value.at(index + 1) ?? 0);
  const share = Math.min(pair, Math.max(0, percent(pixels)));
  sizes.value = sizes.value.map((size, at) =>
    at === index ? share : at === index + 1 ? pair - share : size,
  );
}

function commit(): void {
  emit("resize", [...sizes.value]);
}

const collapsed = (index: number) => (sizes.value.at(index) ?? 0) < 0.01;
/** The restore arrow points the way the collapsed pane will open: across side by side, up or down stacked. */
const restoreIcon = (index: number) =>
  horizontal.value
    ? collapsed(index)
      ? "chevron_right"
      : "chevron_left"
    : collapsed(index)
      ? "expand_more"
      : "expand_less";

function collapse(index: number, side: 0 | 1 = 0, previous = [...sizes.value]): void {
  const target = index + side;
  if (!collapsible(target)) return;
  before.value = previous;
  setPane(
    index,
    side === 0 ? 0 : px((sizes.value.at(index) ?? 0) + (sizes.value.at(index + 1) ?? 0)),
  );
  commit();
}

function restore(): void {
  sizes.value = before.value ?? defaults();
  before.value = null;
  commit();
}

function reset(): void {
  sizes.value = defaults();
  before.value = null;
  commit();
}

// --- Dragging ------------------------------------------------------------------------

const dragging = ref<number | null>(null);
const snapping = ref(false);
const tip = ref("");

function onPointerdown(event: PointerEvent, index: number): void {
  if (event.button > 0) return;
  event.preventDefault();
  const gutter = event.currentTarget as HTMLElement;
  gutter.setPointerCapture?.(event.pointerId);
  dragging.value = index;
  const pane = root.value?.querySelector<HTMLElement>(`#${uid}-pane-${index}`);
  const start = pane?.getBoundingClientRect();
  const origin = start ? (horizontal.value ? start.left : start.top) : 0;
  const initial = [...sizes.value];

  const move = (moveEvent: PointerEvent) => {
    const position = (horizontal.value ? moveEvent.clientX : moveEvent.clientY) - origin;
    const { min, max } = limits(index);
    snapping.value = collapsible(index) && position < min - SNAP();
    setPane(index, Math.min(max, Math.max(min, position)));
    tip.value = label(index);
  };
  const up = () => {
    gutter.removeEventListener("pointermove", move);
    gutter.removeEventListener("pointerup", up);
    gutter.removeEventListener("pointercancel", up);
    if (snapping.value) collapse(index, 0, initial);
    else commit();
    snapping.value = false;
    dragging.value = null;
  };
  gutter.addEventListener("pointermove", move);
  gutter.addEventListener("pointerup", up);
  gutter.addEventListener("pointercancel", up);
}

function onKeydown(event: KeyboardEvent, index: number): void {
  const forward = horizontal.value ? "ArrowRight" : "ArrowDown";
  const backward = horizontal.value ? "ArrowLeft" : "ArrowUp";
  const step = STEP() * (event.shiftKey ? 4 : 1);
  const current = px(sizes.value.at(index) ?? 0);
  const { min, max } = limits(index);
  if (event.key === forward || event.key === backward) {
    if (collapsed(index)) restore();
    else
      setPane(
        index,
        Math.min(max, Math.max(min, current + (event.key === forward ? step : -step))),
      );
  } else if (event.key === "Home") setPane(index, min);
  else if (event.key === "End") setPane(index, max);
  else if (event.key === "Enter") {
    if (collapsed(index) || collapsed(index + 1)) restore();
    else collapse(index);
  } else return;
  event.preventDefault();
  if (event.key !== "Enter") commit();
}

function value(index: number): number {
  return Math.round(sizes.value.at(index) ?? 0);
}

function label(index: number): string {
  const pane = props.panes.at(index);
  return t("common.splitter.size", {
    label: pane?.label ?? "",
    percent: value(index),
    px: Math.round(px(sizes.value.at(index) ?? 0)),
  });
}

const valueMin = (index: number) => Math.round(percent(limits(index).min));
const valueMax = (index: number) => Math.round(percent(limits(index).max));

// Re-render the aria values once the container has a size.
const measured = ref(0);
onMounted(() => {
  measured.value = available();
  if (typeof ResizeObserver !== "undefined" && root.value)
    new ResizeObserver(() => (measured.value = available())).observe(root.value);
});

// --- Phones ---------------------------------------------------------------------------

const sheetOpen = ref(false);
const sheetPanes = computed(() => props.panes.slice(1));
</script>

<template>
  <!-- Phones: stacked, or the first pane with the rest in a sheet. -->
  <div v-if="phone" class="splitter" data-mobile :data-mode="props.mobile">
    <template v-if="props.mobile === 'stack'">
      <section
        v-for="pane in props.panes"
        :key="pane.key"
        class="splitter-pane"
        :aria-label="pane.label"
      >
        <slot :name="pane.key" />
      </section>
    </template>
    <template v-else>
      <section class="splitter-pane" :aria-label="props.panes.at(0)?.label">
        <slot :name="props.panes.at(0)?.key ?? ''" />
      </section>
      <div class="splitter-sheet-trigger">
        <Button
          v-for="pane in sheetPanes"
          :key="pane.key"
          :label="pane.label"
          fill="outlined"
          full-width
          @click="sheetOpen = true"
        />
      </div>
      <BottomSheet
        v-model:open="sheetOpen"
        :title="sheetPanes.map((pane) => pane.label).join(' · ')"
      >
        <section v-for="pane in sheetPanes" :key="pane.key" :aria-label="pane.label">
          <slot :name="pane.key" />
        </section>
      </BottomSheet>
    </template>
  </div>

  <div
    v-else
    ref="root"
    class="splitter"
    :data-orientation="props.orientation"
    :data-dragging="dragging !== null || undefined"
  >
    <template v-for="(pane, index) in props.panes" :key="pane.key">
      <div
        :id="`${uid}-pane-${index}`"
        class="splitter-pane"
        :data-collapsed="collapsed(index) || undefined"
        :style="{ flexGrow: sizes.at(index) ?? 0 }"
        :inert="collapsed(index) || undefined"
      >
        <slot :name="pane.key" />
      </div>
      <div
        v-if="index < props.panes.length - 1"
        class="splitter-gutter"
        role="separator"
        tabindex="0"
        :aria-orientation="horizontal ? 'vertical' : 'horizontal'"
        :aria-controls="`${uid}-pane-${index}`"
        :aria-label="t('common.splitter.resize', { label: pane.label })"
        :aria-valuenow="value(index)"
        :aria-valuemin="measured ? valueMin(index) : 0"
        :aria-valuemax="measured ? valueMax(index) : 100"
        :aria-valuetext="label(index)"
        :data-active="dragging === index || undefined"
        :data-snap="(dragging === index && snapping) || undefined"
        @pointerdown="onPointerdown($event, index)"
        @dblclick="reset"
        @keydown="onKeydown($event, index)"
      >
        <span class="splitter-line" aria-hidden="true" />
        <span class="splitter-grip" aria-hidden="true" />
        <span v-if="dragging === index" class="splitter-tip" aria-hidden="true">{{ tip }}</span>
        <button
          v-if="collapsed(index) || collapsed(index + 1)"
          type="button"
          class="splitter-restore"
          tabindex="-1"
          :aria-label="
            t('common.splitter.restore', {
              label: collapsed(index) ? pane.label : props.panes.at(index + 1)?.label,
            })
          "
          @pointerdown.stop
          @click="restore"
        >
          <Icon :name="restoreIcon(index)" size="s" />
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss" src="./Splitter.scss"></style>
