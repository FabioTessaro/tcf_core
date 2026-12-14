<script setup lang="ts">
// Gallery (11.03.1): a grid of images that opens each one large in the
// viewer (11.03.2). Tiles keep one size and crop from the centre (1:1, or
// 4:3), auto-filling columns at least 140 wide, 8 apart; on phones three
// columns, 4 apart, always 1:1. Mixed ratios: rows keep one height and
// widths follow the images (justified rows, from each item's width and
// height, or measured once it loads). Hovering dims the tile (ink 45 %) and
// shows the zoom icon; tiles fade in as they load (160).
//
// Selection (optional) is a mode. On desktop the tile's checkbox selects
// and a click opens; in selection mode (v-model:selecting) a click toggles
// the tile and its zoom icon still opens it. On phones a long-press starts
// selection. The bar shows "2 selected" (announced) and the owner's
// actions (#actions).
//
// A list; each tile is a button named by its title or alt text; each
// checkbox is labelled with the image's name.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { Checkbox } from "@shared/components/forms";
import { Button, Icon } from "@shared/components/primitives";
import { announce, useLongPress, usePhone, useTexts } from "@shared/composables";
import { vRipple } from "@shared/directives";

import { GalleryViewer } from "../GalleryViewer";

import type { GalleryProps, MediaItem, MediaKey } from "./Gallery.types";
import { justifyRows, mediaKey, mediaName, mediaRatio } from "./media";

const props = withDefaults(defineProps<GalleryProps>(), {
  ratio: "1:1",
  captions: false,
  selectable: false,
  selection: () => [],
  selecting: false,
  viewer: true,
  downloadable: true,
});

const emit = defineEmits<{
  "update:selection": [keys: MediaKey[]];
  "update:selecting": [selecting: boolean];
  /** A tile was opened (also with the built-in viewer). */
  open: [index: number, item: MediaItem];
}>();

defineSlots<{
  /** Actions on the selection (download, delete), in the selection bar. */
  actions?: (props: { selection: readonly MediaKey[]; items: MediaItem[] }) => unknown;
}>();

const { t } = useTexts(() => props.texts);
const phone = usePhone();

const list = ref<HTMLElement>();

// --- Opening ---------------------------------------------------------------------

const viewerOpen = ref(false);
const viewerIndex = ref(0);
const origin = ref<HTMLElement | null>(null);

function open(index: number, event?: Event): void {
  const item = index >= 0 ? props.items.at(index) : undefined;
  if (!item) return;
  emit("open", index, item);
  if (!props.viewer) return;
  origin.value =
    (event?.currentTarget as HTMLElement | null)
      ?.closest<HTMLElement>(".gallery-tile")
      ?.querySelector<HTMLElement>(".gallery-tile-media") ?? null;
  viewerIndex.value = index;
  viewerOpen.value = true;
}

// --- Selection -------------------------------------------------------------------

const selected = computed(() => new Set(props.selection));
const isSelected = (item: MediaItem) => selected.value.has(mediaKey(item));
const selectedItems = computed(() => props.items.filter(isSelected));
const showBar = computed(() => props.selectable && (props.selecting || props.selection.length > 0));

function toggle(item: MediaItem, on = !isSelected(item)): void {
  const key = mediaKey(item);
  const rest = props.selection.filter((other) => other !== key);
  emit("update:selection", on ? [...rest, key] : rest);
}

function done(): void {
  emit("update:selection", []);
  emit("update:selecting", false);
}

watch(
  () => props.selection.length,
  (count, was) => {
    if (count !== was)
      announce(
        count ? t("common.gallery.selectedCount", count) : t("common.gallery.selectedCountNone"),
      );
  },
);

function onTileClick(index: number, event: MouseEvent): void {
  const item = props.items.at(index);
  if (!item) return;
  if (props.selectable && props.selecting) toggle(item);
  else open(index, event);
}

// Phones: a long-press starts selection with that tile.
const press = useLongPress((event) => {
  if (!props.selectable) return;
  const tile = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-index]");
  const item = props.items[Number(tile?.dataset.index)];
  if (!item) return;
  emit("update:selecting", true);
  if (!isSelected(item)) toggle(item, true);
});

// --- Layout ----------------------------------------------------------------------

const ratio = computed(() => (phone.value ? "1:1" : props.ratio));
const mixed = computed(() => ratio.value === "mixed");

/** Ratios measured as images load, for items that do not say their size. */
const measured = ref(new Map<MediaKey, number>());
const loaded = ref(new Set<MediaKey>());
const failed = ref(new Set<MediaKey>());

function onLoad(item: MediaItem, event: Event): void {
  const key = mediaKey(item);
  loaded.value = new Set(loaded.value).add(key);
  const image = event.target as HTMLImageElement;
  if (mixed.value && !mediaRatio(item) && image.naturalWidth && image.naturalHeight) {
    measured.value = new Map(measured.value).set(key, image.naturalWidth / image.naturalHeight);
  }
}

function onError(item: MediaItem): void {
  failed.value = new Set(failed.value).add(mediaKey(item));
}

let warned = false;
const ratios = computed(() =>
  props.items.map((item) => {
    const known = mediaRatio(item) ?? measured.value.get(mediaKey(item));
    if (known) return known;
    if (mixed.value && !warned && import.meta.env.DEV) {
      warned = true;
      console.warn(
        "Gallery: mixed ratios lay rows out from each item's width and height; " +
          "without them rows reflow as images load.",
      );
    }
    return 4 / 3;
  }),
);

const width = ref(0);
const rowHeight = ref(0);
const gap = ref(0);
let observer: ResizeObserver | undefined;

/** A length token in px (custom properties keep their rem). */
function toPx(value: string): number {
  const number = Number.parseFloat(value) || 0;
  if (!value.trim().endsWith("rem")) return number;
  return number * (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
}

function measure(): void {
  const element = list.value;
  if (!element) return;
  width.value = element.clientWidth;
  const style = getComputedStyle(element);
  gap.value = Number.parseFloat(style.columnGap) || 0;
  rowHeight.value = toPx(style.getPropertyValue("--gallery-row-height"));
}

onMounted(() => {
  measure();
  if (typeof ResizeObserver === "undefined" || !list.value) return;
  observer = new ResizeObserver(measure);
  observer.observe(list.value);
});
onBeforeUnmount(() => observer?.disconnect());

/** Mixed ratios: each tile's box, px (none until the list is measured). */
const boxes = computed(() => {
  if (!mixed.value || !width.value || !rowHeight.value) return undefined;
  const result = new Map<number, { width: number; height: number }>();
  for (const row of justifyRows(ratios.value, width.value, rowHeight.value, gap.value)) {
    for (const index of row.items) {
      // Floored to 0.01 px, so rounding never wraps a full row.
      const tileWidth = Math.floor((ratios.value.at(index) ?? 1) * row.height * 100) / 100;
      result.set(index, { width: tileWidth, height: row.height });
    }
  }
  return result;
});

function tileStyle(index: number): Record<string, string> | undefined {
  const box = boxes.value?.get(index);
  if (box) return { width: `${box.width}px`, "--gallery-tile-height": `${box.height}px` };
  if (mixed.value) return { "--gallery-tile-ratio": String(ratios.value.at(index) ?? 1) };
  return undefined;
}
</script>

<template>
  <div
    class="gallery"
    :data-ratio="ratio"
    :data-selectable="props.selectable || undefined"
    :data-selecting="(props.selectable && props.selecting) || undefined"
    :data-has-selection="props.selection.length > 0 || undefined"
  >
    <div v-if="showBar" class="gallery-bar">
      <span class="gallery-count">
        {{ t("common.gallery.selected", { count: props.selection.length }) }}
      </span>
      <div class="gallery-actions">
        <slot name="actions" :selection="props.selection" :items="selectedItems" />
      </div>
      <Button
        v-if="props.selecting"
        :label="t('common.gallery.done')"
        fill="text"
        size="s"
        @click="done"
      />
    </div>

    <ul
      ref="list"
      class="gallery-grid"
      role="list"
      :aria-label="props.label"
      @pointerdown="press.onPointerdown"
      @pointermove="press.onPointermove"
      @pointerup="press.onPointerup"
      @pointercancel="press.onPointercancel"
      @click.capture="press.onClick"
      @contextmenu="press.onContextmenu"
    >
      <li
        v-for="(item, index) in props.items"
        :key="mediaKey(item)"
        class="gallery-tile"
        :data-index="index"
        :data-selected="isSelected(item) || undefined"
        :data-loaded="loaded.has(mediaKey(item)) || undefined"
        :style="tileStyle(index)"
      >
        <div class="gallery-tile-media">
          <button
            v-ripple
            type="button"
            class="gallery-tile-open"
            :aria-label="
              props.selecting && props.selectable
                ? t('common.gallery.select', { title: mediaName(item) })
                : mediaName(item)
            "
            :aria-pressed="props.selecting && props.selectable ? isSelected(item) : undefined"
            :tabindex="props.selecting && props.selectable ? -1 : undefined"
            :aria-hidden="props.selecting && props.selectable ? 'true' : undefined"
            @click="onTileClick(index, $event)"
          >
            <Icon v-if="failed.has(mediaKey(item))" name="broken_image" size="xl" />
            <img
              v-else
              :src="item.thumb ?? item.src"
              :alt="item.alt"
              :width="item.width"
              :height="item.height"
              loading="lazy"
              decoding="async"
              draggable="false"
              @load="onLoad(item, $event)"
              @error="onError(item)"
            />
          </button>
          <button
            v-if="props.selectable && props.selecting"
            type="button"
            class="gallery-tile-zoom"
            :aria-label="t('common.gallery.open', { title: mediaName(item) })"
            @click="open(index, $event)"
          >
            <Icon name="zoom_in" size="xl" />
          </button>
          <span v-else class="gallery-tile-zoom" aria-hidden="true">
            <Icon name="zoom_in" size="xl" />
          </span>
          <Checkbox
            v-if="props.selectable"
            class="gallery-tile-check"
            :model-value="isSelected(item)"
            :aria-label="t('common.gallery.select', { title: mediaName(item) })"
            @update:model-value="(on) => toggle(item, on === true)"
          />
        </div>
        <div
          v-if="props.captions && !phone && (item.title || item.caption)"
          class="gallery-tile-caption"
        >
          <span v-if="item.title" class="gallery-tile-title">{{ item.title }}</span>
          <span v-if="item.caption" class="gallery-tile-detail">{{ item.caption }}</span>
        </div>
      </li>
    </ul>

    <GalleryViewer
      v-if="props.viewer"
      v-model:open="viewerOpen"
      v-model:index="viewerIndex"
      :items="props.items"
      :downloadable="props.downloadable"
      :origin="origin"
    />
  </div>
</template>

<style scoped lang="scss" src="./Gallery.scss"></style>
