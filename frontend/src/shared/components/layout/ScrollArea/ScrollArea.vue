<script setup lang="ts">
// Scroll area (06.06): a fixed-height region that scrolls on its own: lists
// in panels, menus, side navigation. The page scrolls natively; this is
// only for regions that must keep their size, one per axis. The edges tell:
// a 12 px top fade and a rule once scrolled, a 16 px bottom fade while more
// is below (left and right for rows). Horizontal rows scroll with a thin
// scrollbar under them, may snap to items, and may show arrow buttons at the
// edges instead (arrows; hidden from the tab order; phones swipe).
//
// Scrollbars are the browser's own, thin and in the line colours (a
// deviation from the specified overlay scrollbar, docs/adr/0003). When
// nothing inside can take focus, the region itself is focusable and
// labelled, so the arrow keys, Page Up / Down, Home and End scroll it.
import { computed, onMounted, ref } from "vue";

import { tabbables, useScrollEdges, useTexts } from "@shared/composables";

import { Icon } from "../../primitives/Icon";

import type { ScrollAreaProps } from "./ScrollArea.types";

const props = withDefaults(defineProps<ScrollAreaProps>(), {
  orientation: "vertical",
  label: undefined,
  maxHeight: undefined,
  snap: false,
  arrows: false,
});

defineSlots<{ default?: () => unknown }>();

const { t } = useTexts(() => props.texts);
const viewport = ref<HTMLElement>();
const edges = useScrollEdges(viewport, () => props.orientation);
const hasFocusable = ref(true);

function check(): void {
  hasFocusable.value = Boolean(viewport.value && tabbables(viewport.value).length);
}
onMounted(check);

const focusable = computed(() => !hasFocusable.value && edges.overflows.value);
const horizontal = computed(() => props.orientation === "horizontal");

defineExpose({ viewport, measure: edges.measure });
</script>

<template>
  <div
    class="scroll-area"
    :data-orientation="props.orientation"
    :data-scrolled="!edges.atStart.value || undefined"
    :data-more="!edges.atEnd.value || undefined"
  >
    <div
      ref="viewport"
      class="scroll-area-viewport"
      :data-snap="props.snap || undefined"
      :style="props.maxHeight ? { maxHeight: props.maxHeight } : undefined"
      :tabindex="focusable ? 0 : undefined"
      :role="props.label ? 'region' : undefined"
      :aria-label="props.label"
      @focusin.once="check"
    >
      <slot />
    </div>
    <span class="scroll-area-fade" data-edge="start" aria-hidden="true" />
    <span class="scroll-area-fade" data-edge="end" aria-hidden="true" />
    <template v-if="horizontal && props.arrows">
      <button
        v-if="!edges.atStart.value"
        type="button"
        class="scroll-area-arrow"
        data-edge="start"
        tabindex="-1"
        :aria-label="t('common.scroll.back')"
        @click="edges.page(-1)"
      >
        <Icon name="chevron_left" size="m" />
      </button>
      <button
        v-if="!edges.atEnd.value"
        type="button"
        class="scroll-area-arrow"
        data-edge="end"
        tabindex="-1"
        :aria-label="t('common.scroll.forward')"
        @click="edges.page(1)"
      >
        <Icon name="chevron_right" size="m" />
      </button>
    </template>
  </div>
</template>

<style scoped lang="scss" src="./ScrollArea.scss"></style>
