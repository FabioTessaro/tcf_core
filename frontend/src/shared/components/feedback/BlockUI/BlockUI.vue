<script setup lang="ts">
// Block UI (03.04): locks a region, or the page, while it is saved, so nobody
// edits it meanwhile. The content stays visible under a wash, with one card
// saying what is happening or who holds the lock. Not a modal: no scrim, no
// focus trap; the rest of the page keeps working. The blocked content is
// inert and the region aria-busy at once; the wash and card show only after
// 200 ms, so short waits show nothing. The card is read once; the end is
// announced politely.
import { onBeforeUnmount, watch } from "vue";

import { announce, useTexts } from "@shared/composables";

import { Spinner } from "@shared/components/primitives";

import type { BlockUIProps } from "./BlockUI.types";

const props = withDefaults(defineProps<BlockUIProps>(), {
  locked: false,
  scope: "region",
  doneMessage: undefined,
});
// Built-in texts of the shared components inside (FE-I18N-005).
useTexts(() => props.texts);

// The card shows after --delay-block (200 ms); its text is read then, once.
const showAfter = 200;
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.blocked,
  (blocked, was) => {
    clearTimeout(timer);
    if (blocked) timer = setTimeout(() => announce(props.message), showAfter);
    else if (was && props.doneMessage) announce(props.doneMessage);
  },
  { immediate: true },
);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="block-ui" :data-scope="props.scope" :aria-busy="props.blocked ? 'true' : undefined">
    <div class="block-ui-content" :inert="props.blocked || undefined">
      <slot />
    </div>
    <Transition name="block-ui">
      <div v-if="props.blocked" class="block-ui-wash">
        <div class="block-ui-card">
          <Spinner v-if="!props.locked" size="m" decorative immediate />
          <span class="block-ui-message">{{ props.message }}</span>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss" src="./BlockUI.scss"></style>
