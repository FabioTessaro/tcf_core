<script setup lang="ts">
// Gallery viewer (11.03.2): one image at a time over the one dark backdrop
// (ink 92 %, phones 100 %), with its position, a few tools and the other
// images in a strip below. Used by the gallery, and on its own (a carousel's
// slide, any image in a record).
//
// Top bar 44: "3 / 12", the title, zoom out · in, download, close (phones:
// the count and × only, the title under the image). Arrows 44 sit 16 in;
// the strip's thumbnails are 40 × 30, the current one ringed in accent.
// Images fit and are never upscaled; while one loads a skeleton in its
// ratio, in the dark tones. Zoom 100–400 % in 50; zoomed in, drag to pan.
// Phones: swipe sideways for the next image, pinch to zoom, swipe down to
// close (past 30 %); the back gesture closes it too.
//
// role dialog, aria-modal, named by the image's title; ← → images, + −
// zoom, Esc closes and focus returns to the tile. The count is announced.
// It opens growing from ORIGIN in 200 and closes with a 160 fade; the next
// image cross-fades in 200; reduced motion fades only.
import { computed, nextTick, ref, watch } from "vue";

import { SkeletonShape } from "@shared/components/feedback";
import { Button, Icon } from "@shared/components/primitives";
import {
  announce,
  provideLayer,
  useBackClose,
  useFocusTrap,
  useLayerTarget,
  usePhone,
  useReducedMotion,
  useScrollLock,
  useSwipe,
  useTexts,
  useZoomPan,
} from "@shared/composables";

import type { MediaItem } from "../Gallery/Gallery.types";
import { mediaKey, mediaName, mediaRatio } from "../Gallery/media";

import type { GalleryViewerProps } from "./GalleryViewer.types";

const props = withDefaults(defineProps<GalleryViewerProps>(), {
  index: 0,
  downloadable: true,
  origin: undefined,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  "update:index": [index: number];
}>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();
const reduced = useReducedMotion();
const teleportTo = useLayerTarget();

const layer = ref<HTMLElement>();
const stage = ref<HTMLElement>();
const image = ref<HTMLImageElement>();
const strip = ref<HTMLElement>();
provideLayer(layer);

const count = computed(() => props.items.length);
const current = computed<MediaItem | undefined>(() => props.items[props.index]);
const title = computed(() => (current.value ? mediaName(current.value) : ""));

function close(): void {
  emit("update:open", false);
}

function show(index: number): void {
  if (index < 0 || index >= count.value || index === props.index) return;
  emit("update:index", index);
}

// --- Layer: focus, scroll, back gesture ---------------------------------------------

const trap = useFocusTrap(layer, { onEscape: close, initialFocus: () => layer.value });
const scroll = useScrollLock();
useBackClose(
  computed(() => props.open),
  close,
);

watch(
  () => props.open,
  async (open) => {
    if (open) {
      await nextTick();
      scroll.lock();
      trap.activate();
    } else {
      trap.deactivate();
      scroll.unlock();
    }
  },
  { immediate: true },
);

// --- Loading -------------------------------------------------------------------------

const loaded = ref(new Set<string | number>());
const failed = ref(new Set<string | number>());
const isLoaded = computed(() => !!current.value && loaded.value.has(mediaKey(current.value)));
const isFailed = computed(() => !!current.value && failed.value.has(mediaKey(current.value)));

function onLoad(item: MediaItem): void {
  loaded.value = new Set(loaded.value).add(mediaKey(item));
}

function onError(item: MediaItem): void {
  failed.value = new Set(failed.value).add(mediaKey(item));
}

/** The skeleton takes the image's ratio (4:3 when unknown) and its size, never more. */
const placeholder = computed(() => {
  const item = current.value;
  const ratio = item ? (mediaRatio(item) ?? 4 / 3) : 4 / 3;
  return {
    aspectRatio: String(ratio),
    height: item?.height ? `min(100%, ${item.height}px)` : "100%",
  };
});

// The neighbours load ahead.
function preload(index: number): void {
  const item = index >= 0 ? props.items.at(index) : undefined;
  if (!item || typeof Image === "undefined") return;
  const next = new Image();
  next.src = item.src;
}

// --- Zoom and pan ---------------------------------------------------------------------

const zoomPan = useZoomPan({
  view: stage,
  content: () =>
    image.value ? { width: image.value.offsetWidth, height: image.value.offsetHeight } : undefined,
});
const zoomPercent = computed(() => Math.round(zoomPan.zoom.value * 100));

// --- Swipes (phones) ----------------------------------------------------------------

const dragX = ref(0);
const dragY = ref(0);
let pinched = false;

const swipe = useSwipe(stage, {
  axis: "lock",
  threshold: (axis) => (axis === "y" ? 0.3 : 0.25),
  enabled: () => phone.value && zoomPan.zoom.value <= 1,
  onMove(delta, axis) {
    if (zoomPan.pointers() > 1) pinched = true;
    if (pinched) {
      dragX.value = 0;
      dragY.value = 0;
      return;
    }
    if (axis === "x") dragX.value = delta;
    else dragY.value = Math.max(0, delta);
  },
  onEnd({ axis, direction }) {
    const wasPinch = pinched;
    pinched = false;
    dragX.value = 0;
    dragY.value = 0;
    if (wasPinch || !direction) return;
    if (axis === "y") {
      if (direction > 0) close();
      return;
    }
    show(props.index - direction);
  },
});

function onStagePointerdown(event: PointerEvent): void {
  zoomPan.onPointerdown(event);
  swipe.onPointerdown(event);
}

const pull = computed(() => {
  const height = stage.value?.clientHeight || 1;
  return Math.min(1, dragY.value / height);
});

// --- Changing image -----------------------------------------------------------------

watch(
  () => [props.index, props.open] as const,
  async ([index, open], previous) => {
    if (!open) return;
    zoomPan.reset();
    preload(index + 1);
    preload(index - 1);
    if (previous?.[1] && current.value) {
      announce(
        t("common.viewer.announce", {
          index: index + 1,
          count: count.value,
          title: title.value,
        }),
      );
    }
    await nextTick();
    strip.value
      ?.querySelector<HTMLElement>("[aria-current='true']")
      ?.scrollIntoView?.({ block: "nearest", inline: "center" });
  },
  { immediate: true },
);

function onKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const actions: Record<string, () => void> = {
    ArrowLeft: () => show(props.index - 1),
    ArrowRight: () => show(props.index + 1),
    "+": zoomPan.zoomIn,
    "=": zoomPan.zoomIn,
    "-": zoomPan.zoomOut,
  };
  const action = actions[event.key];
  if (!action) return;
  event.preventDefault();
  action();
}

// --- Opening: grows from the tile --------------------------------------------------

const cssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const duration = (name: string) => Number.parseFloat(cssVar(name)) || 0;

function onEnter(element: Element): void {
  const from = props.origin?.getBoundingClientRect();
  const target = element.querySelector<HTMLElement>(".gallery-viewer-frame > :first-child");
  const frame = element.querySelector<HTMLElement>(".gallery-viewer-frame");
  if (reduced.value || !from || !target || !frame || typeof frame.animate !== "function") return;
  const to = target.getBoundingClientRect();
  if (!to.width || !from.width) return;
  const scale = from.width / to.width;
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  frame.animate(
    [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: "none" }],
    { duration: duration("--dur-moderate"), easing: cssVar("--ease-standard") || "ease-out" },
  );
}
</script>

<template>
  <Teleport :to="teleportTo">
    <Transition name="gallery-viewer" @enter="onEnter">
      <div
        v-if="props.open && current"
        ref="layer"
        class="gallery-viewer"
        data-layer
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        tabindex="-1"
        :data-pulling="dragY > 0 || undefined"
        :style="{ '--viewer-pull': pull }"
        @keydown="onKeydown"
      >
        <header class="gallery-viewer-bar">
          <span class="gallery-viewer-count">
            {{ t("common.viewer.count", { index: props.index + 1, count }) }}
          </span>
          <span v-if="!phone" class="gallery-viewer-title">{{ title }}</span>
          <div class="gallery-viewer-tools">
            <template v-if="!phone">
              <Button
                :label="t('common.viewer.zoomOut')"
                icon="zoom_out"
                icon-only
                fill="text"
                severity="secondary"
                :disabled="!zoomPan.canZoomOut.value"
                :shortcut="['−']"
                @click="zoomPan.zoomOut"
              />
              <Button
                :label="t('common.viewer.zoomIn')"
                icon="zoom_in"
                icon-only
                fill="text"
                severity="secondary"
                :disabled="!zoomPan.canZoomIn.value"
                :shortcut="['+']"
                @click="zoomPan.zoomIn"
              />
              <Button
                v-if="props.downloadable"
                :label="t('common.viewer.download')"
                icon="download"
                icon-only
                fill="text"
                severity="secondary"
                :href="current.downloadUrl ?? current.src"
                download
              />
            </template>
            <Button
              :label="t('common.viewer.close')"
              icon="close"
              icon-only
              fill="text"
              severity="secondary"
              data-dismiss
              @click="close"
            />
          </div>
        </header>

        <div
          ref="stage"
          class="gallery-viewer-stage"
          :data-zoomed="zoomPan.zoom.value > 1 || undefined"
          :data-panning="zoomPan.panning.value || undefined"
          :data-swiping="swipe.swiping.value || undefined"
          @pointerdown="onStagePointerdown"
        >
          <Transition name="gallery-viewer-next">
            <div
              :key="mediaKey(current)"
              class="gallery-viewer-frame"
              :style="{ translate: `${dragX}px ${dragY}px` }"
            >
              <div v-if="isFailed" class="gallery-viewer-failed">
                <Icon name="broken_image" size="2xl" />
                <span>{{ t("common.gallery.failed") }}</span>
              </div>
              <div v-else-if="!isLoaded" class="gallery-viewer-skeleton" :style="placeholder">
                <SkeletonShape shape="block" width="100%" height="100%" on-dark />
              </div>
              <img
                v-if="!isFailed"
                ref="image"
                class="gallery-viewer-image"
                :src="current.src"
                :alt="current.alt"
                :width="current.width"
                :height="current.height"
                :data-loaded="isLoaded || undefined"
                draggable="false"
                :style="{ transform: zoomPan.transform.value }"
                @load="onLoad(current)"
                @error="onError(current)"
              />
            </div>
          </Transition>

          <template v-if="!phone && count > 1">
            <Button
              class="gallery-viewer-arrow"
              data-side="start"
              :label="t('common.viewer.previous')"
              icon="chevron_left"
              icon-only
              severity="secondary"
              fill="solid"
              size="l"
              :disabled="props.index === 0"
              @click="show(props.index - 1)"
            />
            <Button
              class="gallery-viewer-arrow"
              data-side="end"
              :label="t('common.viewer.next')"
              icon="chevron_right"
              icon-only
              severity="secondary"
              fill="solid"
              size="l"
              :disabled="props.index === count - 1"
              @click="show(props.index + 1)"
            />
          </template>

          <span v-if="zoomPan.zoom.value > 1" class="gallery-viewer-zoom">
            {{ t("common.viewer.zoom", { value: zoomPercent }) }}
          </span>
        </div>

        <div v-if="phone" class="gallery-viewer-info">
          <span class="gallery-viewer-info-title">{{ title }}</span>
          <span class="gallery-viewer-info-caption">
            {{
              [current.caption, count > 1 ? t("common.viewer.swipe") : undefined]
                .filter(Boolean)
                .join(" · ")
            }}
          </span>
        </div>
        <div
          v-else-if="count > 1"
          ref="strip"
          class="gallery-viewer-strip"
          role="group"
          :aria-label="t('common.viewer.thumbnails')"
        >
          <button
            v-for="(item, index) in props.items"
            :key="mediaKey(item)"
            type="button"
            class="gallery-viewer-thumb"
            :aria-label="t('common.viewer.show', { index: index + 1 })"
            :aria-current="index === props.index || undefined"
            @click="show(index)"
          >
            <img :src="item.thumb ?? item.src" alt="" loading="lazy" draggable="false" />
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./GalleryViewer.scss"></style>
