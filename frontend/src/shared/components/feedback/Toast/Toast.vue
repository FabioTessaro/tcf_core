<script setup lang="ts">
// Toast (09.02.1): one notice in the toast region. A severity edge, a filled
// icon, the summary (13 / 600), an optional detail (12), up to two text
// actions, a ×, and the life bar while it counts down (none when sticky).
// Paused while hovered or focused; never takes focus itself. On phones it
// can be swiped sideways to dismiss: it follows the finger and settles in
// 200 ms. The region announces it; the toast itself is not a live region.
import { computed, ref } from "vue";

import { useTexts } from "@shared/composables";
import { Button, Icon } from "@shared/components/primitives";

import { LifeBar } from "../LifeBar";

import type { ToastProps } from "./Toast.types";

const props = withDefaults(defineProps<ToastProps>(), { cut: undefined });

const emit = defineEmits<{
  dismiss: [];
}>();

const { t } = useTexts(() => props.texts);

const icons = {
  success: "check_circle",
  info: "info",
  warning: "warning",
  danger: "error",
} as const;

const icon = computed(() => (props.toast.contrast ? "notifications" : icons[props.toast.severity]));
const hovered = ref(false);
const focused = ref(false);

function run(action: { run: () => void }): void {
  action.run();
  emit("dismiss");
}

// --- Swipe (touch): sideways past a third dismisses ------------------------------------
const swipe = ref(0);
const swiping = ref(false);
let startX = 0;
let width = 0;

function onDown(event: PointerEvent): void {
  if (event.pointerType !== "touch") return;
  if ((event.target as Element).closest("button, a")) return;
  swiping.value = true;
  startX = event.clientX;
  width = (event.currentTarget as HTMLElement).getBoundingClientRect().width;
}

function onMove(event: PointerEvent): void {
  if (swiping.value) swipe.value = event.clientX - startX;
}

function onUp(): void {
  if (!swiping.value) return;
  swiping.value = false;
  if (Math.abs(swipe.value) > width / 3) emit("dismiss");
  else swipe.value = 0;
}
</script>

<template>
  <div
    class="toast"
    :data-severity="props.toast.severity"
    :data-contrast="props.toast.contrast || undefined"
    :data-cut="props.cut"
    :data-swiping="swiping || undefined"
    :style="
      swipe
        ? { translate: `${swipe}px 0`, opacity: 1 - Math.min(Math.abs(swipe) / 300, 0.6) }
        : undefined
    "
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @focusin="focused = true"
    @focusout="focused = false"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <Icon class="toast-icon" :name="icon" size="l" filled />
    <div class="toast-content">
      <p class="toast-summary">{{ props.toast.summary }}</p>
      <p v-if="props.toast.detail" class="toast-detail">{{ props.toast.detail }}</p>
      <div v-if="props.toast.actions.length" class="toast-actions">
        <Button
          v-for="action in props.toast.actions"
          :key="action.label"
          :label="action.label"
          :severity="props.toast.contrast ? 'contrast' : 'primary'"
          fill="text"
          size="s"
          @click="run(action)"
        />
      </div>
    </div>
    <Button
      class="toast-close"
      :label="t('common.close')"
      icon="close"
      icon-only
      fill="text"
      size="s"
      @click="emit('dismiss')"
    />
    <LifeBar
      v-if="props.toast.life"
      class="toast-life"
      :duration="props.toast.life"
      :tone="props.toast.severity"
      :paused="hovered || focused"
      @end="emit('dismiss')"
    />
  </div>
</template>

<style scoped lang="scss" src="./Toast.scss"></style>
