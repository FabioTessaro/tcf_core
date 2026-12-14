<script setup lang="ts">
// Drawer (08.05): a panel that slides in from an edge for secondary work
// next to the page: filters, details, navigation. 44 header (title 14 / 600,
// ×), a scrolling body, a sticky footer.
//
// Modal (default): over a scrim, role dialog, focus trapped and returned to
// the trigger; Escape, × or the scrim close it; the page does not scroll.
// Push and slide: no scrim, a complementary region next to the page (the
// page slot) that stays open until ×; push shrinks the page, slide moves it
// out to the left at its full width; both move together. On phones every
// drawer is a bottom sheet with a handle (50 %, dragged up to 90 %).
import { computed, getCurrentInstance, nextTick, ref, useSlots, watch } from "vue";

import { Button } from "@shared/components/primitives";
import {
  provideLayer,
  useFocusTrap,
  useLayerTarget,
  usePhone,
  useScrollable,
  useScrollLock,
  useTexts,
} from "@shared/composables";

import { BottomSheet } from "../BottomSheet";

import type { DrawerProps } from "./Drawer.types";

const props = withDefaults(defineProps<DrawerProps>(), {
  position: "right",
  size: "m",
  mode: "modal",
});

const emit = defineEmits<{
  "update:open": [open: boolean];
}>();

const { t } = useTexts(() => props.texts);
const uid = `drawer-${getCurrentInstance()?.uid ?? 0}`;
const phone = usePhone();
const teleportTo = useLayerTarget();

const layer = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const region = ref<HTMLElement>();
const modalBody = ref<HTMLElement>();
const inlineBody = ref<HTMLElement>();
const { scrollable: modalScrolls } = useScrollable(modalBody);
const { scrollable: inlineScrolls } = useScrollable(inlineBody);
provideLayer(layer);

const slots = useSlots();
// Push and slide move the page slot; without one there is nothing to move,
// so the drawer opens as a modal instead of not at all.
const modal = computed(() => props.mode === "modal" || !slots.page);
const modalOpen = computed(() => props.open && modal.value && !phone.value);
const inlineOpen = computed(() => props.open && !modal.value && !phone.value);

function close(): void {
  emit("update:open", false);
}

const trap = useFocusTrap(panel, { onEscape: close });
const scroll = useScrollLock();

watch(
  modalOpen,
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

// Push and slide: focus moves in on open and back to the trigger on close.
let returnTo: HTMLElement | null = null;
watch(inlineOpen, async (open, was) => {
  if (open) {
    returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    await nextTick();
    region.value?.focus();
  } else if (was && region.value?.contains(document.activeElement)) {
    returnTo?.focus();
  }
});
</script>

<template>
  <!-- Push and slide: a frame holding the page and the drawer side by side. -->
  <div
    v-if="!modal && $slots.page"
    class="drawer-frame"
    :data-mode="props.mode"
    :data-position="props.position"
    :data-size="props.size"
    :data-open="inlineOpen || undefined"
  >
    <div class="drawer-page">
      <slot name="page" />
    </div>
    <aside ref="region" class="drawer" data-inline :aria-labelledby="`${uid}-title`" tabindex="-1">
      <header class="drawer-header">
        <h2 :id="`${uid}-title`" class="drawer-title">{{ props.title }}</h2>
        <Button
          :label="t('common.close')"
          icon="close"
          icon-only
          fill="text"
          size="s"
          data-dismiss
          @click="close"
        />
      </header>
      <div
        ref="inlineBody"
        class="drawer-body"
        :tabindex="inlineScrolls ? 0 : undefined"
        data-scroller
      >
        <slot />
      </div>
      <footer v-if="$slots.footer" class="drawer-footer"><slot name="footer" /></footer>
    </aside>
  </div>
  <slot v-else name="page" />

  <Teleport :to="teleportTo">
    <Transition name="drawer">
      <div
        v-if="modalOpen"
        ref="layer"
        class="drawer-layer"
        data-layer
        :data-position="props.position"
      >
        <div class="drawer-scrim" aria-hidden="true" @click="close" />
        <section
          ref="panel"
          class="drawer"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="`${uid}-title`"
          :data-size="props.size"
          :data-position="props.position"
          tabindex="-1"
        >
          <header class="drawer-header">
            <h2 :id="`${uid}-title`" class="drawer-title">{{ props.title }}</h2>
            <Button
              :label="t('common.close')"
              icon="close"
              icon-only
              fill="text"
              size="s"
              data-dismiss
              @click="close"
            />
          </header>
          <div
            ref="modalBody"
            class="drawer-body"
            :tabindex="modalScrolls ? 0 : undefined"
            data-scroller
          >
            <slot />
          </div>
          <footer v-if="$slots.footer" class="drawer-footer"><slot name="footer" /></footer>
        </section>
      </div>
    </Transition>
  </Teleport>

  <BottomSheet
    v-if="phone"
    :open="props.open"
    :title="props.title"
    closable
    @update:open="(open: boolean) => !open && close()"
  >
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </BottomSheet>
</template>

<style scoped lang="scss" src="./Drawer.scss"></style>
