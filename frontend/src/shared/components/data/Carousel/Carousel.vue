<script setup lang="ts" generic="T">
// Carousel (11.01): a set of images or cards shown one view at a time, for
// content worth browsing but not worth a full list (part photos, renders,
// featured items). Never for key content: what people must see sits on the
// page, not on slide 3.
//
// Slides take one ratio (16:9 · 4:3 · 1:1, or auto for cards); 1 in view,
// or 2–4. Arrows move one slide (one item when several are in view): over
// the image in the contrast style, 12 from the edge; for several in view,
// outlined under the row on the right. Without loop they disable at the
// ends. Under the slides: slanted indicators 8 apart (hit 24), or a strip
// of thumbnails (at least 40 wide, the current one ringed in accent). The
// caption sits below, or over the image; "2 / 6" beside it.
//
// Phones: one slide with the next peeking in by 16, no arrows; swipe past
// 25 % or flick to move one slide (settles in 200); indicators hit 44.
// Images load as they come: the next one ahead, the others show the
// skeleton until they are near.
//
// Autoplay (optional, decorative sets only): every 5 s with a life bar in
// accent and a pause button; pauses on hover, focus and touch; stops after
// one full round; off on phones and with reduced motion.
//
// aria-roledescription "carousel", named by LABEL; each slide is a group
// labelled "2 of 6"; slides out of view are inert. ← → move a slide, Home
// End jump to the ends; Tab reaches the arrows, then the indicators. A
// polite live region names the slide, off while playing. Slides move in
// 280; reduced motion cross-fades in 120.
import { computed, onMounted, ref, useSlots, watch } from "vue";

import { LifeBar, SkeletonShape } from "@shared/components/feedback";
import { Button } from "@shared/components/primitives";
import { usePhone, useReducedMotion, useSwipe, useTexts } from "@shared/composables";

import type { MediaItem } from "../Gallery/Gallery.types";
import { mediaName } from "../Gallery/media";

import type { CarouselProps } from "./Carousel.types";

const props = withDefaults(defineProps<CarouselProps<T>>(), {
  modelValue: 0,
  ratio: "16:9",
  perView: 1,
  loop: false,
  indicators: true,
  thumbnails: false,
  caption: "below",
  position: false,
  autoplay: false,
  openable: false,
  itemKey: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [index: number];
  /** An openable image slide was clicked or tapped. */
  open: [index: number, item: T];
}>();

defineSlots<{
  /** Draws a slide (a card); without it items are images (MediaItem). */
  slide?: (props: { item: T; index: number; active: boolean }) => unknown;
}>();

const slots = useSlots();
const { t } = useTexts(() => props.texts);
const phone = usePhone();
const reduced = useReducedMotion();

const root = ref<HTMLElement>();
const viewport = ref<HTMLElement>();
const strip = ref<HTMLElement>();

const count = computed(() => props.items.length);
const per = computed(() => (phone.value ? 1 : Math.min(4, Math.max(1, Math.round(props.perView)))));
/** The last first-slide-in-view. */
const last = computed(() => Math.max(0, count.value - per.value));
const clampIndex = (index: number) => Math.min(last.value, Math.max(0, index));

const current = ref(clampIndex(props.modelValue));
watch(
  () => props.modelValue,
  (value) => {
    current.value = clampIndex(value);
  },
);
watch(last, () => {
  current.value = clampIndex(current.value);
});

const images = computed(() => !slots.slide);
const asImage = (item: T) => item as MediaItem;

function keyOf(item: T, index: number): string | number {
  if (props.itemKey) return props.itemKey(item, index);
  const media = item as Partial<MediaItem> | null;
  return media?.key ?? media?.src ?? index;
}

/** A change counter: reduced motion restarts the cross-fade on each. */
const changes = ref(0);

function go(index: number): void {
  let next = index;
  if (props.loop && count.value > per.value) {
    if (next > last.value) next = 0;
    else if (next < 0) next = last.value;
  }
  next = clampIndex(next);
  if (next === current.value) return;
  current.value = next;
  changes.value += 1;
  emit("update:modelValue", next);
}

const atStart = computed(() => !props.loop && current.value === 0);
const atEnd = computed(() => !props.loop && current.value >= last.value);
const inView = (index: number) => index >= current.value && index < current.value + per.value;

const positions = computed(() => last.value + 1);
const showArrows = computed(() => !phone.value && count.value > per.value);
const arrowsOver = computed(() => per.value === 1);
const thumbsShown = computed(() => props.thumbnails && images.value && count.value > 1);
/** Indicators, unless thumbnails stand in for them; phones always have them. */
const showIndicators = computed(
  () => (props.indicators || phone.value) && positions.value > 1 && !thumbsShown.value,
);

// --- Loading: the slides in view and the next; once near, kept -----------------------

const seen = ref(new Set<number>());
const loaded = ref(new Set<number>());

watch(
  [current, per],
  () => {
    const near = new Set(seen.value);
    for (let index = current.value - 1; index <= current.value + per.value; index += 1) {
      if (index >= 0 && index < count.value) near.add(index);
    }
    seen.value = near;
  },
  { immediate: true },
);

function onLoad(index: number): void {
  loaded.value = new Set(loaded.value).add(index);
}

// --- Captions and the live region ---------------------------------------------------

const currentItem = computed(() => props.items[current.value]);
const currentMedia = computed(() =>
  images.value && currentItem.value !== undefined ? asImage(currentItem.value) : undefined,
);
const positionText = computed(() =>
  t("common.carousel.position", { index: current.value + 1, count: count.value }),
);
const liveText = ref("");
watch(current, (index) => {
  const item = props.items.at(index);
  const title = images.value && item !== undefined ? mediaName(asImage(item)) : "";
  const values = { index: index + 1, count: count.value, title };
  liveText.value = title
    ? t("common.carousel.announce", values)
    : t("common.carousel.announceUntitled", values);
});

// --- Autoplay -------------------------------------------------------------------------

const autoplayMs = ref(0);
onMounted(() => {
  if (typeof props.autoplay === "number") {
    autoplayMs.value = props.autoplay;
    return;
  }
  const token = getComputedStyle(document.documentElement)
    .getPropertyValue("--delay-carousel-autoplay")
    .trim();
  autoplayMs.value = Number.parseFloat(token) || 0;
});

const stopped = ref(false);
const userPaused = ref(false);
const hovered = ref(false);
const focused = ref(false);
let steps = 0;

const autoplays = computed(
  () =>
    props.autoplay !== false &&
    autoplayMs.value > 0 &&
    !phone.value &&
    !reduced.value &&
    count.value > per.value &&
    !stopped.value,
);
const playing = computed(() => autoplays.value && !userPaused.value);
// Hover and focus hold the timer, except right after the play button is
// pressed: the pointer and focus are on the carousel then, and the timer
// must run. The hold comes back once the pointer or focus leaves.
const resumed = ref(false);
const held = computed(() => !resumed.value && (hovered.value || focused.value));

function togglePlay(): void {
  userPaused.value = !userPaused.value;
  resumed.value = !userPaused.value;
}

function advance(): void {
  steps += 1;
  if (steps >= positions.value) stopped.value = true;
  const next = current.value >= last.value ? 0 : current.value + 1;
  current.value = next;
  changes.value += 1;
  emit("update:modelValue", next);
}

function onFocusout(event: FocusEvent): void {
  if (root.value?.contains(event.relatedTarget as Node | null)) return;
  focused.value = false;
  resumed.value = false;
}

// --- Swipes (touch) -----------------------------------------------------------------

const drag = ref(0);
const settling = ref(false);
const swipe = useSwipe(viewport, {
  axis: "x",
  enabled: () => count.value > per.value,
  onMove(delta) {
    userPaused.value = true;
    const pastEnd = (delta > 0 && atStart.value) || (delta < 0 && atEnd.value);
    drag.value = pastEnd ? delta / 3 : delta;
  },
  onEnd({ direction }) {
    drag.value = 0;
    settling.value = true;
    if (direction) go(current.value - direction);
  },
});

// --- Keys -----------------------------------------------------------------------------

function onKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
  const actions: Record<string, () => void> = {
    ArrowLeft: () => go(current.value - 1),
    ArrowRight: () => go(current.value + 1),
    Home: () => go(0),
    End: () => go(last.value),
  };
  const action = actions[event.key];
  if (!action) return;
  event.preventDefault();
  action();
}

// At an end the arrow that cannot move hides (not disabled). If it had the
// focus, the focus moves to the other arrow.
watch(
  [atStart, atEnd],
  () => {
    const active = document.activeElement;
    if (!root.value?.contains(active) || !active?.closest("[data-hidden]")) return;
    root.value
      .querySelector<HTMLElement>(":is(.carousel-arrow, .carousel-step .button):not([data-hidden])")
      ?.focus();
  },
  { flush: "post" },
);

// The current thumbnail stays in the strip's view.
watch(current, () => {
  strip.value
    ?.querySelector<HTMLElement>("[aria-current='true']")
    ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
});

const trackStyle = computed(() => ({
  "--carousel-per": per.value,
  "--carousel-index": current.value,
  "--carousel-drag": `${drag.value}px`,
}));
</script>

<template>
  <section
    ref="root"
    class="carousel"
    :aria-roledescription="t('common.carousel.name')"
    :aria-label="props.label"
    :data-ratio="props.ratio"
    :data-per="per"
    :data-peek="(phone && count > 1) || undefined"
    @keydown="onKeydown"
    @pointerenter="(event: PointerEvent) => event.pointerType === 'mouse' && (hovered = true)"
    @pointerleave="
      hovered = false;
      resumed = false;
    "
    @focusin="focused = true"
    @focusout="onFocusout"
  >
    <div
      ref="viewport"
      class="carousel-viewport"
      :data-swiping="swipe.swiping.value || undefined"
      @pointerdown="swipe.onPointerdown"
    >
      <div
        class="carousel-track"
        :data-settling="settling || undefined"
        :data-fade="changes % 2 ? 'odd' : 'even'"
        :style="trackStyle"
        @transitionend="settling = false"
      >
        <div
          v-for="(item, index) in props.items"
          :key="keyOf(item, index)"
          class="carousel-slide"
          role="group"
          :aria-roledescription="t('common.carousel.slide')"
          :aria-label="t('common.carousel.slideOf', { index: index + 1, count })"
          :inert="!inView(index) || undefined"
          :data-active="inView(index) || undefined"
        >
          <slot v-if="!images" name="slide" :item="item" :index="index" :active="inView(index)" />
          <template v-else>
            <component
              :is="props.openable ? 'button' : 'div'"
              :type="props.openable ? 'button' : undefined"
              class="carousel-media"
              :aria-label="
                props.openable
                  ? t('common.carousel.open', { title: mediaName(asImage(item)) })
                  : undefined
              "
              :data-loaded="loaded.has(index) || undefined"
              @click="props.openable && emit('open', index, item)"
            >
              <SkeletonShape
                v-if="!loaded.has(index)"
                class="carousel-skeleton"
                shape="block"
                width="100%"
                height="100%"
              />
              <img
                v-if="seen.has(index)"
                :src="asImage(item).src"
                :alt="asImage(item).alt"
                :width="asImage(item).width"
                :height="asImage(item).height"
                draggable="false"
                @load="onLoad(index)"
              />
              <span v-if="props.caption === 'over' && asImage(item).title" class="carousel-over">
                <span class="carousel-over-title">{{ asImage(item).title }}</span>
                <span v-if="asImage(item).caption" class="carousel-over-caption">
                  {{ asImage(item).caption }}
                </span>
              </span>
            </component>
            <span
              v-if="props.caption === 'below' && per > 1 && asImage(item).title"
              class="carousel-slide-caption"
            >
              {{ asImage(item).title }}
            </span>
          </template>
        </div>
      </div>

      <template v-if="showArrows && arrowsOver">
        <Button
          class="carousel-arrow"
          data-side="start"
          :label="t('common.carousel.previous')"
          icon="chevron_left"
          icon-only
          severity="contrast"
          fill="solid"
          :data-hidden="atStart || undefined"
          :tabindex="atStart ? -1 : undefined"
          :aria-hidden="atStart || undefined"
          @click="go(current - 1)"
        />
        <Button
          class="carousel-arrow"
          data-side="end"
          :label="t('common.carousel.next')"
          icon="chevron_right"
          icon-only
          severity="contrast"
          fill="solid"
          :data-hidden="atEnd || undefined"
          :tabindex="atEnd ? -1 : undefined"
          :aria-hidden="atEnd || undefined"
          @click="go(current + 1)"
        />
      </template>

      <div v-if="autoplays" class="carousel-autoplay">
        <Button
          class="carousel-pause"
          :label="userPaused ? t('common.carousel.play') : t('common.carousel.pause')"
          :icon="userPaused ? 'play_arrow' : 'pause'"
          icon-only
          severity="contrast"
          fill="solid"
          size="s"
          @click="togglePlay"
        />
        <LifeBar
          :key="`${current}-${changes}`"
          class="carousel-life"
          tone="accent"
          :duration="autoplayMs"
          :paused="held || userPaused"
          @end="advance"
        />
      </div>
    </div>

    <div
      v-if="
        (props.caption === 'below' && per === 1 && currentMedia?.title) ||
        (props.position && per === 1)
      "
      class="carousel-caption"
    >
      <div v-if="props.caption === 'below' && currentMedia?.title" class="carousel-caption-text">
        <span class="carousel-caption-title">{{ currentMedia.title }}</span>
        <span v-if="currentMedia.caption" class="carousel-caption-detail">
          {{ currentMedia.caption }}
        </span>
      </div>
      <span v-if="props.position" class="carousel-position">{{ positionText }}</span>
    </div>

    <div v-if="thumbsShown" ref="strip" class="carousel-thumbs">
      <button
        v-for="(item, index) in props.items"
        :key="keyOf(item, index)"
        type="button"
        class="carousel-thumb"
        :aria-label="t('common.carousel.show', { index: index + 1 })"
        :aria-current="index === current || undefined"
        @click="go(index)"
      >
        <img
          :src="asImage(item).thumb ?? asImage(item).src"
          alt=""
          loading="lazy"
          draggable="false"
        />
      </button>
    </div>
    <div v-if="showIndicators || (showArrows && !arrowsOver)" class="carousel-controls">
      <div v-if="showIndicators" class="carousel-indicators">
        <button
          v-for="index in positions"
          :key="index"
          type="button"
          class="carousel-indicator"
          :aria-label="t('common.carousel.show', { index })"
          :aria-current="index - 1 === current || undefined"
          @click="go(index - 1)"
        />
      </div>
      <div v-if="showArrows && !arrowsOver" class="carousel-step">
        <Button
          :label="t('common.carousel.previous')"
          icon="chevron_left"
          icon-only
          fill="outlined"
          severity="secondary"
          size="s"
          :data-hidden="atStart || undefined"
          :tabindex="atStart ? -1 : undefined"
          :aria-hidden="atStart || undefined"
          @click="go(current - 1)"
        />
        <Button
          :label="t('common.carousel.next')"
          icon="chevron_right"
          icon-only
          fill="outlined"
          severity="secondary"
          size="s"
          :data-hidden="atEnd || undefined"
          :tabindex="atEnd ? -1 : undefined"
          :aria-hidden="atEnd || undefined"
          @click="go(current + 1)"
        />
      </div>
    </div>

    <div class="carousel-live" :aria-live="playing ? 'off' : 'polite'" aria-atomic="true">
      {{ liveText }}
    </div>
  </section>
</template>

<style scoped lang="scss" src="./Carousel.scss"></style>
