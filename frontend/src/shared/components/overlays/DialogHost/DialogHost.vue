<script setup lang="ts">
// The app's one dialog host (08.04.2), at the root: shows the dialogs opened
// from code (useDialog), one at a time, first in, first out. A dialog
// component has Dialog as its root (open, update:open and after-leave fall
// through to it) and emits "close" with its result; dismissing it (×,
// Escape, the scrim) gives no result. The next waits for the leave (160 out,
// then 200 in). Focus returns to the control focused when it was asked for.
import { ref, watch } from "vue";

import { provideDialogReturnFocus, useDialogQueue } from "@shared/composables";

const { current } = useDialogQueue();
const visible = ref(false);
let result: unknown;

provideDialogReturnFocus(() => current.value?.returnFocus ?? null);

watch(
  () => current.value?.id,
  (id) => {
    result = undefined;
    visible.value = id !== undefined;
  },
  { immediate: true },
);

function finish(value?: unknown): void {
  result = value;
  visible.value = false;
}

function onUpdateOpen(open: boolean): void {
  // Closed without a result; a close(result) just before has already finished.
  if (!open && visible.value) finish(undefined);
}

function advance(): void {
  current.value?.settle(result);
}
</script>

<template>
  <component
    :is="current.component"
    v-if="current"
    :key="current.id"
    v-bind="current.props"
    :open="visible"
    @close="finish"
    @update:open="onUpdateOpen"
    @after-leave="advance"
  />
</template>
