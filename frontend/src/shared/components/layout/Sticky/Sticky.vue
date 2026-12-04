<script setup lang="ts">
// Sticky (02.12): keeps a bar in view while the content under it scrolls,
// inside its scroll region, not the window. Offsets add up (sticky-stack);
// a stuck bar shows a 1 px line on its scrolling edge, no shadow. At most two
// at the top and one at the bottom (one each on phones). A bottom action bar
// comes last in the DOM; on phones it is 64 + the safe area tall and hides
// while the on-screen keyboard is open.
import { onBeforeUnmount, onMounted, ref } from "vue";

import { register, scrollRegion } from "./sticky-stack";
import type { StickyProps } from "./Sticky.types";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<StickyProps>(), { edge: "top" });

const bar = ref<HTMLElement>();
const sentinel = ref<HTMLElement>();
const stuck = ref(false);
const keyboard = ref(false);

let unregister: (() => void) | undefined;
let region: HTMLElement | undefined;
let frame = 0;

// The sentinel sits just outside the bar in the flow: once the bar sticks,
// the content (and the sentinel) moves past it.
function measure(): void {
  frame = 0;
  if (!bar.value || !sentinel.value) return;
  const barBox = bar.value.getBoundingClientRect();
  const mark = sentinel.value.getBoundingClientRect();
  stuck.value =
    props.edge === "top" ? mark.bottom < barBox.top - 0.5 : mark.top > barBox.bottom + 0.5;
}

function onScroll(): void {
  if (!frame) frame = requestAnimationFrame(measure);
}

// The on-screen keyboard: the visual viewport is much shorter than the
// layout viewport while a field has focus.
function onViewport(): void {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const editing = document.activeElement?.matches(
    "input, textarea, select, [contenteditable='true']",
  );
  keyboard.value = Boolean(editing) && window.innerHeight - viewport.height > 150;
}

// The document scrolls through window's scroll events.
const scrollTarget = (): HTMLElement | Window =>
  !region || region === document.scrollingElement || region === document.documentElement
    ? window
    : region;

onMounted(() => {
  if (!bar.value) return;
  unregister = register(bar.value, props.edge);
  region = scrollRegion(bar.value);
  scrollTarget().addEventListener("scroll", onScroll, { passive: true });
  if (props.edge === "bottom") window.visualViewport?.addEventListener("resize", onViewport);
  measure();
});

onBeforeUnmount(() => {
  unregister?.();
  scrollTarget().removeEventListener("scroll", onScroll);
  window.visualViewport?.removeEventListener("resize", onViewport);
  if (frame) cancelAnimationFrame(frame);
});
</script>

<template>
  <span v-if="props.edge === 'top'" ref="sentinel" class="sticky-sentinel" aria-hidden="true" />
  <div
    ref="bar"
    v-bind="$attrs"
    class="sticky"
    :data-edge="props.edge"
    :data-stuck="stuck || undefined"
    :data-keyboard="keyboard || undefined"
  >
    <slot />
  </div>
  <span v-if="props.edge === 'bottom'" ref="sentinel" class="sticky-sentinel" aria-hidden="true" />
</template>

<style scoped lang="scss" src="./Sticky.scss"></style>
