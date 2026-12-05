<script setup lang="ts">
// Navigation drawer (07.06.2, 07.07.6, 02.06.2): the phone's navigation,
// off-canvas from the left (an inspector from the right), 85 % wide and at
// most 320, over a 45 % scrim. A modal dialog: focus starts on its close
// button or first item and is trapped; Escape, the scrim, the back gesture
// and a swipe back towards the edge close it (the panel follows the finger
// and settles in 200). Slides in in 280.
import { computed, getCurrentInstance, nextTick, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import {
  provideLayer,
  useBackClose,
  useFocusTrap,
  useLayerTarget,
  useScrollLock,
} from "@shared/composables";

import { Button } from "../../primitives/Button";

import type { NavDrawerProps } from "./NavDrawer.types";

const props = withDefaults(defineProps<NavDrawerProps>(), {
  position: "left",
  initialFocus: "close",
});

const emit = defineEmits<{ "update:open": [open: boolean] }>();

defineSlots<{
  /** Beside the close button: the brand, a title. */
  header?: () => unknown;
  default?: () => unknown;
  footer?: () => unknown;
}>();

const { t } = useI18n();
const uid = `nav-drawer-${getCurrentInstance()?.uid ?? 0}`;
const teleportTo = useLayerTarget();
const layer = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const body = ref<HTMLElement>();
provideLayer(layer);

function close(): void {
  emit("update:open", false);
}

const trap = useFocusTrap(panel, {
  onEscape: close,
  initialFocus: () =>
    props.initialFocus === "first"
      ? body.value?.querySelector<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']")
      : panel.value?.querySelector<HTMLElement>("[data-dismiss]"),
});
const scroll = useScrollLock();
useBackClose(
  computed(() => props.open),
  close,
  { enabled: ref(true) },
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

// Swipe back towards the edge to close.
const offset = ref(0);
let start: number | undefined;

function onPointerdown(event: PointerEvent): void {
  if (event.pointerType === "mouse") return;
  start = event.clientX;
}

function onPointermove(event: PointerEvent): void {
  if (start === undefined) return;
  const delta = event.clientX - start;
  offset.value = props.position === "left" ? Math.min(0, delta) : Math.max(0, delta);
}

function onPointerup(): void {
  if (start === undefined) return;
  start = undefined;
  const width = panel.value?.offsetWidth ?? 1;
  const moved = Math.abs(offset.value);
  offset.value = 0;
  if (moved > width * 0.3) close();
}
</script>

<template>
  <Teleport :to="teleportTo">
    <Transition name="nav-drawer">
      <div
        v-if="props.open"
        ref="layer"
        class="nav-drawer-layer"
        data-layer
        :data-position="props.position"
      >
        <div class="nav-drawer-scrim" aria-hidden="true" @click="close" />
        <section
          :id="uid"
          ref="panel"
          class="nav-drawer"
          role="dialog"
          aria-modal="true"
          :aria-label="props.label"
          tabindex="-1"
          :data-position="props.position"
          :data-full="props.full || undefined"
          :data-dragging="offset !== 0 || undefined"
          :style="offset ? { translate: `${offset}px 0` } : undefined"
          @pointerdown="onPointerdown"
          @pointermove="onPointermove"
          @pointerup="onPointerup"
          @pointercancel="onPointerup"
        >
          <header class="nav-drawer-header">
            <div class="nav-drawer-head"><slot name="header" /></div>
            <Button
              :label="t('common.close')"
              icon="close"
              icon-only
              fill="text"
              data-dismiss
              @click="close"
            />
          </header>
          <div ref="body" class="nav-drawer-body"><slot /></div>
          <footer v-if="$slots.footer" class="nav-drawer-footer"><slot name="footer" /></footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./NavDrawer.scss"></style>
