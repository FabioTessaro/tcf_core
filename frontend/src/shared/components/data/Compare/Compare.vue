<script setup lang="ts">
// Compare (11.02): two images of the same thing, a part before and after a
// change, two revisions, a render and the real part. Both must share size,
// crop and angle, or the comparison misleads.
//
// Slider (default): on top of each other, split by a 2 px white divider
// with a 32 white handle (shadow-1; accent while dragging). The split
// starts at 50 % and follows the pointer with no easing; on desktop the
// handle and the divider are the drag area, on phones the whole image and
// the handle grows to 44. The labels are contrast tags; clicking one shows
// that side in full (200, reduced motion: jumps). Vertical: the split runs
// across. The value is the share of the first image shown.
//
// Side by side: zoom and pan stay in sync. Fade: the after image over the
// before one, blended by a slider (the value is the after's weight).
//
// The handle is a slider named "Compare Rev B and Rev C", its value in %:
// ← → 1 %, Shift 10 %, Home End to either side.
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { Slider } from "@shared/components/forms";
import { Button, Icon } from "@shared/components/primitives";
import { usePhone, usePointerDrag, useZoomPan } from "@shared/composables";

import type { CompareProps } from "./Compare.types";

const props = withDefaults(defineProps<CompareProps>(), {
  modelValue: 50,
  mode: "slider",
  orientation: "horizontal",
  ratio: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: number];
}>();

const { t } = useI18n();
const phone = usePhone();

const clamp = (value: number) => Math.min(100, Math.max(0, value));
const value = ref(clamp(props.modelValue));
watch(
  () => props.modelValue,
  (next) => {
    value.value = clamp(next);
  },
);

function set(next: number): void {
  const clamped = clamp(next);
  if (clamped === value.value) return;
  value.value = clamped;
  emit("update:modelValue", clamped);
}

const vertical = computed(() => props.orientation === "vertical");
const name = computed(() =>
  t("common.compare.name", { before: props.before.label, after: props.after.label }),
);
const rounded = computed(() => Math.round(value.value));

// --- Slider: dragging and keys ------------------------------------------------------

const frame = ref<HTMLElement>();
const dragging = ref(false);
const animating = ref(false);

const drag = usePointerDrag(frame, {
  onStart(point) {
    const target = point.event.target as HTMLElement | null;
    if (target?.closest(".compare-label")) return false;
    if (!phone.value && !target?.closest("[data-drag]")) return false;
    point.event.preventDefault();
    animating.value = false;
    dragging.value = true;
    frame.value?.querySelector<HTMLElement>(".compare-handle")?.focus({ preventScroll: true });
    set((vertical.value ? point.y : point.x) * 100);
    return true;
  },
  onMove(point) {
    set((vertical.value ? point.y : point.x) * 100);
  },
  onEnd() {
    dragging.value = false;
  },
});

function onKeydown(event: KeyboardEvent): void {
  const step = event.shiftKey ? 10 : 1;
  const actions: Record<string, () => number> = {
    ArrowLeft: () => value.value - step,
    ArrowDown: () => (vertical.value ? value.value + step : value.value - step),
    ArrowRight: () => value.value + step,
    ArrowUp: () => (vertical.value ? value.value - step : value.value + step),
    PageDown: () => value.value - 10,
    PageUp: () => value.value + 10,
    Home: () => 0,
    End: () => 100,
  };
  const action = actions[event.key];
  if (!action) return;
  event.preventDefault();
  animating.value = false;
  set(Math.round(action()));
}

/** A label shows its side in full, in 200. */
function showFull(side: "before" | "after"): void {
  animating.value = true;
  set(side === "before" ? 100 : 0);
}

// --- Side by side: one zoom for both panes ------------------------------------------

const pane = ref<HTMLElement>();
const zoomPan = useZoomPan({ view: pane });
const zoomPercent = computed(() => Math.round(zoomPan.zoom.value * 100));

const frameStyle = computed(() => ({
  "--compare-value": `${value.value}%`,
  aspectRatio: props.ratio,
}));
</script>

<template>
  <figure
    class="compare"
    :data-mode="props.mode"
    :data-orientation="props.orientation"
    :data-ratio="props.ratio ? '' : undefined"
    :data-dragging="dragging || undefined"
    :data-animating="animating || undefined"
  >
    <div
      v-if="props.mode === 'slider'"
      ref="frame"
      class="compare-frame"
      :style="frameStyle"
      @pointerdown="drag.onPointerdown"
    >
      <img
        class="compare-image"
        data-side="after"
        :src="props.after.src"
        :alt="props.after.alt"
        draggable="false"
      />
      <img
        class="compare-image compare-before"
        data-side="before"
        :src="props.before.src"
        :alt="props.before.alt"
        draggable="false"
      />
      <span class="compare-divider" data-drag aria-hidden="true" />
      <div
        class="compare-handle"
        data-drag
        role="slider"
        tabindex="0"
        :aria-label="name"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="rounded"
        :aria-valuetext="t('common.compare.value', { value: rounded })"
        :aria-orientation="props.orientation"
        @keydown="onKeydown"
      >
        <Icon name="arrow_range" size="l" />
      </div>
      <button
        type="button"
        class="compare-label"
        data-side="before"
        :aria-label="t('common.compare.showFull', { label: props.before.label })"
        @click="showFull('before')"
      >
        {{ props.before.label }}
      </button>
      <button
        type="button"
        class="compare-label"
        data-side="after"
        :aria-label="t('common.compare.showFull', { label: props.after.label })"
        @click="showFull('after')"
      >
        {{ props.after.label }}
      </button>
    </div>

    <div v-else-if="props.mode === 'side'" class="compare-side">
      <div class="compare-panes">
        <div
          v-for="(side, index) in [props.before, props.after]"
          :key="index"
          :ref="(element) => index === 0 && (pane = element as HTMLElement)"
          class="compare-pane"
          :style="{ aspectRatio: props.ratio }"
          :data-zoomed="zoomPan.zoom.value > 1 || undefined"
          :data-panning="zoomPan.panning.value || undefined"
          @pointerdown="zoomPan.onPointerdown"
        >
          <img
            class="compare-pane-image"
            :src="side.src"
            :alt="side.alt"
            draggable="false"
            :style="{ transform: zoomPan.transform.value }"
          />
          <span class="compare-tag">{{ side.label }}</span>
        </div>
      </div>
      <div class="compare-zoom">
        <Button
          :label="t('common.compare.zoomOut')"
          icon="zoom_out"
          icon-only
          fill="text"
          size="s"
          :disabled="!zoomPan.canZoomOut.value"
          @click="zoomPan.zoomOut"
        />
        <span class="compare-zoom-value">
          {{ t("common.compare.zoom", { value: zoomPercent }) }}
        </span>
        <Button
          :label="t('common.compare.zoomIn')"
          icon="zoom_in"
          icon-only
          fill="text"
          size="s"
          :disabled="!zoomPan.canZoomIn.value"
          @click="zoomPan.zoomIn"
        />
      </div>
    </div>

    <template v-else>
      <div class="compare-frame" :style="{ aspectRatio: props.ratio }">
        <img
          class="compare-image"
          data-side="before"
          :src="props.before.src"
          :alt="props.before.alt"
          draggable="false"
        />
        <img
          class="compare-image compare-blend"
          data-side="after"
          :src="props.after.src"
          :alt="props.after.alt"
          draggable="false"
          :style="{ opacity: value / 100 }"
        />
        <span class="compare-tag" data-side="before">{{ props.before.label }}</span>
        <span class="compare-tag" data-side="after">{{ props.after.label }}</span>
      </div>
      <div class="compare-fade">
        <span class="compare-fade-label">{{ props.before.label }}</span>
        <Slider
          class="compare-fade-slider"
          :model-value="value"
          :min="0"
          :max="100"
          :aria-label="
            t('common.compare.blend', { before: props.before.label, after: props.after.label })
          "
          :format="(blend: number) => t('common.compare.value', { value: Math.round(blend) })"
          @update:model-value="(blend) => typeof blend === 'number' && set(blend)"
        />
        <span class="compare-fade-label">{{ props.after.label }}</span>
      </div>
    </template>
  </figure>
</template>

<style scoped lang="scss" src="./Compare.scss"></style>
