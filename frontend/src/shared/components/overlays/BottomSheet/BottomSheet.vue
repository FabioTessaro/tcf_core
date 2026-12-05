<script setup lang="ts">
// Bottom sheet (08.01): rises from the bottom of a phone screen for short,
// focused choices: actions, options, a short form. It stands in on phones
// for popups, menus and pickers (they render one), never on desktop.
//
// Heights: the content's, up to 50 %; dragging up snaps to 90 %, dragging
// down past a third closes it. Modal: a scrim, the page does not scroll, focus
// stays inside (role dialog, aria-modal) and returns to the trigger; the
// scrim, a swipe down, Escape and the close button (read by screen readers,
// shown for forms) close it. Persistent: no scrim, a region resting as a
// 64 px peek that expands. One sheet at a time: a deeper step slides in
// inside the same sheet (step). The sheet rises with the on-screen keyboard.
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

import { Button } from "@shared/components/primitives";
import {
  provideLayer,
  useBackClose,
  useFocusTrap,
  useLayerTarget,
  useScrollable,
  useScrollLock,
} from "@shared/composables";

import type { BottomSheetProps } from "./BottomSheet.types";

const props = withDefaults(defineProps<BottomSheetProps>(), {
  subtitle: undefined,
  persistent: false,
  closable: false,
  step: undefined,
});

const emit = defineEmits<{
  "update:open": [open: boolean];
  /** The leave transition ended. */
  "after-leave": [];
}>();

const { t } = useI18n();
const uid = `sheet-${getCurrentInstance()?.uid ?? 0}`;

const layer = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const body = ref<HTMLElement>();
const { scrollable } = useScrollable(body);
provideLayer(layer);
const teleportTo = useLayerTarget();

// --- Snap: content (≤ 50 %), full (90 %), peek (persistent, 64) -----------------
type Snap = "peek" | "content" | "full";
const snap = ref<Snap>(props.persistent ? "peek" : "content");

const trap = useFocusTrap(panel, { onEscape: () => close() });
const scroll = useScrollLock();

function close(): void {
  emit("update:open", false);
}

// Phones: the back gesture closes the sheet; a persistent sheet stays.
useBackClose(
  computed(() => props.open && !props.persistent),
  close,
);

watch(
  () => props.open,
  async (open) => {
    if (open) {
      snap.value = props.persistent ? "peek" : "content";
      await nextTick();
      if (!props.persistent) {
        scroll.lock();
        trap.activate();
      }
    } else {
      trap.deactivate();
      scroll.unlock();
    }
  },
  { immediate: true },
);

// --- Drag: follows the finger, settles in 200 ms -----------------------------------
const offset = ref(0);
const dragging = ref(false);
let startY = 0;
let pointer: number | undefined;

function onGripDown(event: PointerEvent): void {
  if (event.button !== 0) return;
  pointer = event.pointerId;
  startY = event.clientY;
  dragging.value = true;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}

function onGripMove(event: PointerEvent): void {
  if (!dragging.value || event.pointerId !== pointer) return;
  offset.value = event.clientY - startY;
}

function onGripUp(event: PointerEvent): void {
  if (!dragging.value || event.pointerId !== pointer) return;
  dragging.value = false;
  const height = panel.value?.getBoundingClientRect().height ?? 0;
  const moved = offset.value;
  offset.value = 0;
  // A tap on the handle: a persistent sheet opens or rests.
  if (Math.abs(moved) < 4) {
    if (props.persistent) snap.value = snap.value === "peek" ? "content" : "peek";
    return;
  }
  if (moved < -height / 6 || moved < -48) {
    snap.value = "full";
  } else if (moved > height / 3) {
    if (props.persistent) snap.value = "peek";
    else if (snap.value === "full") snap.value = "content";
    else close();
  }
}

const panelStyle = computed(() => {
  const style: Record<string, string> = {};
  // Down only: up is a snap, not a stretch.
  if (offset.value > 0) style.transform = `translateY(${offset.value}px)`;
  if (keyboard.value) style.bottom = `${keyboard.value}px`;
  return style;
});

// --- The on-screen keyboard: rise with it --------------------------------------------
const keyboard = ref(0);
function onViewport(): void {
  const viewport = window.visualViewport;
  if (!viewport) return;
  keyboard.value = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
}
watch(
  () => props.open,
  (open) => {
    const viewport = typeof window === "undefined" ? undefined : window.visualViewport;
    if (open) viewport?.addEventListener("resize", onViewport);
    else viewport?.removeEventListener("resize", onViewport);
  },
  { immediate: true },
);
onBeforeUnmount(() => window.visualViewport?.removeEventListener("resize", onViewport));

// --- Inner steps: slide in from the right -------------------------------------------
const stepKey = computed(() => props.step ?? "only");
</script>

<template>
  <Teleport :to="teleportTo">
    <Transition name="sheet" @after-leave="emit('after-leave')">
      <div
        v-if="props.open"
        ref="layer"
        class="sheet-layer"
        data-layer
        :data-persistent="props.persistent || undefined"
      >
        <div v-if="!props.persistent" class="sheet-scrim" aria-hidden="true" @click="close" />
        <section
          ref="panel"
          class="sheet"
          :role="props.persistent ? 'region' : 'dialog'"
          :aria-modal="props.persistent ? undefined : 'true'"
          :aria-labelledby="`${uid}-title`"
          :data-snap="snap"
          :data-dragging="dragging || undefined"
          :style="panelStyle"
          tabindex="-1"
        >
          <div
            class="sheet-grip"
            @pointerdown="onGripDown"
            @pointermove="onGripMove"
            @pointerup="onGripUp"
            @pointercancel="onGripUp"
          >
            <span class="sheet-handle" aria-hidden="true" />
            <header class="sheet-header">
              <div class="sheet-heading">
                <h2 :id="`${uid}-title`" class="sheet-title">{{ props.title }}</h2>
                <p v-if="props.subtitle" class="sheet-subtitle">{{ props.subtitle }}</p>
              </div>
              <Button
                class="sheet-close"
                :data-visible="props.closable || undefined"
                :label="t('common.close')"
                icon="close"
                icon-only
                fill="text"
                data-dismiss
                @click="close"
              />
            </header>
          </div>
          <div ref="body" class="sheet-body" :tabindex="scrollable ? 0 : undefined" data-scroller>
            <Transition name="sheet-step" mode="out-in">
              <div :key="stepKey" class="sheet-step">
                <slot />
              </div>
            </Transition>
          </div>
          <footer v-if="$slots.footer" class="sheet-footer">
            <slot name="footer" />
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss" src="./BottomSheet.scss"></style>
